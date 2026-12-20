/* فيود — service worker: يجعل اللعبة قابلة للتثبيت من قائمة المتصفح
   (الثلاث نقاط) ويخزّن الشعار والأيقونات للعمل السريع. الصفحة نفسها
   تُجلب من الشبكة أولًا حتى تصل التحديثات دائمًا، والتخزين احتياطي
   عند انقطاع الاتصال.
   يعمل من موضعين: جذر الموقع بجانب index.html (النشر على GitHub Pages،
   نطاقه يغطي اللعبة كلها) أو داخل assets/ (معاينة Muse). */
var CACHE = "feud-v2";
var IN_ASSETS = /\/assets\/sw\.js$/.test(self.location.pathname);
var ASSETS = IN_ASSETS ? "./" : "assets/";
var INDEX = IN_ASSETS ? "../index.html" : "./index.html";
var PRECACHE = [
  ASSETS + "logo.png",
  ASSETS + "icon-192.png",
  ASSETS + "icon-512.png",
  ASSETS + "icon-maskable-512.png",
  ASSETS + "apple-touch-icon.png",
  ASSETS + "manifest.webmanifest",
  INDEX
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.allSettled(
        PRECACHE.map(function (url) { return cache.add(url); })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  var isDocument = req.mode === "navigate" || req.destination === "document";
  if (isDocument) {
    /* الشبكة أولًا: أحدث نسخة من اللعبة دائمًا */
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(INDEX, copy); });
        return res;
      }).catch(function () {
        return caches.match(INDEX, { ignoreSearch: true });
      })
    );
    return;
  }

  /* الشعار والأيقونات وبقية ملفات نفس الموقع: التخزين أولًا */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
