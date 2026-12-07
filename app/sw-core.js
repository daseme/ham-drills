/* The service worker every exam app shares. The exam's sw.js sets self.EXAM_CACHE (and self.EXAM_FILES, any pages of
   its own beside the app) and imports version.js and this.
   Caches belong to the whole origin, shared with every other site on daseme.github.io, so each app clears only
   its own older caches. */
const VERSION=self.EXAM_CACHE+APP_VERSION;
const FILES=["./","index.html","exam.js","data.js","explain.js","manifest.webmanifest","../version.js","../app/app.js","../app/app.css",
  "../icons/icon-192.png","../icons/icon-512.png","../icons/icon-maskable-512.png",
  "../fonts/atkinson-hyperlegible-latin-400-normal.woff2","../fonts/atkinson-hyperlegible-latin-700-normal.woff2",
  "../fonts/barlow-condensed-latin-500-normal.woff2","../fonts/barlow-condensed-latin-600-normal.woff2",
  ...(self.EXAM_FILES||[])];
/* cache:"reload" makes each precache fetch bypass the HTTP cache; otherwise a copy Chrome fetched for the previous
   build within its max-age can be stored under the new cache name and never replaced. */
/* A host that answers ohms-law-drill.html by redirecting to the address without .html (Cloudflare does; GitHub Pages
   does not) would leave a redirected response in the cache, and a browser refuses to open a page from one. So a
   redirected response is stored as a plain copy of what the redirect led to, under the name the app asks for. */
const plain=r=>r.redirected?r.blob().then(b=>new Response(b,{status:r.status,statusText:r.statusText,headers:r.headers})):r;
const precache=(c,f)=>fetch(new Request(f,{cache:"reload"})).then(r=>{if(!r.ok)throw new TypeError("Could not fetch "+f);return plain(r)}).then(r=>c.put(f,r));
self.addEventListener("install",e=>{e.waitUntil(caches.open(VERSION).then(c=>Promise.all(FILES.map(f=>precache(c,f)))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(self.EXAM_CACHE)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  /* Only this exam's own cache: both apps precache the same shared files (app.js, version.js), and caches.match
     would search every cache on the origin, oldest first, and could return the other app's older copy. */
  e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
