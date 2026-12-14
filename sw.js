// Service worker: keeps the app working with no internet.
// Bump VERSION whenever any app file changes, so phones pick up the update.
const VERSION = "wb-1.3.0";
// A preview copy (any address containing "preview") lives on the same github.io site as the live app.
// Each copy only ever deletes its own caches, so updating one never breaks the other offline.
const SCOPE = self.registration.scope;
const PREVIEW = SCOPE.includes("preview");
const CACHE = VERSION + "@" + SCOPE;
const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && (k.endsWith("@" + SCOPE) || (!PREVIEW && !k.includes("@")))).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

// Offline first: answer from the cache, fall back to the network.
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.open(CACHE).then(c => c.match(event.request, { ignoreSearch: true })).then(hit => hit || fetch(event.request))
  );
});
