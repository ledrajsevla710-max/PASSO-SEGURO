const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
class El {
 constructor(tag="div"){this.tag=tag;this.children=[];this.events={};this.dataset={};this.attrs={};this.checked=false;this.disabled=false;this.value="";this.options=[];this.classList={add(){}};}
 append(...children){this.children.push(...children)}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn)}
 setAttribute(k,v){this.attrs[k]=v}
 getAttribute(k){return this.attrs[k]}
 dispatch(e){for(const f of this.events[e.type]||[])f(e)}
 replaceChildren(...items){this.options=items;this.children=items}
 add(o){this.options.push(o)}
 focus(){this.focused=true}
 closest(){return this.detail}
}
function setup(){
 const form=new El("form"),main=new El(),photos=new El(),detail=new El("details"),status=new El(),side=new El("select"),photoSel=new El("select"),alt=new El("select"),altGroup=new El(),checks=[];
 photos.detail=detail;
 for(const s of ["esquerdo","direito"])for(const r of ["dedos","entre_dedos","planta","calcanhar","dorso"]){const c=new El("input");c.name="regiao_pe";c.dataset.lado=s;c.value=r+"_"+(r==="planta"?(s==="esquerdo"?"esquerda":"direita"):s);c.dispatchEvent=e=>form.dispatch({...e,target:c});checks.push(c);}
 const ids={"form-inspecao":form,"ps-mapa-inspecao":main,"ps-mapa-fotos":photos,"ps-mapa-status":status,"pe-observado":side,"ps-foto-local":photoSel,"ps-alt-local":alt,"ps-alt-grupo":altGroup};
 let changes=false,captureUpdates=0;
 form.querySelectorAll=s=>s.includes("regiao_pe")?checks:[];form.querySelector=s=>s.includes("alteracao")&&changes?{}:null;
 const doc=new El("document");doc.getElementById=id=>ids[id];doc.createElement=t=>new El(t);doc.createElementNS=(ns,t)=>new El(t);
 const ctx={document:doc,window:{PassoSeguroCapturaFoto:{atualizarRegioes:()=>captureUpdates++}},Option:class{constructor(t,v){this.textContent=t;this.value=v}},Event:class{constructor(type){this.type=type}},queueMicrotask};
 vm.createContext(ctx);for(const f of ["js/inspecao.js","js/mapa-pe.js"])vm.runInContext(fs.readFileSync(f,"utf8"),ctx);
 doc.dispatch({type:"DOMContentLoaded"});
 function find(node,value){if(node.dataset.regiao===value)return node;for(const c of node.children){const x=find(c,value);if(x)return x}}
 return {form,main,photos,status,detail,side,photoSel,alt,altGroup,checks,find,changes:v=>{changes=v;form.dispatch({type:"change",target:{name:"alteracao"}})},updates:()=>captureUpdates};
}
test("mapa marca regiões nos dois pés e sincroniza seleção de foto e lista acessível",async()=>{
 const x=setup(),right=x.find(x.main,"planta_direita"),left=x.find(x.main,"calcanhar_esquerdo");
 assert.equal(right.getAttribute("aria-checked"),"false");right.dispatch({type:"click"});assert.equal(right.getAttribute("aria-checked"),"true");assert.equal(x.side.value,"direito");
 left.dispatch({type:"keydown",key:" ",preventDefault(){}});assert.equal(x.side.value,"ambos");assert.equal(right.getAttribute("aria-checked"),"true");
 assert.equal(left.getAttribute("aria-checked"),"true");assert.equal(x.find(x.photos,"calcanhar_esquerdo").getAttribute("aria-pressed"),"true");assert.equal(x.status.textContent,"2 regiões selecionadas");
 assert.equal(x.altGroup.hidden,true);x.changes(true);assert.equal(x.altGroup.hidden,false);assert.equal(x.alt.required,true);
 const added=x.find(x.photos,"dorso_esquerdo");x.detail.open=true;added.dispatch({type:"click"});assert.equal(x.photoSel.value,"dorso_esquerdo");assert.equal(x.detail.open,false);assert.equal(x.find(x.main,"dorso_esquerdo").getAttribute("aria-checked"),"true");assert.equal(x.status.textContent,"3 regiões selecionadas");
 added.dispatch({type:"click"});assert.equal(x.status.textContent,"3 regiões selecionadas","clicar numa região já incluída na etapa foto não desmarca");
 const check=x.checks.find(c=>c.value==="planta_direita");check.checked=false;check.dispatchEvent({type:"change"});assert.equal(x.side.value,"esquerdo");assert.equal(right.getAttribute("aria-checked"),"false");assert.equal(x.find(x.photos,"planta_direita").getAttribute("aria-pressed"),"false");assert.ok(x.updates()>4);
 for(const c of x.checks)c.checked=false;x.form.dispatch({type:"reset"});await new Promise(r=>setImmediate(r));assert.equal(x.side.value,"");assert.equal(x.status.textContent,"Nenhuma região selecionada.");
});
test("HTML disponibiliza o mapa principal e de fotografia sem seletores redundantes",()=>{
 const html=fs.readFileSync("dashboard.html","utf8"),css=fs.readFileSync("css/foto-captura.css","utf8");
 assert.match(html,/id="ps-mapa-inspecao"/);assert.match(html,/id="ps-mapa-fotos"/);assert.match(html,/Selecionar por lista/);assert.match(html,/id="pe-observado" hidden/);
 assert.doesNotMatch(html,/id="ps-foto-nova-regiao"|id="ps-foto-adicionar-regiao"/);assert.match(html,/mapa-pe.js\?rev=68/);assert.match(css,/ps-mapa-alvo:is\(\[aria-checked=true\],\[aria-pressed=true\]\)/);
});

