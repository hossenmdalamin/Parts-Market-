const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("product-media-cleanup.js", "utf8");
const window = {};
vm.runInNewContext(source, { window, URL, Date, Number, Set, Array, Object, String, Promise, Math, globalThis: window });
const cleanup = window.PMProductMediaCleanup;
assert.ok(cleanup, "The media cleanup helper must expose its public API");

const base = "https://parts-project.supabase.co";
const liveMain = base + "/storage/v1/object/public/product-images/live-main.jpg";
const liveVariant = base + "/storage/v1/object/public/product-images/variants/live-variant.webp";
const liveLogo = base + "/storage/v1/object/public/product-images/branding/live-logo.png";
const orphan = base + "/storage/v1/object/public/product-images/old-product.jpg";

assert.equal(JSON.stringify(cleanup.collectProductMediaUrls({
  image_url: liveMain, images: [orphan], variants: [{ images: [liveVariant] }, { images: [] }]
})), JSON.stringify([liveMain, orphan, liveVariant]));
assert.equal(cleanup.publicUrlToPath(liveMain, base), "live-main.jpg");
assert.equal(cleanup.publicUrlToPath("https://evil.example/storage/v1/object/public/product-images/live-main.jpg", base), null);
assert.equal(cleanup.publicUrlToPath(base + "/storage/v1/object/public/other-bucket/live-main.jpg", base), null);
assert.equal(cleanup.publicUrlToPath(base + "/storage/v1/object/public/product-images/%2e%2e/private.jpg", base), null);

function mockDb({ productRows, logoUrl, failProducts = false, failList = false } = {}) {
  const removed = [];
  const products = productRows || [{ image_url: liveMain, images: [], variants: [{ images: [liveVariant] }] }];
  const oldDate = "2026-01-01T00:00:00.000Z";
  const recentDate = new Date(Date.now() - 1000).toISOString();
  const listing = {
    "": [
      { name: "live-main.jpg", id: "1", created_at: oldDate, metadata: { size: 100, mimetype: "image/jpeg" } },
      { name: "old-product.jpg", id: "2", created_at: oldDate, metadata: { size: 500, mimetype: "image/jpeg" } },
      { name: "fresh-upload.jpg", id: "3", created_at: recentDate, metadata: { size: 200, mimetype: "image/jpeg" } },
      { name: "readme.txt", id: "7", created_at: oldDate, metadata: { size: 50, mimetype: "text/plain" } },
      { name: "unknown-file", id: "8", created_at: oldDate, metadata: { size: 60 } },
      { name: "branding", id: null },
      { name: "variants", id: null }
    ],
    "branding/": [
      { name: "live-logo.png", id: "4", created_at: oldDate, metadata: { size: 300, mimetype: "image/png" } },
      { name: "old-logo.png", id: "5", created_at: oldDate, metadata: { size: 350, mimetype: "image/png" } }
    ],
    "variants/": [{ name: "live-variant.webp", id: "6", created_at: oldDate, metadata: { size: 400, mimetype: "image/webp" } }]
  };
  const db = {
    from(table) {
      if (table === "products") return {
        select() {
          const chain = {
            order() { return chain; },
            range: async () => failProducts ? { data: null, error: { message: "query blocked" } } : { data: products, error: null }
          };
          return chain;
        }
      };
      if (table === "store_settings") {
        const chain = {
          select() { return chain; },
          eq() { return chain; },
          maybeSingle: async () => ({ data: { logo_url: logoUrl || liveLogo }, error: null })
        };
        return chain;
      }
      throw new Error("Unexpected table " + table);
    },
    storage: {
      from(bucket) {
        assert.equal(bucket, "product-images");
        return {
          list: async (prefix) => failList ? { data: null, error: { message: "list blocked" } } : { data: listing[prefix] || [], error: null },
          remove: async (paths) => { removed.push(...paths); return { data: paths.map((name) => ({ name })), error: null }; }
        };
      }
    }
  };
  return { db, removed };
}

(async () => {
  const { db, removed } = mockDb();
  const result = await cleanup.removeUnreferencedUrls(db, [liveMain, liveVariant, orphan, "https://evil.example/old.jpg"], base);
  assert.equal(result.deleted, 1);
  assert.equal(result.skippedLive, 2);
  assert.deepEqual(removed, ["old-product.jpg"]);

  const scan = await cleanup.findOrphanFiles(db, base, { gracePeriodMs: 10 * 60 * 1000 });
  assert.equal(scan.totalFiles, 8);
  assert.equal(scan.liveFiles, 3);
  assert.equal(scan.skippedRecent, 1);
  assert.equal(scan.skippedNonImages, 2);
  assert.equal(JSON.stringify(scan.orphaned.map((file) => file.path).sort()), JSON.stringify(["branding/old-logo.png", "old-product.jpg"]));
  assert.equal(scan.orphanedBytes, 850);

  const deletion = await cleanup.deleteOrphanPaths(db, ["live-main.jpg", "old-product.jpg"], base);
  assert.equal(deletion.skippedLive, 1);
  assert.equal(deletion.deleted, 1);

  const failedQuery = mockDb({ failProducts: true });
  await assert.rejects(cleanup.findOrphanFiles(failedQuery.db, base), /লাইভ প্রোডাক্টের ছবি যাচাই করা যায়নি/);
  assert.equal(failedQuery.removed.length, 0);

  const failedList = mockDb({ failList: true });
  await assert.rejects(cleanup.findOrphanFiles(failedList.db, base), /Storage-এর ছবি তালিকা পড়া যায়নি/);
  assert.equal(failedList.removed.length, 0);

  console.log("Product media cleanup contract checks passed.");
})().catch((error) => { console.error(error); process.exitCode = 1; });
