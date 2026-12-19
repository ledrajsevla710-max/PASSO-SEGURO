// Cache exclusivo da página pública de indisponibilidade. Não guarda páginas autenticadas,
// dados de saúde, fotografias, respostas da API, sessões ou credenciais.
const CACHE_PREFIX="passo-seguro-offline-";
const CACHE_NAME=CACHE_PREFIX+"v2";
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
  // Sempre consulta a rede em navegações; não reutiliza HTML antigo do cache HTTP local.
  event.respondWith(fetch(r,{cache:"no-store"}).catch(async()=>{
    const cache=await caches.open(CACHE_NAME);
    return await cache.match(OFFLINE_URL)||new Response("Sem conexão. Conecte-se à internet e tente novamente.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
  }));
});

// Notificação genérica de atualização: não inclui informações de pacientes.
// Não há serviço de push no servidor; avisos são criados na sessão pelo aplicativo.
self.addEventListener("notificationclick",event=>{
  if(!["ps-atualizacao-app","ps-lembrete-sandrinha","ps-atualizacao-teste"].includes(event.notification.tag))return;
  event.notification.close();
  event.waitUntil((async()=>{
    const base=new URL(self.registration.scope);
    const pages=await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const allowed=["dashboard.html","profissional.html","cuidador.html","index.html"];
    const route=["ps-atualizacao-app","ps-atualizacao-teste"].includes(event.notification.tag)&&allowed.includes(event.notification.data?.page)?event.notification.data.page:"index.html";
    const target=new URL(route,base);
    for(const client of pages){
      const url=new URL(client.url);
      if(url.origin===base.origin&&url.pathname===target.pathname&&typeof client.focus==="function")return client.focus();
    }
    // Lembretes antigos continuam podendo focar o painel de paciente.
    if(event.notification.tag==="ps-lembrete-sandrinha"){
      for(const client of pages){
        const url=new URL(client.url);
        if(url.origin===base.origin&&(url.pathname===new URL("dashboard.html",base).pathname||url.pathname===base.pathname)&&typeof client.focus==="function")return client.focus();
      }
    }
    return self.clients.openWindow(target.href);
  })());
});

// Web Push de autocuidado: payload limitado a tipo de destinatário, sem identificação ou informação clínica.
self.addEventListener("push",event=>{
 let kind="";try{kind=event.data?.json()?.kind;}catch{}
 if(!["paciente","cuidador","profissional"].includes(kind))return;
 const title=kind==="profissional"?"PASSO SEGURO — Nova solicitação":"PASSO SEGURO — Sandrinha";
 // O som padrão é escolhido pelo sistema/dispositivo. Sem dados clínicos na tela bloqueada.
 event.waitUntil(self.registration.showNotification(title,{body:kind==="profissional"?"Você recebeu uma nova solicitação de vínculo. Abra o aplicativo para conferir.":kind==="cuidador"?"Confira os lembretes de autocuidado no aplicativo.":"Hora de conferir seu autocuidado.",icon:new URL("assets/icones/passo-seguro-v2-192.png",self.registration.scope).href,tag:"ps-cuidado-"+kind,renotify:true,data:{kind}}));
});
self.addEventListener("notificationclick",event=>{
 const kind=event.notification.data?.kind;
 if(!["paciente","cuidador","profissional"].includes(kind)||event.notification.tag!=="ps-cuidado-"+kind)return;
 event.notification.close();
 event.waitUntil((async()=>{
 const target=new URL(kind==="profissional"?"profissional.html#pacientes":kind==="cuidador"?"cuidador.html":"dashboard.html#inspecao",self.registration.scope);
 const pages=await self.clients.matchAll({type:"window",includeUncontrolled:true});
 for(const c of pages){if(new URL(c.url).pathname===target.pathname){await c.navigate(target.href);return c.focus();}}
 return self.clients.openWindow(target.href);
 })());
});
