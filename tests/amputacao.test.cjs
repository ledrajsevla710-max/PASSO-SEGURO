const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('js/amputacao.js','utf8');
function Element(tag,text=""){this.tag=tag;this.children=[];this.textContent=text;this.value="";this.hidden=false;this.disabled=false;this.events={};}
Element.prototype.append=function(...x){this.children.push(...x);};
Element.prototype.prepend=function(...x){this.children.unshift(...x);};
Element.prototype.replaceChildren=function(...x){this.children=x;};
Element.prototype.add=Element.prototype.append;
Element.prototype.setAttribute=function(){};
Element.prototype.addEventListener=function(n,cb){this.events[n]=cb;};
Element.prototype.scrollIntoView=function(){};
const walk=(root,tag)=>[...(root.tag===tag?[root]:[]),...root.children.flatMap(x=>walk(x,tag))];
const tick=()=>new Promise(r=>setImmediate(r));
function setup(kind,handler){
 const root=new Element('section'),events={},nav=new Element('button'),calls=[];
 nav.dataset={secao:'pacientes'};
 const document={hidden:false,createElement:t=>new Element(t),getElementById:id=>id==='ps-amputacao-'+kind?root:null,querySelectorAll:()=>[nav],addEventListener(n,f){events[n]=f;}};
 const db={rpc:async(n,p)=>{calls.push([n,p]);return handler(n,p);},auth:{onAuthStateChange(){}}};
 vm.runInNewContext(code,{document,window:{supabaseClient:db},Option:function(t,v){const e=new Element('option',t);e.value=v;return e;},Date,Map,Error});
 events.DOMContentLoaded();return {root,events,nav,calls};
}
test('paciente edita relato e não envia lado/detalhe quando seleciona Não',async()=>{
 const x=setup('paciente',n=>n==='meu_relato_amputacao'?{data:{situacao:'sim',lado:'esquerdo',localizacao:'Dedo esquerdo'}}:{data:null,error:null});await tick();
 const form=walk(x.root,'form')[0],selects=walk(form,'select'),txt=walk(form,'textarea')[0];
 assert.equal(selects[0].value,'sim');assert.equal(selects[1].value,'esquerdo');assert.equal(txt.value,'Dedo esquerdo');
 selects[0].value='nao';selects[0].events.change();assert.equal(txt.disabled,true);await form.onsubmit({preventDefault(){}});
 const sent=x.calls.at(-1);assert.equal(sent[0],'salvar_relato_amputacao');assert.equal(sent[1].p_situacao,'nao');assert.equal(sent[1].p_lado,null);assert.equal(sent[1].p_localizacao,null);
});
test('troca de paciente elimina campos e bloqueia avaliação de vínculo sem autorização',async()=>{
 const x=setup('profissional',(n,p)=>n==='pacientes_vinculados'?{data:[{id:'a',nome:'A'},{id:'b',nome:'B'}]}:n==='acompanhamento_amputacao'?{data:p.p_paciente==='a'?{autorizado:true,relato:{situacao:'sim',lado:'esquerdo',localizacao:'Dedo esquerdo'},avaliacoes:[]}:{autorizado:false}}:{error:null});
 x.events['ps-acompanhar-paciente']({detail:{id:'a'}});await tick();
 const form=walk(x.root,'form')[0],selector=walk(x.root,'select')[0],texts=walk(form,'textarea');
 assert.equal(form.hidden,false);texts[1].value='Nota do paciente A';selector.value='b';await selector.onchange();
 assert.equal(form.hidden,true);assert.equal(texts[1].value,'');await form.onsubmit({preventDefault(){}});assert.equal(x.calls.some(c=>c[0]==='registrar_avaliacao_amputacao'),false);
});
test('interface mantém módulos separados e revisão de scripts',()=>{
 const d=fs.readFileSync('dashboard.html','utf8'),p=fs.readFileSync('profissional.html','utf8'),j=fs.readFileSync('js/profissional.js','utf8');
 assert.match(d,/id="ps-amputacao-paciente"/);assert.match(p,/id="ps-amputacao-profissional"/);assert.match(j,/ps-acompanhar-paciente/);assert.match(d,/amputacao.js\?rev=60/);assert.match(p,/amputacao.js\?rev=64/);
});
test('relato em destaque e reutilização da classificação anterior exigem ação profissional',async()=>{
 const paciente={situacao:'sim',lado:'direito',localizacao:'Parte do pé direito'};
 const anterior={situacao:'sim',lado:'direito',nivel:'transmetatarsiana',localizacao:'Nível confirmado',observacoes:'Nota antiga',registrado_em:'2026-12-16T12:00:00Z',profissional:'Teste'};
 const x=setup('profissional',n=>n==='pacientes_vinculados'?{data:[{id:'a',nome:'A'}]}:n==='acompanhamento_amputacao'?{data:{autorizado:true,relato:paciente,avaliacoes:[anterior]}}:{error:null});
 x.events['ps-acompanhar-paciente']({detail:{id:'a'}});await tick();
 const form=walk(x.root,'form')[0],selects=walk(form,'select'),texts=walk(form,'textarea');
 assert.equal(selects[0].value,'nao_sei');
 assert.ok(walk(x.root,'p').some(p=>p.textContent.includes('Parte do pé direito')));
 const reuse=walk(form,'button').find(b=>b.textContent.includes('Usar classificação'));
 assert.equal(reuse.hidden,false);reuse.onclick();
 assert.equal(selects[2].value,'transmetatarsiana');assert.equal(texts[0].value,'Nível confirmado');assert.equal(texts[1].value,'');
 assert.equal(x.calls.some(c=>c[0]==='registrar_avaliacao_amputacao'),false);
});
