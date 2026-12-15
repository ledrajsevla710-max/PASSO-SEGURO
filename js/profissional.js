document.addEventListener("DOMContentLoaded",async()=>{
 const area=document.getElementById("area-profissional");if(!area)return;
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
 const gate=document.getElementById("verificacao-acesso"),msg=document.getElementById("mensagem-acesso");
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
 const sair=async()=>{const {error}=await db.auth.signOut();if(error){msg.textContent="Não foi possível sair. Tente novamente.";gate.hidden=false;return;}location.replace("login.html");};
 document.getElementById("btn-sair-profissional")?.addEventListener("click",sair);
 const exit=document.createElement("button");exit.type="button";exit.textContent="Sair da conta";exit.addEventListener("click",sair);gate.querySelector(".verificacao-card").append(exit);
 try{
 if(!db)throw Error("Conexão indisponível");
 const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user){msg.textContent="Entre com sua conta profissional.";const a=document.createElement("a");a.href="login.html";a.textContent=" Entrar";msg.append(a);return;}
 const {data:p,error}=await db.from("profissionais").select("id,nome_completo,registro_profissional,conselho,especialidade,status,cidade,uf").eq("id",user.id).maybeSingle();if(error)throw error;
 if(!p){msg.textContent="Cadastro profissional não localizado.";return;}
 if(p.status!=="ativo"){msg.textContent=({pendente:"Seu cadastro aguarda validação institucional.",rejeitado:"Cadastro não aprovado. Procure a administração.",suspenso:"Acesso suspenso. Procure a administração."})[p.status]||"Acesso não autorizado.";return;}
 set("nome-profissional",p.nome_completo);set("tipo-profissional",p.especialidade||p.conselho||"Profissional");
 for(const [id,value] of Object.entries({"prof-nome":p.nome_completo,"prof-email":user.email,"prof-registro":[p.conselho,p.registro_profissional].filter(Boolean).join(" "),"prof-instituicao":"Ainda não informado"})){const el=document.getElementById(id);if(el)el.value=value||"";}

 const perfil=document.getElementById("secao-perfil");
 if(perfil){
  const bloco=document.createElement("section");bloco.className="card-profissional";
  const titulo=document.createElement("h2");titulo.textContent="Visibilidade no catálogo";
  const aviso=document.createElement("p");aviso.textContent="Ao publicar, você autoriza a exibição de seu nome, especialidade, cidade e UF para usuários autenticados. Você pode retirar essa autorização.";
  const estado=document.createElement("p");estado.setAttribute("role","status");
  const publicar=document.createElement("button"),retirar=document.createElement("button");
  publicar.type=retirar.type="button";publicar.textContent="Publicar meu perfil";retirar.textContent="Retirar meu perfil";
  bloco.append(titulo,aviso,estado,publicar,retirar);perfil.append(bloco);
  function bloquear(){publicar.disabled=retirar.disabled=true;}
  async function consultar(){
   bloquear();
   try{
    const {data,error}=await db.from("catalogo_profissionais").select("publicado").eq("id",user.id).maybeSingle();
    if(error)throw error;
    const ativo=data?.publicado===true;
    estado.textContent=ativo?"Perfil publicado.":"Perfil não publicado.";
    publicar.disabled=ativo;retirar.disabled=!ativo;
   }catch{estado.textContent="Catálogo indisponível. Nenhuma alteração confirmada.";}
  }
  async function alterar(valor){
   bloquear();estado.textContent="Salvando…";
   try{
    const {error}=await db.rpc("catalogo_publicar",{p_publicado:valor});
    if(error)throw error;
    await consultar();
   }catch{await consultar();estado.textContent+=" Não foi possível confirmar a alteração solicitada.";}
  }
  publicar.addEventListener("click",()=>alterar(true));
  retirar.addEventListener("click",()=>alterar(false));
  consultar();
 }
 for(const id of ["lista-registros","lista-alertas"])set(id,"Consulta ainda não liberada. Aguarde a validação das permissões de vínculo.");
 for(const id of ["btn-filtrar-registros"]){const el=document.getElementById(id);if(el){el.addEventListener("submit",e=>e.preventDefault());if(el.tagName==="BUTTON")el.disabled=true;else el.querySelectorAll("input,button").forEach(x=>x.disabled=true);}}
 const busca=document.getElementById("form-buscar-paciente"),campo=document.getElementById("busca-paciente"),lista=document.getElementById("lista-pacientes");
 const descoberta=document.createElement("section");descoberta.className="card-profissional";
 const tituloBusca=document.createElement("h2");tituloBusca.textContent="Encontrar pacientes";
 const termoBusca=document.createElement("input");termoBusca.type="search";termoBusca.placeholder="Nome ou cidade (3 letras)";termoBusca.setAttribute("aria-label","Pesquisar pacientes");
 const botaoBusca=document.createElement("button");botaoBusca.type="button";botaoBusca.textContent="Pesquisar pacientes";
 const resultadoBusca=document.createElement("ul"),avisoBusca=document.createElement("p");avisoBusca.setAttribute("role","status");
 descoberta.append(tituloBusca,termoBusca,botaoBusca,avisoBusca,resultadoBusca);busca.before(descoberta);
 botaoBusca.addEventListener("click",async()=>{
 resultadoBusca.replaceChildren();const termo=termoBusca.value.trim();if(termo.length<3){avisoBusca.textContent="Digite pelo menos três caracteres.";return;}
 botaoBusca.disabled=true;avisoBusca.textContent="Pesquisando…";
 try{const {data,error}=await db.rpc("buscar_pacientes",{p_termo:termo});if(error)throw error;
 for(const paciente of data||[]){const li=document.createElement("li"),nome=document.createElement("span"),b=document.createElement("button");nome.textContent=[paciente.nome,paciente.cidade,paciente.uf].filter(Boolean).join(" — ");b.type="button";b.textContent="Solicitar acompanhamento";b.addEventListener("click",async()=>{b.disabled=true;try{const {error}=await db.rpc("solicitar_vinculo",{p_profissional:null,p_paciente:paciente.id});if(error)throw error;b.textContent="Solicitação enviada";}catch{b.disabled=false;avisoBusca.textContent="Não foi possível enviar. Verifique se já existe uma solicitação.";}});li.append(nome,b);resultadoBusca.append(li);}
 avisoBusca.textContent=data?.length?"Pacientes encontrados: "+data.length:"Nenhum paciente encontrado.";
 }catch{avisoBusca.textContent="Pesquisa indisponível.";}finally{botaoBusca.disabled=false;}
 });
 let sequencia=0;
 async function carregarVinculos(){const atual=++sequencia;lista.textContent="Carregando vínculos…";try{const {data:prof,error:pe}=await db.from("profissionais").select("status").eq("id",user.id).maybeSingle();if(pe||prof?.status!=="ativo")throw Error();const {data,error}=await db.from("vinculos_profissionais").select("id,status,created_at").eq("profissional_id",user.id).eq("status","ativo").order("created_at",{ascending:false}).limit(100);if(error)throw error;if(atual!==sequencia)return;const termo=campo.value.trim().toLowerCase();const itens=(data||[]).filter(v=>v.id.toLowerCase().includes(termo));lista.replaceChildren();for(const v of itens){const card=document.createElement("article");card.className="card-profissional";const titulo=document.createElement("strong");titulo.textContent="Vínculo ativo";const detalhe=document.createElement("p");detalhe.textContent="Identificador do vínculo: "+v.id;const dataEl=document.createElement("small");dataEl.textContent="Solicitado em "+new Date(v.created_at).toLocaleDateString("pt-BR");card.append(titulo,detalhe,dataEl);lista.append(card);}if(!itens.length)lista.textContent="Nenhum vínculo ativo encontrado. O paciente precisa solicitar acompanhamento.";if(data?.length===100){const aviso=document.createElement("p");aviso.textContent="Exibindo até 100 vínculos recentes.";lista.append(aviso);}}catch{if(atual===sequencia)lista.textContent="Não foi possível consultar os vínculos.";}}
 busca.addEventListener("submit",e=>{e.preventDefault();carregarVinculos();});document.querySelectorAll('[data-secao="pacientes"]').forEach(b=>b.addEventListener("click",carregarVinculos));
 document.querySelectorAll("[data-secao]").forEach(btn=>btn.addEventListener("click",()=>{const section=document.getElementById("secao-"+btn.dataset.secao);if(!section)return;document.querySelectorAll(".secao-profissional").forEach(s=>{s.classList.toggle("ativa",s===section);s.hidden=s!==section;});document.querySelectorAll(".item-menu-profissional").forEach(b=>{b.classList.toggle("ativo",b.dataset.secao===btn.dataset.secao);if(b.dataset.secao===btn.dataset.secao)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});set("titulo-secao-profissional",section.querySelector("h1")?.textContent||"Painel");}));
 document.querySelectorAll(".secao-profissional").forEach(s=>s.hidden=!s.classList.contains("ativa"));
 const menu=document.getElementById("abrir-menu-profissional");menu?.addEventListener("click",()=>{const side=document.getElementById("sidebar-profissional");const open=side.classList.toggle("aberto");menu.setAttribute("aria-expanded",String(open));});
 gate.hidden=true;gate.style.display="none";area.hidden=false;
 }catch{msg.textContent="Não foi possível verificar sua autorização. Nenhum registro foi carregado.";}
});