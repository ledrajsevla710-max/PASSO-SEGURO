/* Galeria pública: navegação manual, sem dados de sessão e sem reprodução automática. */
document.addEventListener("DOMContentLoaded",()=>{
 const track=document.getElementById("ps-telas"),prev=document.getElementById("ps-galeria-anterior"),next=document.getElementById("ps-galeria-proxima"),status=document.getElementById("ps-galeria-posicao");
 if(!track||!prev||!next||!status)return;
 const items=[...track.querySelectorAll("figure")],controls=prev.parentElement;
 if(!items.length)return;
 controls.hidden=false;status.hidden=false;
 function update(){
  const max=Math.max(0,track.scrollWidth-track.clientWidth),offset=track.scrollLeft;
  prev.disabled=offset<=2;next.disabled=offset>=max-2;
  const left=track.getBoundingClientRect().left;
  const first=items.findIndex(item=>item.getBoundingClientRect().right>left+4);
  const last=items.reduce((n,item,i)=>item.getBoundingClientRect().left<left+track.clientWidth-4?i:n,0);
  const label=(first===last?"Tela "+(first+1):"Telas "+(first+1)+"–"+(last+1))+" de "+items.length;
  if(status.textContent!==label)status.textContent=label;
 }
 function advance(direction){
  const gap=items.length>1?items[1].offsetLeft-items[0].offsetLeft:items[0].offsetWidth;
  const reduced=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  track.scrollBy({left:direction*gap,behavior:reduced?"auto":"smooth"});
 }
 prev.onclick=()=>advance(-1);next.onclick=()=>advance(1);
 track.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update);
 update();
});
