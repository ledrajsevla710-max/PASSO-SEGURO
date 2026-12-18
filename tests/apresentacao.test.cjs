const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const home=fs.readFileSync("index.html","utf8");
test("página pública oferece acesso, cadastro, instalação, sete prévias locais e tutorial",()=>{
 assert.match(home,/href="cadastro.html"/);assert.match(home,/href="login.html" data-ps-conta/);assert.match(home,/data-ps-install hidden/);
 assert.match(home,/id="conheca-telas"/);assert.match(home,/Prévia ilustrativa das telas/);assert.match(home,/id="como-usar"/);
 const images=[...home.matchAll(/<img src="(assets\/demonstracao\/[^"]+)"[^>]+alt="([^"]+)"/g)];
 assert.equal(images.length,7);
 for(const [,path,alt] of images){assert.ok(alt);const b=fs.readFileSync(path);assert.equal(b.toString("utf8",0,4),"RIFF");assert.equal(b.toString("utf8",8,12),"WEBP");assert.ok(b.length<150000);}
 for(const t of ["Crie sua conta","Comece uma inspeção","Registre o que observou","Adicione foto, se desejar","Confira e salve","Acompanhe e aprenda"])assert.ok(home.includes(t));
 assert.match(home,/Não substitui/);assert.match(home,/href="unidades.html"/);assert.match(home,/href="sobre.html"/);
 assert.doesNotMatch(home,/Paciente exemplo|@example.com/);
});
test("galeria manual avança e volta, informa posição e respeita redução de movimento",()=>{
 const controls={hidden:true},prev={parentElement:controls},next={},status={hidden:true},total=7;let scroll=0,move;
 const items=Array.from({length:total},(_,i)=>({offsetLeft:i*240,offsetWidth:226,getBoundingClientRect:()=>({left:i*240-scroll,right:i*240-scroll+226})}));
 const track={scrollWidth:1666,clientWidth:470,get scrollLeft(){return scroll;},querySelectorAll:()=>items,getBoundingClientRect:()=>({left:0}),addEventListener(n,f){this.onScroll=f;},scrollBy(o){move=o;scroll=Math.max(0,Math.min(this.scrollWidth-this.clientWidth,scroll+o.left));this.onScroll();}};
 const ids={"ps-telas":track,"ps-galeria-anterior":prev,"ps-galeria-proxima":next,"ps-galeria-posicao":status};
 const doc={getElementById:id=>ids[id],addEventListener:(n,f)=>f()};const win={matchMedia:()=>({matches:true}),addEventListener(){}};
 vm.runInNewContext(fs.readFileSync("js/apresentacao.js","utf8"),{document:doc,window:win});
 assert.equal(controls.hidden,false);assert.equal(status.hidden,false);assert.equal(prev.disabled,true);assert.equal(next.disabled,false);assert.match(status.textContent,/1–2 de 7/);
 next.onclick();assert.equal(move.left,240);assert.equal(move.behavior,"auto");assert.equal(prev.disabled,false);assert.match(status.textContent,/2–3 de 7/);
 prev.onclick();assert.equal(scroll,0);assert.equal(prev.disabled,true);
 for(let i=0;i<total;i++)next.onclick();assert.equal(next.disabled,true);assert.match(status.textContent,/7 de 7/);
 assert.doesNotMatch(fs.readFileSync("js/apresentacao.js","utf8"),/fetch\(|localStorage|setInterval/);
});
