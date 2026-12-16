/* Continuidade de sessão: sem guardar senhas, sem login por autopreenchimento e sem bloquear o Voltar do sistema. */
(function(){
"use strict";
const db=()=>window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
let saindo=false,pergunta=null;
function confirmarSaida(){
 if(pergunta)return pergunta;
 if(typeof document.createElement!=="function")return Promise.resolve(window.confirm("Sair da sua conta neste aparelho?"));
 const dialog=document.createElement("dialog");
 if(typeof dialog.showModal!=="function")return Promise.resolve(window.confirm("Sair da sua conta neste aparelho? Cancele para continuar no aplicativo."));
 dialog.className="ps-dialog-saida";dialog.setAttribute("aria-labelledby","ps-dialog-saida-titulo");
 const title=document.createElement("h2");title.id="ps-dialog-saida-titulo";title.textContent="Deseja sair da conta?";
 const desc=document.createElement("p");desc.textContent="Para entrar novamente neste aparelho, você precisará fazer login.";
 const actions=document.createElement("div");actions.className="ps-dialog-acoes";
 const stay=document.createElement("button");stay.type="button";stay.className="ps-dialog-continuar";stay.textContent="Continuar no aplicativo";
 const leave=document.createElement("button");leave.type="button";leave.className="ps-dialog-encerrar";leave.textContent="Sair da conta";
 actions.append(stay,leave);dialog.append(title,desc,actions);document.body.append(dialog);
 const focus=document.activeElement;
 let resolver,settled=false;
 const pendente=new Promise(resolve=>{resolver=resolve;});pergunta=pendente;
 function finish(answer){if(settled)return;settled=true;try{dialog.close();}catch{}dialog.remove();pergunta=null;focus?.focus?.();resolver(answer);}
 stay.onclick=()=>finish(false);leave.onclick=()=>finish(true);
 dialog.addEventListener("cancel",e=>{e.preventDefault();finish(false);});
 dialog.addEventListener("close",()=>finish(false));
 try{dialog.showModal();stay.focus();}catch{finish(window.confirm("Deseja sair da sua conta neste aparelho?"));}
 return pendente;
}
async function sair({destino="login.html?saiu=1",antes,erro=()=>window.alert("Não foi possível sair. Verifique a conexão e tente novamente.")}={}){
 if(saindo||pergunta)return false;
 if(!await confirmarSaida())return false;
 if(saindo)return false;
 saindo=true;
 try{
  const client=db();if(!client?.auth)throw Error("Conexão indisponível");
  try{await antes?.();}catch{/* A saída local não deve depender de serviços auxiliares. */}
  try{
   if(window.PassoSeguroPush)await window.PassoSeguroPush.remover();
   else if(typeof navigator!=="undefined"&&navigator.serviceWorker){
    const reg=await navigator.serviceWorker.getRegistration(),sub=await reg?.pushManager?.getSubscription();
    if(sub){try{await client.rpc("ps_remover_push_cuidado",{p_endpoint:sub.endpoint});}finally{await sub.unsubscribe();}}
   }
  }catch{}
  let encerrada=false,resultado,erroSaida;
  const sub=client.auth.onAuthStateChange?.(event=>{if(event==="SIGNED_OUT")encerrada=true;});
  try{resultado=await client.auth.signOut({scope:"local"});}catch(e){erroSaida=e;}finally{sub?.data?.subscription?.unsubscribe?.();}
  if((erroSaida||resultado?.error)&&!encerrada){const check=await client.auth.getSession();if(check.error||check.data?.session)throw erroSaida||resultado.error;}
  try{localStorage.removeItem("usuario_nome");}catch{}
  location.replace(destino);return true;
 }catch{erro();return false;}finally{saindo=false;}
}
async function sessaoAtual(){
 const client=db();if(!client?.auth)throw Error("Conexão indisponível");
 const {data,error}=await client.auth.getSession();if(error)throw error;
 return data?.session||null;
}
async function retomar(){
 if(saindo)return false;
 const client=db(),s=await sessaoAtual();if(!s)return false;
 const {data,error}=await client.auth.getUser();
 if(error||!data?.user||data.user.id!==s.user?.id)throw Error("Sessão não verificada");
 const user=data.user;
 const p=await client.from("profissionais").select("id,status").eq("id",user.id).maybeSingle();
 if(p.error)throw p.error;
 if(p.data){location.replace("profissional.html");return true;}
 if(user.user_metadata?.cadastro_solicitado==="profissional"){
  const dados=user.user_metadata.perfil_profissional||{};
  const novo=await client.from("profissionais").insert({id:user.id,nome_completo:dados.nome_completo,conselho:dados.conselho,registro_profissional:dados.registro_profissional,especialidade:dados.especialidade,cidade:dados.cidade,uf:dados.uf,status:"pendente"});
  if(novo.error)throw novo.error;
  location.replace("profissional.html");return true;
 }
 const c=await client.rpc("ps_destino_cuidador");if(c.error)throw c.error;
 if(c.data===true||user.user_metadata?.cadastro_solicitado==="cuidador"){location.replace("cuidador.html");return true;}
 location.replace("dashboard.html#inicio");return true;
}
// Only an absent session or an actual sign-out removes a private screen; connectivity errors do not sign out.
function vigiarSessao({id=null}={}){
 const client=db();if(!client?.auth)return;
 let uid=id,checking=false,redirected=false;
 function limparNome(){try{localStorage.removeItem("usuario_nome");}catch{}}
 function voltarLogin(){if(saindo||redirected)return;redirected=true;limparNome();document.documentElement.setAttribute("data-ps-sessao-bloqueada","true");location.replace("login.html");}
 async function verificar(){
  if(saindo||redirected||checking||document.hidden)return;
  checking=true;
  try{const s=await sessaoAtual();if(saindo||redirected)return;if(!s){voltarLogin();return;}
   if(uid&&s.user?.id!==uid){limparNome();document.documentElement.setAttribute("data-ps-sessao-bloqueada","true");location.reload();return;}
   uid=s.user?.id||uid;
  }catch{/* Falha temporária: mantém o estado, não chama signOut. */}finally{checking=false;}
 }
 client.auth.onAuthStateChange?.((event,s)=>{
  if(saindo||redirected)return;
  if(event==="SIGNED_OUT"){voltarLogin();return;}
  if(event==="SIGNED_IN"&&uid&&s?.user?.id&&s.user.id!==uid){limparNome();document.documentElement.setAttribute("data-ps-sessao-bloqueada","true");location.reload();}
 });
 window.addEventListener("pageshow",verificar);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)verificar();});
 verificar();
}
// Navegação normal por histórico: a primeira seção fica atrás de uma abertura por link direto.
// Nunca se cria uma armadilha de Voltar nem se usa popstate para sair da conta.
function historico({chave,raiz="inicio",validar,render}){
 const destino=()=>{const h=location.hash.slice(1);return validar(h)?h:raiz;};
 const state=()=>({...(history.state||{})});
 function gravar(page,mode){const url="#"+page;history[mode+"State"]({...state(),[chave]:page},"",url);}
 const first=destino();if(!history.state?.[chave]&&first!==raiz){gravar(raiz,"replace");gravar(first,"push");}else if(history.state?.[chave]!==first||location.hash!=="#"+first)gravar(first,"replace");
 let restaurando=false;
 const ir=page=>{if(!validar(page))page=raiz;if(!restaurando&&history.state?.[chave]!==page)gravar(page,"push");render(page,!restaurando);};
 const back=()=>{restaurando=true;try{render(destino(),false);}finally{restaurando=false;}};
 window.addEventListener("popstate",back);back();return Object.freeze({ir,destino});
}
window.PassoSeguroSessao=Object.freeze({confirmarSaida,sair,sessaoAtual,retomar,vigiarSessao,historico});
document.addEventListener("DOMContentLoaded",()=>{
 const home=document.getElementById("ps-retomar-inicio"),box=document.getElementById("ps-retomar-login");
 if(!home&&!box)return;
 const links=[...document.querySelectorAll("[data-ps-conta]")],form=document.getElementById("form-login"),status=document.getElementById("ps-retomar-status"),continuar=document.getElementById("ps-continuar-conta"),trocar=document.getElementById("ps-trocar-conta");
 let temSessao=false,busy=false,autoTentado=false;
 async function abrir(){
  if(busy)return;busy=true;if(continuar)continuar.disabled=true;
  try{if(!await retomar()){temSessao=false;if(home)location.href="login.html";else await verificar(false);}}
  catch{if(status)status.textContent="Não foi possível retomar a sessão. Confira a conexão e tente novamente.";}
  finally{busy=false;if(continuar)continuar.disabled=false;}
 }
 async function verificar(auto=false){
  try{
   temSessao=!!await sessaoAtual();
   if(home){for(const a of links){if(!a.dataset.original)a.dataset.original=a.textContent.trim();a.textContent=temSessao?"Continuar minha conta":a.dataset.original;}home.hidden=!temSessao;}
   if(box){box.hidden=!temSessao;if(form)form.hidden=temSessao;}
   if(temSessao&&home&&auto&&!autoTentado&&new URLSearchParams(location.search).get("app")==="1"){autoTentado=true;await abrir();}
  }catch{if(status)status.textContent="Não foi possível verificar a sessão. Confira a conexão.";}
 }
 for(const a of links)a.addEventListener("click",e=>{if(!temSessao)return;e.preventDefault();abrir();});
 if(continuar)continuar.onclick=abrir;
 if(trocar)trocar.onclick=()=>sair();
 window.addEventListener("pageshow",()=>verificar(false));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)verificar(false);});
 verificar(true);
});
})();