test("vistas anatômicas independentes, orientação espelhada e regiões tracejadas",()=>{
 const x=setup(),walk=n=>[n,...n.children.flatMap(walk)];
 const svgs=walk(x.main).filter(n=>n.tag==="svg");
 assert.equal(svgs.length,4);
 assert.deepEqual(svgs.map(n=>n.getAttribute("viewBox")),["180 0 450 1024","180 0 450 1024","900 0 450 1024","900 0 450 1024"]);
 const images=walk(x.main).filter(n=>n.tag==="image");assert.equal(images.length,4);
 assert.match(images[0].getAttribute("href"),/pe-vistas-anatomicas.webp/);
 assert.match(images[0].getAttribute("transform"),/scale\(-1 1\)/);assert.equal(images[1].getAttribute("transform"),undefined);assert.equal(images[2].getAttribute("transform"),undefined);assert.match(images[3].getAttribute("transform"),/scale\(-1 1\)/);
 const cards=walk(x.main).filter(n=>n.className==="ps-mapa-col");
 assert.deepEqual(cards.map(n=>[n.dataset.vista,n.dataset.lado,n.children[0].textContent]),[
 ["planta","direito","Pé direito"],["planta","esquerdo","Pé esquerdo"],["dorso","esquerdo","Pé esquerdo"],["dorso","direito","Pé direito"]]);
 assert.ok(x.find(cards[0],"planta_direita"));assert.ok(x.find(cards[1],"planta_esquerda"));
 assert.ok(x.find(cards[2],"dorso_esquerdo"));assert.ok(x.find(cards[3],"dorso_direito"));
 for(const [i,regiao] of [[0,"planta_direita"],[1,"planta_esquerda"],[2,"dorso_esquerdo"],[3,"dorso_direito"]]){
   x.find(cards[i],regiao).dispatch({type:"click"});assert.equal(x.checks.find(c=>c.value===regiao).checked,true);
 }
 assert.equal(fs.existsSync("assets/imagens/pe-vistas-anatomicas.webp"),true);
 const css=fs.readFileSync("css/foto-captura.css","utf8");assert.match(css,/stroke-dasharray:15 12/);
 for(const r of ["dedos","entre_dedos","planta","calcanhar","dorso"])assert.ok(css.includes('data-regiao^="'+r+'_"]'));
});
