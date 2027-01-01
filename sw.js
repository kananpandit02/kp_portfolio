/* KP ToolVerse Service Worker — Hybrid: Stale-While-Revalidate for instant CSS/JS/icon load + Network-First (3.5s timeout fallback) for HTML pages. */
'use strict';

const CACHE = 'kp-toolverse-v47';
const CORE = [
  '/tools/bengali-calendar.html',
  '/tools/greetings.html',
  '/tools/astronomy.browser.min.js',
  '/tools/panjika.js',
  '/kp-brand.js',
  '/toolverse-brand.js?v=20270101k',
  '/kp-verse.css',
  '/innovation-hub.css',
  '/presence.css',
  '/announcements.css',
  '/professional.css',
  '/tools-ui.css?v=20270102e',
  '/tools-ui.css?v=20270101q',
  '/tools/pdf-workspace.css?v=20270102k',
  '/tools/studio-catalog.css?v=20270101ap',
  '/tools/studio-icons.js?v=20270101j',
  '/tools/studio-catalog.js?v=20270102h',
  '/tools/mobile-dock.js?v=20270102k',
  '/tools/pdf-engine.js?v=20270102j',
  '/tools/pdf-studio.js?v=20270102j',
  '/tools/image-studio.css?v=20270102h',
  '/tools/image-studio.js?v=20270102h',
  '/tools/form-studio.js?v=20270101d',
  '/tools/ssc-photo-resizer.html',
  '/tools-i18n.js?v=20270102h',
  '/tools-i18n.js?v=20270101l',
  '/tools-i18n.js?v=20261230f',
  '/tools-i18n.js?v=apkshare1',
  '/daily-tools.html',
  '/manifest.json',
  '/tools-ui.css',
  '/tools-i18n.js',
  '/tools-upi.js?v=20270101n',
  '/tools/support.css?v=20270101p',
  '/tools/vendor/qrcode-1.4.4.js',
  '/tools/kp-studio.css',
  '/kp-toolverse-192.png',
  '/kp-toolverse-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(CORE).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('kp-toolverse-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function cachePut(req, res) {
  if (res && res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept API, Netlify functions, or private analytics/reports
  if (/^\/(api|\.netlify)\//i.test(url.pathname) || /analytics|messages\.json/i.test(url.pathname)) return;
  // Only manage ToolVerse hub, tools, manifest, and shared tool assets
  const isToolAsset =
    CORE.includes(url.pathname) ||
    url.pathname === '/daily-tools.html' ||
    url.pathname === '/manifest.json' ||
    url.pathname.startsWith('/tools/') ||
    /^\/tools-(ui\.css|i18n\.js|upi\.js)$/i.test(url.pathname) ||
    /^\/kp-toolverse-(192|512)\.png$/i.test(url.pathname);
  if (!isToolAsset) return;

  const isStatic = /\.(css|js|png|jpe?g|webp|svg|woff2?)$/i.test(url.pathname) || url.pathname === '/manifest.json';

  if (isStatic) {
    // Stale-While-Revalidate: instant 0ms launch from cache + silent background update
    event.respondWith(
      caches.match(req).then(cached => {
        const net = fetch(req).then(res => cachePut(req, res)).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // HTML pages: Network-First with 3.5s slow-network fallback to cache
  event.respondWith(
    new Promise(resolve => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          caches.match(req).then(hit => {
            if (!settled && hit) { settled = true; resolve(hit); }
          }).catch(() => {});
        }
      }, 3500);
      fetch(req)
        .then(res => {
          clearTimeout(timer);
          cachePut(req, res);
          if (!settled) { settled = true; resolve(res); }
        })
        .catch(() => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            caches.match(req)
              .then(hit => resolve(hit || (req.mode === 'navigate' ? caches.match('/daily-tools.html') : undefined)));
          }
        });
    })
  );
});
