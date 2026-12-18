// Tracelyt service worker. It only lets the browser treat the site as an installable app. It stores no pages or data and does not touch any request, so everything stays live.
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",()=>{});
