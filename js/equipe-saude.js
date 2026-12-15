document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("painel-profissional-paciente");if(!root)return;
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
 const status=root.querySelector("[role=status]"),list=root.querySelector("ul"),refresh=root.querySelector("button");let version=0;
 const labels={pendente:"Aguardando aceitação",ativo:"Vínculo ativo",rejeitado:"Solicitação recusada",encerrado:"Vínculo encerrado"};
 async function load(){const v=++version;list.replaceChildren();status.textContent="Consultando seus vínculos…";refresh.disabled=true;
 try{if(!db)throw Error();const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();const {data,error}=await db.from("vinculos_profissionais").select("id,status,created_at,profissional_id,iniciador_id").eq("paciente_id",user.id).order("created_at",{ascending:false}).limit(100);if(error)throw error;if(v!==version)return;
 for(const item of data||[]){const li=document.createElement("li"),title=document.createElement("strong"),p=document.createElement("p");title.textContent=labels[item.status]||"Situação não reconhecida";p.textContent="Solicitação registrada em "+new Date(item.created_at).toLocaleDateString("pt-BR");li.append(title,p);
 const actions=[];if(item.status==="pendente"&&item.iniciador_id&&item.iniciador_id!==user.id)actions.push(["aceitar","Aceitar"],["recusar","Recusar"]);if(["pendente","ativo"].includes(item.status))actions.push(["encerrar",item.status==="ativo"?"Encerrar vínculo":"Cancelar solicitação"]);
 for(const [acao,label] of actions){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",async()=>{if(!window.confirm(label+"?"))return;for(const x of li.querySelectorAll("button"))x.disabled=true;try{const {error}=await db.rpc("responder_vinculo",{p_id:item.id,p_acao:acao});if(error)throw error;await load();}catch{status.textContent="Não foi possível alterar o vínculo.";for(const x of li.querySelectorAll("button"))x.disabled=false;}});li.append(b);}list.append(li);}
 status.textContent=data?.length?"Vínculos registrados. Consulte as ações disponíveis.":"Você ainda não possui vínculos registrados.";
 }catch{if(v===version)status.textContent="Não foi possível consultar seus vínculos. Tente novamente.";}finally{if(v===version)refresh.disabled=false;}}
 const field=root.querySelector("#ps-prof-escolha");
 const search=document.createElement("input");search.type="search";search.placeholder="Nome, especialidade, cidade ou UF";search.setAttribute("aria-label","Pesquisar profissional");
 const catalog=document.createElement("ul"),message=document.createElement("p"),btn=document.createElement("button");
 message.setAttribute("role","status");btn.type="button";btn.className="btn-secundario";btn.textContent="Atualizar catálogo";
 const host=field?.closest("fieldset");if(host){host.before(search,btn,message,catalog);host.remove();}else root.append(search,btn,message,catalog);
 const consent=document.createElement("button"),consentStatus=document.createElement("p");consent.type="button";consent.textContent="Autorizar minha inclusão no catálogo de pacientes";consentStatus.setAttribute("role","status");root.append(consent,consentStatus);
 let publicado=false;async function consultarConsentimento(){consent.disabled=true;try{const {data,error}=await db.rpc("visibilidade_paciente");if(error)throw error;publicado=data===true;consent.textContent=publicado?"Retirar meu perfil do catálogo":"Autorizar minha inclusão no catálogo de pacientes";consentStatus.textContent=publicado?"Seu nome e cidade podem ser encontrados por profissionais aprovados.":"Seu perfil não está publicado.";consent.disabled=false;}catch{consentStatus.textContent="Catálogo indisponível.";}}
 consent.addEventListener("click",async()=>{consent.disabled=true;try{const {error}=await db.rpc("publicar_paciente",{p_publicar:!publicado});if(error)throw error;await consultarConsentimento();}catch{consentStatus.textContent="Não foi possível alterar a autorização.";consent.disabled=false;}});
 document.querySelectorAll('[data-page="profissional"]').forEach(b=>b.addEventListener("click",consultarConsentimento));
 let entries=[],catalogVersion=0,ready=false;
 const normalize=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR");
 function render(){if(!ready)return;catalog.replaceChildren();const terms=normalize(search.value).trim().split(/\s+/).filter(Boolean);
 for(const p of entries.filter(p=>terms.every(t=>normalize([p.nome_exibicao,p.especialidade,p.cidade,p.uf].filter(Boolean).join(" ")).includes(t)))){
 const li=document.createElement("li"),name=document.createElement("strong"),detail=document.createElement("p");
 name.textContent=p.nome_exibicao;detail.textContent=[p.especialidade,[p.cidade,p.uf].filter(Boolean).join("/")].filter(Boolean).join(" — ");const b=document.createElement("button");b.type="button";b.textContent="Solicitar acompanhamento";b.addEventListener("click",async()=>{b.disabled=true;try{const {error}=await db.rpc("solicitar_vinculo",{p_profissional:p.id,p_paciente:null});if(error)throw error;b.textContent="Solicitação enviada";load();}catch{b.disabled=false;message.textContent="Não foi possível enviar. Verifique se já existe um vínculo.";}});li.append(name,detail,b);catalog.append(li);}
 message.textContent=catalog.children.length?catalog.children.length+" profissionais encontrados.":"Nenhum profissional encontrado.";
 }
 async function loadCatalog(){const v=++catalogVersion;ready=false;entries=[];catalog.replaceChildren();btn.disabled=true;message.textContent="Consultando catálogo…";
 try{if(!db)throw Error();const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();
 const rows=[];for(let offset=0;;offset+=100){const {data,error}=await db.from("catalogo_profissionais").select("id,nome_exibicao,especialidade,cidade,uf").eq("publicado",true).order("nome_exibicao").order("id").range(offset,offset+99);if(error)throw error;if(v!==catalogVersion)return;rows.push(...(data||[]));if(!data||data.length<100)break;}
 if(v!==catalogVersion)return;entries=rows;ready=true;render();
 }catch{if(v===catalogVersion)message.textContent="Catálogo indisponível. Nenhuma solicitação foi enviada.";}finally{if(v===catalogVersion)btn.disabled=false;}}
 search.addEventListener("input",render);btn.addEventListener("click",loadCatalog);
 document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.page==="profissional")loadCatalog();else{catalogVersion++;ready=false;entries=[];catalog.replaceChildren();message.textContent="";btn.disabled=false;}}));
 refresh.addEventListener("click",load);document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.page==="profissional")load();else{version++;list.replaceChildren();refresh.disabled=false;status.textContent="";}}));
});