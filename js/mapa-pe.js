/* Mapa visual: uma única seleção de regiões, sincronizada com a lista acessível
   e com o mapa disponível na etapa de fotografias. O destaque não é diagnóstico. */
document.addEventListener("DOMContentLoaded",()=>{
 const form=document.getElementById("form-inspecao"),primary=document.getElementById("ps-mapa-inspecao"),photo=document.getElementById("ps-mapa-fotos"),status=document.getElementById("ps-mapa-status");
 if(!form||!primary||!photo)return;
 const checks=[...form.querySelectorAll('input[name="regiao_pe"]')];
 const byValue=new Map(checks.map(c=>[c.value,c]));
 const ns="http://www.w3.org/2000/svg";
 // Ilustração original, de referência: não representa a anatomia individual.
 // A mesma imagem contém as duas vistas distintas; a janela SVG recorta cada uma.
 const imageUrl="assets/imagens/pe-vistas-anatomicas.webp?rev=65";
 const plantar=[
  ["dedos","Dedos","M218 196 C219 168 209 150 214 123 C220 57 251 12 293 12 C335 8 354 34 351 77 C354 40 384 20 408 30 C433 35 432 68 424 91 C439 52 464 57 479 76 C497 94 485 125 485 132 C500 100 523 104 535 125 C546 142 534 169 534 172 C561 150 579 181 581 213 C585 236 578 248 576 264 Q546 256 512 225 Q475 189 418 183 Q365 164 329 188 Q268 205 218 196 Z",400,107],
  ["entre_dedos","Entre os dedos","M218 196 Q268 205 329 188 Q365 164 418 183 Q475 189 512 225 Q546 256 576 264 L581 302 Q543 288 501 258 Q462 223 412 218 Q359 196 329 222 Q263 245 211 237 Z",400,241],
  ["planta","Planta","M211 237 Q263 245 329 222 Q359 196 412 218 Q462 223 501 258 Q543 288 581 302 C603 359 585 427 567 490 C551 552 536 621 533 695 Q451 664 376 688 Q311 695 264 680 C264 613 251 575 249 507 C245 448 211 363 206 309 C204 280 207 254 211 237 Z",400,465],
  ["calcanhar","Calcanhar","M264 680 Q311 695 376 688 Q451 664 533 695 C527 756 541 817 525 880 C511 959 463 1009 395 1010 C328 1009 292 959 282 891 C271 828 283 796 272 756 Q264 715 264 680 Z",400,850]
 ];
 const dorsal=[
  ["dorso","Dorso","M942 278 C936 244 942 199 968 189 C988 182 1002 200 1006 228 C994 193 984 155 1007 127 C1020 111 1036 114 1052 137 C1038 101 1043 74 1068 64 C1094 52 1111 79 1118 107 C1106 64 1111 34 1140 33 C1175 30 1187 57 1185 96 C1187 46 1213 14 1250 17 C1307 20 1322 74 1316 139 C1308 195 1310 226 1318 272 C1328 334 1301 425 1286 494 C1274 553 1272 620 1268 685 C1268 745 1249 779 1246 818 Q1120 855 988 818 C990 745 978 695 973 624 C962 566 952 508 941 456 C929 396 923 343 942 278 Z",1125,492]
 ];
 const val=(area,side)=>area+"_"+(area==="planta"?(side==="direito"?"direita":"esquerda"):side);
 const all=[];
 function makeTarget(svg,area,label,d,side,x,y,mirror,photoMode){
  const key=val(area,side),input=byValue.get(key);if(!input)return;
  const group=document.createElementNS(ns,"g");group.classList.add("ps-mapa-alvo");group.setAttribute("role",photoMode?"button":"checkbox");group.setAttribute("tabindex","0");
  group.setAttribute("aria-label",(photoMode?"Fotografar ":"")+label+" — pé "+side);group.dataset.regiao=key;
  const path=document.createElementNS(ns,"path");path.setAttribute("d",d);path.setAttribute("class","ps-mapa-hit");if(mirror)path.setAttribute("transform",mirror);
  const text=document.createElementNS(ns,"text");text.setAttribute("x",String(x));text.setAttribute("y",String(y));text.setAttribute("class","ps-mapa-rotulo");text.textContent=label;
  const mark=document.createElementNS(ns,"text");mark.setAttribute("x",String(area==="entre_dedos"?x+155:x));mark.setAttribute("y",String(area==="entre_dedos"?y:y+42));mark.setAttribute("class","ps-mapa-marca");mark.setAttribute("aria-hidden","true");mark.textContent="✓";
  group.append(path,text,mark);svg.append(group);all.push([group,input,photoMode]);
  const activate=()=>{if(input.disabled)return;input.checked=photoMode?true:!input.checked;input.dispatchEvent(new Event("change",{bubbles:true}));
   if(photoMode&&input.checked){const select=document.getElementById("ps-foto-local");if(select)select.value=input.value;const detail=photo.closest("details");if(detail)detail.open=false;document.getElementById("ps-foto-local")?.focus();}
  };
  group.addEventListener("click",activate);group.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate();}});
 }
 function view(col,side,kind,photoMode){
  const isDorso=kind==="dorso",viewName=isDorso?"Vista de cima (dorso)":"Vista de baixo (planta)";
  const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox",isDorso?"900 0 450 1024":"180 0 450 1024");svg.classList.add("ps-mapa-svg");svg.setAttribute("role","group");svg.setAttribute("aria-label",viewName+" — pé "+side);
  const mirror=side==="direito"?`translate(${isDorso?2250:810} 0) scale(-1 1)`:"";
  const img=document.createElementNS(ns,"image");img.setAttribute("href",imageUrl);img.setAttribute("x","0");img.setAttribute("y","0");img.setAttribute("width","1536");img.setAttribute("height","1024");img.setAttribute("aria-hidden","true");img.setAttribute("class","ps-mapa-anatomia");if(mirror)img.setAttribute("transform",mirror);svg.append(img);
  for(const [area,label,d,x,y] of (isDorso?dorsal:plantar))makeTarget(svg,area,label,d,side,x,y,mirror,photoMode);
  col.append(svg);
 }
 function render(host,photoMode){
  // A planta é observada de baixo: a ordem visual se inverte em relação ao dorso.
  // O nome, a imagem e o valor clínico do lado permanecem juntos.
  for(const kind of ["planta","dorso"]){
   const section=document.createElement("section");section.className="ps-mapa-vista-grupo";
   const heading=document.createElement("h4");heading.className="ps-mapa-vista";heading.textContent=kind==="planta"?"Vista de baixo (planta)":"Vista de cima (dorso)";
   const grid=document.createElement("div");grid.className="ps-mapa-grid";
   const sides=kind==="planta"?["direito","esquerdo"]:["esquerdo","direito"];
   for(const side of sides){
    const col=document.createElement("div");col.className="ps-mapa-col";col.dataset.lado=side;col.dataset.vista=kind;
    const title=document.createElement("h4");title.textContent=side==="esquerdo"?"Pé esquerdo":"Pé direito";col.append(title);
    view(col,side,kind,photoMode);grid.append(col);
   }
   section.append(heading,grid);host.append(section);
  }
 }
 function sync(){
  for(const [g,c,photoMode] of all){g.setAttribute(photoMode?"aria-pressed":"aria-checked",String(c.checked));g.setAttribute("aria-disabled",String(c.disabled));g.setAttribute("tabindex",c.disabled?"-1":"0");}
  if(status){const n=checks.filter(c=>c.checked&&!c.disabled).length;status.textContent=n?n+" "+(n===1?"região selecionada":"regiões selecionadas"):"Nenhuma região selecionada.";}
 }
 render(primary,false);render(photo,true);form.addEventListener("change",e=>{if(e.target?.name==="regiao_pe")sync();});
 form.addEventListener("reset",()=>queueMicrotask(sync));sync();
});
