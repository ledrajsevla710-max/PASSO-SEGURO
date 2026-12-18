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
function setup(kind,handler,sandrinha){
 const root=new Element('section'),events={},nav=new Element('button'),calls=[],body=new Element('body'),printouts=[];body.classList={add(){},remove(){}};
 nav.dataset={secao:'pacientes'};
 const document={hidden:false,createElement:t=>new Element(t),body,getElementById:id=>id==='ps-amputacao-'+kind?root:body.children.find(e=>e.id===id)||null,querySelectorAll:()=>[nav],addEventListener(n,f){events[n]=f;}};
 const db={rpc:async(n,p)=>{calls.push([n,p]);return handler(n,p);},auth:{onAuthStateChange(){}}};
 let afterPrint;vm.runInNewContext(code,{document,window:{supabaseClient:db,PassoSeguroSandrinhaProfissional:sandrinha,addEventListener:(n,f)=>{if(n==='afterprint')afterPrint=f;},print:()=>{const sheet=body.children.find(e=>e.id==='ps-acompanhamento-impressao');printouts.push([...walk(sheet,'h1'),...walk(sheet,'h2'),...walk(sheet,'h3'),...walk(sheet,'p'),...walk(sheet,'strong')].map(x=>x.textContent).join('\\n'));sheet.remove=()=>{body.children=body.children.filter(x=>x!==sheet)};afterPrint?.();}},Option:function(t,v){const e=new Element('option',t);e.value=v;return e;},Date,Map,Error});
 events.DOMContentLoaded();return {root,events,nav,calls,printouts,body};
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
 const form=walk(x.root,'form')[0],selector=walk(x.root,'select')[0],texts=walk(form,'textarea');const print=walk(x.root,'button').find(b=>b.textContent==='Imprimir acompanhamento');assert.equal(print.hidden,false);
 assert.equal(form.hidden,false);texts[1].value='Nota do paciente A';selector.value='b';await selector.onchange();
 assert.equal(form.hidden,true);assert.equal(print.hidden,true);assert.equal(print.disabled,true);assert.equal(texts[1].value,'');await form.onsubmit({preventDefault(){}});assert.equal(x.calls.some(c=>c[0]==='registrar_avaliacao_amputacao'),false);
});
test('interface mantém módulos separados e revisão de scripts',()=>{
 const d=fs.readFileSync('dashboard.html','utf8'),p=fs.readFileSync('profissional.html','utf8'),j=fs.readFileSync('js/profissional.js','utf8');
 assert.match(d,/id="ps-amputacao-paciente"/);assert.match(p,/id="ps-amputacao-profissional"/);assert.match(j,/ps-acompanhar-paciente/);assert.match(d,/amputacao.js\?rev=70/);assert.match(p,/amputacao.js\?rev=70/);
});
test('classificação anterior recuperada automaticamente, sem copiar notas ou salvar',async()=>{
 const paciente={situacao:'sim',lado:'direito',localizacao:'Parte do pé direito'};
 const anterior={situacao:'sim',lado:'direito',nivel:'transmetatarsiana',localizacao:'Nível confirmado',observacoes:'Nota antiga',registrado_em:'2026-12-16T12:00:00Z',profissional:'Teste'};
 const x=setup('profissional',n=>n==='pacientes_vinculados'?{data:[{id:'a',nome:'A'}]}:n==='acompanhamento_amputacao'?{data:{autorizado:true,relato:paciente,avaliacoes:[anterior]}}:{error:null});
 x.events['ps-acompanhar-paciente']({detail:{id:'a'}});await tick();
 const form=walk(x.root,'form')[0],selects=walk(form,'select'),texts=walk(form,'textarea');
 assert.equal(selects[0].value,'sim');assert.equal(selects[2].value,'transmetatarsiana');assert.equal(selects[1].value,'direito');assert.equal(texts[0].value,'Nível confirmado');
 assert.ok(walk(x.root,'p').some(p=>p.textContent.includes('Parte do pé direito')));
 const reuse=walk(form,'button').find(b=>b.textContent.includes('Restaurar última classificação'));
 selects[2].value='lisfranc';
 assert.equal(reuse.hidden,false);reuse.onclick();
 assert.equal(selects[2].value,'transmetatarsiana');assert.equal(texts[0].value,'Nível confirmado');assert.equal(texts[1].value,'');
 assert.equal(x.calls.some(c=>c[0]==='registrar_avaliacao_amputacao'),false);
});

