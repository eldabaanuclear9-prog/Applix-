const CACHE_NAME = "applix-pwa-v15";
const SUPABASE_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./super.html",
  "./manifest.json",
  "./manifest-super.json",
  "./icon.svg",
  "./icon-super-192.png",
  "./icon-super-512.png"
];

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("install", (event) => {
  // كل ملف لوحده: فشل ملف واحد ما يوقفش تخزين الباقي
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled([...CORE_ASSETS, SUPABASE_LIB].map((url) => cache.add(url)))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// بنخزن الردود الناجحة فقط (مش 404 أو 500)
function saveToCache(key, res) {
  if (!res.ok) return;
  const copy = res.clone();
  caches.open(CACHE_NAME).then((c) => c.put(key, copy)).catch(() => {});
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // مكتبة Supabase من الـ CDN: الشبكة أولاً ثم النسخة المخزنة، عشان التطبيق يفتح أوفلاين
  if (url.href === SUPABASE_LIB) {
    event.respondWith(
      fetch(SUPABASE_LIB, { mode: "cors" })
        .then((res) => {
          saveToCache(SUPABASE_LIB, res);
          return res;
        })
        .catch(() => caches.match(SUPABASE_LIB).then((r) => r || Response.error()))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigations so updates appear immediately and super.html never falls back to index.html
  if (req.mode === "navigate" || url.pathname.endsWith(".html")) {
    const fallbackPage = url.pathname.toLowerCase().endsWith("/super.html") ? "./super.html" : "./index.html";
    event.respondWith(
      fetch(req)
        .then((res) => {
          saveToCache(req, res);
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(fallbackPage)).then((r) => r || Response.error()))
    );
    return;
  }

  // Stale-while-revalidate for static assets & manifests
  event.respondWith(
    caches.match(req).then((cached) => {
      const netFetch = fetch(req)
        .then((res) => {
          saveToCache(req, res);
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || netFetch;
    })
  );
});
