/* KP ToolVerse Service Worker — Network-First (always fresh after git push to main) with offline fallback. */
'use strict';

const CACHE = 'kp-toolverse-v1';
const CORE = [
  '/daily-tools.html',
  '/manifest.json',
  '/tools-ui.css',
  '/tools-i18n.js',
  '/tools-upi.js',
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

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept API, Netlify functions, or private analytics/reports
  if (/^\/(api|\.netlify)\//i.test(url.pathname) || /analytics|messages\.json/i.test(url.pathname)) return;
  // Only manage ToolVerse hub, tools, manifest, and shared tool assets
  const isToolAsset =
    url.pathname === '/daily-tools.html' ||
    url.pathname === '/manifest.json' ||
    url.pathname.startsWith('/tools/') ||
    /^\/tools-(ui\.css|i18n\.js|upi\.js)$/i.test(url.pathname) ||
    /^\/kp-toolverse-(192|512)\.png$/i.test(url.pathname);
  if (!isToolAsset) return;

  // Network-First: users always see latest live Vercel deploy immediately; falls back to cache offline
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('/daily-tools.html') : undefined)))
  );
});
