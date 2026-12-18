const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class El {
 constructor(tag='div'){this.tag=tag;this.value='';this.children=[];this.hidden=false;this.disabled=false;this.textContent='';this.events={};this.dataset={};this.classes=new Set();this.classList={toggle:(k,v)=>{if(v)this.classes.add(k);else this.classes.delete(k)}};this.maxLength=2000;}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
 addEventListener(n,f){(this.events[n]??=[]).push(f)}
 setAttribute(n,v){this[n]=v}
 querySelectorAll(){return []}
 setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b}
 dispatchEvent(e){for(const f of this.events[e.type]||[])f(e)}
}
const walk=e=>[e,...e.children.flatMap(walk)];
const get=(e,t)=>walk(e).find(x=>x.textContent===t);
const boot=f=>{const window={};vm.runInNewContext(fs.readFileSync(f,'utf8'),{window,document:{createElement:t=>new El(t)},Event});return window;};
test('mapa realista distingue vista lateral transversal de raios longitudinais, com seleção e lateralidade explícitas',()=>{
 const w=boot('js/mapa-amputacao.js'),h=new El(),nivel=new El('select'),lado=new El('select'),local=new El('textarea');nivel.value='lisfranc';lado.value='direito';
 const api=w.PassoSeguroMapaAmputacao.mount(h,nivel,lado,local);
 const graphic=walk(h).find(x=>x.className==='ps-mapa-amputacao-grafico');assert.match(graphic.innerHTML,/pe-lateral-anatomico\.webp/);assert.match(graphic.innerHTML,/Lisfranc/);
 get(h,'Longitudinal (vertical)').onclick();assert.match(graphic.innerHTML,/vista dorsal/i);assert.match(graphic.innerHTML,/scale\(-1 1\)/);
 const type=get(h,'Raios');type.onclick();assert.equal(nivel.value,'raio');
 get(h,'1º').onclick();get(h,'4º').onclick();const apply=get(h,'Inserir localização no registro');assert.equal(apply.disabled,false);apply.onclick();
 assert.equal(local.value,'Raios selecionados: 1º, 4º — pé direito.');
 lado.value='bilateral';api.sync();assert.equal(apply.disabled,true);const original=local.value;apply.onclick();assert.equal(local.value,original);
 lado.value='esquerdo';api.sync();assert.doesNotMatch(graphic.innerHTML,/scale\(-1 1\)/);assert.equal(apply.disabled,true);api.reset();
 assert.ok(fs.existsSync('assets/imagens/pe-lateral-anatomico.webp'));
});
test('toque e teclado no mapa transversal mantêm a vista e selecionam o nível correto',()=>{
 const w=boot('js/mapa-amputacao.js'),h=new El(),nivel=new El('select'),lado=new El('select'),local=new El('textarea');nivel.value='nao_sei';lado.value='direito';
 const api=w.PassoSeguroMapaAmputacao.mount(h,nivel,lado,local);
 const graphic=walk(h).find(x=>x.className==='ps-mapa-amputacao-grafico');
 const target=value=>({closest:s=>s==='[data-level]'?{dataset:{level:value}}:null});
 assert.match(graphic.innerHTML,/data-level="dedos" role="button"/);
 graphic.dispatchEvent({type:'click',target:target('dedos')});assert.equal(nivel.value,'dedos');
 assert.match(graphic.innerHTML,/pe-lateral-anatomico/);assert.equal(get(h,'Transversal')['aria-pressed'],'true');
 graphic.dispatchEvent({type:'keydown',key:'Enter',target:target('lisfranc'),preventDefault(){}});assert.equal(nivel.value,'lisfranc');
 get(h,'Pododáctilos').onclick();assert.equal(nivel.value,'dedos');assert.match(graphic.innerHTML,/pe-lateral-anatomico/);
 nivel.disabled=true;graphic.dispatchEvent({type:'click',target:target('syme')});assert.equal(nivel.value,'dedos');nivel.disabled=false;
 get(h,'Longitudinal (vertical)').onclick();assert.match(graphic.innerHTML,/vista dorsal/i);
 get(h,'Raios').onclick();get(h,'2º').onclick();assert.equal(nivel.value,'raio');assert.equal(get(h,'2º')['aria-pressed'],'true');
 api.reset();assert.match(graphic.innerHTML,/vista dorsal/i);
});
test('corretor automático local preserva negação, números e texto colado; desfazer funciona',()=>{
 const w=boot('js/revisor-clinico.js'),host=new El(),input=new El('textarea');
 w.PassoSeguroRevisorClinico.mount(input,host);
 function type(v,kind='insertText'){input.value=v;input.selectionStart=input.selectionEnd=v.length;input.dispatchEvent({type:'input',inputType:kind});}
 type('nao 15 mg amputacao ');assert.equal(input.value,'nao 15 mg amputação ');assert.equal(get(host,'Desfazer correção').hidden,false);get(host,'Desfazer correção').onclick();assert.equal(input.value,'nao 15 mg amputacao ');
 type('amputacao ','insertFromPaste');assert.equal(input.value,'amputacao ');
 type('inspecao');assert.equal(input.value,'inspecao');
 type('inspecao ');assert.equal(input.value,'inspeção ');
 type('Pododactilos,');assert.equal(input.value,'Pododáctilos,');
 assert.equal(get(host,'Revisar ortografia'),undefined);assert.equal(get(host,'Aplicar correções'),undefined);
 const box=walk(host).find(x=>x.className==='ps-revisor-clinico');assert.equal(box.hidden,false);
 type('Pododáctilos, sem alteracao');assert.equal(box.hidden,true);
 type('pacinte.');assert.equal(input.value,'paciente.');
 input.value='inspecao ';input.selectionStart=input.selectionEnd=input.value.length;input.dispatchEvent({type:'input',inputType:'insertText',isComposing:true});assert.equal(input.value,'inspecao ');
});
test('Sandrinha gera rascunho apenas a partir dos dados existentes, valida mudanças e não salva',()=>{
 const w=boot('js/sandrinha-profissional.js'),host=new El(),obs=new El('textarea');let context={id:'a',relato:'Sim — direito — relato inicial',anterior:'16/12/2026 — nível informado',atual:'Sim — direito — nível não definido',observacoes:'Observação escrita'};
 const api=w.PassoSeguroSandrinhaProfissional.mount(host,obs,()=>context);
 get(host,'Gerar sugestão de acompanhamento').onclick();
 const preview=walk(host).find(x=>x.tag==='textarea');assert.match(preview.value,/Último atendimento registrado: 16\/12\/2026/);assert.doesNotMatch(preview.value,/relato inicial|nível informado/);assert.match(preview.value,/Observação escrita/);assert.equal(obs.value,'');assert.doesNotMatch(preview.value,/diagnóstico|tratamento|infecção/i);
 preview.value='Texto revisto pelo profissional';get(host,'Validar e inserir no rascunho').onclick();assert.equal(obs.value,'Texto revisto pelo profissional');assert.equal(preview.value,'');
 get(host,'Gerar sugestão de acompanhamento').onclick();context={...context,id:'b'};get(host,'Validar e inserir no rascunho').onclick();assert.equal(obs.value,'Texto revisto pelo profissional');api.reset();assert.equal(preview.value,'');
 assert.doesNotMatch(fs.readFileSync('js/sandrinha-profissional.js','utf8'),/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|supabase)\b/);
 const p=fs.readFileSync('profissional.html','utf8'),d=fs.readFileSync('dashboard.html','utf8');assert.match(p,/sandrinha-profissional.js\?rev=71/);assert.doesNotMatch(d,/sandrinha-profissional.js/);
});

