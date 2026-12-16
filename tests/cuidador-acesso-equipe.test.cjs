const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('js/cuidador.js','utf8');
class El{
 constructor(tag='div'){this.tag=tag;this.children=[];this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.attrs={};this.events={};}
 append(...a){this.children.push(...a);}replaceChildren(...a){this.children=a;}
 setAttribute(k,v){this.attrs[k]=v;} addEventListener(k,v){this.events[k]=v;}
 reportValidity(){return true;}
}
const tick=()=>new Promise(r=>setImmediate(r)),walk=(n,fn)=>[...(fn(n)?[n]:[]),...n.children.flatMap(x=>walk(x,fn))];
function setup(kind,db){
 const root=new El(),map={},events={};
 const doc={createElement:t=>new El(t),getElementById(id){if(id==='ps-cuidador-paciente')return kind==='paciente'?root:null;if(id==='ps-cuidador')return kind==='cuidador'?root:null;return map[id]??=new El();},querySelectorAll:()=>[],addEventListener:(k,v)=>{events[k]=v;},hidden:false};
 vm.runInNewContext(code,{document:doc,window:{supabaseClient:db},location:{href:'https://example.test/PASSO-SEGURO/cuidador.html',hash:kind==='paciente'?'#perfil':''},URL,Intl,Date,Error,setInterval:()=>0,setTimeout:()=>0,confirm:()=>true});
 events.DOMContentLoaded();return {root,map,events,get:id=>doc.getElementById('ps-cuidador-'+id)};
}
test('primeiro acesso separado do login, termos exigidos apenas ao criar e confirmação persistente',async()=>{
 let user=null,signups=0,logins=0,metadata;
 const db={auth:{getUser:async()=>({data:{user}}),onAuthStateChange(){},signUp:async d=>{signups++;metadata=d.options.data;return {data:{session:null}};},signInWithPassword:async()=>{logins++;user={id:'teste'};return {};}},
 rpc:async n=>({data:n==='ps_painel_cuidador'?[{id:'v',nome:'Paciente fictício',status:'pendente'}]:null})};
 const x=setup('cuidador',db);await tick();
 assert.equal(x.get('termos-bloco').hidden,true);assert.equal(x.get('termos').required,false);
 x.get('modo-criar').onclick();assert.equal(x.get('termos-bloco').hidden,false);assert.equal(x.get('termos').required,true);
 assert.equal(x.get('senha-label').textContent,'Crie sua senha');assert.equal(x.get('senha').autocomplete,'new-password');
 x.get('email').value='cuidador@example.test';x.get('senha').value='senha-de-teste';
 x.get('ver-senha').onclick();assert.equal(x.get('senha').type,'text');x.get('ver-senha').onclick();assert.equal(x.get('senha').type,'password');
 await x.get('form').onsubmit({preventDefault(){}});assert.equal(signups,0);
 x.get('termos').checked=true;await x.get('form').onsubmit({preventDefault(){}});
 assert.equal(signups,1);assert.equal(metadata.termos_versao,'2026-12-16-r59');assert.equal(x.get('termos-bloco').hidden,true);
 assert.match(x.get('status').textContent,/Conta criada/);
 x.events.visibilitychange();await tick();assert.match(x.get('status').textContent,/Conta criada/);
 x.get('senha').value='senha-de-teste';await x.get('form').onsubmit({preventDefault(){}});
 assert.equal(logins,1);assert.equal(x.get('conta').hidden,false);assert.equal(x.get('login').hidden,true);
 assert.ok(walk(x.get('lista'),e=>e.textContent==='Aceitar convite').length);
});
test('paciente vê cartões individuais e pode incluir outro cuidador até o limite',async()=>{
 const rows=[{id:'1',email:'um@example.test',status:'ativo'},{id:'2',email:'dois@example.test',status:'pendente'}];
 const data={convites:rows,limite:3,registrada:false,paciente1:'08:00',paciente2:'12:00',cuidador1:'15:00',cuidador2:'18:00'};
 const x=setup('paciente',{rpc:async()=>({data})});await tick();
 assert.equal(walk(x.root,e=>e.className==='ps-cuidador-card').length,2);
 assert.equal(walk(x.root,e=>e.textContent==='Adicionar outro cuidador').length,1);
 assert.equal(walk(x.root,e=>e.href?.startsWith('https://wa.me/')).length,1);
 rows.push({id:'3',email:'tres@example.test',status:'ativo'});
 const y=setup('paciente',{rpc:async()=>({data})});await tick();
 assert.equal(walk(y.root,e=>e.className==='ps-cuidador-card').length,3);
 assert.equal(walk(y.root,e=>e.textContent==='Adicionar outro cuidador').length,0);
});
test('checkbox específico não herda dimensões dos campos de texto',()=>{
 const html=fs.readFileSync('cuidador.html','utf8'),css=fs.readFileSync('css/cuidador.css','utf8');
 assert.match(html,/id="ps-cuidador-termos-bloco" hidden/);
 assert.match(css,/\.ps-amputacao \.ps-cuidador-aceite input\[type="checkbox"\]\{[^}]*width:1\.35rem;height:1\.35rem;min-height:0/);
});
