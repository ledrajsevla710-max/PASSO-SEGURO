document.addEventListener("DOMContentLoaded",async()=>{
 const area=document.getElementById("area-profissional");if(!area)return;
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
 const gate=document.getElementById("verificacao-acesso"),msg=document.getElementById("mensagem-acesso");
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
 const sair=()=>window.PassoSeguroSessao.sair({erro:()=>{msg.textContent="Não foi possível sair. Tente novamente.";if(area.hidden)gate.hidden=false;else window.alert(msg.textContent);}});
 document.getElementById("btn-sair-profissional")?.addEventListener("click",sair);
 const acoesGate=document.getElementById("ps-prof-acoes-acesso"),spinner=document.getElementById("ps-prof-spinner"),entrar=document.getElementById("ps-prof-entrar"),tentar=document.getElementById("ps-prof-tentar"),sairGate=document.getElementById("ps-prof-sair-acesso");
 let autenticado=false;
 if(sairGate)sairGate.addEventListener("click",sair);
 if(tentar)tentar.addEventListener("click",()=>location.reload());
 function concluirVerificacao(texto,{login=false,retry=false,logout=false}={}){
   gate.setAttribute("aria-busy","false");if(spinner)spinner.hidden=true;
   msg.textContent=texto;if(entrar)entrar.hidden=!login;if(tentar)tentar.hidden=!retry;if(sairGate)sairGate.hidden=!logout;
   if(acoesGate)acoesGate.hidden=!(login||retry||logout);
 }
 try{
 if(!db)throw Error("Conexão indisponível");
 const {data,error:ue}=await db.auth.getUser();const user=data?.user;
 if(ue||!user){
   // Distinguish a missing local session from an interrupted validation.
   try{const estado=await db.auth.getSession();if(!estado.error&&!estado.data?.session){concluirVerificacao("Entre com sua conta profissional.",{login:true});return;}}catch{}
   concluirVerificacao("Não foi possível verificar seu acesso. Confira a conexão.",{retry:true});return;
 }
 autenticado=true;
 const {data:p,error}=await db.from("profissionais").select("id,nome_completo,registro_profissional,conselho,especialidade,status,cidade,uf").eq("id",user.id).maybeSingle();if(error)throw error;
 if(!p){concluirVerificacao("Cadastro profissional não localizado.",{logout:true});return;}
 if(p.status!=="ativo"){concluirVerificacao(({pendente:"Seu cadastro aguarda validação institucional.",rejeitado:"Cadastro não aprovado. Procure a administração.",suspenso:"Acesso suspenso. Procure a administração."})[p.status]||"Acesso não autorizado.",{logout:true});return;}
 set("nome-profissional",p.nome_completo);set("tipo-profissional",p.especialidade||p.conselho||"Profissional");
 for(const [id,value] of Object.entries({"prof-nome":p.nome_completo,"prof-email":user.email,"prof-registro":[p.conselho,p.registro_profissional].filter(Boolean).join(" "),"prof-instituicao":"Ainda não informado"})){const el=document.getElementById(id);if(el)el.value=value||"";}

 const perfil=document.getElementById("secao-perfil");
 if(perfil){
  const bloco=document.createElement("section");bloco.className="card-profissional";
  const titulo=document.createElement("h2");titulo.textContent="Visibilidade no catálogo";
  const aviso=document.createElement("p");aviso.textContent="Ao publicar, você autoriza a exibição de seu nome, especialidade, cidade e UF para usuários autenticados. Você pode retirar essa autorização.";
  const estado=document.createElement("p");estado.setAttribute("role","status");
  const publicar=document.createElement("button"),retirar=document.createElement("button");
  publicar.type=retirar.type="button";publicar.className="botao-profissional";retirar.className="ps-vinculo-secundario";publicar.textContent="Publicar meu perfil";retirar.textContent="Retirar meu perfil";
  const acoes=document.createElement("div");acoes.className="ps-perfil-acoes";acoes.append(publicar,retirar);bloco.append(titulo,aviso,estado,acoes);perfil.append(bloco);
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
 
 let registroSeq=0;
 const listaReg=document.getElementById("lista-registros"),toolbar=document.createElement("div");toolbar.className="ps-selecao-inspecoes";const todos=document.createElement("button"),imprimir=document.createElement("button"),contador=document.createElement("span");todos.type=imprimir.type="button";todos.textContent="Selecionar todas";imprimir.textContent="Imprimir selecionadas";contador.setAttribute("role","status");toolbar.append(todos,imprimir,contador);listaReg.before(toolbar);
 let visiveis=[],marcadas=new Set(),imprimindo=false;
 function atualizarSelecao(){const selecionadas=visiveis.filter(x=>marcadas.has(x.id));const pacientes=new Set(selecionadas.map(x=>x.paciente_id));contador.textContent=selecionadas.length+" selecionada(s)"+(pacientes.size>1?" — selecione apenas um paciente por relatório.":"");imprimir.disabled=imprimindo||!selecionadas.length||pacientes.size!==1;todos.disabled=!visiveis.length||imprimindo;todos.textContent=visiveis.length&&marcadas.size===visiveis.length?"Desmarcar todas":"Selecionar todas";}
 todos.onclick=()=>{const limpar=marcadas.size===visiveis.length;marcadas=new Set(limpar?[]:visiveis.map(x=>x.id));listaReg.querySelectorAll("input[type=checkbox]").forEach(x=>x.checked=marcadas.has(x.value));atualizarSelecao();};
 imprimir.onclick=()=>{const itens=visiveis.filter(x=>marcadas.has(x.id));if(!itens.length||new Set(itens.map(x=>x.paciente_id)).size!==1)return;imprimindo=true;atualizarSelecao();document.dispatchEvent(new CustomEvent("ps-imprimir-inspecoes",{detail:{ids:itens.map(x=>x.id),paciente:itens[0].paciente_id}}));};
 document.addEventListener("ps-impressao-finalizada",()=>{imprimindo=false;atualizarSelecao();});atualizarSelecao();
 async function carregarRegistros(){
 document.dispatchEvent(new CustomEvent("ps-registros-profissional-limpar"));
 const seq=++registroSeq, filtro=document.getElementById("filtro-paciente"), periodo=document.getElementById("filtro-periodo"), registros=document.getElementById("lista-registros"), alertas=document.getElementById("lista-alertas");
 visiveis=[];marcadas.clear();atualizarSelecao();registros.textContent=alertas.textContent="Carregando registros autorizados…";
 try{const [consulta,vinculos]=await Promise.all([db.rpc("inspecoes_autorizadas"),db.rpc("pacientes_vinculados")]);const {data,error}=consulta;if(error||vinculos.error)throw error;if(seq!==registroSeq)return;
 const rows=data||[], escolhido=filtro.value;filtro.replaceChildren(new Option("Todos os pacientes autorizados",""));for(const [id,nome] of new Map((vinculos.data||[]).map(x=>[x.id,x.nome])))filtro.add(new Option(nome,id));filtro.value=escolhido;if(filtro.selectedIndex<0)filtro.selectedIndex=0;
 set("total-registros",String(rows.length)+(rows.length===500?"+":""));set("total-alertas",String(rows.filter(x=>x.identificou_alteracao).length)+(rows.length===500?"+":""));
 const dias=Number(periodo.value);const filtrados=rows.filter(x=>(!filtro.value||x.paciente_id===filtro.value)&&(!dias||new Date(x.data_inspecao).getTime()>=Date.now()-dias*86400000));
 visiveis=filtrados;atualizarSelecao();function render(el,itens){el.replaceChildren();for(const x of itens){const card=document.createElement("article");card.className="ps-vinculo-card";const nome=document.createElement("strong");nome.textContent=x.nome;const info=document.createElement("p");info.textContent=new Date(x.data_inspecao).toLocaleString("pt-BR")+" · "+(x.identificou_alteracao?"Alteração relatada":"Sem alteração relatada");const obs=document.createElement("p");obs.textContent=String(x.observacoes||"Sem observações.").replace(/\b(planta|dorso|calcanhar|lateral|medial|dedos)_(direita|direito|esquerda|esquerdo)\b/gi,(_,r,l)=>r+" do pé "+(l.startsWith("direit")?"direito":"esquerdo"));if(el===registros){const label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.value=x.id;check.onchange=()=>{if(check.checked)marcadas.add(x.id);else marcadas.delete(x.id);atualizarSelecao();};label.className="ps-marcar-inspecao";label.append(check,document.createTextNode(" Selecionar inspeção"));card.append(label);}card.append(nome,info,obs);if(el===registros)window.PassoSeguroFotosProfissional?.attach(db,card,x);el.append(card);}if(!itens.length)el.textContent="Nenhum registro disponível. O paciente pode ainda não ter compartilhado o histórico ou não possuir inspeções no período."; }
 render(registros,filtrados);render(alertas,filtrados.filter(x=>x.identificou_alteracao));
 }catch{if(seq===registroSeq){registros.textContent=alertas.textContent="Não foi possível consultar os registros.";set("total-registros","—");set("total-alertas","—");}}
 }
 document.getElementById("btn-filtrar-registros").addEventListener("click",carregarRegistros);
 document.querySelectorAll('[data-secao="registros"],[data-secao="alertas"],[data-secao="inicio"]').forEach(b=>b.addEventListener("click",carregarRegistros));
 document.addEventListener("ps-vinculos-atualizados",carregarRegistros);
 carregarRegistros();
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
 for(const paciente of data||[]){const li=document.createElement("li"),nome=document.createElement("span"),b=document.createElement("button");nome.textContent=[paciente.nome,paciente.cidade,paciente.uf].filter(Boolean).join(" — ");b.type="button";b.textContent="Solicitar acompanhamento";b.addEventListener("click",async()=>{b.disabled=true;try{const {error}=await db.rpc("solicitar_vinculo",{p_profissional:null,p_paciente:paciente.id});if(error)throw error;b.textContent="Solicitação enviada";}catch{b.disabled=false;avisoBusca.textContent="Não foi possível enviar. Verifique se já existe uma solicitação.";}});li.className="ps-vinculo-card";b.className="botao-profissional";li.append(nome,b);resultadoBusca.append(li);}
 avisoBusca.textContent=data?.length?"Pacientes encontrados: "+data.length:"Nenhum paciente encontrado.";
 }catch{avisoBusca.textContent="Pesquisa indisponível.";}finally{botaoBusca.disabled=false;}
 });
 let sequencia=0;
 async function carregarVinculos(){const atual=++sequencia;lista.textContent="Carregando vínculos…";try{const {data:prof,error:pe}=await db.from("profissionais").select("status").eq("id",user.id).maybeSingle();if(pe||prof?.status!=="ativo")throw Error();const {data,error}=await db.rpc("pacientes_vinculados");if(error)throw error;if(atual!==sequencia)return;const termo=campo.value.trim().toLowerCase();const itens=(data||[]).filter(v=>v.nome.toLowerCase().includes(termo));lista.replaceChildren();set("total-pacientes",String(data?.length||0));for(const v of itens){const card=document.createElement("article");card.className="card-profissional";const titulo=document.createElement("strong");titulo.textContent=v.nome;const detalhe=document.createElement("p");detalhe.textContent="Vínculo ativo";const acompanhar=document.createElement("button");acompanhar.type="button";acompanhar.className="botao-profissional";acompanhar.textContent="Acompanhar paciente";acompanhar.onclick=()=>document.dispatchEvent(new CustomEvent("ps-acompanhar-paciente",{detail:{id:v.id}}));const registrosLink=document.createElement("button");registrosLink.type="button";registrosLink.className="ps-vinculo-secundario";registrosLink.textContent="Ver inspeções";registrosLink.onclick=()=>{const filtro=document.getElementById("filtro-paciente");if(![...filtro.options].some(o=>o.value===v.id))filtro.add(new Option(v.nome,v.id));filtro.value=v.id;document.querySelector('.menu-profissional [data-secao="registros"]')?.click();};card.append(titulo,acompanhar,registrosLink);lista.append(card);}if(!itens.length)lista.textContent="Nenhum paciente vinculado encontrado.";}catch{if(atual===sequencia)lista.textContent="Não foi possível consultar os vínculos.";}}
 busca.addEventListener("submit",e=>{e.preventDefault();carregarVinculos();});document.querySelectorAll('[data-secao="pacientes"]').forEach(b=>b.addEventListener("click",carregarVinculos));
 let navegandoHistorico=false,nav;document.querySelectorAll("[data-secao]").forEach(btn=>btn.addEventListener("click",()=>{const section=document.getElementById("secao-"+btn.dataset.secao);if(!section)return;document.querySelectorAll(".secao-profissional").forEach(s=>{s.classList.toggle("ativa",s===section);s.hidden=s!==section;});document.querySelectorAll(".item-menu-profissional").forEach(b=>{b.classList.toggle("ativo",b.dataset.secao===btn.dataset.secao);if(b.dataset.secao===btn.dataset.secao)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});set("titulo-secao-profissional",section.querySelector("h1")?.textContent||"Painel");if(!navegandoHistorico)nav?.ir(btn.dataset.secao);}));
 document.querySelectorAll(".secao-profissional").forEach(s=>s.hidden=!s.classList.contains("ativa"));
 const menu=document.getElementById("abrir-menu-profissional"),side=document.getElementById("sidebar-profissional"),mobile=matchMedia("(max-width:768px)");
 const fundo=document.createElement("button");fundo.type="button";fundo.className="ps-menu-fundo";fundo.hidden=true;fundo.tabIndex=-1;fundo.setAttribute("aria-label","Fechar menu");side.after(fundo);
 menu.setAttribute("aria-controls",side.id);menu.setAttribute("aria-expanded","false");
 function fechar(foco=false){side.classList.remove("aberto");fundo.hidden=true;menu.setAttribute("aria-expanded","false");if(foco&&mobile.matches)menu.focus();}
 menu.addEventListener("click",()=>{if(side.classList.contains("aberto")){fechar(true);return;}side.classList.add("aberto");fundo.hidden=false;menu.setAttribute("aria-expanded","true");side.querySelector(".item-menu-profissional.ativo")?.focus();});
 fundo.onclick=()=>fechar(true);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&side.classList.contains("aberto"))fechar(true);});mobile.addEventListener("change",()=>fechar());
 document.querySelectorAll("[data-secao]").forEach(b=>b.addEventListener("click",()=>{fechar();const heading=document.querySelector("#secao-"+b.dataset.secao+" h1");if(heading){heading.tabIndex=-1;heading.focus();}if(b.dataset.alertas){const d=document.getElementById("ps-alertas-detalhes");if(d){d.open=true;d.scrollIntoView({block:"start"});}}else window.scrollTo(0,0);}));
 nav=window.PassoSeguroSessao.historico({chave:"psSecao",validar:destino=>!!document.getElementById("secao-"+destino),render:(destino,acao)=>{if(acao)return;navegandoHistorico=true;try{document.querySelector('.menu-profissional [data-secao="'+destino+'"]')?.click();}finally{navegandoHistorico=false;}}});
 window.PassoSeguroSessao.vigiarSessao({id:user.id});
 document.addEventListener("ps-vinculos-atualizados",carregarVinculos); carregarVinculos(); gate.setAttribute("aria-busy","false");gate.hidden=true;gate.style.display="none";area.hidden=false;
 }catch{concluirVerificacao("Não foi possível abrir o painel profissional. Tente novamente.",{retry:true,logout:autenticado});}
});