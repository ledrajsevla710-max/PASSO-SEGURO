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
