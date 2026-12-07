/**
 * Service Worker OneSignal & PWA MAQOOSHIDUL QUR-AAN 12
 * Mendukung Push Notification OneSignal v16 berlogo resmi MQ12 & instalasi Standalone (Network-First)
 */

// Helper Terpusat Ikon Notifikasi Resmi MQ12 (URL Absolut untuk Android/Desktop PWA)
function getMq12NotifDefaultIcons() {
  const baseUrl = (typeof self !== 'undefined' && self.location ? self.location.href : '').replace(/[^/]*$/, '');
  return {
    icon: new URL('logo-notif.png', baseUrl).href,
    badge: new URL('badge-notif.png', baseUrl).href
  };
}

function withMq12NotifIcons(options) {
  const opts = options && typeof options === 'object' ? options : {};
  const defaultIcons = getMq12NotifDefaultIcons();
  return Object.assign({}, defaultIcons, opts, {
    icon: (opts.icon && /^https?:\/\//i.test(String(opts.icon)) && String(opts.icon).indexOf('icon-192x192.png') === -1)
      ? String(opts.icon)
      : defaultIcons.icon,
    badge: (opts.badge && /^https?:\/\//i.test(String(opts.badge)))
      ? String(opts.badge)
      : defaultIcons.badge
  });
}

(function wrapRegistrationShowNotification() {
  try {
    if (self.registration && typeof self.registration.showNotification === 'function' && !self.registration.__mq12WrappedShowNotif) {
      const origShowNotification = self.registration.showNotification.bind(self.registration);
      self.registration.showNotification = function(title, options) {
        return origShowNotification(String(title || 'MAQOOSHIDUL QUR-AAN 12'), withMq12NotifIcons(options));
      };
      self.registration.__mq12WrappedShowNotif = true;
    }
  } catch (e) {}
})();

function sendMq12Notification(title, options) {
  return self.registration.showNotification(String(title || 'MAQOOSHIDUL QUR-AAN 12'), withMq12NotifIcons(options));
}
self.sendMq12Notification = sendMq12Notification;

try {
  importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
} catch (e) {}

const CACHE_VERSION = 'v2026.12.07.1819';
const CACHE_NAME = 'mq12-onesignal-pwa-' + CACHE_VERSION;
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './logo-mq12.png',
  './logo-notif.png',
  './badge-notif.png',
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
          if (key !== CACHE_NAME && key.startsWith('mq12-onesignal-pwa-')) return caches.delete(key);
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
