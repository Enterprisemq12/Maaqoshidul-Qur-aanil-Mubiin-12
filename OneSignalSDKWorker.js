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

const CACHE_VERSION = 'v2026.12.07.2136';
const CACHE_NAME = 'mq12-onesignal-static-' + CACHE_VERSION;
// Hanya cache aset ikon statis — DILARANG cache ./, ./index.html, atau respons API GAS agar UI & data selalu real-time
const STATIC_ICON_ASSETS = [
  './manifest.json',
  './logo-mq12.png',
  './logo-notif.png',
  './badge-notif.png',
  './apple-touch-icon.png',
  './favicon-32x32.png',
  './icon-192x192.png',
  './icon-512x512.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        STATIC_ICON_ASSETS.map((asset) => cache.add(asset).catch(() => {}))
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && (key.startsWith('mq12-onesignal-') || key.startsWith('mq12-pwa-'))) return caches.delete(key);
          return Promise.resolve();
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url || '';
  // Bypass mutlak untuk API GAS, OneSignal, navigasi HTML, dan index.html
  if (
    url.includes('script.google.com') ||
    url.includes('googleusercontent.com') ||
    url.includes('onesignal.com') ||
    event.request.mode === 'navigate' ||
    url.endsWith('/') ||
    url.includes('index.html') ||
    url.includes('version.json')
  ) {
    return;
  }
  const isStaticIcon = /\.(png|ico|svg|webp)(\?.*)?$/i.test(url);
  if (!isStaticIcon) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
