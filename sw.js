/* Service worker do MusicFlow: guarda o app no aparelho para abrir rápido e funcionar sem internet.
   Dados e login (Firebase) nunca passam por aqui. Ao publicar uma versão nova, aumente o número em CACHE. */
const CACHE='musicflow-v1';
const SHELL=['./','index.html','config.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const mine=u.origin===location.origin,sdk=u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/'),fonts=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
 if(!(mine||sdk||fonts))return;
 e.respondWith(caches.open(CACHE).then(async c=>{
  const hit=await c.match(r);
  const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;}).catch(()=>hit||(r.mode==='navigate'?c.match('index.html'):undefined));
  return hit||net;}));});
