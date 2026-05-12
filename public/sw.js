
/**
 * Minimal Service Worker for PWA Installability
 */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass-through fetch handler satisfies Chrome's PWA criteria
  event.respondWith(fetch(event.request));
});
