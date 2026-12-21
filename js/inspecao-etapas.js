document.addEventListener("DOMContentLoaded",()=>{
 const form=document.getElementById("form-inspecao");if(!form)return;
 const steps=[...form.querySelectorAll("[data-ps-etapa]")];if(steps.length!==4)return;
 let index=0;
 const coverage=document.getElementById("ps-cobertura");
 const check=document.getElementById("ps-confirma-visao");
 const help=document.getElementById("ps-pedir-ajuda");
 const hint=document.getElementById("ps-ajuda-texto");
 const initialHint=hint.textContent;
 const submit=form.querySelector('button[type="submit"]');
 document.getElementById("ps-compartilhar-ajuda").onclick=async()=>{
   const text="Pode me ajudar a verificar meus pés hoje? Não consegui ver tudo.";
   try{
     if(navigator.share){await navigator.share({text});return;}
     await navigator.clipboard.writeText(text);
     hint.textContent="Pedido copiado. Cole na conversa com seu cuidador e envie.";
   }catch(error){
     hint.textContent=error.name==="AbortError"?"Envio cancelado.":"Envie esta mensagem ao cuidador: "+text;
   }
 };
 function reviewState(){
   const complete=coverage.value==="observada";
   check.checked=false;
   check.required=index===3 && complete;
   check.parentElement.hidden=!check.required;
   help.hidden=index!==3 || complete;
   hint.textContent=initialHint;
   submit.textContent=complete?"Registrar inspeção":"Salvar como incompleta";
 }
 form.addEventListener("change",e=>{
   if(e.target===coverage || e.target.name==="regiao_pe"){
     if(index===3){index=1;render(true);}
     else check.checked=false;
   }
 });
 const nav=document.createElement("div");nav.className="ps-etapas-nav";
 const status=document.createElement("p");status.setAttribute("role","status");status.className="ps-etapas-status";
 const prev=document.createElement("button"),next=document.createElement("button");
 for(const b of [prev,next]){b.type="button";b.className="btn-secundario";}
 prev.textContent="Voltar";next.textContent="Continuar";next.className="btn-primary";nav.append(prev,next);steps[0].before(status);steps[3].after(nav);
 function render(focus=false){steps.forEach((s,i)=>{s.hidden=i!==index;s.style.display=i===index?"":"none";});status.className="ps-etapas-status";status.textContent="Etapa "+(index+1)+" de "+steps.length+" — "+steps[index].dataset.psEtapa;prev.hidden=index===0;prev.disabled=index===0;next.hidden=index===3;
 reviewState();
 if(index===3){const label=id=>{const e=document.getElementById(id);return [...(e?.selectedOptions||[])].map(o=>o.textContent).join(", ")||"Não informado";};const changes=[...form.querySelectorAll('input[name="alteracao"]:checked')].map(e=>e.value);
 const regioes=[...form.querySelectorAll('input[name="regiao_pe"]:checked')].filter(c=>!c.disabled).map(c=>window.PassoSeguroFotos?.traduzirLocal(c.value)||c.value);
 const fotos=window.PassoSeguroCapturaFoto?.fotos()||[];
 document.getElementById("ps-revisao").textContent=[label("pe-observado"),regioes.join(", ")||"Não informado",label("ps-cobertura"),changes.length?changes.join(", "):coverage.value==="observada"?"Nenhuma alteração marcada":"Observação incompleta",fotos.length?fotos.length+" fotografia(s): "+fotos.map(f=>window.PassoSeguroFotos?.traduzirLocal(f.local_pe)||f.local_pe).join(", "):"Sem fotografia"].join(" • ");}
 form.dataset.psEtapaAtual=String(index);form.dispatchEvent(new CustomEvent("ps:inspecao-etapa",{detail:{index,narrate:focus}}));
 if(focus){status.tabIndex=-1;status.focus();}}
 next.onclick=()=>{if(index===0&&form.querySelectorAll('input[name="regiao_pe"]').length&&![...form.querySelectorAll('input[name="regiao_pe"]:checked')].some(c=>!c.disabled)){status.className="ps-etapas-status ps-etapas-erro";status.textContent="Marque pelo menos uma região da inspeção.";return;}if(index===2&&(window.PassoSeguroCapturaFoto?.preparando()||window.PassoSeguroCapturaFoto?.validarRegioes()===false))return;for(const e of steps[index].querySelectorAll("input,select,textarea")){if(!e.reportValidity())return;}index=Math.min(3,index+1);render(true);};
 prev.onclick=()=>{index=Math.max(0,index-1);render(true);};
 form.addEventListener("invalid",e=>{const i=steps.findIndex(s=>s.contains(e.target));if(i>=0&&i!==index){index=i;render();}},true);
 form.addEventListener("submit",e=>{if(index!==3){e.preventDefault();e.stopImmediatePropagation();next.click();}},true);
 form.addEventListener("reset",()=>{index=0;setTimeout(()=>render(),0);});render();
});
