// Sensei Sheet Maker service worker: always try the internet first, so new versions show up at once.
// The saved copy is used only when there is no internet.
const CACHE = "sensei-v2";
// Fonts and the PDF library come from these sites; they are saved too, so PDF works offline
const LIBS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"];

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || !r.url.startsWith("http")) return;
  const origin = new URL(r.url).origin;
  const same = origin === self.location.origin;
  const lib = LIBS.includes(origin);
  e.respondWith(
    (same ? fetch(r, { cache: "no-cache" }) : fetch(r))
      .then(res => {
        // "opaque" = a file from another site; it can be saved even though it cannot be inspected
        if ((res.ok && (same || lib)) || (lib && res.type === "opaque")) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy)));
        }
        return res;
      })
      .catch(() => caches.match(r).then(m => m || (r.mode === "navigate" ? caches.match("index.html") : Response.error())))
  );
});
