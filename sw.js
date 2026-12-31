const VERSION = "WoQR4ie8kHl23tVUPbG6c";
const FILES = ["/soxna-beta/","/soxna-beta/flower.svg","/soxna-beta/icon-180.png","/soxna-beta/icon-192.png","/soxna-beta/icon-512.png","/soxna-beta/manifest.json","/soxna-beta/art/avatar.webp","/soxna-beta/art/cycle.webp","/soxna-beta/art/flowers.webp","/soxna-beta/art/fruit.webp","/soxna-beta/art/moon.webp","/soxna-beta/art/yoga.webp","/soxna-beta/routines/pause.mp4","/soxna-beta/routines/respirer.mp4","/soxna-beta/routines/vagues.mp3","/soxna-beta/_next/static/WoQR4ie8kHl23tVUPbG6c/_buildManifest.js","/soxna-beta/_next/static/WoQR4ie8kHl23tVUPbG6c/_ssgManifest.js","/soxna-beta/_next/static/chunks/558-dad17a1d3189fafb.js","/soxna-beta/_next/static/chunks/87c73c54-7de17313bb228ca3.js","/soxna-beta/_next/static/chunks/968-4a49b0d42a6d889e.js","/soxna-beta/_next/static/chunks/ca883fb8-36aa95cd7b914ba6.js","/soxna-beta/_next/static/chunks/framework-86d3b250d278cea9.js","/soxna-beta/_next/static/chunks/main-3b6e4cecb84ae455.js","/soxna-beta/_next/static/chunks/main-app-db8edb1db79477b7.js","/soxna-beta/_next/static/chunks/polyfills-42372ed130431b0a.js","/soxna-beta/_next/static/chunks/webpack-fbd7e5aba29317e9.js","/soxna-beta/_next/static/css/02e0d70767e74a4a.css","/soxna-beta/_next/static/css/13a411a32d54e8a5.css","/soxna-beta/_next/static/media/bfe8c811ed1df969-s.p.woff2","/soxna-beta/_next/static/media/f60a385cfb8352d7-s.p.woff2","/soxna-beta/_next/static/chunks/app/layout-cf88f02b0ccce8d0.js","/soxna-beta/_next/static/chunks/app/page-ecd6bc67d2389939.js","/soxna-beta/_next/static/chunks/app/_global-error/page-327b769f8d5a8082.js","/soxna-beta/_next/static/chunks/app/_not-found/page-efec1673cd357bbc.js","/soxna-beta/_next/static/chunks/next/dist/client/components/builtin/app-error-327b769f8d5a8082.js","/soxna-beta/_next/static/chunks/next/dist/client/components/builtin/forbidden-327b769f8d5a8082.js","/soxna-beta/_next/static/chunks/next/dist/client/components/builtin/global-error-ec9754c4833a3c69.js","/soxna-beta/_next/static/chunks/next/dist/client/components/builtin/not-found-327b769f8d5a8082.js","/soxna-beta/_next/static/chunks/next/dist/client/components/builtin/unauthorized-327b769f8d5a8082.js"];
// VERSION and FILES are injected by scripts/offline.mjs at build time.
const root = FILES[0];
const prefix = root === "/" ? "soxna-" : "soxna-beta-";
const cacheName = prefix + VERSION;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          FILES.map((file) => new Request(file, { cache: "reload" })),
        ),
      )
      // Make the new shell available on reload without interrupting an open form.
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const old of await caches.keys()) {
        if (
          (old.startsWith(prefix) ||
            (root === "/" && old.startsWith("lunea-"))) &&
          old !== cacheName
        )
          await caches.delete(old);
      }
      await self.clients.claim();
    })(),
  );
});
async function cachedResponse(cache, path, request) {
  const cached = await cache.match(path, { ignoreVary: true });
  if (!cached) return fetch(request);
  const range = request.headers.get("Range");
  if (
    !range ||
    !/^(audio|video)\//.test(cached.headers.get("Content-Type") || "")
  )
    return cached;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return cached;
  const blob = await cached.blob();
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, blob.size - Number(match[2]));
  const end =
    match[1] && match[2]
      ? Math.min(blob.size - 1, Number(match[2]))
      : blob.size - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + blob.size },
    });
  return new Response(blob.slice(start, end + 1, blob.type), {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      "Content-Range": "bytes " + start + "-" + end + "/" + blob.size,
    },
  });
}
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname;
  // Only serve the fixed application shell. Never cache API calls or arbitrary requests.
  if (!FILES.includes(path) || (path === root && request.mode !== "navigate"))
    return;
  event.respondWith(
    caches
      .open(cacheName)
      .then((cache) => cachedResponse(cache, path, request)),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then(async (tabs) => {
      const tab = tabs.find((t) => new URL(t.url).pathname.startsWith(root));
      if (!tab) return self.clients.openWindow(root + "#rappels");
      await tab.focus();
      tab.postMessage("soxna-reminders");
    }),
  );
});

self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("Soxna", {
      body: "Un rappel vous attend dans votre application.",
      icon: root + "icon-192.png",
      tag: "soxna-" + Math.floor(Date.now() / 60000),
      data: { reminders: true },
    }),
  );
});
