/// <reference lib="webworker" />
/// <reference types="vite-plugin-pwa/client" />

import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst } from 'workbox-strategies'

declare const self: ServiceWorkerGlobalScope

// Web-preview-only offline shell caching. No push messaging: Lunara has no
// push server and native reminders remain the real delivery path (see
// docs/LOCAL_CAPABILITY_BOUNDARY.md). This worker must never intercept
// cross-origin requests (BYOK Anthropic/OpenAI calls) so those always hit
// the network directly and are never cached.
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

registerRoute(({ url }) => url.origin === self.location.origin, new NetworkFirst())

self.skipWaiting()
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})
