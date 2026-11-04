/* Entregas e Combustível: deixa o app abrir sem internet. Mostra a cópia guardada na hora e atualiza em segundo plano. */
const CACHE='entregas-v1';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(e){
  const r=e.request;
  if(r.method!=='GET') return;
  const u=new URL(r.url);
  const font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
  if(u.origin!==location.origin&&!font) return;
  const key=r.mode==='navigate'?'index.html':r;
  e.respondWith(caches.open(CACHE).then(function(cache){
    return cache.match(key,{ignoreSearch:true}).then(function(hit){
      const net=fetch(r).then(function(res){
        if(res&&!res.redirected&&(res.ok||res.type==='opaque')) cache.put(key,res.clone());
        return res;
      }).catch(function(){return null;});
      if(hit){e.waitUntil(net);return hit;}
      return net.then(function(res){return res||Response.error();});
    });
  }));
});
