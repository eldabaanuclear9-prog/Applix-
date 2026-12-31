const CACHE_NAME = "applix-pwa-v20";
const FONT_CACHE = "applix-fonts-v2";
const SUPABASE_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./super.html",
  "./styles.css?v=15",
  "./app.js?v=15",
  "./mascot-sprites.webp",
  "./certificate-template.png",
  "./manifest.json",
  "./manifest-super.json",
  "./icon.svg",
  "./icon-super-192.png",
  "./icon-super-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled([...CORE_ASSETS, SUPABASE_LIB].map((url) => cache.add(url)))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== FONT_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function saveToCache(cacheName, key, res) {
  if (!res || (!res.ok && res.type !== "opaque")) return;
  const copy = res.clone();
  caches.open(cacheName).then((c) => c.put(key, copy)).catch(() => {});
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.hostname.endsWith(".supabase.co")) return;

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            saveToCache(FONT_CACHE, req, res);
            return res;
          }).catch(() => cached || Response.error());
        })
      )
    );
    return;
  }

  if (url.href === SUPABASE_LIB) {
    event.respondWith(
      caches.match(SUPABASE_LIB).then((cached) => {
        const net = fetch(SUPABASE_LIB, { mode: "cors" }).then((res) => {
          saveToCache(CACHE_NAME, SUPABASE_LIB, res);
          return res;
        }).catch(() => cached || Response.error());
        return cached || net;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith(".js") || url.pathname.endsWith(".css")) {
    const fallbackPage = url.pathname.toLowerCase().endsWith("/super.html") ? "./super.html" : "./index.html";
    event.respondWith(
      fetch(req)
        .then((res) => {
          saveToCache(CACHE_NAME, req, res);
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || (req.mode === "navigate" ? caches.match(fallbackPage) : null)).then((r) => r || Response.error()))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const netFetch = fetch(req)
        .then((res) => {
          saveToCache(CACHE_NAME, req, res);
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || netFetch;
    })
  );
});
