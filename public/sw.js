// Apex PWA — Service Worker mínimo (V1)
// Não cacheia nada. Existe apenas pra Chrome qualificar o app como "installable".
// Specs futuras (PWA Offline) substituem este com Workbox.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Passthrough fetch — Chrome aceita SW sem fetch handler em versões 93+,
// mas alguns auditores Lighthouse ainda exigem. Adicionamos no-op pra robustez.
self.addEventListener('fetch', () => {
  // Não chama event.respondWith — deixa browser usar fluxo normal.
});

// ─── Web Push handlers (Plano 5D-3) ──────────────────────────────────────────

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch (_e) {
    data = { title: 'Apexy', body: event.data ? event.data.text() : '' }
  }

  const title = data.title || 'Apexy'
  const options = {
    body: data.body || '',
    icon: data.icon || '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: data.tag,
    data: { click_action: data.click_action || '/hoje' },
    requireInteraction: false,
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.click_action) || '/hoje'

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(url) && 'focus' in client) {
          return client.focus()
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(url)
      }
    }),
  )
})
