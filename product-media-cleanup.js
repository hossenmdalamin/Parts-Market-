(function (root) {
  "use strict";
  const BUCKET = "product-images";
  const PAGE_SIZE = 100;
  const DELETE_BATCH_SIZE = 50;
  const DEFAULT_GRACE_PERIOD_MS = 10 * 60 * 1000;

  function collectProductMediaUrls(product) {
    const urls = new Set();
    if (!product || typeof product !== "object") return [];
    const add = (value) => {
      if (typeof value === "string" && /^https?:\/\//i.test(value.trim())) urls.add(value.trim());
    };
    add(product.image_url);
    add(product.image);
    if (Array.isArray(product.images)) product.images.forEach(add);
    if (Array.isArray(product.variants)) {
      product.variants.forEach((variant) => {
        if (Array.isArray(variant?.images)) variant.images.forEach(add);
      });
    }
    return [...urls];
  }

  function publicUrlToPath(value, supabaseUrl, bucket = BUCKET) {
    try {
      if (typeof value !== "string" || !value.trim()) return null;
      const assetUrl = new URL(value);
      const projectUrl = new URL(supabaseUrl);
      if (assetUrl.origin !== projectUrl.origin || assetUrl.username || assetUrl.password) return null;
      const marker = "/storage/v1/object/public/" + bucket + "/";
      if (!assetUrl.pathname.startsWith(marker)) return null;
      const path = decodeURIComponent(assetUrl.pathname.slice(marker.length));
      const segments = path.split("/");
      if (!path || path.includes("\\") || path.includes("\0") ||
          segments.some((segment) => !segment || segment === "." || segment === "..")) return null;
      return path;
    } catch {
      return null;
    }
  }

  function isSafePath(path) {
    if (typeof path !== "string" || !path || path.includes("\\") || path.includes("\0")) return false;
    return !path.split("/").some((segment) => !segment || segment === "." || segment === "..");
  }

  async function fetchLivePaths(db, supabaseUrl) {
    if (!db || !supabaseUrl) throw new Error("Storage cleanup-এর Supabase সংযোগ যাচাই করা যায়নি।");
    const livePaths = new Set();
    let offset = 0;
    for (;;) {
      const { data, error } = await db.from("products")
        .select("image_url,images,variants")
        .order("id", { ascending: true })
        .range(offset, offset + 499);
      if (error) throw new Error("লাইভ প্রোডাক্টের ছবি যাচাই করা যায়নি: " + error.message);
      const rows = Array.isArray(data) ? data : [];
      rows.forEach((product) => {
        collectProductMediaUrls(product).forEach((url) => {
          const path = publicUrlToPath(url, supabaseUrl);
          if (path) livePaths.add(path);
        });
      });
      if (rows.length < 500) break;
      offset += rows.length;
    }

    const { data: settings, error: settingsError } = await db.from("store_settings")
      .select("logo_url")
      .eq("id", 1)
      .maybeSingle();
    if (settingsError) throw new Error("লাইভ বিজনেস লোগো যাচাই করা যায়নি: " + settingsError.message);
    if (!settings) throw new Error("বিজনেস লোগোর বর্তমান রেকর্ড পাওয়া যায়নি; নিরাপত্তার জন্য কোনো ছবি মুছিনি।");
    const logoPath = publicUrlToPath(settings.logo_url, supabaseUrl);
    if (logoPath) livePaths.add(logoPath);
    return livePaths;
  }

  async function removePaths(db, paths) {
    const uniquePaths = [...new Set(paths.filter(isSafePath))];
    let deleted = 0;
    const failures = [];
    for (let index = 0; index < uniquePaths.length; index += DELETE_BATCH_SIZE) {
      const batch = uniquePaths.slice(index, index + DELETE_BATCH_SIZE);
      const { data, error } = await db.storage.from(BUCKET).remove(batch);
      if (error) failures.push({ paths: batch, message: error.message || "Storage delete failed" });
      else if (!Array.isArray(data)) failures.push({ paths: batch, message: "Storage did not confirm which files were deleted" });
      else deleted += data.length;
    }
    return { requested: uniquePaths.length, deleted, failures };
  }

  async function removeUnreferencedUrls(db, urls, supabaseUrl) {
    const candidates = [...new Set((urls || []).map((url) => publicUrlToPath(url, supabaseUrl)).filter(Boolean))];
    if (!candidates.length) return { requested: 0, deleted: 0, skippedLive: 0, failures: [] };
    const livePaths = await fetchLivePaths(db, supabaseUrl);
    const safePaths = candidates.filter((path) => !livePaths.has(path));
    return { ...(await removePaths(db, safePaths)), skippedLive: candidates.length - safePaths.length };
  }

  async function listAllFiles(db) {
    const files = [];
    const visited = new Set();
    async function readPrefix(prefix) {
      if (visited.has(prefix)) return;
      visited.add(prefix);
      let offset = 0;
      for (;;) {
        const { data, error } = await db.storage.from(BUCKET).list(prefix, {
          limit: PAGE_SIZE,
          offset,
          sortBy: { column: "name", order: "asc" }
        });
        if (error) throw new Error("Storage-এর ছবি তালিকা পড়া যায়নি: " + error.message);
        const entries = Array.isArray(data) ? data : [];
        for (const entry of entries) {
          if (!entry || typeof entry.name !== "string" || !entry.name) continue;
          if (entry.id === null) {
            await readPrefix(prefix ? prefix + entry.name + "/" : entry.name + "/");
          } else {
            files.push({
              path: prefix ? prefix + entry.name : entry.name,
              created_at: entry.created_at || entry.updated_at || null,
              size: Number(entry.metadata?.size || 0),
              mimetype: String(entry.metadata?.mimetype || "").toLowerCase()
            });
          }
        }
        if (entries.length < PAGE_SIZE) break;
        offset += entries.length;
      }
    }
    await readPrefix("");
    return files;
  }

  async function findOrphanFiles(db, supabaseUrl, options = {}) {
    const gracePeriodMs = Number.isFinite(Number(options.gracePeriodMs))
      ? Math.max(0, Number(options.gracePeriodMs))
      : DEFAULT_GRACE_PERIOD_MS;
    const [files, livePaths] = await Promise.all([listAllFiles(db), fetchLivePaths(db, supabaseUrl)]);
    const cutoff = Date.now() - gracePeriodMs;
    const orphaned = [];
    let liveCount = 0, skippedRecent = 0, skippedUnknownDate = 0, skippedNonImages = 0, liveBytes = 0;
    for (const file of files) {
      if (!file.mimetype.startsWith("image/")) { skippedNonImages += 1; continue; }
      if (livePaths.has(file.path)) { liveCount += 1; liveBytes += file.size; continue; }
      const createdAt = file.created_at ? Date.parse(file.created_at) : NaN;
      if (!Number.isFinite(createdAt)) { skippedUnknownDate += 1; continue; }
      if (createdAt > cutoff) { skippedRecent += 1; continue; }
      orphaned.push(file);
    }
    return {
      totalFiles: files.length,
      liveFiles: liveCount,
      liveBytes,
      skippedRecent,
      skippedUnknownDate,
      skippedNonImages,
      orphaned,
      orphanedBytes: orphaned.reduce((sum, file) => sum + file.size, 0)
    };
  }

  async function deleteOrphanPaths(db, paths, supabaseUrl) {
    const candidates = [...new Set((paths || []).filter(isSafePath))];
    if (!candidates.length) return { requested: 0, deleted: 0, skippedLive: 0, failures: [] };
    const livePaths = await fetchLivePaths(db, supabaseUrl);
    const safePaths = candidates.filter((path) => !livePaths.has(path));
    return { ...(await removePaths(db, safePaths)), skippedLive: candidates.length - safePaths.length };
  }

  root.PMProductMediaCleanup = Object.freeze({
    bucket: BUCKET,
    defaultGracePeriodMs: DEFAULT_GRACE_PERIOD_MS,
    collectProductMediaUrls,
    publicUrlToPath,
    fetchLivePaths,
    removeUnreferencedUrls,
    findOrphanFiles,
    deleteOrphanPaths
  });
})(typeof window !== "undefined" ? window : globalThis);
