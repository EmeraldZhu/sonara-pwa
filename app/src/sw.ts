/// <reference lib="webworker" />
/// <reference types="vite-plugin-pwa/client" />

import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst } from 'workbox-strategies'

declare const self: ServiceWorkerGlobalScope

// Web-preview-only offline shell caching, plus the reminders push handler
// below. This worker must never intercept cross-origin requests (BYOK
// Anthropic/OpenAI calls) so those always hit the network directly and are
// never cached — the push/notificationclick listeners are separate event
// types and don't touch that routing.
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

registerRoute(({ url }) => url.origin === self.location.origin, new NetworkFirst())

self.skipWaiting()
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Reminder push payloads are intentionally generic (see
// workers/reminders/src/templates.js) — the server never knows what a
// reminder is about, only that one is due.
self.addEventListener('push', (event) => {
  let payload: { title?: string; body?: string } = {}
  try {
    payload = event.data?.json() ?? {}
  } catch {
    payload = {}
  }
  event.waitUntil(
    self.registration.showNotification(payload.title ?? 'Lunara', {
      body: payload.body ?? 'You have a reminder waiting in Lunara. Open the app to see it.',
      data: { route: 'today' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const existing = clientsList.find((client) => 'focus' in client)
      if (existing) {
        await (existing as WindowClient).focus()
        return
      }
      await self.clients.openWindow('/')
    })(),
  )
})
