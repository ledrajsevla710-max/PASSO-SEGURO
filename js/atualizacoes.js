/* Verificação pública de versão, sem dados pessoais e sem recarga automática. */
(function(){
 "use strict";
 const settings=document.querySelector("[data-ps-update]");
 if(!settings)return;
 const build=Number(settings.dataset.psUpdate);
 if(!Number.isSafeInteger(build)||build<1)return;
 for(const label of document.querySelectorAll?.("[data-ps-current-version]")||[])label.textContent=String(build);
 const banner=document.getElementById("ps-update-banner");
 const bannerText=document.getElementById("ps-update-message");
 const apply=document.getElementById("ps-update-apply");
 const applySettings=document.getElementById("ps-update-apply-settings");
 const status=document.getElementById("ps-update-status");
 const perm=document.getElementById("ps-update-permission");
 const checkBtn=document.getElementById("ps-update-check");
 const toggle=document.getElementById("ps-update-toggle");
 const testBtn=document.getElementById("ps-update-test");
 const dismiss=document.getElementById("ps-update-dismiss");
 const page=new URL(location.href).pathname.split("/").pop();
 const notificationPage=["profissional.html","dashboard.html","cuidador.html","index.html"].includes(page)?page:"index.html";
 const pref="ps-app-update-notify-v1",seenKey="ps-app-version-seen-v1",notifiedKey="ps-app-version-notified-v1",pendingKey="ps-app-update-pending-v1",dismissKey="ps-app-update-dismissed-v1";
 const memory=new Map();
 function get(k){try{return localStorage.getItem(k)??memory.get(k)??null;}catch{return memory.get(k)??null;}}
 function put(k,v){memory.set(k,String(v));try{localStorage.setItem(k,String(v));}catch{}}
 const supported=()=>window.isSecureContext&&"Notification" in window&&"serviceWorker" in navigator;
 const enabled=()=>supported()&&get(pref)==="1"&&window.Notification.permission==="granted";
 let remote=build,busy=false;
 const seen=Number(get(seenKey)||0);
 if(seen>0&&build>seen)put(pendingKey,build);
 put(seenKey,Math.max(seen,build));
 const updated=()=>Number(get(pendingKey)||0)===build;
 function sync(){
   toggle.setAttribute("aria-pressed",String(enabled()));
   toggle.textContent=enabled()?"Desativar avisos no celular":"Ativar avisos no celular";
   if(testBtn)testBtn.disabled=!enabled();
   if(!supported()){
     toggle.disabled=true;perm.textContent="Avisos do sistema indisponíveis neste navegador. A verificação no aplicativo continua disponível.";
   }else if(window.Notification.permission==="denied"){
     toggle.disabled=true;perm.textContent="Notificações bloqueadas pelo celular. A verificação no aplicativo continua disponível; altere a permissão nas configurações do navegador se desejar.";
   }else{
     toggle.disabled=false;perm.textContent=enabled()?"Avisos locais ativados. A verificação acontece ao abrir ou usar o aplicativo; com ele fechado ainda não há envio remoto de versões.":"Ative os avisos locais ao abrir ou usar o aplicativo.";
   }
 }
 async function notify(revision,installed){
   if(!enabled()||Number(get(notifiedKey)||0)>=revision)return false;
   try{
     const registration=await navigator.serviceWorker.getRegistration();
     if(!registration?.active||!enabled()||Number(get(notifiedKey)||0)>=revision)return false;
     const title=installed?"Passo Seguro atualizado":"Nova atualização do Passo Seguro";
     const body=installed?"Versão "+revision+" disponível neste dispositivo.":"Versão "+revision+" disponível. Atualize quando terminar seus registros.";
     await registration.showNotification(title,{body,icon:new URL("assets/icones/passo-seguro-v2-192.png",location.href).href,tag:"ps-atualizacao-app",renotify:true,data:{page:notificationPage}});
     put(notifiedKey,revision);return true;
   }catch{return false; /* O aviso no aplicativo permanece disponível. */}
 }
 async function check(manual=false){
   if(busy)return;
   busy=true;checkBtn.disabled=true;
   if(manual)status.textContent="Verificando atualização…";
   try{
     const endpoint=new URL("versao-app.json",location.href);
     endpoint.searchParams.set("v",String(Date.now()));
     const response=await fetch(endpoint,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
     if(!response.ok)throw Error("Versão indisponível");
     const data=await response.json();
     if(!Number.isSafeInteger(data.revisao)||data.revisao<1)throw Error("Versão inválida");
     remote=data.revisao;
     if(remote>build){
       banner.hidden=false;apply.hidden=false;if(applySettings)applySettings.hidden=false;if(dismiss)dismiss.hidden=true;bannerText.textContent="Versão "+remote+" disponível. Atualize depois de salvar seus registros.";
       status.textContent="Atualização disponível.";
       await notify(remote,false);
     }else{
       const recentlyUpdated=remote===build&&updated();
       const showReceipt=recentlyUpdated&&Number(get(dismissKey)||0)<build;
       banner.hidden=!showReceipt;apply.hidden=true;if(applySettings)applySettings.hidden=true;if(dismiss)dismiss.hidden=!showReceipt;
       if(showReceipt)bannerText.textContent="Passo Seguro atualizado para a versão "+build+".";
       status.textContent=remote===build?(recentlyUpdated?"Aplicativo atualizado para a versão "+build+".":"Seu aplicativo está atualizado (versão "+build+")."):"Aguarde a sincronização da publicação.";
       if(recentlyUpdated)await notify(build,true);
     }
   }catch{if(manual)status.textContent="Não foi possível verificar. Confira a internet e tente novamente."; }
   finally{checkBtn.disabled=false;busy=false;}
 }
 const aplicarAtualizacao=()=>{
   if(remote<=build)return;
   if(!window.confirm("Atualizar o aplicativo agora? Salve qualquer registro em andamento antes de continuar."))return;
   const url=new URL(location.href);
   url.searchParams.set("atualizacao",String(remote));
   url.searchParams.set("ps-cache",String(Date.now()));
   // Preserva âncora e sessão; não recarrega quando o usuário não confirma.
   location.replace(url.href);
 };
 apply.onclick=aplicarAtualizacao;if(applySettings)applySettings.onclick=aplicarAtualizacao;
 toggle.onclick=async()=>{
   if(!supported())return;
   if(enabled()){
     put(pref,"0");sync();
     try{const reg=await navigator.serviceWorker.getRegistration();const items=await reg?.getNotifications({tag:"ps-atualizacao-app"});items?.forEach(n=>n.close());}catch{}
     return;
   }
   try{
     const result=window.Notification.permission==="default"?await window.Notification.requestPermission():window.Notification.permission;
     put(pref,result==="granted"?"1":"0");sync();
     if(result==="granted")await check();
   }catch{put(pref,"0");sync();}
 };
 if(dismiss)dismiss.onclick=()=>{put(dismissKey,build);banner.hidden=true;};
 if(testBtn)testBtn.onclick=async()=>{
  if(!enabled())return;
  testBtn.disabled=true;status.textContent="Enviando uma notificação de teste…";
  try{
   const registration=await navigator.serviceWorker.getRegistration();
   if(!registration?.active)throw Error();
   await registration.showNotification("Passo Seguro · Teste de aviso",{body:"Se você recebeu esta mensagem, os avisos locais estão habilitados.",icon:new URL("assets/icones/passo-seguro-v2-192.png",location.href).href,tag:"ps-atualizacao-teste",renotify:true,data:{page:notificationPage}});
   status.textContent="Notificação de teste solicitada ao celular. Se não aparecer, confira as permissões do navegador e do aplicativo.";
  }catch{status.textContent="Não foi possível enviar o teste. Reabra o aplicativo e confira as permissões de notificação.";}
  finally{sync();}
 };
 checkBtn.onclick=()=>check(true);
 sync();check();
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){sync();check();}});
 window.addEventListener("pageshow",()=>{if(!document.hidden){sync();check();}});
 window.addEventListener("focus",()=>{if(!document.hidden){sync();check();}});
 window.addEventListener("online",()=>{if(!document.hidden)check();});
 navigator.serviceWorker?.addEventListener?.("controllerchange",()=>{if(!document.hidden)check();});
 setInterval(()=>{if(!document.hidden)check();},60*1000);
})();
