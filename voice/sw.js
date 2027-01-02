// Chỉ phục vụ /voice/. Trang tải game ở gốc tên miền không đi qua tệp này.
const PREFIX = "pvtk-voice-";
const CACHE = PREFIX + "v1";
const SCOPE = new URL(self.registration.scope);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([SCOPE.href, new URL("config.json", SCOPE).href])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Kho cache dùng chung cả tên miền, nên chỉ xoá cache của chính ứng dụng này.
      for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

async function save(key, response) {
  if (response.ok) await (await caches.open(CACHE)).put(key, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;

  if (url.pathname.startsWith(SCOPE.pathname + "assets/")) {
    // Tên tệp có mã băm nội dung nên không bao giờ cũ.
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((response) => save(request, response))));
  } else {
    // Ưu tiên bản mới, mất mạng mới dùng bản đã lưu. Bỏ query để không lưu mã đăng nhập.
    const key = url.origin + url.pathname;
    event.respondWith(fetch(request).then((response) => save(key, response), async (error) => (await caches.match(key)) ?? Promise.reject(error)));
  }
});
