(function(){
"use strict";
const el=(tag,text)=>{const x=document.createElement(tag);if(text)x.textContent=text;return x;};
const btn=(t,cl="btn-secundario")=>{const b=el("button",t);b.type="button";b.className=cl;return b;};
const rpc=async(db,n,p)=>{const {data,error}=await db.rpc(n,p);if(error)throw Error("Consulta indisponível.");return data;};
const url=()=>new URL("cuidador.html",location.href).href;
const mensagemConvite=()=> "Você recebeu um convite para a área do cuidador do PASSO SEGURO. Abra "+url()+" e entre ou crie sua conta com o e-mail informado por quem convidou você.";
const linkAcao=(rotulo,href,classe="btn-secundario")=>{const a=el("a",rotulo);a.href=href;a.className="ps-cuidador-link "+classe;return a;};
function paciente(db,root){
 const content=el("div"),status=el("p");status.setAttribute("role","status");root.append(content,status);
 let seq=0,loaded=false;
 async function load(){const n=++seq;content.replaceChildren();status.textContent="Consultando cuidadores…";try{const data=await rpc(db,"ps_meu_cuidador");if(n!==seq)return;if(!data)throw Error();loaded=true;status.textContent=data.registrada?"Inspeção de hoje registrada.":"Inspeção de hoje ainda não registrada.";
 const convites=Array.isArray(data.convites)?data.convites:(data.convite?[data.convite]:[]);
 const limite=data.limite||1;
 const vigentes=convites.filter(c=>c.status!=="expirado").length;
 if(convites.length)content.append(el("p",vigentes+" de "+limite+" cuidadores ou convites ativos."));
 for(const c of convites){
 const card=el("article");card.className="ps-cuidador-card";
 const situacao={ativo:"Cuidador vinculado",pendente:"Aguardando aceitação",expirado:"Convite expirado"}[c.status]||"Convite";
 card.append(el("strong",situacao),el("p",c.email));
 if(c.status==="pendente"){
  card.append(el("p","Envie o convite à pessoa de confiança pelo meio que ela usa. O aplicativo não envia e-mail automaticamente."));
  const acoes=el("div");acoes.className="ps-cuidador-acoes";
  const whats=linkAcao("Enviar pelo WhatsApp","https://wa.me/?text="+encodeURIComponent(mensagemConvite()),"btn-primary");whats.target="_blank";whats.rel="noopener noreferrer";
  const email=linkAcao("Enviar por e-mail","mailto:"+encodeURIComponent(c.email).replace(/%40/g,"@")+"?subject="+encodeURIComponent("Convite PASSO SEGURO")+"&body="+encodeURIComponent(mensagemConvite()));
  const share=btn("Copiar link");share.onclick=async()=>{try{await navigator.clipboard.writeText(url());status.textContent="Link copiado. Envie somente à pessoa convidada.";}catch{status.textContent="Compartilhe este endereço: "+url();}};
  acoes.append(whats,email,share);card.append(acoes);
 }else if(c.status==="expirado")card.append(el("p","Renove o convite abaixo antes de compartilhar novamente."));
 const more=el("details");more.append(el("summary","Gerenciar cuidador"));
 if(c.status!=="ativo"){
  const form=el("form"),lab=el("label","E-mail do cuidador"),campo=el("input");campo.type="email";campo.required=true;campo.maxLength=254;campo.value=c.email;campo.autocomplete="off";lab.append(campo);
  const salvar=btn(c.status==="expirado"?"Renovar convite":"Corrigir e-mail");salvar.type="submit";form.append(lab,salvar);more.append(form);
  form.onsubmit=async e=>{e.preventDefault();salvar.disabled=true;try{await rpc(db,"ps_corrigir_convite_cuidador",{p_id:c.id,p_email:campo.value.trim()});await load();status.textContent="Convite atualizado. Compartilhe com a pessoa convidada.";}catch{status.textContent="Não foi possível atualizar o convite. Confira o e-mail, duplicidades e o limite de cuidadores.";salvar.disabled=false;}};
  if(c.status==="expirado")more.open=true;
 }
 const rev=btn(c.status==="ativo"?"Desvincular cuidador":"Cancelar convite");rev.onclick=async()=>{if(!confirm("Remover este acesso? O cuidador deixará de acompanhar seus registros."))return;rev.disabled=true;try{await rpc(db,"ps_encerrar_cuidador",{p_id:c.id});await load();}catch{status.textContent="Não foi possível cancelar.";rev.disabled=false;}};more.append(rev);card.append(more);content.append(card);
 }
 if(vigentes<limite){const form=el("form"),lab=el("label","E-mail da pessoa de confiança"),email=el("input");email.type="email";email.required=true;email.maxLength=254;email.autocomplete="off";lab.append(email);const send=btn(convites.length?"Adicionar outro cuidador":"Convidar cuidador","btn-primary");send.type="submit";form.append(lab,send);content.append(form);form.onsubmit=async e=>{e.preventDefault();send.disabled=true;try{await rpc(db,"ps_convidar_cuidador",{p_email:email.value.trim()});await load();status.textContent="Convite criado. Escolha WhatsApp ou e-mail para compartilhar.";}catch{status.textContent="Não foi possível criar o convite. Confira o e-mail e o limite de cuidadores.";send.disabled=false;}};}
 const details=el("details");details.append(el("summary","Horários dos lembretes inteligentes"));const form=el("form"),fields={};
 for(const [key,title] of [["paciente1","1º lembrete ao paciente"],["paciente2","2º lembrete ao paciente"],["cuidador1","1º lembrete aos cuidadores"],["cuidador2","Último lembrete aos cuidadores"]]){const label=el("label",title),input=el("input");input.type="time";input.required=true;input.min="06:00";input.max="21:00";input.value=data[key].slice(0,5);fields[key]=input;label.append(input);form.append(label);}
 const save=btn("Salvar horários");save.type="submit";form.append(save);form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const fuso=Intl.DateTimeFormat().resolvedOptions().timeZone||data.fuso;const vals=Object.fromEntries(Object.entries(fields).map(([k,v])=>["p_"+k,v.value]));await rpc(db,"ps_salvar_horarios_cuidado",{p_fuso:fuso,...vals});status.textContent="Horários salvos.";}catch{status.textContent="Use quatro horários crescentes, entre 06:00 e 21:00.";}finally{save.disabled=false;}};details.append(form);content.append(details);
 }catch{if(n===seq)status.textContent="Não foi possível consultar o cuidador. Abra o perfil novamente.";}}
 document.querySelectorAll('[data-page="perfil"]').forEach(b=>b.addEventListener("click",()=>load()));
 if(location.hash==="#perfil")load();
 document.addEventListener("visibilitychange",()=>{if(document.hidden){++seq;content.replaceChildren();}else if(loaded&&document.getElementById("page-perfil")?.classList.contains("active"))load();});
}
function cuidador(db,root){
 const sessao=document.getElementById("ps-cuidador-login"),panel=document.getElementById("ps-cuidador-conta"),list=document.getElementById("ps-cuidador-lista"),status=document.getElementById("ps-cuidador-status"),form=document.getElementById("ps-cuidador-form"),email=document.getElementById("ps-cuidador-email"),pass=document.getElementById("ps-cuidador-senha");
 const entrar=document.getElementById("ps-cuidador-modo-entrar"),criar=document.getElementById("ps-cuidador-modo-criar"),instrucao=document.getElementById("ps-cuidador-instrucao"),labelSenha=document.getElementById("ps-cuidador-senha-label"),termosBloco=document.getElementById("ps-cuidador-termos-bloco"),termos=document.getElementById("ps-cuidador-termos"),submit=document.getElementById("ps-cuidador-enviar"),verSenha=document.getElementById("ps-cuidador-ver-senha");
 let seq=0,novo=false,authBusy=false,verificado=false;
 function senhaVisivel(mostrar){pass.type=mostrar?"text":"password";verSenha.textContent=mostrar?"Ocultar senha":"Mostrar senha";verSenha.setAttribute("aria-pressed",String(mostrar));}
 function modo(criacao,{limpar=true}={}){novo=criacao;entrar.setAttribute("aria-pressed",String(!novo));criar.setAttribute("aria-pressed",String(novo));labelSenha.textContent=novo?"Crie sua senha":"Senha";pass.autocomplete=novo?"new-password":"current-password";pass.minLength=novo?6:0;termosBloco.hidden=!novo;termos.required=novo;submit.textContent=novo?"Criar minha conta":"Entrar";instrucao.textContent=novo?"Use o e-mail convidado e crie uma senha própria, com pelo menos 6 caracteres.":"Entre com o e-mail convidado e a senha que você criou.";if(limpar){pass.value="";termos.checked=false;status.textContent="";}senhaVisivel(false);}
 entrar.onclick=()=>{if(!authBusy)modo(false);};criar.onclick=()=>{if(!authBusy)modo(true);};verSenha.onclick=()=>senhaVisivel(pass.type==="password");modo(false,{limpar:false});
 async function load(){const n=++seq;list.replaceChildren();status.textContent="Consultando acesso…";try{const {data,error}=await db.auth.getUser();if(n!==seq)return;verificado=true;if(error||!data?.user){sessao.hidden=false;panel.hidden=true;status.textContent="";return;}sessao.hidden=true;panel.hidden=false;const rows=await rpc(db,"ps_painel_cuidador");if(n!==seq)return;status.textContent=rows.length?"":"Nenhum convite ou vínculo para este e-mail. Confira se ele é o mesmo informado pelo paciente; se o convite expirou, peça que seja renovado.";
 for(const c of rows){const card=el("article");card.className="ps-amputacao";card.append(el("h3",c.nome));if(c.status==="pendente"){card.append(el("p","Convite para apoiar o autocuidado."));const accept=btn("Aceitar convite","btn-primary");accept.onclick=async()=>{accept.disabled=true;try{await rpc(db,"ps_aceitar_cuidador",{p_id:c.id});await load();}catch{status.textContent="Convite indisponível. Confira seu e-mail.";accept.disabled=false;}};card.append(accept);}else{const state=el("p",c.registrada?"✓ Inspeção de hoje registrada":"Inspeção de hoje ainda sem registro");state.className=c.registrada?"ps-cuidado-ok":"ps-cuidado-pendente";card.append(state);const more=el("details"),stop=btn("Encerrar meu acesso");more.append(el("summary","Opções"),stop);stop.onclick=async()=>{if(!confirm("Encerrar seu acesso a este paciente?"))return;try{await rpc(db,"ps_encerrar_cuidador",{p_id:c.id});await load();}catch{status.textContent="Não foi possível encerrar o acesso.";}};card.append(more);}list.append(card);}
 }catch{if(n===seq)status.textContent="Não foi possível verificar o acesso. Tente novamente.";} }
 form.onsubmit=async e=>{
 e.preventDefault();if(authBusy||!form.reportValidity())return;
 if(novo&&(!termos.checked||pass.value.length<6)){status.textContent="Crie uma senha de pelo menos 6 caracteres e aceite os termos.";return;}
 authBusy=true;submit.disabled=entrar.disabled=criar.disabled=true;
 const criando=novo;status.textContent=criando?"Criando sua conta…":"Entrando…";
 try{
  const credenciais={email:email.value.trim(),password:pass.value};
  if(criando){
   const {data,error}=await db.auth.signUp({...credenciais,options:{emailRedirectTo:url(),data:{cadastro_solicitado:"cuidador",termos_versao:"2026-12-16-r59"}}});if(error)throw error;
   if(data.session){pass.value="";await load();}
   else{modo(false);status.textContent="Conta criada. Verifique a caixa de entrada e o spam para confirmar seu e-mail. Depois, volte e entre com a senha que criou.";}
  }else{
   const {error}=await db.auth.signInWithPassword(credenciais);if(error)throw error;pass.value="";await load();
  }
 }catch(error){
  if(error?.code==="email_not_confirmed")status.textContent="Confirme seu e-mail antes de entrar. Confira também a pasta de spam.";
  else if(error?.code==="over_email_send_rate_limit")status.textContent="O limite temporário de e-mails foi atingido. Aguarde antes de tentar novamente.";
  else status.textContent=criando?"Não foi possível criar a conta. Confira os dados ou tente entrar, se já tiver uma conta.":"Não foi possível entrar. Confira seu e-mail e sua senha. Se for seu primeiro acesso, escolha Primeiro acesso.";
 }finally{authBusy=false;submit.disabled=entrar.disabled=criar.disabled=false;}
 };
 document.getElementById("ps-cuidador-atualizar").onclick=load;document.getElementById("ps-cuidador-sair").onclick=()=>window.PassoSeguroSessao.sair({destino:"cuidador.html",antes:()=>{++seq;list.replaceChildren();},erro:()=>{status.textContent="Não foi possível sair. Tente novamente.";load();}});
 db.auth.onAuthStateChange?.((event)=>{if(event==="SIGNED_OUT"){++seq;list.replaceChildren();panel.hidden=true;sessao.hidden=false;modo(false);}else if(event==="SIGNED_IN"&&!authBusy&&panel.hidden){setTimeout(()=>load(),0);}});
 document.addEventListener("visibilitychange",()=>{if(document.hidden){++seq;list.replaceChildren();}else if((!verificado||!panel.hidden)&&!authBusy)load();});setInterval(()=>{if(!document.hidden&&!panel.hidden&&!authBusy)load();},60000);load();
}
document.addEventListener("DOMContentLoaded",()=>{const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;if(!db)return;const p=document.getElementById("ps-cuidador-paciente"),c=document.getElementById("ps-cuidador");if(p)paciente(db,p);if(c)cuidador(db,c);});
})();
