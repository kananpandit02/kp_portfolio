self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||request.mode!=='navigate'||url.origin!==self.location.origin)return;
 // Never cache or handle private/API requests.
 if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/.netlify/')||/^\/analytics(?:\.html)?(?:\/|$)/.test(url.pathname))return;
 event.respondWith(fetch(request).catch(()=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Offline | KP Verse</title><body style="font-family:system-ui;padding:32px;max-width:640px;margin:auto"><h1>You are offline.</h1><p>KP Verse needs a connection to load this page. Reconnect and try again.</p><a href="/">Return home</a> · <button onclick="location.reload()">Retry</button></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
