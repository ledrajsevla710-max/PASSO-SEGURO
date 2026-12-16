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

// Notificação genérica de atualização: não inclui informações de pacientes.
// Não há serviço de push no servidor; avisos são criados na sessão pelo aplicativo.
self.addEventListener("notificationclick",event=>{
  if(!["ps-atualizacao-app","ps-lembrete-sandrinha"].includes(event.notification.tag))return;
  event.notification.close();
  event.waitUntil((async()=>{
    const base=new URL(self.registration.scope);
    const pages=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of pages){
      const url=new URL(client.url);
      if(url.origin===base.origin&&
        (url.pathname===new URL("dashboard.html",base).pathname||
         url.pathname===new URL("index.html",base).pathname||
         url.pathname===base.pathname)&&typeof client.focus==="function"){
        return client.focus();
      }
    }
    return self.clients.openWindow(new URL("index.html",base).href);
  })());
});
