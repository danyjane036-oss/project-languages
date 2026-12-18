// Gỡ service worker của bản viết lại tạm thời (18/12/2026): xóa bộ nhớ đệm, tự hủy đăng ký và tải lại trang.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) await caches.delete(k)
      await self.registration.unregister()
      for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url)
    })(),
  )
})
