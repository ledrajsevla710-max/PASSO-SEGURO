/* Verificação pública de versão, sem dados pessoais e sem recarga automática. */
(function(){
 "use strict";
 const settings=document.querySelector("[data-ps-update]");
 if(!settings)return;
 const build=Number(settings.dataset.psUpdate);
 if(!Number.isSafeInteger(build)||build<1)return;
 const banner=document.getElementById("ps-update-banner");
 const bannerText=document.getElementById("ps-update-message");
 const apply=document.getElementById("ps-update-apply");
 const status=document.getElementById("ps-update-status");
 const perm=document.getElementById("ps-update-permission");
 const checkBtn=document.getElementById("ps-update-check");
 const toggle=document.getElementById("ps-update-toggle");
 const page=new URL(location.href).pathname.split("/").pop();
 const notificationPage=["profissional.html","dashboard.html","cuidador.html","index.html"].includes(page)?page:"index.html";
 const pref="ps-app-update-notify-v1",seenKey="ps-app-version-seen-v1",notifiedKey="ps-app-version-notified-v1";
 const memory=new Map();
 function get(k){try{return localStorage.getItem(k)??memory.get(k)??null;}catch{return memory.get(k)??null;}}
 function put(k,v){memory.set(k,String(v));try{localStorage.setItem(k,String(v));}catch{}}
 const supported=()=>window.isSecureContext&&"Notification" in window&&"serviceWorker" in navigator;
 const enabled=()=>supported()&&get(pref)==="1"&&window.Notification.permission==="granted";
 let remote=build,busy=false;
 const seen=Number(get(seenKey)||0);
 const updated=seen>0&&build>seen;
 put(seenKey,Math.max(seen,build));
 function sync(){
   toggle.setAttribute("aria-pressed",String(enabled()));
   toggle.textContent=enabled()?"Desativar avisos no celular":"Ativar avisos no celular";
   if(!supported()){
     toggle.disabled=true;perm.textContent="Avisos do sistema indisponíveis neste navegador. A verificação no aplicativo continua disponível.";
   }else if(window.Notification.permission==="denied"){
     toggle.disabled=true;perm.textContent="Notificações bloqueadas pelo celular. A verificação no aplicativo continua disponível; altere a permissão nas configurações do navegador se desejar.";
   }else{
     toggle.disabled=false;perm.textContent=enabled()?"Avisos ativados ao abrir ou usar o aplicativo.":"Receba um aviso de versão nova ao abrir ou usar o aplicativo.";
   }
 }
 async function notify(revision,installed){
   if(!enabled()||Number(get(notifiedKey)||0)>=revision)return;
   try{
     const registration=await navigator.serviceWorker.getRegistration();
     if(!registration?.active||!enabled()||Number(get(notifiedKey)||0)>=revision)return;
     const title=installed?"Passo Seguro atualizado":"Nova atualização do Passo Seguro";
     const body=installed?"Uma nova versão está disponível neste dispositivo.":"Abra o aplicativo e toque em Atualizar quando terminar seus registros.";
     await registration.showNotification(title,{body,icon:new URL("assets/icones/passo-seguro-v2-192.png",location.href).href,tag:"ps-atualizacao-app",renotify:false,data:{page:notificationPage}});
     put(notifiedKey,revision);
   }catch{/* A mensagem no aplicativo permanece disponível. */}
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
       banner.hidden=false;bannerText.textContent="Uma nova versão está disponível. Atualize depois de salvar seus registros.";
       status.textContent="Atualização disponível.";
       await notify(remote,false);
     }else{
       banner.hidden=true;
       status.textContent=remote===build?(updated?"Aplicativo atualizado.":"Seu aplicativo está atualizado."):"Aguarde a sincronização da publicação.";
       if(updated&&remote===build)await notify(build,true);
     }
   }catch{if(manual)status.textContent="Não foi possível verificar. Confira a internet e tente novamente."; }
   finally{checkBtn.disabled=false;busy=false;}
 }
 apply.onclick=()=>{
   if(remote<=build)return;
   if(!window.confirm("Atualizar o aplicativo agora? Salve qualquer registro em andamento antes de continuar."))return;
   const url=new URL(location.href);
   url.searchParams.set("atualizacao",String(remote));
   url.searchParams.set("ps-cache",String(Date.now()));
   // Preserva âncora e sessão; não recarrega quando o usuário não confirma.
   location.replace(url.href);
 };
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
 checkBtn.onclick=()=>check(true);
 sync();check();
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){sync();check();}});
 window.addEventListener("pageshow",()=>{if(!document.hidden){sync();check();}});
 window.addEventListener("focus",()=>{if(!document.hidden){sync();check();}});
 window.addEventListener("online",()=>{if(!document.hidden)check();});
 setInterval(()=>{if(!document.hidden)check();},2*60*1000);
})();
