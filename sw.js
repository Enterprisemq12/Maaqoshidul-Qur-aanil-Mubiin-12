/**
 * Service Worker MAQOOSHIDUL QUR-AAN 12 (PWA)
 * Mendukung instalasi native web app (Standalone) & caching offline (Network-First)
 */

// Import OneSignal jika tersedia di hosting
try {
  importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
} catch (e) {}

const CACHE_VERSION = 'v2026.12.05.1634';
const CACHE_NAME = 'mq12-' + CACHE_VERSION;
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './version.json',
  './logo-mq12.png',
  './apple-touch-icon.png',
  './apple-touch-icon-152x152.png',
  './apple-touch-icon-167x167.png',
  './favicon-32x32.png',
  './icon-192x192.png',
  './icon-512x512.png',
  './og-mq12.png'
];

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        ASSETS_TO_CACHE.map((asset) =>
          cache.add(asset).catch((err) => {
            console.warn('[SW Install Cache Warning]', asset, err);
          })
        )
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key.startsWith('mq12-')) return caches.delete(key);
          return Promise.resolve();
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Hanya intercept request GET
  if (event.request.method !== 'GET') return;

  // Lewatkan panggilan API sensitif & pihak ketiga secara live (DILARANG cache respon API/token!)
  const url = event.request.url || '';
  if (
    url.includes('script.google.com') ||
    url.includes('script.googleusercontent.com') ||
    url.includes('googleapis.com') ||
    url.includes('onesignal.com') ||
    url.includes('/api/') ||
    url.includes('token=') ||
    (event.request.headers && event.request.headers.has('Authorization'))
  ) {
    return;
  }

  // Untuk version.json & sw.js: selalu fetch no-store langsung dari jaringan agar deteksi rilis OTA instan
  if (url.includes('version.json') || url.includes('sw.js')) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request))
    );
    return;
  }

  // Network-First agar pembaruan index.html, manifest.json, dan ikon selalu langsung aktif
  const isNavOrHtml = event.request.mode === 'navigate' || url.endsWith('/index.html') || url.endsWith('/');
  event.respondWith(
    fetch(event.request, isNavOrHtml ? { cache: 'no-store' } : undefined)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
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
