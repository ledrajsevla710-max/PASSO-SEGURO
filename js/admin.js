document.addEventListener("DOMContentLoaded",()=>{
const db=window.supabaseClient, status=document.getElementById("status"), painel=document.getElementById("painel"), lista=document.getElementById("lista"), auditoria=document.getElementById("auditoria");
const add=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;};
async function carregar(){
painel.hidden=true;lista.replaceChildren();auditoria.replaceChildren();status.textContent="Verificando autorização…";
try{
const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();
const {data:a,error:ae}=await db.from("ps_administradores").select("id").eq("id",user.id).maybeSingle();if(ae||!a)throw Error();
const {data,error}=await db.from("profissionais").select("id,nome_completo,conselho,registro_profissional,uf,status").order("created_at",{ascending:false}).limit(100);if(error)throw error;
for(const p of data||[]){
const card=document.createElement("article");lista.append(card);add(card,"h3",p.nome_completo);add(card,"p",[p.conselho,p.registro_profissional,p.uf,p.status].filter(Boolean).join(" — "));
if(p.id===user.id)continue;
for(const [label,next] of [["Aprovar","ativo"],["Rejeitar","rejeitado"],["Suspender","suspenso"]]){
if(next===p.status)continue;const b=add(card,"button",label);b.type="button";b.onclick=async()=>{if(!confirm(label+" este cadastro? Confirme a conferência institucional."))return;card.querySelectorAll("button").forEach(x=>x.disabled=true);try{const {data,error}=await db.from("profissionais").update({status:next}).eq("id",p.id).eq("status",p.status).select("id,status").single();if(error||data?.status!==next)throw Error();await carregar();}catch{status.textContent="Alteração não confirmada. Atualize a lista.";}};}
}
const {data:logs,error:le}=await db.from("ps_auditoria_profissional").select("profissional_id,status_anterior,status_novo,registrado_em").order("registrado_em",{ascending:false}).limit(100);if(le)throw le;
for(const l of logs||[])add(auditoria,"p",new Date(l.registrado_em).toLocaleString("pt-BR")+" — "+l.profissional_id+" — "+l.status_anterior+" → "+l.status_novo);
painel.hidden=false;status.textContent="Acesso administrativo autorizado.";
}catch{status.textContent="Acesso não autorizado ou indisponível.";lista.replaceChildren();auditoria.replaceChildren();}
}
document.getElementById("atualizar").onclick=carregar;carregar();
});