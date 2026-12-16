const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../js/sandrinha.js'),'utf8');
let store=new Map(),media=[],spoken=[],listeners={},speechUtterance=null,reject=false;
class Element {
  constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.className='';this.dataset={};this.textContent='';this.hidden=false;this.disabled=false;this.classList={toggle:(className,on)=>{let s=new Set(this.className.split(' ').filter(Boolean));if(on===undefined)on=!s.has(className);if(on)s.add(className);else s.delete(className);this.className=[...s].join(' ');return on;},contains:c=>this.className.split(' ').includes(c)};}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  querySelector(selector){return this.querySelectorAll(selector)[0]??null}
  querySelectorAll(selector){let out=[];const match=n=>selector.startsWith('.')?n.classList.contains(selector.slice(1)):selector.startsWith('#')?n.id===selector.slice(1):n.tagName===selector;for(const child of this.children){if(match(child))out.push(child);out.push(...child.querySelectorAll(selector))}return out}
  focus(){currentFocus=this}scrollIntoView(){}
  click(){if(!this.disabled)this.onclick?.()}
}
let currentFocus;
class Audio {
  constructor(src){this.src=src;this.plays=0;this.pauses=0;this.preservesPitch=false;media.push(this);}
  play(){this.plays++;if(reject)return Promise.reject(Error('play blocked'));this.onplaying?.();return Promise.resolve()}
  pause(){this.pauses++;this.onpause?.()}
  removeAttribute(){this.src=''}load(){}
}
function Utterance(t){this.text=t}
const speech={getVoices:()=>[],speak(u){spoken.push(u.text);speechUtterance=u;u.onstart?.()},cancel(){speechUtterance=null},pause(){speechUtterance?.onpause?.()},resume(){speechUtterance?.onresume?.()}};
function boot(){
  const root=new Element('section'),body=new Element('body'),contrast=new Element('button'),large=new Element('button');
  const docListeners={};const doc={dispatchEvent:e=>{for(const cb of docListeners[e.type]||[])cb(e);},getElementById:id=>({'ps-sandrinha':root,'ps-contrast':contrast,'ps-large':large}[id]??null),body,querySelectorAll:()=>[],createElement:t=>new Element(t),addEventListener:(e,cb)=>{if(e==="DOMContentLoaded")cb();else(docListeners[e]??=[]).push(cb);}};
  listeners={}; const ctx={document:doc,CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts?.detail;}},window:{Audio,speechSynthesis:speech,SpeechSynthesisUtterance:Utterance,addEventListener:(e,fn)=>listeners[e]=fn},Audio,SpeechSynthesisUtterance:Utterance,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},console};
  vm.createContext(ctx);vm.runInContext(source,ctx);return {root,body,contrast,large};
}
function name(root,n){const button=root.querySelectorAll('button').find(b=>b.textContent===n||b.getAttribute('aria-label')===n);assert(button,'button missing: '+n);return button}
function player(root){return root.querySelector('.ps-audio-main')}
function label(root){return player(root).querySelector('.ps-audio-action-label').textContent}
function switcher(root){return root.querySelector('.ps-audio-switch')}
function cont(root){name(root,'Continuar').click()}
(async()=>{
  let {root,body,contrast,large}=boot();name(root,'1. Inspeção diária').click();
  assert.equal(label(root),'Pausar');assert.equal(root.querySelectorAll('.ps-audio-action').length,2);assert.equal(switcher(root).getAttribute('aria-checked'),'true');
  assert.equal(spoken.length,0);assert.equal(media.at(-1).plays,1);assert.equal(media.at(-1).playbackRate,.88);assert.equal(media.at(-1).defaultPlaybackRate,.88);assert.equal(media.at(-1).preservesPitch,true);assert.match(media.at(-1).src,/\?rev=helena47$/);assert.ok(root.querySelector('.ps-mascote-animado').classList.contains('ps-falando'));
  let a=media.at(-1);player(root).click();assert.equal(label(root),'Retomar');assert.equal(a.pauses,1);
  player(root).click();assert.equal(label(root),'Pausar');assert.equal(a.plays,2);
  name(root,'Repetir áudio').click();assert.equal(a.src,'');assert.equal(label(root),'Pausar');
  const oldError=media.at(-1).onerror;
  switcher(root).click();assert.equal(label(root),'Ouvir');assert.equal(store.get('ps-sandrinha-auto-audio'),'0');oldError();assert.equal(spoken.length,0);
  const oldCount=media.length;cont(root);assert.equal(label(root),'Ouvir');assert.equal(media.length,oldCount);
  player(root).click();assert.equal(label(root),'Pausar');switcher(root).click();assert.equal(store.get('ps-sandrinha-auto-audio'),'1');switcher(root).click();
  ({root,body,contrast,large}=boot());name(root,'1. Inspeção diária').click();assert.equal(label(root),'Ouvir');assert.equal(switcher(root).getAttribute('aria-checked'),'false');
  contrast.click();assert(body.classList.contains('ps-high-contrast'));large.click();assert(body.classList.contains('ps-large-text'));
  switcher(root).click();for(let i=0;i<8;i++)cont(root);
  assert.equal(root.querySelector('.ps-jornada-card').querySelector('h3').textContent,'Vamos praticar?');
  let verify=name(root,'Verificar resposta');assert(verify.disabled);const count=media.length;name(root,'Todos os dias').click();assert(!verify.disabled);assert.equal(media.length,count);assert.equal(label(root),'Pausar');
  verify.click();assert.equal(root.querySelector('.ps-jornada-feedback').textContent,'Muito bem! Resposta correta: Todos os dias.');cont(root);name(root,'Pedir ajuda e registrar a limitação').click();name(root,'Verificar resposta').click();cont(root);
  assert.equal(root.querySelector('.ps-jornada-card').querySelector('h3').textContent,'Módulo concluído!');assert.equal(root.querySelectorAll('button').filter(b=>b.textContent==='Voltar à jornada').length,1);
  name(root,'Voltar à jornada').click();reject=true;name(root,'5. Quando procurar ajuda').click();await new Promise(r=>setImmediate(r));reject=false;assert.equal(label(root),'Pausar');assert(spoken.length>0);
  player(root).click();assert.equal(label(root),'Retomar');player(root).click();assert.equal(label(root),'Pausar');listeners.popstate();assert.equal(label(root),'Ouvir');
  // Real recording rejection must fall back; stale promise rejection cannot restart a past slide.
  name(root,'← Voltar à jornada').click();reject=true;name(root,'✓ 1. Inspeção diária').click();await new Promise(r=>setImmediate(r));assert.equal(label(root),'Pausar');assert.equal(spoken.at(-1),'Observe os pés diariamente, inclusive a planta e o calcanhar.');listeners.pagehide();assert.equal(label(root),'Ouvir');
  console.log('PASS: controles dinâmicos, pausa/retomada, repetição, preferência persistente, questões, feedback, conclusão, fallback e navegação.');
})().catch(e=>{console.error(e);process.exitCode=1});
