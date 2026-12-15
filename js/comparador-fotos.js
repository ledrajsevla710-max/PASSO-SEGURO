/* Comparação documental de fotografias da mesma região. */
document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("ps-comparador");if(!root)return;
 const db=window.PASSO_SEGURO?.supabaseClient||window.supabaseClient;
 const api=window.PassoSeguroFotos;
 const region=root.querySelector("#ps-comp-regiao"),a=root.querySelector("#ps-comp-a"),b=root.querySelector("#ps-comp-b"),out=root.querySelector("#ps-comp-imagens"),status=root.querySelector("#ps-comp-status"),button=root.querySelector("button");
 let rows=[],version=0;
 for(const key of ["planta_direita","planta_esquerda","calcanhar_direito","calcanhar_esquerdo","dedos_direito","dedos_esquerdo","dorso_direito","dorso_esquerdo","entre_dedos_direito","entre_dedos_esquerdo"])region.add(new Option(api.traduzirLocal(key),key));
 function clear(){version++;out.replaceChildren();button.disabled=true;}
 function validate(){clear();const x=rows.find(r=>r.id===a.value),y=rows.find(r=>r.id===b.value);button.disabled=!(x&&y&&x.id!==y.id&&x.inspecoes.data_inspecao.slice(0,10)!==y.inspecoes.data_inspecao.slice(0,10));}
 async function load(){
  clear();rows=[];a.replaceChildren(new Option("Selecione",""));b.replaceChildren(new Option("Selecione",""));const token=version;
  if(!region.value){status.textContent="Escolha uma região.";return;}
  status.textContent="Consultando registros...";
  try{
   const {data:auth,error:ae}=await db.auth.getUser();if(ae||!auth?.user)throw Error();
   const {data,error}=await db.from("fotos_inspecao").select("id,created_at,inspecoes!inner(data_inspecao,paciente_id)").eq("local_pe",region.value).eq("inspecoes.paciente_id",auth.user.id).order("created_at",{ascending:false}).limit(200);
   if(token!==version)return;if(error)throw error;rows=data||[];
   for(const [i,r] of rows.entries()){const label=new Date(r.inspecoes.data_inspecao).toLocaleString("pt-BR")+" — foto "+(i+1);a.add(new Option(label,r.id));b.add(new Option(label,r.id));}
   status.textContent=rows.length<2?"Ainda não há duas fotografias nesta região.":"Escolha duas fotografias de inspeções em datas diferentes.";
  }catch{if(token===version)status.textContent="Não foi possível consultar os registros.";}
 }
 region.addEventListener("change",load);a.addEventListener("change",validate);b.addEventListener("change",validate);
 root.querySelector("#ps-comp-atualizar").addEventListener("click",load);
 button.addEventListener("click",async()=>{
  if(button.disabled)return;const token=++version;out.replaceChildren();status.textContent="Carregando imagens privadas...";
  try{
   const selected=[a.value,b.value].map(id=>rows.find(r=>r.id===id)).sort((x,y)=>new Date(x.inspecoes.data_inspecao)-new Date(y.inspecoes.data_inspecao));
   const urls=await Promise.all(selected.map(r=>api.obterUrl(r.id,120)));if(token!==version)return;
   selected.forEach((r,i)=>{const fig=document.createElement("figure"),img=document.createElement("img"),cap=document.createElement("figcaption");img.src=urls[i];img.referrerPolicy="no-referrer";img.alt=api.traduzirLocal(region.value);cap.textContent=(i===0?"Registro anterior: ":"Registro posterior: ")+new Date(r.inspecoes.data_inspecao).toLocaleString("pt-BR");img.addEventListener("error",()=>{img.remove();cap.textContent+=" — imagem indisponível; compare novamente.";});fig.append(img,cap);out.append(fig);});status.textContent="Comparação documental. Diferenças de luz e posição podem alterar a aparência.";
  }catch{if(token===version)status.textContent="Não foi possível carregar as imagens.";}
 });
 document.querySelectorAll("[data-page]").forEach(el=>el.addEventListener("click",()=>{if(el.dataset.page!=="fotos"){clear();region.value="";rows=[];a.replaceChildren(new Option("Selecione",""));b.replaceChildren(new Option("Selecione",""));status.textContent="Escolha uma região.";}}));
});
