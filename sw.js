// Cache exclusivo da página pública de indisponibilidade. Não guarda páginas autenticadas,
// dados de saúde, fotografias, respostas da API, sessões ou credenciais.
const CACHE_PREFIX="passo-seguro-offline-";
const CACHE_NAME=CACHE_PREFIX+"v1";
const OFFLINE_URL=new URL("offline.html",self.registration.scope).href;
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE_NAME);await cache.add(new Request(OFFLINE_URL,{cache:"reload"}));await self.skipWaiting();})());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{for(const key of await caches.keys()){if(key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME)await caches.delete(key);}await self.clients.claim();})());
});
self.addEventListener("fetch",event=>{
  const r=event.request;
  if(r.method!=="GET"||r.mode!=="navigate")return;
  const scope=new URL(self.registration.scope),url=new URL(r.url);
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  event.respondWith(fetch(r).catch(async()=>{
    const cache=await caches.open(CACHE_NAME);
    return await cache.match(OFFLINE_URL)||new Response("Sem conexão. Conecte-se à internet e tente novamente.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
  }));
});
