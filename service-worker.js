const CACHE_NAME = "turnado-v0.8-r1";
const APP_SHELL = [
  "./", "./index.html", "./manifest.webmanifest",
  "./icons/turnado-192.png", "./icons/turnado-512.png", "./icons/turnado-maskable-512.png", "./icons/turnado-logo.png", "./team-cards.pdf",
  "./sounds/camera-shutter.mp3", "./sounds/scan-acknowledged.mp3",
  "./sounds/tornado-play.mp3", "./sounds/finish-siren.mp3"
];
const ARUCO_SCRIPTS = [
  "https://cdn.jsdelivr.net/npm/js-aruco2@2.0.0/src/cv.js",
  "https://cdn.jsdelivr.net/npm/js-aruco2@2.0.0/src/aruco.js"
];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await Promise.all(ARUCO_SCRIPTS.map(async url => {
      try { const response = await fetch(url, { mode: "no-cors", cache: "reload" }); if (response) await cache.put(url, response); } catch (e) {}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("turnado-") && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request; const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try { const response = await fetch(request); if (request.method === "GET" && response.ok) { const cache = await caches.open(CACHE_NAME); cache.put(request, response.clone()); } return response; }
      catch (e) { return caches.match("./index.html"); }
    })()); return;
  }
  if (ARUCO_SCRIPTS.includes(request.url)) event.respondWith((async () => { const cached = await caches.match(request.url); if (cached) return cached; return fetch(request); })());
});
