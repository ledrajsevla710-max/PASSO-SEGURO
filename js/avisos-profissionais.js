window.psAvisosProfissionais = async function(db,user,perfil){
  const host=document.querySelector(perfil.status==="ativo"?".conteudo-profissional":"#mensagem-acesso");
  if(!host)return;
  const aviso=document.createElement("div");
  aviso.className="ps-decisao";
  aviso.setAttribute("role","status");
  if(perfil.status==="ativo")host.prepend(aviso);else host.after(aviso);
  const textos={
    ativo:"Cadastro aprovado. Seu painel profissional está disponível.",
    pendente:"Cadastro em análise. Aguarde a conferência do registro.",
    rejeitado:"Cadastro rejeitado. Confira o registro no conselho e procure a administração para solicitar reavaliação.",
    suspenso:"Acesso suspenso. Procure a administração para verificar sua situação."
  };
  const modal=document.getElementById("ps-pedido"),form=modal.querySelector("form");
  const senha=form.querySelector("input"),info=form.querySelector("p"),erro=form.querySelector("[role=status]");
  const enviar=form.querySelector("button[type=submit]");
  let estado,ocupado=false;
  function abrir(){
    if(!estado)return;
    senha.value="";erro.textContent="";
    info.textContent=estado.pedido?
      "Ao cancelar, seu cadastro voltará à análise da administração. Confirme sua senha.":
      "A solicitação suspende o acesso profissional. Você poderá cancelar ou confirmar a exclusão definitiva no próximo acesso. Não há exclusão automática nesta etapa.";
    enviar.textContent=estado.pedido?"Cancelar solicitação":"Suspender e solicitar exclusão";
    modal.showModal();
  }
  form.querySelector("button[type=button]").onclick=()=>modal.close();
  modal.onclose=()=>{senha.value="";};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(ocupado||!estado)return;
    ocupado=true;enviar.disabled=true;erro.textContent="Confirmando identidade…";
    try{
      const acao=estado.pedido?"cancelar":"solicitar";
      const login=await db.auth.signInWithPassword({email:user.email,password:senha.value});
      senha.value="";
      if(login.error||login.data?.user?.id!==user.id){erro.textContent="Não foi possível confirmar a senha. Tente novamente.";return;}
      const r=await db.rpc("ps_conta_profissional",{p_acao:acao});
      if(r.error)throw r.error;
      location.reload();
    }catch{erro.textContent="Não foi possível confirmar a alteração. Atualize a página e confira sua situação.";}
    finally{ocupado=false;enviar.disabled=false;senha.value="";}
  };
  async function atualizar(){
    if(ocupado||document.hidden)return;
    try{
      const r=await db.rpc("ps_conta_profissional",{p_acao:"consultar"});
      if(r.error||!r.data)throw Error();
      if(r.data.status!==perfil.status){location.reload();return;}
      estado=r.data;
      const data=estado.aviso?.status===estado.status?estado.aviso.data:null;
      aviso.textContent=estado.pedido?"Exclusão solicitada em "+new Date(estado.pedido).toLocaleDateString("pt-BR")+". Falta sua confirmação definitiva.":
        textos[estado.status]+(data?" Decisão de "+new Date(data).toLocaleString("pt-BR")+".":"");
      for(const b of document.querySelectorAll(".ps-abrir-pedido")){
        b.textContent=estado.pedido?"Cancelar solicitação":"Solicitar exclusão da conta";
        b.onclick=abrir;b.disabled=false;
      }
      if(estado.pedido){
        const cancelar=document.createElement("button"),fim=document.createElement("a");
        cancelar.type="button";cancelar.textContent="Cancelar solicitação";cancelar.onclick=abrir;
        fim.href="excluir-conta.html";fim.textContent="Continuar para exclusão definitiva";
        aviso.append(document.createElement("br"),cancelar,fim);
      }
    }catch{aviso.textContent="Avisos indisponíveis. Recarregue a página para consultar sua situação.";}
  }
  await atualizar();
  setInterval(atualizar,60000);
  document.addEventListener("visibilitychange",atualizar);
};