const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const load=(f,window={},document={})=>{vm.runInNewContext(fs.readFileSync(f,'utf8'),{window,document});return window;};
class El{
 constructor(tag='div'){this.tag=tag;this.value='';this.children=[];this.hidden=false;this.disabled=false;this.textContent='';this.events={};this.dataset={};this.classes=new Set();this.classList={toggle:(k,v)=>{if(v)this.classes.add(k);else this.classes.delete(k)}};}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
 addEventListener(n,f){this.events[n]=f}
 setAttribute(n,v){this[n]=v}
 querySelectorAll(){return this.zones||[]}
}
const walk=(e)=>[e,...e.children.flatMap(walk)];
test('mapa classifica regiões, acompanha lado e destaca retropé/tornozelo; SVG só mostra o pé esquemático',()=>{
 const created=[];const w=load('js/mapa-amputacao.js',{}, {createElement(tag){let e=new El(tag);created.push(e);return e;}});
 const nivel=new El('select'),lado=new El('select'),container=new El();
 nivel.value='chopart';lado.value='esquerdo';
 const api=w.PassoSeguroMapaAmputacao.mount(container,nivel,lado);
 const graphic=created[2];graphic.zones=['dedos','metatarsos','lisfranc','chopart','retrope','tornozelo'].map(z=>{const e=new El();e.dataset.zona=z;return e;});
 api.sync();assert.equal(graphic.zones.find(e=>e.dataset.zona==='chopart').classes.has('ps-zona-ativa'),true);
 assert.match(created[3].textContent,/Pé esquerdo.*mediotársica/);
 nivel.value='boyd';nivel.events.change();assert.equal(graphic.zones.filter(e=>e.classes.has('ps-zona-ativa')).length,2);
 nivel.value='transtibial';nivel.events.change();assert.equal(graphic.zones.filter(e=>e.classes.has('ps-zona-ativa')).length,0);assert.match(created[3].textContent,/não destacado/);
 for(const [key,zone] of Object.entries({dedos:'dedos',raio:'metatarsos',transmetatarsiana:'metatarsos',lisfranc:'lisfranc',chopart:'chopart',syme:'tornozelo',boyd:'retrope',pirogoff:'retrope'}))assert.equal(w.PassoSeguroMapaAmputacao.ZONAS[key],zone);
});
test('revisão ortográfica limitada não altera números, dosagem, negação ou lado; só aplica após confirmação',()=>{
 const w=load('js/revisor-clinico.js',{}, {createElement:tag=>new El(tag)});
 const r=w.PassoSeguroRevisorClinico.analisar('INSPECAO: nao, 2,5 mg, membro esquerdo, lesao. Estomaterpia');
 assert.equal(r.corrected,'INSPEÇÃO: nao, 2,5 mg, membro esquerdo, lesão. Estomaterapia');
 const input=new El('textarea'),host=new El();input.maxLength=2000;input.value='avaliacao sem alteracao.';
 const a=w.PassoSeguroRevisorClinico.mount(input,host);const all=walk(host);
 const review=all.find(e=>e.textContent==='Revisar ortografia'),apply=all.find(e=>e.textContent==='Aplicar correções');
 review.onclick();assert.equal(input.value,'avaliacao sem alteracao.');apply.onclick();assert.equal(input.value,'avaliação sem alteração.');
 input.value='inspecao';review.onclick();input.value='outro paciente';a.reset();apply.onclick();assert.equal(input.value,'outro paciente');
 assert.equal(input.spellcheck,false);
 assert.doesNotMatch(fs.readFileSync('js/revisor-clinico.js','utf8'),/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage)\s*[.(]/);
});
test('perfil ativo atualiza apenas sua área pela RPC, sem identificador ou status',async()=>{
 const ids=Object.fromEntries(['form-perfil-profissional','prof-especialidade','prof-salvar-area','prof-area-status','tipo-profissional'].map(id=>[id,new El()]));
 const w=load('js/perfil-profissional-edicao.js',{}, {getElementById:id=>ids[id]});
 const calls=[];const db={rpc:async(n,args)=>{calls.push([n,args]);return {data:args.p_area}}};
 w.PassoSeguroPerfilProfissional.iniciar(db,{status:'ativo',especialidade:'Estomaterpia'});
 assert.equal(ids['prof-especialidade'].value,'Estomaterpia');assert.equal(ids['prof-salvar-area'].disabled,true);
 ids['prof-especialidade'].value='Estomaterapia';ids['prof-especialidade'].events.input();
 await ids['form-perfil-profissional'].events.submit({preventDefault(){}});
 assert.equal(calls.length,1);assert.equal(calls[0][0],'atualizar_area_profissional');assert.equal(JSON.stringify(calls[0][1]),'{"p_area":"Estomaterapia"}');assert.equal(ids['tipo-profissional'].textContent,'Estomaterapia');
});
test('mapa e corretor são carregados somente na página profissional; edição sem acesso geral',()=>{
 const p=fs.readFileSync('profissional.html','utf8'),d=fs.readFileSync('dashboard.html','utf8'),js=fs.readFileSync('js/amputacao.js','utf8'),sql=fs.readFileSync('docs/sql/perfil-profissional-mapa-amputacao.sql','utf8');
 assert.match(p,/mapa-amputacao.js\?rev=66/);assert.match(p,/revisor-clinico.js\?rev=66/);assert.doesNotMatch(d,/mapa-amputacao.js|revisor-clinico.js|prof-especialidade/);assert.match(js,/const nivel=prof\?field/);assert.match(js,/const mapa=prof\?/);assert.match(js,/prof\?"Detalhamento anatômico/);
 assert.match(sql,/where id=auth.uid\(\) and status='ativo'/);assert.match(sql,/security invoker/);assert.doesNotMatch(sql,/grant update/i);
});
