const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('js/linha-tempo.js','utf8');
function setup(rows=[],failure=false,blocked=false){
 const el=()=>({children:[],textContent:'',append(...x){this.children.push(...x)},replaceChildren(){this.children=[]}});
 const list=el(),status=el(),more=el(),refresh=el(),root=el(),body=el();let printed=0,owner;
 root.querySelector=s=>({ol:list,'[role=status]':status,'#ps-tempo-mais':more,'#ps-tempo-atualizar':refresh}[s]);
 const db={auth:{getUser:async()=>({data:{user:{id:'fake-user'}}})},from(t){const q={select(){return q},eq(k,v){owner=v;return q},order(){return q},limit:async()=>({data:rows,error:failure}),in:async()=>({data:[]})};return q}};
 const doc={body,createElement:el,importNode:x=>x};
 const window={supabaseClient:db,open:()=>blocked?null:{document:doc,focus(){},print(){printed++}}};
 const document={addEventListener:(e,f)=>f(),getElementById:()=>root,createElement:el,querySelectorAll:()=>[]};
 vm.runInNewContext(code,{window,document});
 return {list,status,root,body,printed:()=>printed,owner:()=>owner};
}
const tick=()=>new Promise(r=>setImmediate(r));
const row={id:'fake',data_inspecao:'2026-01-01T12:00:00Z',observacoes:'<b>texto fictício</b>',alteracoes:[],fotos_inspecao:[]};
test('histórico vazio bloqueia impressão',async()=>{const x=setup();await tick();assert.equal(x.root.children[0].disabled,true);x.root.children[0].onclick();assert.equal(x.printed(),0)});
test('consulta restrita ao usuário e impressão de registro',async()=>{const x=setup([row]);await tick();assert.equal(x.owner(),'fake-user');assert.equal(x.list.children.length,1);assert.equal(x.root.children[0].disabled,false);x.root.children[0].onclick();assert.equal(x.printed(),1);assert.match(x.body.children[1].textContent,/confidencial/);assert.equal(x.list.children[0].children[3].textContent,row.observacoes)});
test('falha de consulta bloqueia impressão',async()=>{const x=setup([],true);await tick();assert.equal(x.root.children[0].disabled,true);assert.match(x.status.textContent,/Não foi possível/)});
test('janela bloqueada apresenta aviso',async()=>{const x=setup([row],false,true);await tick();x.root.children[0].onclick();assert.match(x.status.textContent,/Permita/);assert.equal(x.printed(),0)});
