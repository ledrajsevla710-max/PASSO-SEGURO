const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
class Events{
  constructor(){this.listeners={}}
  addEventListener(t,f){(this.listeners[t]??=[]).push(f)}
  removeEventListener(t,f){this.listeners[t]=(this.listeners[t]||[]).filter(x=>x!==f)}
  dispatchEvent(e){e.target??=this;e.preventDefault??=()=>{};for(const f of [...(this.listeners[e.type]||[])])f(e)}
}
class Element extends Events{
  constructor(tag){super();this.tagName=tag;this.children=[];this.attrs={};this.style={};this.dataset={};this.className='';this.textContent='';this.hidden=false;this.disabled=false;this.open=false;this.classList={contains:n=>this.className.split(' ').includes(n)}}
  append(...nodes){nodes.forEach(n=>{n.parentNode=this;this.children.push(n)})} appendChild(n){this.append(n)}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  setAttribute(n,v){this.attrs[n]=String(v)} getAttribute(n){return this.attrs[n]??null}
  before(n){this.parentNode?.append(n)} after(n){this.parentNode?.append(n)}
  closest(selector){let p=this.parentNode;while(p){if(p.tagName===selector)return p;p=p.parentNode;}return null}
  querySelectorAll(sel){const out=[];const match=n=>sel==='[data-ps-etapa]'?n.dataset.psEtapa!==undefined:sel.startsWith('.')?n.className.split(' ').includes(sel.slice(1)):sel.includes('.')?n.tagName===sel.split('.')[0]&&n.className.split(' ').includes(sel.split('.')[1]):n.tagName===sel;for(const c of this.children){if(match(c))out.push(c);out.push(...c.querySelectorAll(sel));}return out}
  querySelector(sel){return this.querySelectorAll(sel)[0]||null}
  click(){if(!this.disabled){this.onclick?.();this.dispatchEvent({type:'click'})}}
  focus(){} contains(e){return this===e||this.children.some(c=>c.contains(e))}
}
class CE{constructor(type,opts){this.type=type;this.detail=opts?.detail}}
const doc=new Events(),win=new Events(),storage=new Map(),map={},spoken=[];
const make=(id,tag='div')=>map[id]=new Element(tag);
const form=make('form-inspecao','form'),guide=make('ps-inspecao-guia','fieldset'),progress=make('ps-guia-progresso','p'),text=make('ps-guia-texto','p'),host=make('ps-guia-player'),page=make('page-inspecao','section');page.className='active';
guide.append(progress,text,host);form.append(guide);page.append(form);
for(const name of ['Região','Observação','Fotografia','Revisão']){const e=new Element('div');e.dataset.psEtapa=name;form.append(e)}
make('ps-revisao','p');
const outer=new Element('details'),container=make('container-orientacoes');outer.append(container);
const document=Object.assign(doc,{getElementById:id=>map[id]||null,createElement:t=>new Element(t),querySelectorAll:()=>[],documentElement:{style:{}}});
let available=[],u=null;const speech={getVoices:()=>available,speak(x){u=x;spoken.push(x.text);x.onstart?.()},cancel(){u=null},pause(){u?.onpause?.()},resume(){u?.onresume?.()}};
const window=Object.assign(win,{speechSynthesis:speech,SpeechSynthesisUtterance:function(t){this.text=t}});
const ctx={document,window,CustomEvent:CE,SpeechSynthesisUtterance:window.SpeechSynthesisUtterance,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},console};
vm.createContext(ctx);for(const file of ['narracao-auxiliar.js','inspecao-guiada.js','inspecao-etapas.js','orientacoes.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file),'utf8'),ctx);
doc.dispatchEvent({type:'DOMContentLoaded'});
assert.equal(spoken.length,0,'No narration on initial page load');
const sample={preservesPitch:false};window.PSNarracaoAuxiliar.ritmo(sample);assert.equal(sample.playbackRate,.88);assert.equal(sample.defaultPlaybackRate,.88);assert.equal(sample.preservesPitch,true);
const main=host.querySelector('.ps-aux-main'),status=host.querySelector('.ps-aux-status'),sw=host.querySelector('.ps-aux-switch');
assert.equal(progress.textContent,'Etapa 1 de 4 · Região observada');
let original=text.textContent;available=[{lang:'en-US',name:'English'}];
main.click();let msg=status.textContent;assert(msg.includes('Áudio indisponível'));main.click();main.click();assert.equal(status.textContent,msg);assert.equal(text.textContent,original);assert.equal(main.textContent,'Ouvir');
available=[{lang:'pt-BR',name:'Voz Android'}];doc.dispatchEvent(new CE('ps:pagina',{detail:{destino:'inspecao',porAcao:true}}));
assert.equal(main.textContent,'Pausar');assert.equal(u.rate,.88);assert(spoken.at(-1).startsWith('Etapa 1 de 4.'));
main.click();assert.equal(main.textContent,'Retomar');main.click();assert.equal(main.textContent,'Pausar');
let next=form.querySelectorAll('button').find(b=>b.textContent==='Continuar');assert(next);next.click();assert(progress.textContent.startsWith('Etapa 2 de 4'));assert(spoken.at(-1).startsWith('Etapa 2 de 4.'));
sw.click();assert.equal(storage.get('ps-sandrinha-auto-audio'),'0');let count=spoken.length;next.click();assert(progress.textContent.startsWith('Etapa 3 de 4'));assert.equal(spoken.length,count);
const cards=container.querySelectorAll('details.ps-material-card');assert.equal(cards.length,6);const card=cards[0],other=cards[1],cardMain=card.querySelector('.ps-aux-main'),cardSw=card.querySelector('.ps-aux-switch');assert.equal(cardSw.getAttribute('aria-checked'),'false');
card.querySelector('summary').click();assert(card.open);assert.equal(spoken.length,count);
cardSw.click();assert.equal(cardMain.textContent,'Pausar');assert(spoken.at(-1).startsWith('Inspeção diária dos pés.'));assert.equal(sw.getAttribute('aria-checked'),'true');
other.querySelector('summary').click();assert(!card.open);assert(other.open);assert.equal(cardMain.textContent,'Ouvir');assert(spoken.at(-1).startsWith('Higiene e secagem adequada.'));
doc.dispatchEvent(new CE('ps:narracao-iniciar',{detail:{origem:'jornada'}}));assert.equal(other.querySelector('.ps-aux-main').textContent,'Ouvir');
doc.dispatchEvent(new CE('ps:narracao-preferencia',{detail:{origem:'jornada',ativada:false}}));assert.equal(sw.getAttribute('aria-checked'),'false');
doc.dispatchEvent(new CE('ps:pagina',{detail:{destino:'inicio',porAcao:true}}));assert.equal(main.textContent,'Ouvir');
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'../assets/audio/sandrinha/complementares-textos.json'),'utf8'));
assert.equal(Object.keys(expected).length,10);for(const [i,t] of cards.entries()){assert(Object.keys(expected).some(s=>s===window.OrientacoesModule.textoOrientacao(window.OrientacoesModule.diretrizes[i])))}
console.log('PASS: aviso único, sincronização real das etapas, voz em português, reprodução automática, preferência compartilhada, cartões e exclusividade de áudio, 10 falas complementares.');
