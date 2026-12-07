// Game of STEEZ offline cache. When you publish a new version, change VERSION so phones fetch the new files.
const VERSION = "steez-20261207-1137";
const CORE = ["./", "index.html", "manifest.webmanifest", "music.mp3", "music2.mp3", "music3.mp3",
  "bg-play.jpg", "bg-pun.jpg", "bg-tasks.jpg", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon-32.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  // fonts: cache first
  if (url.host.includes("fonts.googleapis.com") || url.host.includes("fonts.gstatic.com")) {
    e.respondWith(caches.open(VERSION).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { c.put(req, r.clone()); return r; }))));
    return; }
  if (url.origin !== location.origin) return;
  // trick videos: stream from the network, never cached (too big, and range requests)
  if (url.pathname.includes("/videos/")) return;
  // music: cache first (range requests fall back to network)
  if (url.pathname.endsWith(".mp3")) { e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req))); return; }
  // the game itself: network first so updates arrive, cache when offline
  e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; }).catch(() => caches.match(req).then(hit => hit || caches.match("index.html"))));
});
