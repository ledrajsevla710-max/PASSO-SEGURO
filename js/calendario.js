document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("ps-calendario");if(!root)return;
 const db=window.PASSO_SEGURO?.supabaseClient||window.supabaseClient;
 const grid=root.querySelector(".ps-calendar-grid"),title=root.querySelector("h3"),status=root.querySelector("[role=status]");
 let month=new Date();month.setDate(1);month.setHours(0,0,0,0);let version=0;
 const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
 async function render(){
  const token=++version,start=new Date(month),end=new Date(start.getFullYear(),start.getMonth()+1,1),today=key(new Date());
  title.textContent=start.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});grid.replaceChildren();status.textContent="Consultando registros...";
  try{
   const {data:auth,error:ae}=await db.auth.getUser();if(ae||!auth?.user)throw Error();
   const days=new Set();let offset=0;
   while(true){
    const {data,error}=await db.from("inspecoes").select("id,data_inspecao").eq("paciente_id",auth.user.id).gte("data_inspecao",start.toISOString()).lt("data_inspecao",end.toISOString()).order("id").range(offset,offset+499);
    if(token!==version)return;if(error)throw error;
    for(const row of data||[])days.add(key(new Date(row.data_inspecao)));
    if(!data||data.length<500)break;offset+=500;
   }
   for(const day of ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"]){const el=document.createElement("strong");el.textContent=day;grid.append(el);}
   for(let i=0;i<start.getDay();i++)grid.append(document.createElement("span"));
   for(let d=1;d<=new Date(start.getFullYear(),start.getMonth()+1,0).getDate();d++){
    const date=key(new Date(start.getFullYear(),start.getMonth(),d)),el=document.createElement("span"),recorded=days.has(date);
    el.className="ps-calendar-day"+(recorded?" recorded":"")+(date===today?" today":"");el.textContent=d+(recorded?" ✓":"");el.setAttribute("aria-label",date+" — "+(recorded?"Com registro":date>today?"Data futura":"Sem registro no aplicativo"));grid.append(el);
   }
   status.textContent=days.size+" dia(s) com inspeção registrada neste mês.";
  }catch{if(token===version)status.textContent="Não foi possível consultar o calendário. Atualize para tentar novamente.";}
 }
 root.querySelectorAll("[data-month]").forEach(b=>b.addEventListener("click",()=>{month.setMonth(month.getMonth()+Number(b.dataset.month));render();}));
 document.querySelectorAll('[data-page="inicio"]').forEach(b=>b.addEventListener("click",render));
 render();
});