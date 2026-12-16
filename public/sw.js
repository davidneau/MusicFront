// v3 : le cache v2 pouvait contenir des réponses de l'API (dont des 401) ; il est supprimé à l'activation
const CACHE_NAME = "app-cache-v3";

const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json"
];

// INSTALL
self.addEventListener("install", (event) => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
});

// ACTIVATE
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => key !== CACHE_NAME && caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

// FETCH (FIX IMPORTANT)
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // 🚫 1. Ne JAMAIS intercepter les assets critiques
  if (
    req.destination === "script" ||
    req.destination === "style" ||
    req.destination === "worker"
  ) {
    return; // laisse le navigateur gérer
  }

  // 🚫 2. Ne pas casser les requêtes non GET
  if (req.method !== "GET") {
    return;
  }

  // 🚫 3. Ne jamais intercepter les appels à l'API (fetch / axios : destination vide)
  // ni les autres domaines (pochettes YouTube…). Une réponse de l'API mise en cache
  // ressortait telle quelle : une 401 gardée en cache revenait même après le
  // renouvellement du jeton, et l'historique ou le profil ne se mettaient plus à jour.
  if (req.destination === "" || new URL(req.url).origin !== self.location.origin) {
    return;
  }

  // ✅ 4. Navigation (SPA)
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("/index.html").then((cached) => cached || fetch(req))
    );
    return;
  }

  // ✅ 5. Fichiers du site (images, manifeste…) : seules les réponses réussies sont gardées
  event.respondWith(
    caches.match(req).then((cached) => {
      return (
        cached ||
        fetch(req).then((res) => {
          if (!res.ok) return res;
          return caches.open(CACHE_NAME).then((cache) => {
            cache.put(req, res.clone());
            return res;
          });
        })
      );
    })
  );
});