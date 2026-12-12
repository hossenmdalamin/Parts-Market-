const CACHE_NAME = "parts-market-pwa-compact-mobile-demo2-v1";
const APP_SHELL = [
  "./index.html",
  "./track.html",
  "./styles.css?v=compact-mobile-demo2-v1",
  "./manifest.json",
  "./icon.svg",
  "./i18n.js?v=bilingual-stable-v3",
  "./language.css?v=strict-bilingual-v2",
  "./image-optimizer.js?v=image-opt-v1",
  "./product-media-cleanup.js?v=media-cleanup-v1"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("parts-market-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // API responses may contain dynamic or order-related data; never cache them
  // in the offline app shell.
  if (url.pathname.startsWith("/api/")) return;

  // HTML pages: prefer the live version, fall back to the saved page offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match("./index.html");
        })
    );
    return;
  }

  // Static same-origin assets: return a cached copy immediately and refresh
  // it in the background. This speeds up repeat visits while keeping versioned
  // asset URLs and the network-first HTML strategy available for deployments.
  const refresh = fetch(request).then((response) => {
    if (response && response.ok) {
      const copy = response.clone();
      return caches.open(CACHE_NAME)
        .then((cache) => cache.put(request, copy))
        .then(() => response);
    }
    return response;
  });
  // Extend the service-worker event synchronously; waitUntil must not be
  // registered later from inside an asynchronous callback.
  event.waitUntil(refresh.then(() => undefined).catch(() => {}));
  event.respondWith(
    caches.match(request)
      .then((cached) => cached || refresh)
      .catch(() => refresh.catch(() => caches.match(request)))
  );
});
