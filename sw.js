// Služba pro práci bez signálu: program, ikony a mapa se uloží do telefonu.
// Při dostupném připojení se vždy načte nejnovější verze, bez připojení se použije uložená.
const CACHE = "inventura-v3";
const PAGE = new URL(self.location).searchParams.get("p") || "./";
const FILES = ["./", PAGE, "manifest.webmanifest", "icon-192.png", "icon-512.png", "lokace.png", "napoveda.html"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(FILES.map(u => c.add(new Request(u, {cache: "reload"})).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const fromCache = () => c.match(r, {ignoreSearch: true}).then(x => x || (r.mode === "navigate" ? c.match(PAGE) : undefined));
    try {
      const net = await Promise.race([
        fetch(r, {cache: "no-cache"}),
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000))
      ]);
      if (net && net.ok) c.put(r, net.clone());
      return net;
    } catch (err) {
      const hit = await fromCache();
      if (hit) return hit;
      return Response.error();
    }
  })());
});
