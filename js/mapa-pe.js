/* Mapa visual: uma única seleção de regiões, sincronizada com a lista acessível
   e com o mapa disponível na etapa de fotografias. O destaque não é diagnóstico. */
document.addEventListener("DOMContentLoaded",()=>{
 const form=document.getElementById("form-inspecao"),primary=document.getElementById("ps-mapa-inspecao"),photo=document.getElementById("ps-mapa-fotos"),status=document.getElementById("ps-mapa-status");
 if(!form||!primary||!photo)return;
 const checks=[...form.querySelectorAll('input[name="regiao_pe"]')];
 const byValue=new Map(checks.map(c=>[c.value,c]));
 const ns="http://www.w3.org/2000/svg";
 const regions=[
  ["dedos","Dedos","M8 9H110V59H8Z",61,36],
  ["entre_dedos","Entre os dedos","M8 60H110V96H8Z",78,80],
  ["planta","Planta","M12 97H109V160H12Z",122,128],
  ["calcanhar","Calcanhar","M18 161H105V212H18Z",183,186]
 ];
 // Contorno esquemático preservado do mapa anterior, ampliado.
 const outline='<path d="M35 63 Q18 85 32 117 Q45 143 36 165 Q31 193 60 194 Q88 194 84 165 Q75 141 92 110 Q110 77 84 60 Q60 45 35 63Z"/><ellipse cx="83" cy="33" rx="13" ry="21"/><ellipse cx="60" cy="30" rx="9" ry="15"/><ellipse cx="43" cy="35" rx="8" ry="13"/><ellipse cx="29" cy="44" rx="7" ry="11"/><ellipse cx="19" cy="56" rx="6" ry="9"/>';
 const val=(area,side)=>area+"_"+(area==="planta"?(side==="direito"?"direita":"esquerda"):side);
 const all=[];
 function makeTarget(svg,area,label,d,side,y,textY,photoMode){
  const key=val(area,side),input=byValue.get(key);if(!input)return;
  const group=document.createElementNS(ns,"g");group.classList.add("ps-mapa-alvo");group.setAttribute("role",photoMode?"button":"checkbox");group.setAttribute("tabindex","0");
  group.setAttribute("aria-label",(photoMode?"Fotografar ":"")+label+" — pé "+side);group.dataset.regiao=key;
  const path=document.createElementNS(ns,"path");path.setAttribute("d",d);path.setAttribute("class","ps-mapa-hit");
  const text=document.createElementNS(ns,"text");text.setAttribute("x","60");text.setAttribute("y",String(textY));text.setAttribute("class","ps-mapa-rotulo");text.textContent=label;
  const mark=document.createElementNS(ns,"text");mark.setAttribute("x","104");mark.setAttribute("y",String(y));mark.setAttribute("class","ps-mapa-marca");mark.setAttribute("aria-hidden","true");mark.textContent="✓";
  group.append(path,text,mark);svg.append(group);all.push([group,input,photoMode]);
  const activate=()=>{if(input.disabled)return;input.checked=photoMode?true:!input.checked;input.dispatchEvent(new Event("change",{bubbles:true}));
   if(photoMode&&input.checked){const select=document.getElementById("ps-foto-local");if(select)select.value=input.value;const detail=photo.closest("details");if(detail)detail.open=false;document.getElementById("ps-foto-local")?.focus();}
  };
  group.addEventListener("click",activate);group.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate();}});
 }
 function render(host,photoMode){
  const grid=document.createElement("div");grid.className="ps-mapa-grid";
  for(const side of ["esquerdo","direito"]){
   const col=document.createElement("div");col.className="ps-mapa-col";
   const title=document.createElement("h4");title.textContent=side==="esquerdo"?"Pé esquerdo":"Pé direito";col.append(title);
   const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 120 292");svg.classList.add("ps-mapa-svg");svg.setAttribute("role","group");svg.setAttribute("aria-label","Regiões do pé "+side);
   const mirror=side==="direito"?"translate(120 0) scale(-1 1)":"";
   const plantar=document.createElementNS(ns,"g");plantar.setAttribute("transform",mirror);plantar.setAttribute("class","ps-mapa-contorno");plantar.setAttribute("aria-hidden","true");plantar.innerHTML=outline+'<path d="M33 64 Q62 81 88 64 M38 145 Q60 133 82 145" fill="none" stroke-dasharray="4 3"/>';svg.append(plantar);
   for(const [area,label,d,y,textY] of regions)makeTarget(svg,area,label,d,side,y,textY,photoMode);
   // Dorso: ilustração separada da face superior, sem selecionar planta por engano.
   const dorsal=document.createElementNS(ns,"g");dorsal.setAttribute("transform","translate(32 216) scale(.36) "+mirror);dorsal.setAttribute("class","ps-mapa-contorno");dorsal.setAttribute("aria-hidden","true");dorsal.innerHTML=outline;svg.append(dorsal);
   makeTarget(svg,"dorso","Dorso","M8 216H110V290H8Z",side,254,276,photoMode);
   col.append(svg);grid.append(col);
  }
  host.append(grid);
 }
 function sync(){
  for(const [g,c,photoMode] of all){g.setAttribute(photoMode?"aria-pressed":"aria-checked",String(c.checked));g.setAttribute("aria-disabled",String(c.disabled));g.setAttribute("tabindex",c.disabled?"-1":"0");}
  if(status){const n=checks.filter(c=>c.checked&&!c.disabled).length;status.textContent=n?n+" "+(n===1?"região selecionada":"regiões selecionadas"):"Nenhuma região selecionada.";}
 }
 render(primary,false);render(photo,true);form.addEventListener("change",e=>{if(e.target?.name==="regiao_pe")sync();});
 form.addEventListener("reset",()=>queueMicrotask(sync));sync();
});
