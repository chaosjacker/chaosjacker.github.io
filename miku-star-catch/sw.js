// 星光接拍缓存：HTML 网络优先（新版及时），图片缓存优先（二次打开秒开），视频不拦截（Range 请求交给浏览器）
var CACHE = "starlight-v1";
self.addEventListener("install", function (e) { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (/\.mp4$/.test(url.pathname)) return; // 视频走浏览器原生缓存/Range
  if (/\.(webp|png|jpg)$/.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then(function (hit) {
      var net = fetch(e.request).then(function (res) {
        if (res.ok) { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(e.request, c); }); }
        return res;
      }).catch(function () { return hit; });
      return hit || net; // 缓存优先，后台更新
    }));
    return;
  }
  // HTML 等：网络优先，失败用缓存（离线/慢网也能开）
  e.respondWith(fetch(e.request).then(function (res) {
    if (res.ok) { var c = res.clone(); caches.open(CACHE).then(function (ca) { ca.put(e.request, c); }); }
    return res;
  }).catch(function () { return caches.match(e.request); }));
});
