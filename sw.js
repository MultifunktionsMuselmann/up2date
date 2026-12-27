// Netz zuerst und immer beim Server nachfragen, Speicher nur als Ersatz ohne Internet.
const C = 'up2date-v3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  let alt = false;
  for (const k of await caches.keys()) if (k.startsWith('up2date-') && k !== C) { alt = true; await caches.delete(k); }
  await self.clients.claim();
  // Kommt das Gerät von einer älteren Version, die offene App einmal neu laden
  if (alt) for (const w of await self.clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => {}); // nicht abwarten: das Laden braucht diesen Helfer schon aktiv
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/version.txt')) return;
  const key = u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(C);
    try {
      // no-cache: der Browser darf nichts Altes zeigen, ohne beim Server nachzufragen
      const r = await fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' });
      if (r.ok) c.put(key, r.clone());
      return r;
    } catch (err) { const h = await c.match(key); if (h) return h; throw err; }
  })());
});
