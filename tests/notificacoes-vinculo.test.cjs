const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=p=>fs.readFileSync(p,"utf8");
test("push profissional é genérico e abre o painel de pacientes",async()=>{
 const events={},notices=[],opened=[];
 const self={registration:{scope:"https://example.test/PASSO-SEGURO/",showNotification:async(...args)=>notices.push(args)},addEventListener:(name,f)=>(events[name]??=[]).push(f),clients:{matchAll:async()=>[],openWindow:async url=>opened.push(url)}};
 vm.runInNewContext(read("sw.js"),{self,URL});
 let waits=[];for(const f of events.push)f({data:{json:()=>({kind:"profissional"})},waitUntil:p=>waits.push(p)});
 await Promise.all(waits);assert.equal(notices.length,1);assert.match(notices[0][0],/Nova solicitação/);assert.deepEqual(Object.keys(notices[0][1].data),["kind"]);assert.equal(notices[0][1].data.kind,"profissional");
 waits=[];for(const f of events.notificationclick)f({notification:{tag:notices[0][1].tag,data:notices[0][1].data,close(){}},waitUntil:p=>waits.push(p)});
 await Promise.all(waits);assert.deepEqual(opened,["https://example.test/PASSO-SEGURO/profissional.html#pacientes"]);
});
test("destaque profissional usa apenas solicitações recebidas, atualiza contagem e oculta se indisponível",async()=>{
 const full=read("js/solicitacoes-profissional.js"),part=full.slice(full.indexOf("const aviso="),full.indexOf("async function carregar(){"));
 const fields={},filters=[];let count=1,fail=false,professional="ativo";
 const document={hidden:false,getElementById(id){return fields[id]??={hidden:true,textContent:"",addEventListener(){}}},addEventListener(){}};
 const db={auth:{getUser:async()=>({data:{user:{id:"prof"}}})},from(t){return {select(){return this},eq(k,v){filters.push([k,v]);return this},neq(k,v){filters.push(["neq",k,v]);return Promise.resolve({count,error:fail})},maybeSingle:async()=>({data:{status:professional}})}}};
 const context=vm.createContext({document,window:{addEventListener(){}},db,setInterval(){},setTimeout(){},root:{}});
 vm.runInContext(part,context);await new Promise(r=>setImmediate(r));
 assert.equal(fields["ps-novas-solicitacoes"].hidden,false);assert.match(fields["ps-novas-solicitacoes-texto"].textContent,/Um paciente/);
 assert.ok(filters.some(f=>f[0]==="profissional_id"&&f[1]==="prof"));assert.ok(filters.some(f=>f[0]==="neq"&&f[1]==="iniciador_id"));
 count=0;await vm.runInContext("consultarAviso()",context);assert.equal(fields["ps-novas-solicitacoes"].hidden,true);
 count=2;await vm.runInContext("consultarAviso()",context);assert.match(fields["ps-novas-solicitacoes-texto"].textContent,/2 solicitações/);
 professional="suspenso";await vm.runInContext("consultarAviso()",context);assert.equal(fields["ps-novas-solicitacoes"].hidden,true);
 professional="ativo";fail=true;await vm.runInContext("consultarAviso()",context);assert.equal(fields["ps-novas-solicitacoes"].hidden,true);
});
