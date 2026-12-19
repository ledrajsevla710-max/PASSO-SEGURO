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
    lista.replaceChildren(); auditoria.replaceChildren();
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
      const [pr,au]=await Promise.all([
        db.from("profissionais").select("id,nome_completo,conselho,registro_profissional,uf,status").order("created_at",{ascending:false}).limit(100),
        db.from("ps_auditoria_profissional").select("profissional_id,status_anterior,status_novo,registrado_em").order("registrado_em",{ascending:false}).limit(100)
      ]);
      if(token!==geracao)return;
      if(pr.error||au.error)throw Error("Não foi possível carregar os dados autorizados.");
      if(!pr.data?.length)add(lista,"p","Nenhuma solicitação encontrada.");
      for(const p of pr.data||[]){
        const card=document.createElement("article");lista.append(card);
        add(card,"h3",p.nome_completo);
        add(card,"p",[p.conselho,p.registro_profissional,p.uf,p.status].filter(Boolean).join(" — "));
        if(p.id===user.id)continue;
        const acoes=add(card,"div","");acoes.className="acoes-admin";
        for(const [label,next] of [["Aprovar","ativo"],["Rejeitar","rejeitado"],["Suspender","suspenso"]]){
          if(next===p.status)continue;
          const b=add(acoes,"button",label);b.type="button";b.className="btn btn-secundario";
          b.onclick=async()=>{
            if(token!==geracao||!confirm(label+" este cadastro? Confirme a conferência institucional."))return;
            acoes.querySelectorAll("button").forEach(x=>x.disabled=true);
            try{
              const {data,error}=await db.from("profissionais").update({status:next}).eq("id",p.id).eq("status",p.status).select("id,status").single();
              if(token!==geracao)return;
              if(error||data?.status!==next)throw Error();
              await carregar();
            }catch{if(token===geracao)status.textContent="Alteração não confirmada. Atualize a lista.";}
          };
        }
      }
      if(!au.data?.length)add(auditoria,"p","Nenhuma decisão registrada.");
      for(const l of au.data||[])add(auditoria,"p",new Date(l.registrado_em).toLocaleString("pt-BR")+" — "+l.profissional_id+" — "+l.status_anterior+" → "+l.status_novo);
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

