// Service worker de Chat con IA.
// Cada vez que haya una versión nueva de la app, cambia VERSION (y el mismo número en index.html y version.json).
const VERSION = "1.0.0";
const CACHE = "chatia-" + VERSION;
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", e => {
  // "reload" evita copias viejas del caché HTTP del navegador
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))));
  // No se llama a skipWaiting aquí: la versión nueva espera hasta que pulses "Actualizar"
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("chatia-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  // Las llamadas a las APIs de IA (otros dominios) y version.json van siempre directo a la red
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith("/version.json")) return;
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: req.mode === "navigate" });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (err) {
      if (req.mode === "navigate") { const i = await caches.match("index.html"); if (i) return i; }
      throw err;
    }
  })());
});
