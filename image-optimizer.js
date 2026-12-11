(() => {
  "use strict";

  const MAX_DIMENSION = 1200;
  const ALREADY_SMALL_BYTES = 64 * 1024;
  const WEBP_QUALITIES = [0.84, 0.78, 0.72, 0.66];
  const JPEG_QUALITIES = [0.82, 0.76, 0.70, 0.64];
  const TARGET_RATIO = 0.75;

  function extensionFor(type) {
    if (type === "image/webp") return "webp";
    if (type === "image/jpeg") return "jpg";
    if (type === "image/png") return "png";
    throw new Error("Unsupported optimized image format: " + type);
  }

  async function decodeImage(file) {
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
        if (bitmap.width > 0 && bitmap.height > 0) {
          return {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            cleanup() { bitmap.close?.(); }
          };
        }
        bitmap.close?.();
      } catch (_) {
        // Older browsers may not support the ImageBitmap options. Use Image below.
      }
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const image = await new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error("ছবিটি পড়া যাচ্ছে না। অন্য ছবি নির্বাচন করুন।"));
        element.src = objectUrl;
      });
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      if (!width || !height) throw new Error("ছবির Dimension পড়া যাচ্ছে না।");
      return { source: image, width, height, cleanup() {} };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  function canvasToBlob(canvas, type, quality) {
    if (typeof canvas.toBlob === "function") {
      return new Promise((resolve, reject) => {
        try {
          canvas.toBlob(blob => resolve(blob || null), type, quality);
        } catch (error) {
          reject(error);
        }
      });
    }

    if (typeof canvas.toDataURL !== "function" || typeof atob !== "function") {
      return Promise.resolve(null);
    }

    try {
      const dataUrl = canvas.toDataURL(type, quality);
      const comma = dataUrl.indexOf(",");
      if (comma < 0) return Promise.resolve(null);
      const actualType = dataUrl.slice(5, dataUrl.indexOf(";"));
      const binary = atob(dataUrl.slice(comma + 1));
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
      return Promise.resolve(new Blob([bytes], { type: actualType }));
    } catch (_) {
      return Promise.resolve(null);
    }
  }

  async function encodeCandidates(canvas, file, preserveTransparency) {
    const formats = preserveTransparency
      ? [
          { type: "image/webp", qualities: WEBP_QUALITIES },
          { type: "image/png", qualities: [undefined] }
        ]
      : [
          { type: "image/webp", qualities: WEBP_QUALITIES },
          { type: "image/jpeg", qualities: JPEG_QUALITIES }
        ];

    let best = null;
    for (const format of formats) {
      for (const quality of format.qualities) {
        let blob = null;
        try {
          blob = await canvasToBlob(canvas, format.type, quality);
        } catch (_) {
          // Try the next quality or encoder instead of falling back to the original file.
          continue;
        }

        // Some browsers silently return PNG when WebP is unsupported.
        // Never label that PNG data as WebP or upload it under a false extension.
        if (!blob || blob.type !== format.type || !blob.size) continue;

        if (!best || blob.size < best.blob.size) {
          best = { blob, type: format.type, quality: quality ?? null };
        }
        if (best.blob.size <= file.size * TARGET_RATIO) return best;
      }
    }
    return best;
  }

  async function optimize(file, options = {}) {
    if (!file || typeof file.size !== "number" || typeof file.type !== "string") {
      throw new Error("একটি বৈধ Image File নির্বাচন করুন।");
    }
    if (!file.type.startsWith("image/")) {
      throw new Error("শুধু Image File আপলোড করা যাবে।");
    }
    if (!file.size) throw new Error("ছবির ফাইলটি খালি। অন্য ছবি নির্বাচন করুন।");

    const preserveTransparency = options.preserveTransparency === true;
    const maxDimension = Number.isFinite(options.maxDimension) && options.maxDimension > 0
      ? Math.min(2400, Math.round(options.maxDimension))
      : MAX_DIMENSION;

    const decoded = await decodeImage(file);
    try {
      const scale = Math.min(1, maxDimension / Math.max(decoded.width, decoded.height));
      const width = Math.max(1, Math.round(decoded.width * scale));
      const height = Math.max(1, Math.round(decoded.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { alpha: preserveTransparency });
      if (!context) throw new Error("ছবি প্রসেস করার সুবিধা পাওয়া যাচ্ছে না।");

      if (!preserveTransparency) {
        context.fillStyle = "#fff";
        context.fillRect(0, 0, width, height);
      } else {
        context.clearRect(0, 0, width, height);
      }
      context.drawImage(decoded.source, 0, 0, width, height);

      const best = await encodeCandidates(canvas, file, preserveTransparency);
      if (!best) {
        throw new Error("ছবি কমপ্রেস করা যায়নি। আপলোড বন্ধ করা হয়েছে; Original বড় ফাইল আপলোড করা হয়নি।");
      }

      // A tiny source image may already be more efficient than any re-encoding.
      // Keep it only when it is already small and no resize was necessary.
      if (best.blob.size >= file.size) {
        if (file.size <= ALREADY_SMALL_BYTES && scale === 1) {
          const unchanged = new File([file], file.name || "image", {
            type: file.type,
            lastModified: file.lastModified || Date.now()
          });
          return {
            file: unchanged,
            originalSize: file.size,
            optimizedSize: unchanged.size,
            width,
            height,
            format: file.type,
            compressed: false
          };
        }
        throw new Error("ছবির সাইজ কমানো যায়নি। নিরাপত্তার জন্য বড় Original ফাইল আপলোড করা হয়নি।");
      }

      const extension = extensionFor(best.type);
      const originalName = String(file.name || "product-image");
      const baseName = originalName.replace(/\.[^.]*$/, "").replace(/[\\/:*?"<>|]+/g, "-") || "product-image";
      const output = new File([best.blob], baseName + "." + extension, {
        type: best.type,
        lastModified: Date.now()
      });

      return {
        file: output,
        originalSize: file.size,
        optimizedSize: output.size,
        width,
        height,
        format: best.type,
        quality: best.quality,
        compressed: true
      };
    } finally {
      decoded.cleanup();
    }
  }

  window.PMImageOptimizer = Object.freeze({
    optimize,
    maxDimension: MAX_DIMENSION
  });
})();