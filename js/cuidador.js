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
 async function load(){const n=++seq;content.replaceChildren();status.textContent="Consultando cuidador…";try{const data=await rpc(db,"ps_meu_cuidador");if(n!==seq)return;if(!data)throw Error();loaded=true;status.textContent=data.registrada?"Inspeção de hoje registrada.":"Inspeção de hoje ainda não registrada.";
 const c=data.convite;
 if(c){
 const situacao={ativo:"Cuidador vinculado",pendente:"Aguardando aceitação",expirado:"Convite expirado"}[c.status]||"Convite";
 content.append(el("strong",situacao),el("p",c.email));
 if(c.status==="pendente"){
  content.append(el("p","Envie o convite à pessoa de confiança pelo meio que ela usa. O aplicativo não envia e-mail automaticamente."));
  const acoes=el("div");acoes.className="ps-cuidador-acoes";
  const whats=linkAcao("Enviar pelo WhatsApp","https://wa.me/?text="+encodeURIComponent(mensagemConvite()),"btn-primary");whats.target="_blank";whats.rel="noopener noreferrer";
  const email=linkAcao("Enviar por e-mail","mailto:"+encodeURIComponent(c.email).replace(/%40/g,"@")+"?subject="+encodeURIComponent("Convite PASSO SEGURO")+"&body="+encodeURIComponent(mensagemConvite()));
  const share=btn("Copiar link");share.onclick=async()=>{try{await navigator.clipboard.writeText(url());status.textContent="Link copiado. Envie somente à pessoa convidada.";}catch{status.textContent="Compartilhe este endereço: "+url();}};
  acoes.append(whats,email,share);content.append(acoes);
 }else if(c.status==="expirado")content.append(el("p","Renove o convite abaixo antes de compartilhar novamente."));
 const more=el("details");more.append(el("summary","Gerenciar cuidador"));
 if(c.status!=="ativo"){
  const form=el("form"),lab=el("label","E-mail do cuidador"),campo=el("input");campo.type="email";campo.required=true;campo.maxLength=254;campo.value=c.email;campo.autocomplete="off";lab.append(campo);
  const salvar=btn(c.status==="expirado"?"Renovar convite":"Corrigir e-mail");salvar.type="submit";form.append(lab,salvar);more.append(form);
  form.onsubmit=async e=>{e.preventDefault();salvar.disabled=true;try{await rpc(db,"ps_corrigir_convite_cuidador",{p_id:c.id,p_email:campo.value.trim()});await load();status.textContent="Convite atualizado. Compartilhe com a pessoa convidada.";}catch{status.textContent="Não foi possível atualizar o convite. Confira o e-mail.";salvar.disabled=false;}};
  if(c.status==="expirado")more.open=true;
 }
 const rev=btn(c.status==="ativo"?"Desvincular cuidador":"Cancelar convite");rev.onclick=async()=>{if(!confirm("Remover este acesso? O cuidador deixará de acompanhar seus registros."))return;rev.disabled=true;try{await rpc(db,"ps_encerrar_cuidador",{p_id:c.id});await load();}catch{status.textContent="Não foi possível cancelar.";rev.disabled=false;}};more.append(rev);content.append(more);
 }else{const form=el("form"),lab=el("label","E-mail da pessoa de confiança"),email=el("input");email.type="email";email.required=true;email.maxLength=254;email.autocomplete="off";lab.append(email);const send=btn("Convidar cuidador","btn-primary");send.type="submit";form.append(lab,send);content.append(form);form.onsubmit=async e=>{e.preventDefault();send.disabled=true;try{await rpc(db,"ps_convidar_cuidador",{p_email:email.value.trim()});await load();status.textContent="Convite criado. Escolha WhatsApp ou e-mail para compartilhar.";}catch{status.textContent="Não foi possível criar o convite. Confira o e-mail e convites existentes.";send.disabled=false;}};}
 const details=el("details");details.append(el("summary","Horários dos lembretes inteligentes"));const form=el("form"),fields={};
 for(const [key,title] of [["paciente1","1º lembrete ao paciente"],["paciente2","2º lembrete ao paciente"],["cuidador1","1º lembrete ao cuidador"],["cuidador2","Último lembrete ao cuidador"]]){const label=el("label",title),input=el("input");input.type="time";input.required=true;input.min="06:00";input.max="21:00";input.value=data[key].slice(0,5);fields[key]=input;label.append(input);form.append(label);}
 const save=btn("Salvar horários");save.type="submit";form.append(save);form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const fuso=Intl.DateTimeFormat().resolvedOptions().timeZone||data.fuso;const vals=Object.fromEntries(Object.entries(fields).map(([k,v])=>["p_"+k,v.value]));await rpc(db,"ps_salvar_horarios_cuidado",{p_fuso:fuso,...vals});status.textContent="Horários salvos.";}catch{status.textContent="Use quatro horários crescentes, entre 06:00 e 21:00.";}finally{save.disabled=false;}};details.append(form);content.append(details);
 }catch{if(n===seq)status.textContent="Não foi possível consultar o cuidador. Abra o perfil novamente.";}}
 document.querySelectorAll('[data-page="perfil"]').forEach(b=>b.addEventListener("click",()=>load()));
 if(location.hash==="#perfil")load();
 document.addEventListener("visibilitychange",()=>{if(document.hidden){++seq;content.replaceChildren();}else if(loaded&&document.getElementById("page-perfil")?.classList.contains("active"))load();});
}
function cuidador(db,root){
 const sessao=document.getElementById("ps-cuidador-login"),panel=document.getElementById("ps-cuidador-conta"),list=document.getElementById("ps-cuidador-lista"),status=document.getElementById("ps-cuidador-status"),form=document.getElementById("ps-cuidador-form"),email=document.getElementById("ps-cuidador-email"),pass=document.getElementById("ps-cuidador-senha");
 let seq=0;
 async function load(){const n=++seq;list.replaceChildren();status.textContent="Consultando acesso…";try{const {data,error}=await db.auth.getUser();if(n!==seq)return;if(error||!data.user){sessao.hidden=false;panel.hidden=true;status.textContent="";return;}sessao.hidden=true;panel.hidden=false;const rows=await rpc(db,"ps_painel_cuidador");if(n!==seq)return;status.textContent=rows.length?"":"Nenhum convite ou vínculo para este e-mail. Confira se ele é o mesmo informado pelo paciente; se o convite expirou, peça que seja renovado.";
 for(const c of rows){const card=el("article");card.className="ps-amputacao";card.append(el("h3",c.nome));if(c.status==="pendente"){card.append(el("p","Convite para apoiar o autocuidado."));const accept=btn("Aceitar convite","btn-primary");accept.onclick=async()=>{accept.disabled=true;try{await rpc(db,"ps_aceitar_cuidador",{p_id:c.id});await load();}catch{status.textContent="Convite indisponível. Confira seu e-mail.";accept.disabled=false;}};card.append(accept);}else{const state=el("p",c.registrada?"✓ Inspeção de hoje registrada":"Inspeção de hoje ainda sem registro");state.className=c.registrada?"ps-cuidado-ok":"ps-cuidado-pendente";card.append(state);const more=el("details"),stop=btn("Encerrar meu acesso");more.append(el("summary","Opções"),stop);stop.onclick=async()=>{if(!confirm("Encerrar seu acesso a este paciente?"))return;try{await rpc(db,"ps_encerrar_cuidador",{p_id:c.id});await load();}catch{status.textContent="Não foi possível encerrar o acesso.";}};card.append(more);}list.append(card);}
 }catch{if(n===seq)status.textContent="Não foi possível verificar o acesso. Tente novamente.";} }
 form.onsubmit=async e=>{e.preventDefault();try{const {error}=await db.auth.signInWithPassword({email:email.value.trim(),password:pass.value});if(error)throw Error();pass.value="";await load();}catch{status.textContent="Não foi possível entrar. Confira seu e-mail, senha e confirmação.";}};
 document.getElementById("ps-cuidador-criar").onclick=async()=>{if(!form.reportValidity())return;if(!document.getElementById("ps-cuidador-termos")?.checked){status.textContent="Para criar a conta, leia e aceite os termos de uso.";return;}try{const {data,error}=await db.auth.signUp({email:email.value.trim(),password:pass.value,options:{emailRedirectTo:url(),data:{cadastro_solicitado:"cuidador",termos_versao:"2026-12-16-r59"}}});if(error)throw Error();pass.value="";if(data.session)await load();else status.textContent="Confirme seu e-mail e volte por este link para entrar.";}catch{status.textContent="Não foi possível criar a conta. Confira o e-mail ou tente entrar.";}};
 document.getElementById("ps-cuidador-atualizar").onclick=load;document.getElementById("ps-cuidador-sair").onclick=()=>window.PassoSeguroSessao.sair({destino:"cuidador.html",antes:()=>{++seq;list.replaceChildren();},erro:()=>{status.textContent="Não foi possível sair. Tente novamente.";load();}});
 db.auth.onAuthStateChange?.((event)=>{if(event==="SIGNED_OUT"){++seq;list.replaceChildren();panel.hidden=true;sessao.hidden=false;}});
 document.addEventListener("visibilitychange",()=>{if(document.hidden){++seq;list.replaceChildren();}else load();});setInterval(()=>{if(!document.hidden)load();},60000);load();
}
document.addEventListener("DOMContentLoaded",()=>{const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;if(!db)return;const p=document.getElementById("ps-cuidador-paciente"),c=document.getElementById("ps-cuidador");if(p)paciente(db,p);if(c)cuidador(db,c);});
})();