test('Sandrinha SOAP separa relato e dados pré-carregados de achados, aponta pendências documentais e resume apenas registros disponíveis',()=>{
 const {PassoSeguroSandrinhaProfissional:api}=boot('js/sandrinha-profissional.js');
 const context={relato:'Relato de amputação',atual:'Dados ainda a confirmar',observacoes:'Observações originais',retorno:'20/12/2026',campos:{situacao:'sim',lado:'nao_sei',nivel:'nao_sei',localizacao:''},historico:[{data:'17/12/2026',resumo:'Registro 3'},{data:'16/12/2026',resumo:'Registro 2'},{data:'15/12/2026',resumo:'Registro 1'},{data:'14/12/2026',resumo:'Registro 0'}]};
 const soap=api.soap(context);assert.match(soap,/S — Subjetivo/);assert.doesNotMatch(soap,/Relato de amputação/);
 assert.match(soap,/O — Objetivo\n\nA — Avaliação\n\nP — Plano\nRetorno informado: 20\/12\/2026/);
 assert.match(soap,/Último atendimento registrado: 17\/12\/2026/);assert.doesNotMatch(soap,/Dados ainda a confirmar/);
 assert.match(soap,/Observações já digitadas.*Observações originais/);
 assert.equal(api.pending(context).length,3);assert.equal(api.summary(context).count,4);assert.equal(api.summary(context).recent.length,3);
 assert.equal(api.pending({...context,campos:{situacao:'nao'}}).length,0);
 assert.equal(api.summary({}).count,0);
 const host=new El(),obs=new El('textarea');obs.value=context.observacoes;
 const view=api.mount(host,obs,()=>({...context,observacoes:obs.value}));view.refresh();
 assert.ok(get(host,'4 atendimentos registrados'));assert.ok(get(host,'3 itens a conferir'));
 const format=walk(host).find(e=>e.tag==='select');format.value='soap';get(host,'Gerar sugestão de acompanhamento').onclick();
 const preview=walk(host).find(e=>e.tag==='textarea');assert.match(preview.value,/S — Subjetivo/);assert.equal(obs.value,'Observações originais');
 preview.value+='\nObservação editada pelo profissional';get(host,'Validar e inserir no rascunho').onclick();
 assert.match(obs.value,/Observação editada/);
 format.value='narrativa';get(host,'Gerar sugestão de acompanhamento').onclick();assert.match(preview.value,/Observação editada/);
 assert.equal(preview.value,obs.value,'regeneração não descarta a edição clínica');
 view.reset();assert.equal(preview.value,'');assert.equal(walk(host).find(e=>e.className==='ps-sandrinha-overview').hidden,true);
});
test('Sandrinha preserva texto acima do limite, sem truncar nem salvar, e evita duplicação ao regenerar',()=>{
 const {PassoSeguroSandrinhaProfissional:api}=boot('js/sandrinha-profissional.js'),host=new El(),obs=new El('textarea');
 const text='c'.repeat(1990);obs.value=text;let ctx={id:'a',relato:'Relato registrado',atual:'Dados preenchidos'};
 api.mount(host,obs,()=>({...ctx,observacoes:obs.value}));
 const generate=get(host,'Gerar sugestão de acompanhamento'),apply=get(host,'Validar e inserir no rascunho'),preview=walk(host).find(e=>e.tag==='textarea');
 generate.onclick();assert.ok(preview.value.length>2000);assert.match(preview.value,new RegExp(text));assert.equal(apply.disabled,true);apply.onclick();assert.equal(obs.value,text);
 obs.value='Observação inicial';generate.onclick();const first=preview.value;apply.onclick();assert.equal(obs.value,first);
 generate.onclick();assert.equal(preview.value,first);
 ctx={...ctx,id:'b'};apply.onclick();assert.equal(obs.value,first);assert.equal(preview.value,'');
});

