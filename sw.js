/* ADXmoney PWA — shell offline (login + app) */
// Os caminhos derivam do scope: raiz na Vercel e subpath em hosts estáticos.
const SCOPE = self.registration.scope;
const BASE = new URL(SCOPE).pathname.endsWith("/")
  ? new URL(SCOPE).pathname
  : `${new URL(SCOPE).pathname}/`;
const urlFor = (path) => `${BASE}${path.replace(/^\/+/, "")}`;
const CACHE = "adx-v3-offline-2026-12-18-github";
const PRECACHE = [
  urlFor(""),
  urlFor("index.html"),
  urlFor("offline.html"),
  urlFor("manifest.webmanifest"),
  urlFor("logo.png"),
  urlFor("favicon.ico"),
  urlFor("icon-192.png"),
  urlFor("home-mascot.png")
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(async (cache) => {
        // index.html é o fallback SPA; um recurso em falta não deve impedir a instalação.
        try {
          await cache.addAll(PRECACHE);
        } catch (_) {
          /* precache parcial ok */
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Nunca interceptar API / Auth Supabase
  if (
    url.hostname.includes("supabase.co") ||
    url.pathname.startsWith("/functions") ||
    url.pathname.includes("/auth/v1")
  ) {
    return;
  }

  // Navegação SPA: network first → fallback index.html (permite /login offline)
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Nunca guardar erros (404/500) como shell da app.
          if (res && res.ok && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE).then((c) => {
              c.put(urlFor("index.html"), copy);
              c.put(req, res.clone()).catch(() => {});
            });
          }
          return res;
        })
        .catch(async () => {
          const cached =
            (await caches.match(req)) ||
            (await caches.match(urlFor("index.html"))) ||
            (await caches.match(urlFor("")));
          if (cached) return cached;
          const offline = await caches.match(urlFor("offline.html"));
          if (offline) return offline;
          return new Response(
            "<!DOCTYPE html><html lang=pt><head><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\"><title>ADXmoney</title></head><body style=\"font-family:system-ui;background:#f8fafc;color:#202124;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0\"><div style=\"text-align:center;padding:24px\"><h1 style=\"font-size:18px;margin:0 0 8px\">ADXmoney</h1><p style=\"font-size:13px;color:#64748b\">Sem internet. Abra novamente quando tiver dados para carregar o app.</p></div></body></html>",
            { headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        })
    );
    return;
  }

  // Ficheiros com hash (/assets/*) são imutáveis: cache first.
  if (url.pathname.startsWith(urlFor("assets/"))) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((res) => {
            if (!res || res.status !== 200 || res.type === "opaque") return res;
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          })
          .catch(() => cached);
      })
    );
    return;
  }

  // Restante (logo, ícones, manifest...): network first → cache só como fallback offline.
  // Assim uma imagem atualizada aparece logo, e continua a funcionar sem rede.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type !== "opaque") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
