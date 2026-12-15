document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("painel-profissional-paciente");if(!root)return;
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
 const status=root.querySelector("[role=status]"),list=root.querySelector("ul"),refresh=root.querySelector("button");let version=0;
 const labels={pendente:"Aguardando aceitação",ativo:"Vínculo ativo",rejeitado:"Solicitação recusada",encerrado:"Vínculo encerrado"};
 async function load(){const v=++version;list.replaceChildren();status.textContent="Consultando seus vínculos…";refresh.disabled=true;
 try{if(!db)throw Error();const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();const {data,error}=await db.from("vinculos_profissionais").select("id,status,created_at,profissional_id").eq("paciente_id",user.id).order("created_at",{ascending:false}).limit(100);if(error)throw error;if(v!==version)return;
 for(const item of data||[]){const li=document.createElement("li"),title=document.createElement("strong"),p=document.createElement("p");title.textContent=labels[item.status]||"Situação não reconhecida";p.textContent="Solicitação registrada em "+new Date(item.created_at).toLocaleDateString("pt-BR");li.append(title,p);list.append(li);}
 status.textContent=data?.length?"Vínculos registrados. A identificação dos profissionais e o controle de autorizações serão liberados após revisão das permissões.":"Você ainda não possui vínculos registrados.";
 }catch{if(v===version)status.textContent="Não foi possível consultar seus vínculos. Tente novamente.";}finally{if(v===version)refresh.disabled=false;}}
 refresh.addEventListener("click",load);document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.page==="profissional")load();else{version++;list.replaceChildren();refresh.disabled=false;status.textContent="";}}));
});