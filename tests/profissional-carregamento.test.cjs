const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('js/profissional.js','utf8');
const tick=()=>new Promise(r=>setImmediate(r));
function deferred(){let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};}
function setup(){
 const ids=['area-profissional','verificacao-acesso','mensagem-acesso','btn-sair-profissional','ps-prof-acoes-acesso','ps-prof-spinner','ps-prof-entrar','ps-prof-tentar','ps-prof-sair-acesso'];
 const elements=Object.fromEntries(ids.map(id=>[id,{id,hidden:['area-profissional','ps-prof-acoes-acesso','ps-prof-entrar','ps-prof-tentar','ps-prof-sair-acesso'].includes(id),attrs:{},events:{},textContent:'',style:{},setAttribute(n,v){this.attrs[n]=v},addEventListener(n,f){this.events[n]=f}}]));
 let start;const verification=deferred(),profile=deferred();
 const db={auth:{getUser:()=>verification.promise,getSession:async()=>({data:{session:null}})},from(){return {select(){return this},eq(){return this},maybeSingle:()=>profile.promise}}};
 const document={getElementById:id=>elements[id],addEventListener:(n,f)=>{start=f;}};
 vm.runInNewContext(source,{window:{supabaseClient:db,PassoSeguroSessao:{sair(){}}},document,location:{reload(){}},Error});
 const work=start();return {elements,verification,profile,work};
}
test('sair permanece invisível enquanto autenticação e autorização estão pendentes',async()=>{
 const {elements:e,verification,profile,work}=setup();
 assert.equal(e['ps-prof-acoes-acesso'].hidden,true);assert.equal(e['ps-prof-sair-acesso'].hidden,true);assert.equal(e['ps-prof-spinner'].hidden,false);
 verification.resolve({data:{user:{id:'ficticio',email:'teste@example.test'}}});await tick();
 assert.equal(e['ps-prof-acoes-acesso'].hidden,true);assert.equal(e['ps-prof-sair-acesso'].hidden,true);
 profile.resolve({data:{status:'pendente'}});await work;
 assert.equal(e['ps-prof-spinner'].hidden,true);assert.equal(e['ps-prof-sair-acesso'].hidden,false);assert.equal(e['area-profissional'].hidden,true);
 assert.match(e['mensagem-acesso'].textContent,/aguarda validação/);
});
test('sem sessão, mostra entrar somente após verificação, não saída',async()=>{
 const {elements:e,verification,work}=setup();verification.resolve({data:{user:null}});await work;
 assert.equal(e['ps-prof-spinner'].hidden,true);assert.equal(e['ps-prof-entrar'].hidden,false);assert.equal(e['ps-prof-sair-acesso'].hidden,true);assert.equal(e['area-profissional'].hidden,true);
});
test('HTML inicia carregamento sem exibir botões; gráfico usa cores e contraste textual',()=>{
 const h=fs.readFileSync('profissional.html','utf8'),css=fs.readFileSync('css/profissional-compacto.css','utf8');
 assert.match(h,/id="verificacao-acesso"[^>]*aria-busy="true"/);
 assert.match(h,/id="ps-prof-acoes-acesso"[^>]*hidden/);
 assert.match(h,/id="ps-prof-sair-acesso"[^>]*hidden/);
 for(const kind of ['pacientes','registros','alertas'])assert.match(h,new RegExp('ps-indicador-'+kind));
 assert.match(css,/sidebar-profissional\{background:linear-gradient/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/@media print/);
});
