// Cache only named public shell files. Never cache records, unknown paths, or other origins.
const PREFIX = "rps-app-shell-";
const CACHE = PREFIX + "20270101-history-bound-10";
const PATHS = ["./", "index.html", "privacy.html", "terms.html", "legal.css", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "install.js", "styles/rock-paper.css", "script/rock-paper.js", "script/engine.mjs", "favicon.svg", "images/rock.png", "images/paper.png", "images/scissors.png"];
const URLS = PATHS.map(path => new URL(path, self.registration.scope).href);
const ALLOWED = new Set(URLS);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS.map(url => new Request(url, {cache:'reload', credentials:'same-origin'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !ALLOWED.has(request.url)) return;
  event.respondWith((async () => {
    // Prefer the current deployment when online. Existing installed apps
    // receive normal web updates even if the worker itself has not changed.
    try {
      const response = await fetch(request);
      if (response.ok && !response.redirected && response.type === 'basic') {
        // Quota or storage denial must not prevent using the live version.
        try { await (await caches.open(CACHE)).put(request, response.clone()); } catch {}
      }
      return response;
    } catch (error) {
      const saved = await (await caches.open(CACHE)).match(request);
      if (saved) return saved;
      throw error;
    }
  })());
});