test('Sandrinha sugere pontos proporcionais aos registros de inspeção sem diagnóstico ou prescrição',()=>{
 const {PassoSeguroSandrinhaProfissional:api}=boot('js/sandrinha-profissional.js');
 const context={relato:'Amputação relatada',atual:'Nível registrado',campos:{situacao:'sim'},inspecoes:{estado:'disponivel',total:2,alteracoes:1,registros:[{data:'17/12/2026',alteracao:true,trecho:'Observação relatada'},{data:'16/12/2026',alteracao:false,trecho:'Cobertura parcial'}]}};
 const text=api.draft(context);assert.match(text,/Inspeções consultadas: 2, 1 com alteração relatada/);
 assert.match(text,/Acompanhamento sugerido/);assert.match(text,/Revisar as alterações relatadas/);
 assert.doesNotMatch(text,/Observação relatada|Cobertura parcial/);
 assert.match(api.soap(context),/P — Plano\nAcompanhamento sugerido/);
 assert.match(api.suggestions({inspecoes:{estado:'disponivel',total:2,alteracoes:0}}),/Conferir as regiões observadas/);
 assert.match(api.inspectionText({inspecoes:{estado:'indisponivel'}}),/indisponíveis nesta consulta/);
 const host=new El(),obs=new El('textarea'),ui=api.mount(host,obs,()=>context);ui.refresh();
 assert.ok(walk(host).some(n=>n.textContent.includes("Trecho: Observação relatada")));
 assert.ok(walk(host).some(n=>n.textContent.includes("sem alteração relatada (não confirma normalidade)")));
});
test('Sandrinha mantém rascunho conciso com histórico longo e aponta divergência sem copiar marcações anteriores',()=>{
 const {PassoSeguroSandrinhaProfissional:api}=boot('js/sandrinha-profissional.js');
 const context={relato:'Relato longo '.repeat(100),anterior:'17/12/2026 — classificação anterior '+ 'detalhes '.repeat(80),atual:'Dados atuais '+ 'regiões '.repeat(80),historico:[{data:'17/12/2026',resumo:'Descrição longa '.repeat(100)}],classificacaoAtual:'Classificação atual',classificacaoAlterada:true,inspecoes:{estado:'disponivel',total:11,alteracoes:11,registros:[{data:'17/12/2026',alteracao:true,trecho:'Trecho detalhado '.repeat(100)}]}};
 const text=api.draft(context);
 assert.ok(text.length<650);assert.match(text,/Último atendimento registrado: 17\/12\/2026/);assert.match(text,/11 com alteração relatada/);
 assert.match(text,/Diverge do registro anterior/);assert.doesNotMatch(text,/Descrição longa|Trecho detalhado|Relato longo|regiões regiões/);
 assert.ok(api.pending(context).some(t=>t.includes("diverge")));
 const unchanged=api.draft({...context,classificacaoAlterada:false});assert.doesNotMatch(unchanged,/Classificação atual|Diverge/);
});