test('impressão revalida vínculo, inclui somente dados salvos e não imprime paciente revogado',async()=>{
 const paciente={situacao:'sim',lado:'direito',localizacao:'Relato do paciente'};
 const anterior={situacao:'sim',lado:'direito',nivel:'lisfranc',localizacao:'Avaliação confirmada',observacoes:'Nota registrada',registrado_em:'2026-12-16T12:00:00Z',profissional:'Profissional fictício',retorno:'2027-01-05'};
 let autorizado=true;
 const x=setup('profissional',n=>n==='pacientes_vinculados'?{data:[{id:'a',nome:'Paciente fictício'}]}:n==='acompanhamento_amputacao'?{data:{autorizado,relato:paciente,avaliacoes:[anterior]}}:{error:null});
 x.events['ps-acompanhar-paciente']({detail:{id:'a'}});await tick();
 const form=walk(x.root,'form')[0],print=walk(x.root,'button').find(b=>b.textContent==='Imprimir acompanhamento');
 walk(form,'textarea')[1].value='Nota ainda não registrada';
 await print.onclick();
 assert.equal(x.printouts.length,1);assert.match(x.printouts[0],/Paciente fictício/);assert.match(x.printouts[0],/Lisfranc/);assert.match(x.printouts[0],/Nota registrada/);assert.doesNotMatch(x.printouts[0],/Nota ainda não registrada/);
 assert.equal(x.body.children.length,0);autorizado=false;await print.onclick();
 assert.equal(x.printouts.length,1);assert.equal(print.hidden,true);assert.equal(form.hidden,true);
});

test('Sandrinha recebe somente inspeções autorizadas do paciente atual; mantém ausência de alteração como relato',async()=>{
 let getContext;
 const assistant={mount:(host,obs,get)=>{getContext=get;return {reset(){},refresh(){}}}};
 const entries=[{paciente_id:'b',data_inspecao:'2026-12-17T14:00:00Z',identificou_alteracao:true,observacoes:'OUTRO PACIENTE'},{paciente_id:'a',data_inspecao:'2026-12-16T14:00:00Z',identificou_alteracao:false,observacoes:'Área parcial'},{paciente_id:'a',data_inspecao:'2026-12-17T14:00:00Z',identificou_alteracao:true,observacoes:'planta_direita'}];
 const x=setup('profissional',(n,p)=>n==='pacientes_vinculados'?{data:[{id:'a',nome:'A'},{id:'b',nome:'B'}]}:n==='acompanhamento_amputacao'?{data:{autorizado:p.p_paciente==='a',relato:{situacao:'sim',lado:'direito'},avaliacoes:[]}}:n==='inspecoes_autorizadas'?{data:entries}:{error:null},assistant);
 x.events['ps-acompanhar-paciente']({detail:{id:'a'}});await tick();
 const ctx=getContext();assert.equal(ctx.inspecoes.total,2);assert.equal(ctx.inspecoes.alteracoes,1);
 assert.equal(ctx.inspecoes.registros[0].trecho,'planta do pé direito');assert.equal(ctx.inspecoes.registros[1].alteracao,false);
 assert.doesNotMatch(JSON.stringify(ctx),/OUTRO PACIENTE/);
 assert.equal(walk(x.root,'form')[0].hidden,false);
 const selector=walk(x.root,'select')[0];selector.value='b';await selector.onchange();assert.equal(getContext(),null);
});
