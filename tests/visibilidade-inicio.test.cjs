const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
class El {
 constructor(tag="div"){this.tag=tag;this.children=[];this.events={};this.hidden=false;this.disabled=false;this.textContent="";}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(){}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn)}
 emit(k,e={}){return Promise.all((this.events[k]||[]).map(fn=>fn(e)))}
 querySelector(s){return this.special?.[s]||null;}
}
function setup(initial=false){
 const root=new El(),homeButton=new El("button"),homeStatus=new El("p"),d=new El("document");homeButton.hidden=true;
 root.special={"[role=status]":new El("p"),"ul":new El("ul"),"button":new El("button")};
 d.getElementById=id=>({"painel-profissional-paciente":root,"ps-visibilidade-inicio":homeButton,"ps-visibilidade-inicio-texto":homeStatus})[id]||null;d.createElement=t=>new El(t);
 let visible=initial,error=false;const writes=[];
 const db={rpc:async(name,args)=>{if(name==="visibilidade_paciente")return{data:visible};if(name==="publicar_paciente"){writes.push(args.p_publicar);if(error)return{error:Error("failure")};visible=args.p_publicar;return{data:null};}throw Error(name);}};
 vm.runInNewContext(fs.readFileSync("js/equipe-saude.js","utf8"),{document:d,window:{supabaseClient:db}});d.emit("DOMContentLoaded");
 const details=root.children.find(x=>x.tag==="details"),teamButton=details.children[2];
 return{homeButton,homeStatus,teamButton,details,writes,nav:async()=>{await d.emit("ps:pagina",{detail:{destino:"inicio"}});await new Promise(r=>setImmediate(r));},error:()=>{error=true}};
}
test("atalho não publica ao carregar; um toque publica e sincroniza, ocultar restaura atalho",async()=>{
 const x=setup();assert.equal(x.homeButton.hidden,true);await x.nav();assert.equal(x.homeButton.hidden,false);assert.deepEqual(x.writes,[]);
 await x.homeButton.emit("click");assert.deepEqual(x.writes,[true]);assert.equal(x.homeButton.hidden,true);assert.match(x.teamButton.textContent,/Ocultar/);
 await x.teamButton.emit("click");assert.deepEqual(x.writes,[true,false]);assert.equal(x.homeButton.hidden,false);
});
test("paciente já visível não recebe botão; falha não afirma publicação",async()=>{
 const x=setup(true);await x.nav();assert.equal(x.homeButton.hidden,true);assert.deepEqual(x.writes,[]);
 const y=setup();await y.nav();y.error();await y.homeButton.emit("click");assert.equal(y.homeButton.hidden,false);assert.match(y.homeStatus.textContent,/Não foi possível/);
});
