document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("painel-profissional-paciente");if(!root)return;
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
 const status=root.querySelector("[role=status]"),list=root.querySelector("ul"),refresh=root.querySelector("button");let version=0;
 const labels={pendente:"Aguardando aceitação",ativo:"Vínculo ativo",rejeitado:"Solicitação recusada",encerrado:"Vínculo encerrado"};
 async function load(){const v=++version;list.replaceChildren();status.textContent="Consultando seus vínculos…";refresh.disabled=true;
 try{if(!db)throw Error();const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user)throw Error();const {data,error}=await db.from("vinculos_profissionais").select("id,status,created_at,profissional_id,iniciador_id").eq("paciente_id",user.id).order("created_at",{ascending:false}).limit(100);if(error)throw error;if(v!==version)return;
 for(const item of data||[]){const li=document.createElement("li"),title=document.createElement("strong"),p=document.createElement("p");title.textContent=labels[item.status]||"Situação não reconhecida";p.textContent="Solicitação registrada em "+new Date(item.created_at).toLocaleDateString("pt-BR");li.append(title,p);
 const actions=[];if(item.status==="pendente"&&item.iniciador_id&&item.iniciador_id!==user.id)actions.push(["aceitar","Aceitar"],["recusar","Recusar"]);if(["pendente","ativo"].includes(item.status))actions.push(["encerrar",item.status==="ativo"?"Encerrar vínculo":"Cancelar solicitação"]);
 for(const [acao,label] of actions){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",async()=>{if(!window.confirm(acao==="aceitar"?"Aceitar o vínculo e autorizar este profissional a consultar seu histórico de inspeções, alterações, observações, fotografias e informações de acompanhamento que você salvar no perfil? Você poderá revogar o compartilhamento depois.":label+"?"))return;for(const x of li.querySelectorAll("button"))x.disabled=true;try{const {error}=await db.rpc("responder_vinculo",{p_id:item.id,p_acao:acao});if(error)throw error;if(acao==="aceitar"){const {error:shareError}=await db.rpc("autorizar_historico_e_fotos",{p_id:item.id,p_autorizar:true});if(shareError){await load();status.textContent="Vínculo aceito. Confirme o compartilhamento pelo botão abaixo.";return;}}await load();}catch{status.textContent="Não foi possível alterar o vínculo.";for(const x of li.querySelectorAll("button"))x.disabled=false;}});li.append(b);}if(item.status==='ativo'){
   const share=document.createElement("button"),info=document.createElement("p"),legacy=document.createElement("button");
   share.type=legacy.type="button";share.disabled=true;legacy.hidden=true;
   share.textContent="Consultando compartilhamento…";legacy.textContent="Incluir fotos antigas no histórico";
   li.append(info,share,legacy);
   let estado=null;
   db.rpc("estado_fotos_vinculo",{p_id:item.id}).then(({data,error})=>{
     if(v!==version)return;
     if(error||!data){share.textContent="Compartilhamento indisponível";return;}
     estado=data;title.textContent=data.nome||title.textContent;
     info.textContent=data.historico?(data.autorizado?"Histórico e fotografias compartilhados.":"Histórico compartilhado. Novas fotos enviadas também serão disponibilizadas."):"Histórico e fotos não compartilhados.";
     share.textContent=data.historico?"Parar de compartilhar histórico":"Compartilhar histórico e fotos";
     share.disabled=!data.historico&&!data.disponivel;
     legacy.hidden=!(data.historico&&!data.autorizado&&data.disponivel);
   }).catch(()=>{share.textContent="Compartilhamento indisponível";});
   async function alterar(autorizar){
     if(!estado)return;
     const pergunta=autorizar?"Compartilhar o histórico, as fotografias e as informações de acompanhamento salvas no perfil com "+(estado.nome||"este profissional")+"? Você pode interromper quando desejar.":"Parar de compartilhar o histórico e as fotografias com este profissional?";
     if(!window.confirm(pergunta))return;
     share.disabled=legacy.disabled=true;
     try{
       const {error}=await db.rpc("autorizar_historico_e_fotos",{p_id:item.id,p_autorizar:autorizar});
       if(error)throw error;
       await load();
     }catch{status.textContent="Não foi possível alterar o compartilhamento. Tente novamente.";share.disabled=legacy.disabled=false;}
   }
   share.onclick=()=>alterar(!estado?.historico);
   legacy.onclick=()=>alterar(true);
 }list.append(li);}
 status.textContent=data?.length?"Vínculos registrados. Consulte as ações disponíveis.":"Você ainda não possui vínculos registrados.";
 }catch{if(v===version)status.textContent="Não foi possível consultar seus vínculos. Tente novamente.";}finally{if(v===version)refresh.disabled=false;}}
 const field=root.querySelector("#ps-prof-escolha");
 const search=document.createElement("input");search.type="search";search.placeholder="Nome, especialidade, cidade ou UF";search.setAttribute("aria-label","Pesquisar profissional");
 const catalog=document.createElement("ul"),message=document.createElement("p"),btn=document.createElement("button");
 message.setAttribute("role","status");btn.type="button";btn.className="btn-secundario";btn.textContent="Atualizar catálogo";
 const host=field?.closest("fieldset");if(host){host.before(search,btn,message,catalog);host.remove();}else root.append(search,btn,message,catalog);
 const consent=document.createElement("button"),consentStatus=document.createElement("p");consent.type="button";consent.textContent="Permitir que profissionais me encontrem";consentStatus.setAttribute("role","status");const privacidade=document.createElement("details"),resumo=document.createElement("summary");resumo.textContent="Visibilidade do meu perfil";privacidade.append(resumo,consentStatus,consent);root.append(privacidade);
 const homeConsent=document.getElementById("ps-visibilidade-inicio"),homeStatus=document.getElementById("ps-visibilidade-inicio-texto");
 let publicado=null,alterando=false,versaoConsentimento=0;
 function mostrarConsentimento(){
  if(publicado===null){consent.disabled=true;if(homeConsent)homeConsent.hidden=true;return;}
  consent.textContent=publicado?"Ocultar meu perfil da pesquisa":"Permitir que profissionais me encontrem";
  consentStatus.textContent=publicado?"Seu nome e cidade podem ser encontrados por profissionais aprovados.":"Permita que profissionais aprovados encontrem seu nome e cidade. Seus registros e fotos permanecem privados.";
  consent.disabled=alterando;
  if(homeConsent){homeConsent.disabled=alterando;homeConsent.hidden=publicado;}
  if(homeStatus)homeStatus.textContent=publicado?"Seu perfil pode ser encontrado por profissionais aprovados.":"Profissionais aprovados poderão encontrar seu nome e cidade para solicitar acompanhamento. Seus registros e fotos ficam privados.";
 }
 async function consultarConsentimento({abrir=false}={}){
  if(alterando)return;const n=++versaoConsentimento;consent.disabled=true;if(homeConsent)homeConsent.disabled=true;
  try{
   const {data,error}=await db.rpc("visibilidade_paciente");if(n!==versaoConsentimento)return;if(error||typeof data!=="boolean")throw error||Error();
   publicado=data;if(abrir)privacidade.open=!publicado;mostrarConsentimento();
  }catch{if(n!==versaoConsentimento)return;publicado=null;mostrarConsentimento();consentStatus.textContent="Catálogo indisponível.";if(homeStatus)homeStatus.textContent="Consulte seu acompanhamento.";}
 }
 async function alterarConsentimento(novo){
  if(alterando||publicado===null||typeof novo!=="boolean"||novo===publicado)return;
  alterando=true;++versaoConsentimento;mostrarConsentimento();
  try{const {error}=await db.rpc("publicar_paciente",{p_publicar:novo});if(error)throw error;publicado=novo;}
  catch{alterando=false;mostrarConsentimento();consentStatus.textContent="Não foi possível alterar a visibilidade. Tente novamente.";if(homeStatus)homeStatus.textContent="Não foi possível alterar a visibilidade. Tente novamente.";return;}
  alterando=false;mostrarConsentimento();await consultarConsentimento();
 }
 consent.addEventListener("click",()=>alterarConsentimento(!publicado));
 homeConsent?.addEventListener("click",()=>alterarConsentimento(true));

 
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
 }catch{if(v===catalogVersion)message.textContent="Não foi possível carregar os profissionais. Tente novamente.";}finally{if(v===catalogVersion)btn.disabled=false;}}
 search.addEventListener("input",render);btn.addEventListener("click",loadCatalog);
 
 refresh.addEventListener("click",load);document.addEventListener("ps:pagina",e=>{if(e.detail.destino==="profissional"){consultarConsentimento({abrir:true});loadCatalog();load();}else{if(e.detail.destino==="inicio")consultarConsentimento();catalogVersion++;ready=false;entries=[];catalog.replaceChildren();message.textContent="";btn.disabled=false;version++;list.replaceChildren();refresh.disabled=false;status.textContent="";}});
});