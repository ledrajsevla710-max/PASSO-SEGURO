(function(){
"use strict";
const supported=()=>window.isSecureContext&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
const db=()=>window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
const rpc=async(n,p)=>{const {data,error}=await db().rpc(n,p);if(error)throw Error("Serviço indisponível.");return data;};
async function subscription(){if(!supported())return null;const reg=await navigator.serviceWorker.getRegistration();return reg?.pushManager?.getSubscription()||null;}
async function isOn(){try{const sub=await subscription();return !!sub&&Notification.permission==="granted"&&await rpc("ps_estado_push_cuidado",{p_endpoint:sub.endpoint})===true;}catch{return false;}}
async function remover(){const sub=await subscription();if(!sub)return;try{if(db())await rpc("ps_remover_push_cuidado",{p_endpoint:sub.endpoint});}finally{await sub.unsubscribe();}}
function key(s){const pad="=".repeat((4-s.length%4)%4),base=(s+pad).replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(base),c=>c.charCodeAt(0));}
async function ligar(role){
 if(!supported())throw Error("Neste aparelho, instale o aplicativo na tela inicial e verifique o suporte a notificações.");
 if(await Notification.requestPermission()!=="granted")throw Error("Permita notificações nas configurações do celular.");
 const pub=await rpc("ps_push_chave_publica");if(!pub)throw Error("Serviço de notificações indisponível.");
 const reg=await navigator.serviceWorker.getRegistration();if(!reg?.active)throw Error("Aguarde a instalação do aplicativo, recarregue e tente novamente.");
 let sub=await reg.pushManager.getSubscription();
 if(sub&&!await isOn()){await sub.unsubscribe();sub=null;}
 if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key(pub)});
 const data=sub.toJSON();
 try{await rpc("ps_registrar_push_cuidado",{p_papel:role,p_endpoint:sub.endpoint,p_p256dh:data.keys.p256dh,p_auth:data.keys.auth});}catch(e){await sub.unsubscribe();throw e;}
}
window.PassoSeguroPush=Object.freeze({isOn,remover});
document.addEventListener("DOMContentLoaded",()=>{
 const host=document.getElementById("ps-push-controles");if(!host||!db())return;
 const b=document.createElement("button"),status=document.createElement("p");b.type="button";b.className=host.dataset.role==="profissional"?"botao-profissional":"btn-secundario";status.setAttribute("role","status");host.append(b,status);
 let on=false;
 async function refresh(){on=await isOn();b.textContent=on?"Desativar avisos no celular":"Ativar avisos no celular";b.setAttribute("aria-pressed",String(on));}
 b.onclick=async()=>{b.disabled=true;try{if(await isOn()){await remover();status.textContent="Avisos desativados neste aparelho.";}else{await ligar(host.dataset.role);status.textContent="Avisos ativados. O celular precisa permitir som e notificações.";if(host.dataset.role==="paciente")document.dispatchEvent(new Event("ps-push-ativado"));}}catch(e){status.textContent=e.message||"Não foi possível alterar os avisos.";}finally{await refresh();b.disabled=false;}};
 b.textContent="Ativar avisos no celular";refresh();
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
 db().auth.onAuthStateChange?.((event)=>{if(event==="SIGNED_IN")setTimeout(refresh,0);});
});
})();
