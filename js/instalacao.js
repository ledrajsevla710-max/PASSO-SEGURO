// PASSO SEGURO - instalação web, sem dados clínicos no cache do service worker.
(function(){
  "use strict";
  let promptEvent=null,installed=false;
  const display=window.matchMedia("(display-mode: standalone)");
  const standalone=()=>installed||display.matches||navigator.standalone===true;
  const ios=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Mac/i.test(navigator.platform)&&navigator.maxTouchPoints>1);
  const android=()=>/Android/i.test(navigator.userAgent);
  const mobile=()=>ios()||android()||navigator.userAgentData?.mobile===true;
  const mounts=[];
  const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
  function refresh(){for(const m of mounts)m.host.hidden=standalone()||(!mobile()&&!promptEvent);}
  function instructions(m){
    m.details.replaceChildren();
    const heading=el("strong",ios()?"Instalar no iPhone ou iPad":android()?"Instalar no Android":"Adicionar à tela inicial");
    const steps=ios()?[
      "Abra esta página no Safari.",
      "Toque em Compartilhar (quadrado com uma seta para cima).",
      "Escolha Adicionar à Tela de Início. Se aparecer, ative Abrir como App da Web.",
      "Toque em Adicionar."
    ]:android()?[
      "Abra esta página no Chrome.",
      "Toque no menu de três pontos.",
      "Escolha Instalar app, Instalar e criar atalho ou Adicionar à tela inicial.",
      "Confirme a instalação."
    ]:[
      "Abra o menu do navegador.",
      "Procure a opção Instalar aplicativo ou Adicionar à tela inicial."
    ];
    const ol=el("ol");steps.forEach(step=>ol.append(el("li",step)));
    m.details.append(heading,ol);
    m.details.hidden=false;m.button.setAttribute("aria-expanded","true");
  }
  function hideInstructions(m){m.details.hidden=true;m.button.setAttribute("aria-expanded","false");}
  function build(host,i){
    const button=el("button","Instalar aplicativo");button.type="button";button.className="ps-install-button";button.setAttribute("aria-expanded","false");button.setAttribute("aria-controls","ps-install-instructions-"+i);
    const details=el("div");details.className="ps-install-instructions";details.id="ps-install-instructions-"+i;details.hidden=true;
    const status=el("p");status.className="ps-install-status";status.setAttribute("role","status");status.hidden=true;
    const m={host,button,details,status};
    host.classList.add("ps-install");host.append(button,details,status);mounts.push(m);
    button.addEventListener("click",async()=>{
      if(standalone())return;
      if(!promptEvent){if(details.hidden)instructions(m);else hideInstructions(m);return;}
      const event=promptEvent;promptEvent=null;button.disabled=true;hideInstructions(m);
      try{
        await event.prompt();
        const choice=await event.userChoice;
        if(choice?.outcome==="accepted"){
          status.textContent="Confira a tela inicial do celular.";status.hidden=standalone();
        }
      }catch{instructions(m);}finally{button.disabled=false;refresh();}
    });
  }
  window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();promptEvent=event;refresh();});
  window.addEventListener("appinstalled",()=>{installed=true;promptEvent=null;refresh();});
  display.addEventListener?.("change",refresh);
  function init(){
    document.querySelectorAll("[data-ps-install]").forEach(build);
    refresh();
    // O service worker trata apenas a página genérica de falta de conexão.
    if("serviceWorker" in navigator&&window.isSecureContext){
      const base=document.querySelector('link[rel="manifest"]')?.href;
      if(base)navigator.serviceWorker.register(new URL("sw.js",base),{scope:new URL("./",base).href,updateViaCache:"none"}).catch(e=>console.warn("PASSO SEGURO: instalação web",e));
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
