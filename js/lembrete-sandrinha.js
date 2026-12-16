/* Lembrete local e agenda recorrente. Não há envio de dados pessoais nem push remoto. */
(function(){
 "use strict";
 const host=document.getElementById("ps-reminder-settings");
 if(!host)return;
 const time=document.getElementById("ps-reminder-time"),toggle=document.getElementById("ps-reminder-toggle"),calendar=document.getElementById("ps-reminder-calendar"),status=document.getElementById("ps-reminder-status"),banner=document.getElementById("ps-reminder-banner");
 const keys={time:"ps-sandrinha-time-v1",enabled:"ps-sandrinha-reminder-v1",seen:"ps-sandrinha-reminder-shown-v1",uid:"ps-sandrinha-calendar-uid-v1"};
 const memory=new Map();
 const get=k=>{try{return localStorage.getItem(k)??memory.get(k)??null;}catch{return memory.get(k)??null;}};
 const put=(k,v)=>{memory.set(k,String(v));try{localStorage.setItem(k,String(v));}catch{}};
 const valid=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
 const pad=n=>String(n).padStart(2,"0");
 const day=d=>String(d.getFullYear())+pad(d.getMonth()+1)+pad(d.getDate());
 const localStamp=d=>day(d)+"T"+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());
 const utcStamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
 const supported=()=>window.isSecureContext&&"Notification" in window&&"serviceWorker" in navigator;
 let active=get(keys.enabled)==="1",lastBannerDay="";
 time.value=valid(get(keys.time)||"")?get(keys.time):"08:00";
 function sync(){toggle.textContent=active?"Desativar lembrete no app":"Ativar lembrete no app";toggle.setAttribute("aria-pressed",String(active));}
 function selected(){if(!valid(time.value)){status.textContent="Escolha um horário válido.";time.focus();return null;}return time.value;}
 function saveTime(){const v=selected();if(v){put(keys.time,v);if(active)status.textContent="Lembrete no app: "+v+".";check();}return v;}
 function ics(value,now){
  const [hours,minutes]=value.split(":").map(Number);
  const start=new Date(now.getTime());start.setHours(hours,minutes,0,0);
  if(start.getTime()<=now.getTime())start.setDate(start.getDate()+1);
  let uid=get(keys.uid);if(!uid){uid=(window.crypto?.randomUUID?.()||String(now.getTime())+"-"+Math.random().toString(36).slice(2))+"@passo-seguro";put(keys.uid,uid);}
  return [
   "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//PASSO SEGURO//Lembrete Sandrinha//PT-BR","CALSCALE:GREGORIAN",
   "BEGIN:VEVENT","UID:"+uid,"DTSTAMP:"+utcStamp(now),"DTSTART:"+localStamp(start),"DURATION:PT5M","RRULE:FREQ=DAILY","CLASS:PRIVATE",
   "SUMMARY:Sandrinha - Hora do autocuidado","DESCRIPTION:Reserve um momento para a inspeção dos pés.",
   "BEGIN:VALARM","TRIGGER:PT0M","ACTION:DISPLAY","DESCRIPTION:Sandrinha - hora de cuidar dos seus pés.","END:VALARM","END:VEVENT","END:VCALENDAR",""
  ].join("\r\n");
 }
 calendar.onclick=()=>{
   const v=selected();if(!v)return;put(keys.time,v);
   const blob=new Blob([ics(v,new Date())],{type:"text/calendar;charset=utf-8"});
   const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Sandrinha_lembrete_diario.ics";document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   status.textContent="Abra o arquivo na agenda do celular e confirme a repetição diária e o alerta. Se a agenda não importar o arquivo, crie o lembrete recorrente nela no mesmo horário. Para alterar, edite o evento existente e evite duplicatas.";
 };
 async function check(){
   if(!active||document.hidden)return;
   // O lembrete local é uma alternativa. Se há aviso inteligente ou inspeção registrada, não notificar novamente.
   try{
    if(await window.PassoSeguroPush?.isOn()){banner.hidden=true;return;}
    const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
    if(db){const {data,error}=await db.rpc("ps_meu_cuidador");if(error||!data||data.registrada){banner.hidden=true;return;}}
   }catch{return;}
   if(!active||document.hidden)return;
   const now=new Date(),v=valid(time.value)?time.value:"08:00",current=pad(now.getHours())+":"+pad(now.getMinutes()),today=day(now);
   if(current<v||get(keys.seen)===today)return;
   // Um aviso por dia no dispositivo, mesmo quando se alternam as abas.
   put(keys.seen,today);lastBannerDay=today;
   banner.hidden=false;
   if(supported()&&window.Notification.permission==="granted"){
    try{
     const reg=await navigator.serviceWorker.getRegistration();
     if(active&&reg?.active)await reg.showNotification("Sandrinha — Hora do autocuidado",{
      body:"Já inspecionou seus pés hoje?",icon:new URL("assets/icones/passo-seguro-v2-192.png",location.href).href,tag:"ps-lembrete-sandrinha",renotify:false
     });
    }catch{/* A mensagem no app continua disponível. */}
   }
 }
 toggle.onclick=async()=>{
   if(active){
     active=false;put(keys.enabled,"0");banner.hidden=true;status.textContent="Lembrete no app desativado. Se adicionou o evento à agenda, desative-o na agenda.";sync();
     try{if(supported()){const reg=await navigator.serviceWorker.getRegistration();const items=await reg?.getNotifications({tag:"ps-lembrete-sandrinha"});items?.forEach(n=>n.close());}}catch{}
     return;
   }
   const v=selected();if(!v)return;put(keys.time,v);active=true;put(keys.enabled,"1");sync();
   // A permissão nativa só é solicitada a partir deste toque explícito.
   try{if(supported()&&window.Notification.permission==="default")await window.Notification.requestPermission();}catch{}
   status.textContent="Lembrete no app ativado para "+v+". Para avisos com o app fechado, use a agenda do celular."+
    (supported()&&window.Notification.permission==="granted"?"":" Notificações do sistema não autorizadas; o aviso interno ainda funciona.");
   await check();
 };
 time.addEventListener("change",saveTime);
 document.getElementById("ps-reminder-dismiss").onclick=()=>{banner.hidden=true;};
 document.addEventListener("ps-push-ativado",()=>{active=false;put(keys.enabled,"0");banner.hidden=true;sync();status.textContent="O aviso inteligente está ativo. Remova eventual lembrete repetido da agenda."});
 sync();if(active)status.textContent="Lembrete no app: "+time.value+".";
 check();
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(lastBannerDay&&lastBannerDay!==day(new Date()))banner.hidden=true;check();}});
 window.addEventListener("pageshow",e=>{if(e.persisted)check();});
 setInterval(()=>{if(lastBannerDay&&lastBannerDay!==day(new Date()))banner.hidden=true;check();},60*1000);
})();
