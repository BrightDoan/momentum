// Service worker: cache app để chạy offline. Đổi VERSION mỗi lần cập nhật code.
const VERSION = 'momentum-v3.1.0';
const ASSETS = [
  './', './index.html', './css/style.css', './manifest.webmanifest',
  './js/app.js', './js/store.js', './js/i18n.js', './js/analytics.js', './js/quotes.js', './js/sample.js', './js/photos.js', './js/roadmaps.js', './js/onboarding.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache-first cho toàn bộ bundle cùng phiên bản (mở siêu nhanh cả khi mạng yếu),
// bản mới sẽ cài đặt đồng bộ qua VERSION và bật banner "Đã có bản mới · Tải lại".
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return cached;
    }
  }));
});
