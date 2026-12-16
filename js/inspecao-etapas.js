document.addEventListener("DOMContentLoaded",()=>{
 const form=document.getElementById("form-inspecao");if(!form)return;
 const steps=[...form.querySelectorAll("[data-ps-etapa]")];if(steps.length!==4)return;
 let index=0;
 const nav=document.createElement("div");nav.className="ps-access";
 const status=document.createElement("p");status.setAttribute("role","status");
 const prev=document.createElement("button"),next=document.createElement("button");
 for(const b of [prev,next]){b.type="button";b.className="btn-secundario";}
 prev.textContent="Voltar";next.textContent="Continuar";nav.append(prev,next);steps[0].before(status);steps[3].after(nav);
 function render(focus=false){steps.forEach((s,i)=>{s.hidden=i!==index;s.style.display=i===index?"":"none";});status.textContent="Etapa "+(index+1)+" de "+steps.length+" — "+steps[index].dataset.psEtapa;prev.disabled=index===0;next.hidden=index===3;
 if(index===3){const label=id=>{const e=document.getElementById(id);return [...(e?.selectedOptions||[])].map(o=>o.textContent).join(", ")||"Não informado";};const changes=[...form.querySelectorAll('input[name="alteracao"]:checked')].map(e=>e.value);document.getElementById("ps-revisao").textContent=[label("pe-observado"),label("regiao-pe"),label("ps-cobertura"),changes.length?changes.join(", "):"Nenhuma alteração marcada",document.getElementById("foto-inspecao")?.files.length?"Fotografia selecionada":"Sem fotografia"].join(" • ");}
 form.dataset.psEtapaAtual=String(index);form.dispatchEvent(new CustomEvent("ps:inspecao-etapa",{detail:{index,narrate:focus}}));
 if(focus){status.tabIndex=-1;status.focus();}}
 next.onclick=()=>{for(const e of steps[index].querySelectorAll("input,select,textarea")){if(!e.reportValidity())return;}index=Math.min(3,index+1);render(true);};
 prev.onclick=()=>{index=Math.max(0,index-1);render(true);};
 form.addEventListener("invalid",e=>{const i=steps.findIndex(s=>s.contains(e.target));if(i>=0&&i!==index){index=i;render();}},true);
 form.addEventListener("submit",e=>{if(index!==3){e.preventDefault();e.stopImmediatePropagation();next.click();}},true);
 form.addEventListener("reset",()=>{index=0;setTimeout(()=>render(),0);});render();
});