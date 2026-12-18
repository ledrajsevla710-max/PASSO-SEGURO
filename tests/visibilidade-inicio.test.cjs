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
 vm.runInNewContext(fs.readFileSync("js/equipe-saude.js","utf8"),{document:d,window:{supabaseClient:db},setInterval(){},setTimeout(){}});d.emit("DOMContentLoaded");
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

function setupCards({rows=[],convites=[],readError=false,careError=false}={}){
 const root=new El(),card=new El("section"),status=new El("p"),action=new El("button"),care=new El("section"),careStatus=new El("p"),careAction=new El("button"),d=new El("document"),calls=[],scopes=[];
 card.hidden=care.hidden=true;
 root.special={"[role=status]":new El("p"),"ul":new El("ul"),"button":new El("button")};
 d.getElementById=id=>({"painel-profissional-paciente":root,"ps-integracao-equipe":card,"ps-vinculo-inicio-texto":status,"ps-equipe-inicio-acao":action,"ps-cuidador-inicio":care,"ps-cuidador-inicio-texto":careStatus,"ps-cuidador-inicio-acao":careAction})[id]||null;
 d.createElement=t=>new El(t);
 const db={auth:{getUser:async()=>({data:{user:{id:"paciente-teste"}}})},
 from(t){assert.equal(t,"vinculos_profissionais");let filtro;return {select(){return this},eq(k,v){scopes.push([k,v]);if(k==="status")filtro=v;return this},async limit(){return readError?{error:Error("failure")}:{data:rows.filter(r=>r.status===filtro)}}}},
 rpc:async(name)=>{calls.push(name);if(name==="visibilidade_paciente")return{data:false};if(name==="ps_meu_cuidador")return careError?{error:Error("failure")}:{data:{convites}};throw Error(name);}};
 vm.runInNewContext(fs.readFileSync("js/equipe-saude.js","utf8"),{document:d,window:{supabaseClient:db},setInterval(){},setTimeout(){}});
 d.emit("DOMContentLoaded");
 const nav=async(destino="inicio")=>{await d.emit("ps:pagina",{detail:{destino}});await new Promise(r=>setImmediate(r));};
 return{card,status,action,care,careStatus,careAction,calls,scopes,nav};
}
test("avisos independentes: sem ambos, somente sem profissional, somente sem cuidador, ou com ambos",async()=>{
 for(const [a,c] of [[false,false],[true,false],[false,true],[true,true]]){
  const x=setupCards({rows:a?[{id:"a",status:"ativo"}]:[],convites:c?[{status:"ativo"}]:[]});
  await x.nav();assert.equal(x.card.hidden,a);assert.equal(x.care.hidden,c);
  assert.deepEqual(x.scopes[0],["paciente_id","paciente-teste"]);
  assert.ok(!x.calls.includes("autorizar_historico_e_fotos"));
 }
});
test("profissional ativo oculta aviso mesmo sem autorização ou com outro convite pendente",async()=>{
 const x=setupCards({rows:[{id:"a",status:"ativo"},{id:"b",status:"pendente",iniciador_id:"profissional"}]});
 await x.nav();assert.equal(x.card.hidden,true);assert.equal(x.care.hidden,false);
 assert.ok(!x.calls.includes("estado_fotos_vinculo"));
});
test("solicitações pendentes recebem orientação sem publicação ou compartilhamento automático",async()=>{
 const x=setupCards({rows:[{id:"b",status:"pendente",iniciador_id:"paciente-teste"}],convites:[{status:"pendente"}]});
 await x.nav();assert.equal(x.card.hidden,false);assert.equal(x.care.hidden,false);
 assert.equal(x.action.textContent,"Acompanhar solicitação");assert.equal(x.careAction.textContent,"Acompanhar convite");
 const y=setupCards({rows:[{status:"pendente",iniciador_id:"profissional"}]});await y.nav();assert.equal(y.action.textContent,"Ver solicitações");
 assert.ok(!x.calls.includes("autorizar_historico_e_fotos"));assert.ok(!x.calls.includes("publicar_paciente"));
});
test("consulta indisponível não afirma ausência de vínculo; sair da página oculta os avisos",async()=>{
 const x=setupCards({readError:true,careError:true});await x.nav();assert.equal(x.card.hidden,true);assert.equal(x.care.hidden,true);
 const y=setupCards();await y.nav();assert.equal(y.card.hidden,false);assert.equal(y.care.hidden,false);await y.nav("perfil");assert.equal(y.card.hidden,true);assert.equal(y.care.hidden,true);
});
test("avisos começam ocultos e preservam controles de narração",()=>{
 const html=fs.readFileSync("dashboard.html","utf8"),css=fs.readFileSync("css/consentimento-inicio.css","utf8");
 assert.match(html,/id="ps-integracao-equipe" hidden/);assert.match(html,/id="ps-cuidador-inicio" hidden/);
 assert.match(css,/\.ps-integracao-equipe\[hidden\]\{display:none!important\}/);
 assert.match(html,/class="ps-guia-mascote" src="assets\/sandrinha-expressoes-inspecao\.png/);
 for(const id of ["ps-guia-progresso","ps-guia-texto","ps-guia-player"])assert.match(html,new RegExp('id="'+id+'"'));
});
