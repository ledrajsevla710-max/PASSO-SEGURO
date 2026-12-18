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

function setupShares({rows=[],states={},confirm=true,readError=false,writeError=false}={}){
 const root=new El(),card=new El("section"),status=new El("p"),list=new El("ul"),action=new El("button"),d=new El("document"),writes=[],scopes=[];card.hidden=true;
 root.special={"[role=status]":new El("p"),"ul":new El("ul"),"button":new El("button")};
 d.getElementById=id=>({"painel-profissional-paciente":root,"ps-integracao-equipe":card,"ps-vinculo-inicio-texto":status,"ps-compartilhamento-inicio":list,"ps-equipe-inicio-acao":action})[id]||null;d.createElement=t=>new El(t);
 let allowed=confirm;const auth={getUser:async()=>({data:{user:{id:"paciente-teste"}}})};
 const query={select(){return this},eq(k,v){scopes.push([k,v]);return this},order(){return this},async limit(){return readError?{error:Error("failure")}:{data:rows}}};
 const db={auth,from(t){assert.equal(t,"vinculos_profissionais");return query},rpc:async(name,args)=>{
  if(name==="visibilidade_paciente")return{data:false};
  if(name==="estado_fotos_vinculo")return{data:states[args.p_id]||null};
  if(name==="autorizar_historico_e_fotos"){writes.push(args);if(writeError)return{error:Error("failure")};states[args.p_id]={...states[args.p_id],historico:true,autorizado:true};return{data:null};}
  throw Error(name);
 }};
 vm.runInNewContext(fs.readFileSync("js/equipe-saude.js","utf8"),{document:d,window:{supabaseClient:db,confirm:()=>allowed}});d.emit("DOMContentLoaded");
 const nav=async(destino="inicio")=>{await d.emit("ps:pagina",{detail:{destino}});await new Promise(r=>setImmediate(r));};
 return{card,status,list,action,writes,scopes,nav,allow(){allowed=true;}};
}
test("resumo privado conta vínculos e somente autoriza um vínculo após confirmação",async()=>{
 const x=setupShares({confirm:false,rows:[{id:"a",status:"ativo"},{id:"b",status:"ativo"},{id:"c",status:"pendente",iniciador_id:"prof-teste"}],states:{a:{disponivel:true,historico:false,autorizado:false,nome:"Enfermeira A"},b:{disponivel:true,historico:true,autorizado:true,nome:"Enfermeiro B"}}});
 await x.nav();assert.match(x.status.textContent,/1 de 2/);assert.match(x.status.textContent,/solicitação recebida/);assert.deepEqual(x.scopes[0],["paciente_id","paciente-teste"]);assert.equal(x.list.children.length,1);assert.deepEqual(x.writes,[]);
 const button=x.list.children[0].children[2];await button.emit("click");assert.deepEqual(x.writes,[]);x.allow();await button.emit("click");assert.equal(x.writes.length,1);assert.equal(x.writes[0].p_id,"a");assert.equal(x.writes[0].p_autorizar,true);assert.match(x.status.textContent,/2 de 2/);assert.equal(x.list.children.length,0);
});
test("fotos antigas dependem de ação; falha e navegação não liberam acesso",async()=>{
 const x=setupShares({rows:[{id:"a",status:"ativo"}],states:{a:{disponivel:true,historico:true,autorizado:false}},writeError:true});
 await x.nav();const b=x.list.children[0].children[2];assert.match(b.textContent,/Incluir fotos antigas/);await b.emit("click");assert.match(x.status.textContent,/Não foi possível autorizar/);assert.equal(b.disabled,false);await x.nav("perfil");assert.equal(x.list.children.length,0);await b.emit("click");assert.equal(x.writes.length,1);
});
test("sem vínculo ou consulta indisponível não exibe autorização",async()=>{
 const x=setupShares();await x.nav();assert.match(x.status.textContent,/ainda não tem vínculo/);assert.equal(x.list.children.length,0);assert.deepEqual(x.writes,[]);
 const y=setupShares({readError:true});await y.nav();assert.match(y.status.textContent,/Não foi possível consultar/);assert.equal(y.list.children.length,0);
});


test("aviso some após todos os vínculos ativos estarem autorizados, mesmo com perfil privado",async()=>{
 const states={a:{disponivel:true,historico:true,autorizado:true}};
 const x=setupShares({rows:[{id:"a",status:"ativo"}],states});
 await x.nav();assert.equal(x.card.hidden,true);assert.deepEqual(x.writes,[]);
 states.a.autorizado=false;await x.nav();assert.equal(x.card.hidden,false);
 await x.list.children[0].children[2].emit("click");assert.equal(x.card.hidden,true);
});
test("aviso permanece para solicitações, autorizações desconhecidas ou ausência de vínculo",async()=>{
 const ok={disponivel:true,historico:true,autorizado:true};
 for(const options of [{rows:[]},{rows:[{id:"a",status:"ativo"}]},{rows:[{id:"a",status:"ativo"},{id:"b",status:"pendente",iniciador_id:"prof"}],states:{a:ok}},{rows:[{id:"a",status:"ativo"},{id:"b",status:"pendente",iniciador_id:"paciente-teste"}],states:{a:ok}},{readError:true}]){
  const x=setupShares(options);await x.nav();assert.equal(x.card.hidden,false);assert.deepEqual(x.writes,[]);
 }
});
test("imagem da Sandrinha na inspeção não modifica controles de narração",()=>{
 const html=fs.readFileSync("dashboard.html","utf8"),css=fs.readFileSync("css/consentimento-inicio.css","utf8");
 assert.match(html,/id="ps-integracao-equipe" hidden/);
 assert.match(css,/#ps-integracao-equipe\[hidden\]\{display:none!important\}/);
 assert.match(html,/class="ps-guia-mascote" src="assets\/sandrinha-expressoes-inspecao\.png/);
 for(const id of ["ps-guia-progresso","ps-guia-texto","ps-guia-player"])assert.match(html,new RegExp('id="'+id+'"'));
});
