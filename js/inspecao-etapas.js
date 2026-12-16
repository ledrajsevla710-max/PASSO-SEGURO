document.addEventListener("DOMContentLoaded",()=>{
 const form=document.getElementById("form-inspecao");if(!form)return;
 const steps=[...form.querySelectorAll("[data-ps-etapa]")];if(steps.length!==4)return;
 let index=0;
 const nav=document.createElement("div");nav.className="ps-etapas-nav";
 const status=document.createElement("p");status.setAttribute("role","status");status.className="ps-etapas-status";
 const prev=document.createElement("button"),next=document.createElement("button");
 for(const b of [prev,next]){b.type="button";b.className="btn-secundario";}
 prev.textContent="Voltar";next.textContent="Continuar";next.className="btn-primary";nav.append(prev,next);steps[0].before(status);steps[3].after(nav);
 function render(focus=false){steps.forEach((s,i)=>{s.hidden=i!==index;s.style.display=i===index?"":"none";});status.className="ps-etapas-status";status.textContent="Etapa "+(index+1)+" de "+steps.length+" — "+steps[index].dataset.psEtapa;prev.hidden=index===0;prev.disabled=index===0;next.hidden=index===3;
 if(index===3){const label=id=>{const e=document.getElementById(id);return [...(e?.selectedOptions||[])].map(o=>o.textContent).join(", ")||"Não informado";};const changes=[...form.querySelectorAll('input[name="alteracao"]:checked')].map(e=>e.value);
 const regioes=[...form.querySelectorAll('input[name="regiao_pe"]:checked')].filter(c=>!c.disabled).map(c=>window.PassoSeguroFotos?.traduzirLocal(c.value)||c.value);
 const fotos=window.PassoSeguroCapturaFoto?.fotos()||[];
 document.getElementById("ps-revisao").textContent=[label("pe-observado"),regioes.join(", ")||"Não informado",label("ps-cobertura"),changes.length?changes.join(", "):"Nenhuma alteração marcada",fotos.length?fotos.length+" fotografia(s): "+fotos.map(f=>window.PassoSeguroFotos?.traduzirLocal(f.local_pe)||f.local_pe).join(", "):"Sem fotografia"].join(" • ");}
 form.dataset.psEtapaAtual=String(index);form.dispatchEvent(new CustomEvent("ps:inspecao-etapa",{detail:{index,narrate:focus}}));
 if(focus){status.tabIndex=-1;status.focus();}}
 next.onclick=()=>{if(index===0&&form.querySelectorAll('input[name="regiao_pe"]').length&&![...form.querySelectorAll('input[name="regiao_pe"]:checked')].some(c=>!c.disabled)){status.className="ps-etapas-status ps-etapas-erro";status.textContent="Marque pelo menos uma região observada.";return;}if(index===2&&(window.PassoSeguroCapturaFoto?.preparando()||window.PassoSeguroCapturaFoto?.validarRegioes()===false))return;for(const e of steps[index].querySelectorAll("input,select,textarea")){if(!e.reportValidity())return;}index=Math.min(3,index+1);render(true);};
 prev.onclick=()=>{index=Math.max(0,index-1);render(true);};
 form.addEventListener("invalid",e=>{const i=steps.findIndex(s=>s.contains(e.target));if(i>=0&&i!==index){index=i;render();}},true);
 form.addEventListener("submit",e=>{if(index!==3){e.preventDefault();e.stopImmediatePropagation();next.click();}},true);
 form.addEventListener("reset",()=>{index=0;setTimeout(()=>render(),0);});render();
});