/* Mapa de regiões: seleção visual, sem interpretação clínica. */
document.addEventListener("DOMContentLoaded",()=>{
 const select=document.getElementById("local-foto-galeria");
 if(!select)return;
 const panel=document.createElement("fieldset");panel.className="ps-foot-map";
 const legend=document.createElement("legend");legend.textContent="Seleção visual da região";panel.append(legend);
 const hint=document.createElement("p");hint.textContent="Escolha a região fotografada. O desenho é apenas uma referência anatômica.";panel.append(hint);
 const grid=document.createElement("div");grid.className="ps-foot-grid";panel.append(grid);
 const regions=[["dedos","Dedos"],["entre_dedos","Entre os dedos"],["planta","Planta"],["calcanhar","Calcanhar"],["dorso","Dorso"]];
 for(const side of ["esquerdo","direito"]){
  const foot=document.createElement("div");foot.className="ps-foot-column";
  const title=document.createElement("h3");title.textContent="Pé "+side;foot.append(title);
  for(const [key,label] of regions){
   const suffix=key==="planta"?(side==="direito"?"direita":"esquerda"):side;
   const value=key+"_"+suffix;
   const btn=document.createElement("button");btn.type="button";btn.className="ps-region";btn.dataset.region=value;btn.textContent=label;btn.setAttribute("aria-label",label+" — pé "+side);btn.setAttribute("aria-pressed","false");
   btn.addEventListener("click",()=>{select.value=value;select.dispatchEvent(new Event("change",{bubbles:true}));});foot.append(btn);
  }grid.append(foot);
 }
 const sync=()=>panel.querySelectorAll("[data-region]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.region===select.value)));
 select.addEventListener("change",sync);select.after(panel);sync();
});

document.addEventListener("DOMContentLoaded",()=>{
 const side=document.getElementById("pe-observado"),region=document.getElementById("regiao-pe");if(!side||!region)return;
 const panel=document.createElement("fieldset");panel.className="ps-foot-map ps-inspecao-mapa";
 const legend=document.createElement("legend");legend.textContent="Mapa visual dos pés";panel.append(legend);
 const hint=document.createElement("p");hint.textContent="Escolha o pé e a região. Você também pode usar os campos de seleção abaixo.";panel.append(hint);
 const grid=document.createElement("div");grid.className="ps-foot-grid";panel.append(grid);
 const outline='<path d="M35 63 Q18 85 32 117 Q45 143 36 165 Q31 193 60 194 Q88 194 84 165 Q75 141 92 110 Q110 77 84 60 Q60 45 35 63Z"/><ellipse cx="83" cy="33" rx="13" ry="21"/><ellipse cx="60" cy="30" rx="9" ry="15"/><ellipse cx="43" cy="35" rx="8" ry="13"/><ellipse cx="29" cy="44" rx="7" ry="11"/><ellipse cx="19" cy="56" rx="6" ry="9"/>';
 for(const value of ["esquerdo","direito"]){
 const col=document.createElement("div");col.className="ps-foot-column";const title=document.createElement("h3");title.textContent="Pé "+value;col.append(title);
 const picture=document.createElement("div");picture.className="ps-foot-desenho";picture.setAttribute("aria-hidden","true");picture.innerHTML='<svg viewBox="0 0 120 210" width="120" height="210"><g transform="'+(value==="direito"?"translate(120 0) scale(-1 1)":"translate(0 0)")+'" fill="#d9eee7" stroke="#14675f" stroke-width="2">'+outline+'<path d="M33 64 Q62 81 88 64 M38 145 Q60 133 82 145" fill="none" stroke-dasharray="4 3"/></g></svg>';col.append(picture);
 for(const [key,label] of [["dedos","Dedos"],["planta","Planta"],["calcanhar","Calcanhar"],["entre_dedos","Entre os dedos"],["dorso","Dorso (parte superior)"]]){
 const b=document.createElement("button");b.type="button";b.className="ps-region";b.dataset.side=value;b.dataset.area=key;b.textContent=label;b.setAttribute("aria-label",label+" do pé "+value);b.onclick=()=>{if(side.value!==value){for(const o of region.options)o.selected=false;side.value=value;}const opt=[...region.options].find(o=>o.value===key);if(opt)opt.selected=!opt.selected;side.dispatchEvent(new Event("change",{bubbles:true}));region.dispatchEvent(new Event("change",{bubbles:true}));};col.append(b);
 }grid.append(col);}
 function sync(){panel.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.side===side.value&&[...region.selectedOptions].some(o=>o.value===b.dataset.area))));}
 side.addEventListener("change",sync);region.addEventListener("change",sync);side.closest(".form-grid").before(panel);side.form?.addEventListener("reset",()=>setTimeout(sync,0));sync();
});
