// Turns on multi-core speed for the speech tools: GitHub Pages cannot send these two headers itself.
// It only covers /editor/ and stores nothing.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request).then(r=>{
    if(!r.status||r.type==='opaque'||r.type==='opaqueredirect')return r;
    const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');h.set('Cross-Origin-Resource-Policy','same-origin');
    return new Response(r.status===204||r.status===304?null:r.body,{status:r.status,statusText:r.statusText,headers:h});
  }));
});
