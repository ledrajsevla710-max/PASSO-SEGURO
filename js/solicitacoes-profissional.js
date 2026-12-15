document.addEventListener("DOMContentLoaded",()=>{
const root=document.getElementById("ps-solicitacoes");if(!root)return;
const btn=root.querySelector("button"),status=root.querySelector("[role=status]"),list=root.querySelector("ul");
const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
async function carregar(){
btn.disabled=true;list.replaceChildren();status.textContent="Consultando vínculos…";
try{
const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();
const {data:p,error:pe}=await db.from("profissionais").select("status").eq("id",user.id).maybeSingle();if(pe||p?.status!=="ativo")throw Error();
const {data,error}=await db.from("vinculos_profissionais").select("id,status,created_at,iniciador_id").eq("profissional_id",user.id).in("status",["pendente","ativo"]).order("created_at",{ascending:false}).limit(100);if(error)throw error;
const total=document.getElementById("total-pacientes");if(total)total.textContent=String((data||[]).filter(v=>v.status==="ativo").length)+(data?.length===100?"+":"");
for(const item of data||[]){
const li=document.createElement("li");li.textContent=(item.status==="pendente"?"Solicitação pendente":"Vínculo ativo")+" — "+new Date(item.created_at).toLocaleDateString("pt-BR")+" — "+item.id;
const actions=[];if(item.status==="pendente"&&item.iniciador_id&&item.iniciador_id!==user.id)actions.push(["Aceitar","aceitar"],["Recusar","recusar"]);actions.push([item.status==="ativo"?"Encerrar":"Cancelar","encerrar"]);
for(const [label,acao] of actions){
const b=document.createElement("button");b.type="button";b.textContent=label;b.className="botao-profissional";
b.onclick=async()=>{if(!confirm(label+" este vínculo?"))return;li.querySelectorAll("button").forEach(x=>x.disabled=true);try{const {error}=await db.rpc("responder_vinculo",{p_id:item.id,p_acao:acao});if(error)throw error;await carregar();}catch{status.textContent="Não foi possível confirmar a alteração. Atualize a lista.";li.querySelectorAll("button").forEach(x=>x.disabled=false);}};li.append(b);
}list.append(li);}
status.textContent=data?.length?"Vínculos encontrados. Nenhum dado clínico foi carregado.":"Nenhum vínculo pendente ou ativo.";
}catch{status.textContent="Não foi possível consultar os vínculos.";}finally{btn.disabled=false;}
}btn.addEventListener("click",carregar);carregar();
});