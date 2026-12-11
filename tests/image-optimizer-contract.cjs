const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { Blob, File } = require("node:buffer");

const source = fs.readFileSync("image-optimizer.js", "utf8");
const admin = fs.readFileSync("admin.js", "utf8");
const app = fs.readFileSync("app.js", "utf8");
const indexHtml = fs.readFileSync("index.html", "utf8");
const adminHtml = fs.readFileSync("admin.html", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");

function createOptimizer({ width = 2400, height = 1200, encode, bitmapError = false } = {}) {
  const calls = { encodes: [], draw: [], contextOptions: null, fills: 0, clears: 0, bitmapClosed: 0 };
  const canvas = {
    width: 0,
    height: 0,
    getContext(type, options) {
      calls.contextOptions = options;
      return {
        fillStyle: "",
        fillRect() { calls.fills++; },
        clearRect() { calls.clears++; },
        drawImage(...args) { calls.draw.push(args); }
      };
    },
    toBlob(callback, type, quality) {
      calls.encodes.push({ type, quality });
      callback(encode(type, quality));
    }
  };

  const window = {};
  const context = {
    window,
    document: { createElement(tag) { assert.equal(tag, "canvas"); return canvas; } },
    createImageBitmap: async (_file, options) => {
      if (bitmapError) throw new Error("ImageBitmap unavailable");
      calls.orientation = options?.imageOrientation;
      return { width, height, close() { calls.bitmapClosed++; } };
    },
    URL: {
      createObjectURL() { return "blob:test-image"; },
      revokeObjectURL() {}
    },
    File,
    Blob,
    Uint8Array,
    atob,
    console
  };

  vm.runInNewContext(source, context, { filename: "image-optimizer.js" });
  return { optimizer: window.PMImageOptimizer, calls, canvas };
}

function blobOf(size, type) {
  return new Blob([Buffer.alloc(size)], { type });
}

async function main() {
  // The shared module must be loaded before both upload entry points.
  assert.ok(indexHtml.indexOf("image-optimizer.js") < indexHtml.indexOf("app.js"), "Storefront must load optimizer before app.js");
  assert.ok(adminHtml.indexOf("image-optimizer.js") < adminHtml.indexOf("admin.js"), "Admin must load optimizer before admin.js");
  assert.match(sw, /image-optimizer\.js\?v=image-opt-v1/, "PWA app shell must include the optimizer");

  // Both product upload implementations use the shared optimizer.
  assert.match(admin, /window\.PMImageOptimizer/);
  assert.match(app, /window\.PMImageOptimizer/);
  assert.match(admin, /prepareProductImage\(file,\{preserveTransparency:true\}\)/, "Store logo must use the optimizer with transparency preserved");
  assert.doesNotMatch(admin, /return\{blob:file,ext:/, "Admin must never silently pass through an uncompressed large image");
  assert.doesNotMatch(admin, /upload\(path,file,\{upsert:true,contentType:file\.type\}\)/, "Store logo must not upload the original file directly");

  const largeJpeg = new File([Buffer.alloc(1_000_000)], "sport-bike.jpg", {
    type: "image/jpeg",
    lastModified: 123
  });

  // Large source photos are resized and re-encoded as real WebP files.
  {
    const env = createOptimizer({
      width: 2400,
      height: 1200,
      encode(type, quality) {
        if (type === "image/webp") return blobOf(320_000, "image/webp");
        if (type === "image/jpeg") return blobOf(450_000, "image/jpeg");
        return null;
      }
    });
    const result = await env.optimizer.optimize(largeJpeg);
    assert.equal(result.file.type, "image/webp");
    assert.match(result.file.name, /\.webp$/);
    assert.equal(result.width, 1200);
    assert.equal(result.height, 600);
    assert.equal(result.originalSize, 1_000_000);
    assert.equal(result.optimizedSize, 320_000);
    assert.equal(result.compressed, true);
    assert.equal(env.canvas.width, 1200);
    assert.equal(env.canvas.height, 600);
    assert.equal(env.calls.orientation, "from-image");
    assert.equal(env.calls.bitmapClosed, 1);
    assert.equal(env.calls.encodes[0].quality, 0.84);
    assert.ok(result.optimizedSize < result.originalSize);
  }

  // A browser that returns PNG when asked for WebP must not be mislabeled;
  // the helper must detect that and fall back to a correctly typed JPEG.
  {
    const env = createOptimizer({
      encode(type) {
        if (type === "image/webp") return blobOf(700_000, "image/png");
        if (type === "image/jpeg") return blobOf(240_000, "image/jpeg");
        return null;
      }
    });
    const result = await env.optimizer.optimize(largeJpeg);
    assert.equal(result.file.type, "image/jpeg");
    assert.match(result.file.name, /\.jpg$/);
    assert.ok(env.calls.encodes.some(x => x.type === "image/jpeg"));
  }

  // If a browser encoder throws for WebP, the JPEG fallback is still attempted.
  {
    const env = createOptimizer({
      encode(type) {
        if (type === "image/webp") throw new Error("WebP encoder failed");
        if (type === "image/jpeg") return blobOf(230_000, "image/jpeg");
        return null;
      }
    });
    const result = await env.optimizer.optimize(largeJpeg);
    assert.equal(result.file.type, "image/jpeg");
    assert.ok(env.calls.encodes.some(x => x.type === "image/jpeg"));
  }

  // Store logos keep their alpha channel and use a transparent canvas.
  {
    const logo = new File([Buffer.alloc(700_000)], "brand.png", { type: "image/png" });
    const env = createOptimizer({
      width: 1800,
      height: 900,
      encode(type) {
        if (type === "image/webp") return blobOf(80_000, "image/webp");
        return null;
      }
    });
    const result = await env.optimizer.optimize(logo, { preserveTransparency: true });
    assert.equal(result.file.type, "image/webp");
    assert.equal(env.calls.contextOptions.alpha, true);
    assert.equal(env.calls.fills, 0, "Transparent logos must not be painted over white");
    assert.ok(env.calls.clears > 0);
  }

  // An already-small image may be retained when re-encoding would enlarge it.
  {
    const small = new File([Buffer.alloc(20_000)], "small.png", { type: "image/png" });
    const env = createOptimizer({
      width: 500,
      height: 500,
      encode() { return blobOf(30_000, "image/webp"); }
    });
    const result = await env.optimizer.optimize(small);
    assert.equal(result.compressed, false);
    assert.equal(result.file.size, small.size);
    assert.equal(result.file.name, small.name);
  }

  // If canvas encoding fails, large originals must never be silently uploaded.
  {
    const env = createOptimizer({ encode() { return null; } });
    await assert.rejects(
      () => env.optimizer.optimize(largeJpeg),
      /Original বড় ফাইল আপলোড করা হয়নি/
    );
  }

  // If the resulting image is larger than the original, a large file is rejected.
  {
    const env = createOptimizer({
      encode(type) {
        return type === "image/webp" ? blobOf(1_200_000, "image/webp") : null;
      }
    });
    await assert.rejects(
      () => env.optimizer.optimize(largeJpeg),
      /নিরাপত্তার জন্য বড় Original ফাইল আপলোড করা হয়নি/
    );
  }

  console.log("Shared image optimizer contract checks passed.");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});