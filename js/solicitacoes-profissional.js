document.addEventListener("DOMContentLoaded",()=>{
const root=document.getElementById("ps-solicitacoes");if(!root)return;
const btn=root.querySelector("button"),status=root.querySelector("[role=status]"),list=root.querySelector("ul");
const ativos=root.querySelector("#ps-lista-vinculos-ativos"),acordeao=root.querySelector("#ps-vinculos-ativos");
const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
const aviso=document.getElementById("ps-novas-solicitacoes"),texto=document.getElementById("ps-novas-solicitacoes-texto"),ver=document.getElementById("ps-ver-solicitacoes");
let consultaAviso=0;
async function consultarAviso(){
 if(!aviso||!texto||document.hidden)return;
 const n=++consultaAviso;
 try{
  const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();
  const {data:p,error:pe}=await db.from("profissionais").select("status").eq("id",user.id).maybeSingle();if(pe||p?.status!=="ativo")throw Error();
  const {count,error}=await db.from("vinculos_profissionais").select("id",{count:"exact",head:true}).eq("profissional_id",user.id).eq("status","pendente").neq("iniciador_id",user.id);
  if(error||!Number.isInteger(count))throw Error();
  if(n!==consultaAviso)return;
  const novoTexto=count===1?"Um paciente solicitou seu acompanhamento.":"Você tem "+count+" solicitações recebidas aguardando resposta.";
  if(count>0&&texto.textContent!==novoTexto)texto.textContent=novoTexto;
  aviso.hidden=count===0;
 }catch{if(n===consultaAviso)aviso.hidden=true;}
}
ver?.addEventListener("click",()=>setTimeout(()=>root.scrollIntoView({block:"start"}),0));
document.addEventListener("visibilitychange",()=>{if(!document.hidden)consultarAviso();});
window.addEventListener("focus",consultarAviso);
document.addEventListener("ps-vinculos-atualizados",consultarAviso);
db?.auth?.onAuthStateChange?.(event=>{if(event==="SIGNED_OUT"){++consultaAviso;if(aviso)aviso.hidden=true;}});
setInterval(consultarAviso,30000);
consultarAviso();
async function carregar(){
btn.disabled=true;list.replaceChildren();ativos?.replaceChildren();status.textContent="Consultando vínculos…";
try{
const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();
const {data:p,error:pe}=await db.from("profissionais").select("status").eq("id",user.id).maybeSingle();if(pe||p?.status!=="ativo")throw Error();
const {data,error}=await db.rpc("listar_vinculos_profissional");if(error)throw error;
const total=document.getElementById("total-pacientes");if(total)total.textContent=String((data||[]).filter(v=>v.status==="ativo").length)+(data?.length===100?"+":"");
for(const item of data||[]){
const li=document.createElement("li");li.className="ps-vinculo-card";const nome=document.createElement("strong");nome.textContent=item.nome;const detalhe=document.createElement("p");detalhe.textContent=(item.status==="ativo"?"Vínculo ativo":item.iniciador_id===user.id?"Aguardando resposta do paciente":"Aguardando sua resposta")+" · Solicitado em "+new Date(item.created_at).toLocaleDateString("pt-BR");li.append(nome,detalhe);
const details=document.createElement("details");details.className="ps-vinculo-acoes";const summary=document.createElement("summary");summary.textContent="Opções do vínculo";details.append(summary);
const actions=[];if(item.status==="pendente"&&item.iniciador_id&&item.iniciador_id!==user.id)actions.push(["Aceitar","aceitar"],["Recusar","recusar"]);actions.push([item.status==="ativo"?"Encerrar":"Cancelar","encerrar"]);
for(const [label,acao] of actions){
const b=document.createElement("button");b.type="button";b.textContent=label;b.className=acao==="aceitar"?"botao-profissional":"ps-vinculo-secundario";
b.onclick=async()=>{if(!confirm(label+" este vínculo?"))return;li.querySelectorAll("button").forEach(x=>x.disabled=true);try{const {error}=await db.rpc("responder_vinculo",{p_id:item.id,p_acao:acao});if(error)throw error;await carregar();document.dispatchEvent(new Event('ps-vinculos-atualizados'));}catch{status.textContent="Não foi possível confirmar a alteração. Atualize a lista.";li.querySelectorAll("button").forEach(x=>x.disabled=false);}};if(acao==="aceitar")li.append(b);else details.append(b);
}li.append(details);(item.status==="ativo"&&ativos?ativos:list).append(li);}
const pendentes=(data||[]).filter(v=>v.status==="pendente").length;if(acordeao)acordeao.hidden=!(data||[]).some(v=>v.status==="ativo");status.textContent=pendentes?pendentes+" solicitação(ões) pendente(s).":"Nenhuma solicitação pendente.";
}catch{status.textContent="Não foi possível consultar os vínculos.";}finally{btn.disabled=false;}
}btn.addEventListener("click",carregar);document.querySelectorAll('[data-secao="pacientes"]').forEach(b=>b.addEventListener("click",carregar));carregar();
});