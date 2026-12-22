const {readFileSync}=require("node:fs");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const source=readFileSync(require("node:path").join(__dirname,"../js/admin.js"),"utf8");
class El {
  constructor(){this.hidden=false;this.children=[];this.value="";this.textContent="";this.events={};this.disabled=false}
  focus(){}
  setAttribute(k,v){this[k]=v}
  append(e){this.children.push(e)}
  replaceChildren(){this.children=[]}
  addEventListener(n,f){this.events[n]=f}
  reset(){}
  querySelectorAll(){return this.children}
}
async function setup(account){
  const el={};const calls=[];const get=id=>el[id]??=new El();
  let user=account, loginAs="admin", authListener, redirected;
  const auth={
    getSession:async()=>({data:{session:user?{user:{id:user}}:null}}),
    getUser:async()=>({data:{user:user?{id:user}:null}}),
    signInWithPassword:async()=>{user=loginAs;return{}},
    signOut:async()=>{user=null;authListener("SIGNED_OUT");return{}},
    onAuthStateChange:f=>authListener=f
  };
  const db={auth,async rpc(name){calls.push(name);return {data:{lista:[{id:"prof-ficticio",nome_completo:"João",registro_profissional:"1234",conselho:"COREN",status:"pendente"},{id:"outro",nome_completo:"Encerrado",fase:"Login excluído",status:"encerrado"}],historico:[]}}},from(table){calls.push(table);const q={
    select(){return q},eq(){return q},order(){return q},
    maybeSingle:async()=>({data:user==="admin"?{id:"admin"}:null}),
    limit:async()=>({data:table==="profissionais"?[{id:"prof-ficticio",nome_completo:"Profissional de Teste",status:"pendente"}]:[]})
  };return q}};
  const document={getElementById:get,createElement:()=>new El(),addEventListener:(n,fn)=>fn()};
  const tick=()=>new Promise(r=>setImmediate(r));
  vm.runInNewContext(source,{document,window:{supabaseClient:db,location:{replace:x=>redirected=x},addEventListener(){}},setTimeout,confirm:()=>true});
  await tick();
  return {get,calls,tick,signOut:()=>authListener("SIGNED_OUT"),switchTo:u=>{user=u;authListener("SIGNED_IN",{user:{id:u}})},get redirected(){return redirected}};
}
(async()=>{
  const anon=await setup(null);
  assert.equal(anon.get("entrada-admin").hidden,false);
  assert.equal(anon.get("painel").hidden,true);
  assert.deepEqual(anon.calls,[]);
  await anon.get("form-admin").events.submit({preventDefault(){}});
  assert.equal(anon.get("painel").hidden,false);
  assert.equal(anon.get("entrada-admin").hidden,true);
  assert.deepEqual(anon.calls,["ps_administradores","ps_painel_profissionais"]);
  const busca=anon.get("busca"),lista=anon.get("lista");
  busca.value="joao";busca.oninput();
  assert.equal(lista.children.length,1);
  busca.value="COREN 1234";busca.oninput();
  assert.equal(lista.children.length,1);
  const ficha=lista.children[0].children.at(-1);
  const decidir=ficha.children.at(-2).children[0];
  assert.equal(decidir.textContent,"Aprovar");
  await decidir.onclick();
  assert.match(ficha.children.at(-1).textContent,/Preencha/);
  ficha.children.at(-3).children[0].value="Registro conferido";
  await decidir.onclick();
  assert.ok(anon.calls.includes("ps_decidir_profissional"));
  anon.get("indicadores").children.at(-1).onclick();
  assert.equal(lista.children.length,1);
  assert.match(lista.children[0].children.at(-1).children.at(-1).textContent,/Login excluído/);
  await anon.get("sair-admin").onclick();
  assert.equal(anon.redirected,"login.html?saiu=1");
  assert.equal(anon.get("painel").hidden,true);
  assert.equal(anon.get("lista").children.length,0);
  const forbidden=await setup("paciente-ficticio");
  assert.equal(forbidden.get("painel").hidden,true);
  assert.deepEqual(forbidden.calls,["ps_administradores"]);
  assert.equal(forbidden.get("sair-admin").hidden,false);
  const admin=await setup("admin");
  assert.equal(admin.get("painel").hidden,false);
  admin.switchTo("paciente-ficticio");
  assert.equal(admin.get("painel").hidden,true);
  assert.equal(admin.get("lista").children.length,0);
  await new Promise(r=>setTimeout(r,15));
  assert.deepEqual(admin.calls,["ps_administradores","ps_painel_profissionais","ps_administradores"]);
  assert.equal(admin.get("painel").hidden,true);
  console.log("PASS — acesso anônimo, login admin, conta não autorizada, troca de conta, saída e limpeza da lista (dados simulados).");
})().catch(e=>{console.error(e);process.exitCode=1;});
