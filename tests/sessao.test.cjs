const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("js/sessao.js","utf8");
const tick=()=>new Promise(r=>setImmediate(r));
function setup({answer=true,session=true,fail=false,hash="",state=null,dialog=false,role="paciente"}={}){
 const calls=[],events={},docEvents={},authListeners=[],redirects=[],dialogs=[],render=[],store=new Map([["usuario_nome","TESTE"]]);
 let current=session?{user:{id:"teste",user_metadata:{}}}:null;
 class El{
  constructor(tag){this.tag=tag;this.children=[];this.events={};this.textContent="";if(dialog&&tag==="dialog"){this.showModal=()=>{};this.close=()=>this.events.close?.();}}
  append(...children){this.children.push(...children)}setAttribute(){}addEventListener(n,f){this.events[n]=f;}focus(){}remove(){this.removed=true}
 }
 const document={hidden:false,activeElement:new El("button"),documentElement:{setAttribute(...x){calls.push(["bloqueio",...x])}},createElement:t=>new El(t),body:{append:e=>dialogs.push(e)},addEventListener(n,f){docEvents[n]=f;},getElementById:()=>null};
 const auth={
  getSession:async()=>fail?{error:Error("offline")}:{data:{session:current}},
  getUser:async()=>({data:{user:current?.user}}),
  signOut:async opts=>{calls.push(["signOut",opts.scope]);current=null;authListeners.slice().forEach(f=>f("SIGNED_OUT"));return{}},
  onAuthStateChange:f=>{authListeners.push(f);return{data:{subscription:{unsubscribe(){const i=authListeners.indexOf(f);if(i>=0)authListeners.splice(i,1)}}}}}
 };
 const db={auth,from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>({data:role==="profissional"?{id:"teste"}:null})}),rpc:async()=>({data:role==="cuidador"})};
 const loc={hash,search:"",replace:u=>redirects.push(u),reload:()=>redirects.push("reload")};
 const history={state,stack:[{state,hash}],replaceState(s,_,url){this.state=s;loc.hash=url;this.stack[this.stack.length-1]={state:s,hash:url};calls.push(["replaceState",url]);},pushState(s,_,url){this.state=s;loc.hash=url;this.stack.push({state:s,hash:url});calls.push(["pushState",url]);},back(){if(this.stack.length>1)this.stack.pop();const old=this.stack.at(-1);this.state=old.state;loc.hash=old.hash;events.popstate?.();}};
 const window={supabaseClient:db,PassoSeguroPush:{remover:async()=>calls.push(["push-remover"])},confirm:()=>answer,alert:()=>calls.push(["alert"]),addEventListener:(n,f)=>events[n]=f};
 vm.runInNewContext(source,{window,document,location:loc,history,localStorage:{removeItem:k=>store.delete(k)},URLSearchParams});
 return {helper:window.PassoSeguroSessao,auth,history,loc,events,docEvents,calls,redirects,dialogs,render,store,setFail:v=>{fail=v;},setSession:v=>{current=v?{user:{id:"teste",user_metadata:{}}}:null;},emit:(...x)=>authListeners.forEach(f=>f(...x))};
}
test("cancelar saída preserva sessão, inscrição push, nome e rota",async()=>{
 const x=setup({answer:false});assert.equal(await x.helper.sair(),false);assert.deepEqual(x.calls,[]);assert.equal(x.store.get("usuario_nome"),"TESTE");assert.deepEqual(x.redirects,[]);
});
test("confirmação chama saída local apenas, revoga inscrição e remove nome",async()=>{
 const x=setup();assert.equal(await x.helper.sair(),true);assert.deepEqual(x.calls,[["push-remover"],["signOut","local"]]);assert.deepEqual(x.redirects,["login.html?saiu=1"]);assert.equal(x.store.has("usuario_nome"),false);
});
test("diálogo de saída oferece continuar como ação inicial e cancelar sem alteração",async()=>{
 const x=setup({dialog:true});const pending=x.helper.sair();const d=x.dialogs[0];assert.equal(d.children[2].children[0].textContent,"Continuar no aplicativo");d.children[2].children[0].onclick();assert.equal(await pending,false);assert.deepEqual(x.calls,[]);assert.equal(d.removed,true);
 const next=x.helper.sair();x.dialogs[1].children[2].children[1].onclick();assert.equal(await next,true);
});
test("voltar de abertura direta passa pelo início e não chama signOut",()=>{
 const x=setup({hash:"#inspecao"});const h=x.helper.historico({chave:"psPagina",validar:v=>["inicio","inspecao","perfil"].includes(v),render:(v,a)=>x.render.push([v,a])});
 assert.equal(x.history.stack.length,2);assert.equal(x.history.stack[0].hash,"#inicio");h.ir("perfil");x.history.back();x.history.back();assert.deepEqual(x.render,[["inspecao",false],["perfil",true],["inspecao",false],["inicio",false]]);assert.equal(x.calls.some(c=>c[0]==="signOut"),false);assert.deepEqual(x.redirects,[]);
});
test("recarregar uma seção não insere entrada artificial extra",()=>{
 const x=setup({hash:"#perfil",state:{psPagina:"perfil"}});x.helper.historico({chave:"psPagina",validar:v=>["inicio","perfil"].includes(v),render(){}});assert.equal(x.history.stack.length,1);assert.deepEqual(x.calls,[]);
});
test("falha de conexão ao voltar não encerra sessão; ausência real vai ao login",async()=>{
 const x=setup({fail:true});x.helper.vigiarSessao();await tick();assert.deepEqual(x.redirects,[]);x.setFail(false);x.events.pageshow();await tick();assert.deepEqual(x.redirects,[]);x.setSession(false);x.events.pageshow();await tick();assert.deepEqual(x.redirects,["login.html"]);assert.equal(x.calls.some(c=>c[0]==="signOut"),false);
});
test("retomada usa apenas sessão existente e retorna ao painel correto",async()=>{
 for(const [role,dest] of [["paciente","dashboard.html#inicio"],["profissional","profissional.html"],["cuidador","cuidador.html"]]){
  const x=setup({role});assert.equal(await x.helper.retomar(),true);assert.deepEqual(x.redirects,[dest]);assert.deepEqual(x.calls,[]);
 }
 const x=setup({session:false});assert.equal(await x.helper.retomar(),false);assert.deepEqual(x.redirects,[]);
});
test("página inicial é pública e login não envia senha automaticamente",()=>{
 const home=fs.readFileSync("index.html","utf8"),login=fs.readFileSync("login.html","utf8");
 assert.match(home,/data-ps-conta/);assert.match(login,/id="ps-retomar-login" hidden/);
 assert.doesNotMatch(source,/signInWithPassword|\.submit\(|localStorage\.setItem/);assert.doesNotMatch(source,/autoTentado|continuar\.onclick=abrir/);assert.match(fs.readFileSync("js/config.js","utf8"),/storage: armazenamentoSessao/);
});
