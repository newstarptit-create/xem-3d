/* Bộ nhớ đệm cho ứng dụng Khảo sát hiện trạng: mở một lần khi có mạng, sau đó mất sóng vẫn chạy.
   BAN được dua_len.py thay bằng mã băm nội dung mỗi lần đưa lên, để máy tự lấy bản mới.
   Chỉ giữ mã chương trình; phiếu, ảnh nằm trong bộ nhớ của trang (localStorage, IndexedDB), không qua đây.
   Bản nháp do AI lập — kỹ sư/KTS có chứng chỉ hành nghề kiểm tra và ký trước khi sử dụng. */
const BAN = 'khao-sat-cd43d1e0cd';
const GOC = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(BAN).then(c => c.addAll(GOC)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ds => Promise.all(ds.filter(k => k.startsWith('khao-sat-') && k !== BAN).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* Trang chính: thử mạng tối đa 3 giây (để nhận bản mới), quá thì dùng bản đã lưu. Tệp khác: lấy bản đã lưu trước. */
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    e.respondWith(new Promise(ok => {
      let xong = false;
      const dung = res => { if (!xong) { xong = true; ok(res); } };
      const cu = () => caches.match('./index.html', {ignoreSearch: true}).then(c => c || caches.match('./'));
      setTimeout(() => cu().then(c => c && dung(c)), 3000);
      fetch(r).then(res => {
        if (res.ok) { const b = res.clone(); caches.open(BAN).then(c => c.put('./index.html', b)); }
        dung(res);
      }).catch(() => cu().then(c => dung(c || Response.error())));
    }));
    return;
  }
  e.respondWith(caches.match(r).then(c => c || fetch(r).then(res => {
    const u = new URL(r.url);
    if (res.ok && (u.origin === location.origin || u.hostname.endsWith('jsdelivr.net') || u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com'))) {
      const b = res.clone(); caches.open(BAN).then(c => c.put(r, b));
    }
    return res;
  })));
});
