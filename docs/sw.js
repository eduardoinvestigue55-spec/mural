// Guarda o app e a inteligência no aparelho, para abrir sem internet.
// Ao mudar qualquer arquivo do app, aumente a VERSAO. Só mude IA se trocar algo na pasta ia/.
const VERSAO='mural-3', IA='mural-ia-1';
const CASCA=['./','index.html','estilo.css','manifest.webmanifest','js/app.js','js/fotos.js','js/colagem.js','js/editor.js','js/motor.js','js/efeitos.js','js/pele.js','js/rosto.js','icones/180.png','icones/192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSAO).then(c=>c.addAll(CASCA.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('mural-')&&n!==VERSAO&&n!==IA).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(u.pathname.includes('/ia/')?IA:VERSAO), g=await c.match(e.request,{ignoreSearch:true});
    if(g)return g;
    const r=await fetch(e.request);
    if(r.status===200)e.waitUntil(c.put(e.request,r.clone()).catch(()=>{}));
    return r;
  })());
});
