document.addEventListener("DOMContentLoaded",()=>{
  const db=window.supabaseClient, $=id=>document.getElementById(id);
  const status=$("status"), painel=$("painel"), lista=$("lista"), auditoria=$("auditoria");
  const entrada=$("entrada-admin"), sair=$("sair-admin"), form=$("form-admin"), entrar=$("entrar-admin");
  let geracao=0, autenticando=false, sessaoId=null;
  const add=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;};
  function limpar(){
    ++geracao;
    painel.hidden=true; entrada.hidden=true; sair.hidden=true;
    for(const id of ["ps-admin-conta-config","exclusoes-admin"]){const d=$(id);if(d)d.open=false;}
    lista.replaceChildren(); auditoria.replaceChildren(); $("indicadores").replaceChildren(); $("resultado").textContent=""; $("busca").oninput=null; $("busca").value="";
    return geracao;
  }
  function loginVisivel(mensagem){
    limpar(); entrada.hidden=false; status.textContent=mensagem;
  }
  function sessaoSemAcesso(mensagem){
    limpar(); sair.hidden=false; status.textContent=mensagem;
  }
  async function carregar(){
    const token=limpar();
    status.textContent="Verificando autorização…";
    try{
      const {data:sd,error:se}=await db.auth.getSession();
      if(token!==geracao)return;
      if(se)throw se;
      if(!sd?.session){sessaoId=null;loginVisivel("Entre com uma conta administrativa autorizada.");return;}
      sair.hidden=false;
      sessaoId=sd.session.user?.id||null;
      const {data:ud,error:ue}=await db.auth.getUser();
      if(token!==geracao)return;
      if(ue||!ud?.user)throw Error("Sessão não verificada.");
      const user=ud.user;
      if(user.id!==sessaoId)throw Error("Sessão alterada.");
      const {data:a,error:ae}=await db.from("ps_administradores").select("id").eq("id",user.id).maybeSingle();
      if(token!==geracao)return;
      if(ae)throw ae;
      if(!a||a.id!==user.id){sessaoSemAcesso("Esta conta não tem permissão administrativa. Saia para usar outra conta.");return;}
      const {data,error}=await db.rpc("ps_painel_profissionais");
      if(token!==geracao)return;
      if(error||!data){sessaoSemAcesso("Não foi possível carregar o painel. Confira a conexão e recarregue a página.");return;}
      const nomes={todos:"Todos",pendente:"Pendentes",ativo:"Ativos",suspenso:"Suspensos",exclusao:"Exclusão solicitada",rejeitado:"Rejeitados",encerrado:"Encerrados"};
      const rotulo={pendente:"Pendente",ativo:"Ativo",suspenso:"Suspenso",rejeitado:"Rejeitado",exclusao:"Exclusão solicitada",encerrado:"Encerrado"};
      const opcoes={pendente:[["Aprovar","ativo"],["Rejeitar","rejeitado"]],ativo:[["Suspender","suspenso"]],suspenso:[["Reativar","ativo"]],rejeitado:[["Reavaliar","pendente"]]};
      const dataLocal=v=>v?new Date(v).toLocaleString("pt-BR"):"Não informada";
      const normal=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
      const botoes={}, porId=new Map(data.lista.map(p=>[p.id,p.nome_completo]));
      let filtro="todos";
      for(const [chave,nome] of Object.entries(nomes)){
        const b=add($("indicadores"),"button","");
        botoes[chave]=b;b.type="button";
        add(b,"strong",String(data.lista.filter(p=>chave==="todos"||p.status===chave).length));
        add(b,"span",nome);
        b.onclick=()=>{filtro=chave;mostrar();};
      }
      function mostrar(){
        if(token!==geracao)return;
        lista.replaceChildren();
        for(const [k,b] of Object.entries(botoes))b.setAttribute("aria-pressed",String(k===filtro));
        const busca=normal($("busca").value);
        const itens=data.lista.filter(p=>(filtro==="todos"||p.status===filtro)&&
          [p.nome_completo,[p.conselho,p.registro_profissional,p.uf].join(" ")].some(v=>normal(v).includes(busca)));
        $("resultado").textContent=itens.length?itens.length+" cadastro(s) na lista":"Nenhum cadastro encontrado.";
        for(const p of itens){
          const card=add(lista,"article","");
          add(card,"strong",rotulo[p.status]);
          add(card,"h3",p.nome_completo);
          add(card,"p",[p.conselho,p.registro_profissional,p.uf].filter(Boolean).join(" · ")||"Registro não informado");
          const ficha=add(card,"details","");
          add(ficha,"summary",p.fase?"Consultar solicitação":"Conferir ficha e ações");
          add(ficha,"p","Especialidade: "+(p.especialidade||"Não informada"));
          add(ficha,"p","Município: "+(p.cidade||"Não informado")+" · Cadastro: "+dataLocal(p.created_at));
          if(p.fase){add(ficha,"p",p.fase+" · Solicitação: "+dataLocal(p.pedido));continue;}
          if(p.id===user.id){add(ficha,"p","Você não pode decidir sobre seu próprio cadastro.");continue;}
          if(!opcoes[p.status])continue;
          const nota=add(add(ficha,"label","Parecer interno obrigatório (3 a 500 caracteres)"),"textarea","");
          nota.maxLength=500;nota.rows=2;nota.placeholder="Registre a justificativa sem incluir dados de pacientes.";
          const acoes=add(ficha,"div","");acoes.className="acoes-admin";
          const aviso=add(ficha,"p","");aviso.setAttribute("role","status");
          for(const [label,next] of opcoes[p.status]){
            const b=add(acoes,"button",label);b.type="button";b.className="btn btn-secundario";
            b.onclick=async()=>{
              if(token!==geracao)return;
              if(nota.value.trim().length<3){aviso.textContent="Preencha o parecer antes de continuar.";nota.focus();return;}
              if(!confirm(label+" o cadastro de "+p.nome_completo+"? "+(next==="pendente"?"Voltará para análise.":"Confirme que conferiu o registro profissional.")))return;
              acoes.querySelectorAll("button").forEach(x=>x.disabled=true);
              aviso.textContent="Registrando decisão…";
              try{
                const r=await db.rpc("ps_decidir_profissional",{p_id:p.id,p_anterior:p.status,p_versao:p.updated_at,p_novo:next,p_parecer:nota.value.trim()});
                if(token!==geracao)return;
                if(r.error)throw r.error;
                await carregar();
                if(geracao===token+1&&!painel.hidden)status.textContent="Decisão registrada. Situação atual: "+rotulo[next]+".";
              }catch(e){
                if(token!==geracao)return;
                aviso.textContent=({DESATUALIZADO:"Este cadastro mudou. Atualize a lista.",ENCERRADO:"Há uma solicitação de exclusão ou o login foi excluído.",PARECER:"Confira o parecer.",TRANSICAO:"Ação indisponível para esta situação."})[e.message]||
                  (e.code==="42501"?"Sua conta não está autorizada.":"Não foi possível confirmar. Atualize a lista antes de tentar novamente.");
                acoes.querySelectorAll("button").forEach(x=>x.disabled=false);
              }
            };
          }
        }
      }
      $("busca").oninput=mostrar;mostrar();
      if(!data.historico.length)add(auditoria,"p","Nenhuma decisão registrada.");
      for(const l of data.historico){
        const linha=add(auditoria,"article","");
        add(linha,"strong",(porId.get(l.profissional_id)||l.profissional_id)+" · "+rotulo[l.status_anterior]+" → "+rotulo[l.status_novo]);
        add(linha,"p",l.parecer||"Registro anterior sem parecer.");
        add(linha,"small",dataLocal(l.registrado_em)+" · Administrador: "+l.administrador_id);
      }
      painel.hidden=false;status.textContent="Acesso administrativo autorizado.";
    }catch{
      if(token!==geracao)return;
      sessaoSemAcesso("Não foi possível verificar a autorização. Saia e tente novamente.");
    }
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    if(autenticando||entrada.hidden)return;
    autenticando=true;entrar.disabled=true;
    status.textContent="Entrando…";
    try{
      const {error}=await db.auth.signInWithPassword({email:$("email-admin").value.trim(),password:$("senha-admin").value});
      if(error){status.textContent="Não foi possível entrar. Confira o e-mail e a senha.";return;}
      form.reset();
      await carregar();
    }catch{status.textContent="Falha de conexão. Tente novamente.";}
    finally{$("senha-admin").value="";autenticando=false;entrar.disabled=false;}
  });
  sair.onclick=async()=>{
    if(window.PassoSeguroSessao){await window.PassoSeguroSessao.sair({destino:"login.html?saiu=1",antes:()=>{limpar();status.textContent="Saindo…";},erro:()=>sessaoSemAcesso("Não foi possível sair. Tente novamente.")});return;}
    // Compatibilidade somente se não foi possível carregar o helper comum.
    if(!confirm("Deseja sair da sua conta neste aparelho?"))return;
    limpar();status.textContent="Saindo…";
    try{const {error}=await db.auth.signOut({scope:"local"});if(error)throw error;window.location.replace("login.html?saiu=1");}
    catch{sessaoSemAcesso("Não foi possível sair. Tente novamente.");}
  };
  for(const link of document.querySelectorAll?.("#painel aside a")||[]){
    link.onclick=()=>{const alvo=$(link.hash.slice(1));if(alvo?.tagName==="DETAILS")alvo.open=true;};
  }
  $("atualizar").onclick=carregar;
  db?.auth?.onAuthStateChange?.((event,session)=>{
    if(event==="SIGNED_OUT"){sessaoId=null;loginVisivel("Sessão encerrada. Entre novamente.");}
    else if(event==="SIGNED_IN"&&!autenticando&&session?.user?.id!==sessaoId){
      sessaoId=session?.user?.id||null;const token=limpar();
      status.textContent="Verificando autorização…";
      setTimeout(()=>{if(token===geracao)carregar();},0);
    }
  });
  window.addEventListener("pageshow",event=>{if(event.persisted)carregar();});
  carregar();
});

