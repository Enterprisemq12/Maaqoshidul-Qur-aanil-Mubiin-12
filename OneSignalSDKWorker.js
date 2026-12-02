/**
 * Service Worker OneSignal & PWA MAQOOSHIDUL QUR-AAN 12
 * Mendukung Push Notification OneSignal v16 & instalasi Standalone (Network-First)
 */

try {
  importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
} catch (e) {}

const CACHE_NAME = 'mq12-onesignal-pwa-v2026-11-30';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './logo-mq12.png',
  './apple-touch-icon.png',
  './apple-touch-icon-152x152.png',
  './apple-touch-icon-167x167.png',
  './favicon-32x32.png',
  './icon-192x192.png',
  './icon-512x512.png',
  './og-mq12.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        ASSETS_TO_CACHE.map((asset) => cache.add(asset).catch(() => {}))
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) return caches.delete(key);
          return Promise.resolve();
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url || '';
  if (url.includes('script.google.com') || url.includes('onesignal.com')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.headers.get('accept') && event.request.headers.get('accept').includes('text/html')) {
            return caches.match('./index.html');
          }
          return undefined;
        });
      })
  );
});
