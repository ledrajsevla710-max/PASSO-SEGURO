const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=p=>fs.readFileSync(p,"utf8");
function photoApi({denied=false,removeError=false,missing=false,listHasFile=false,metadataError=false,wrongPath=false}={}){
 const calls=[];
 const db={auth:{getUser:async()=>({data:{user:{id:"patient"}}})},storage:{from:()=>({
  remove:async paths=>{calls.push(["remove",paths[0]]);return removeError?{error:{message:"simulated"}}:{data:missing?[]:[{name:"image.png"}]}},
  list:async folder=>{calls.push(["list",folder]);return {data:listHasFile?[{name:"image.png"}]:[]}}
 })},from(table){const q={select(){return q},eq(){return q},single:async()=>table==="inspecoes"?(denied?{error:true}:{data:{id:"inspection",paciente_id:"patient"}}):{data:{inspecao_id:"inspection",caminho_arquivo:(wrongPath?"other":"patient")+"/inspection/image.png"}},delete(){calls.push(["delete",table]);return q},maybeSingle:async()=>metadataError?{error:true}:{data:{id:"photo"}}};return q;}};
 const window={supabaseClient:db};vm.runInNewContext(source("js/foto.js"),{window,console});
 return {api:window.PassoSeguroFotos,calls};
}
test("exclui arquivo antes do metadado; não exclui inspeção",async()=>{
 const x=photoApi();assert.equal((await x.api.excluir("photo")).sucesso,true);
 assert.deepEqual(x.calls,[["remove","patient/inspection/image.png"],["delete","fotos_inspecao"]]);
});
test("não exclui em inspeção de terceiro nem caminho divergente",async()=>{
 for(const options of [{denied:true},{wrongPath:true}]){
  const x=photoApi(options);await assert.rejects(x.api.excluir("photo"));assert.equal(x.calls.length,0);
 }
});
test("falha de storage não apaga metadado nem confirma sucesso",async()=>{
 for(const options of [{removeError:true},{missing:true,listHasFile:true}]){
  const x=photoApi(options);await assert.rejects(x.api.excluir("photo"));assert.ok(!x.calls.some(c=>c[0]==="delete"));
 }
});
test("permite concluir exclusão interrompida quando arquivo já não existe",async()=>{
 const x=photoApi({missing:true});assert.equal((await x.api.excluir("photo")).sucesso,true);
 assert.deepEqual(x.calls.map(c=>c[0]),["remove","list","delete"]);
});
test("falha do banco não confirma exclusão completa",async()=>{
 const x=photoApi({metadataError:true});await assert.rejects(x.api.excluir("photo"));assert.deepEqual(x.calls.map(c=>c[0]),["remove","delete"]);
});

function node(tag){
 return {tag,children:[],attrs:{},hidden:false,textContent:"",append(...els){this.children.push(...els);for(const e of els)e.parent=this},replaceChildren(...els){this.children=[];this.append(...els)},setAttribute(k,v){this.attrs[k]=v},remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)},querySelectorAll(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...e.querySelectorAll(tag)])}};
}
const row=id=>({id,local_pe:"planta_direita",created_at:"2026-01-01T00:00:00Z",caminho_arquivo:"patient/inspection/"+id+".png"});
function professional(){
 const listeners={},revoked=[],calls=[],windows={};
 const document={createElement:node,addEventListener(k,f){listeners[k]=f},querySelectorAll:()=>[],getElementById:()=>null};
 let rows=[row("photo")],error=false;
 const db={rpc:async(name,args)=>{calls.push([name,args.p_inspecao]);return error?{error:true}:{data:rows}},storage:{from:()=>({download:async path=>{calls.push(["download",path]);return {data:{}}}})}};
 const window={addEventListener(k,f){windows[k]=f}};
 let timer;
 vm.runInNewContext(source("js/fotos-profissional.js"),{document,window,URL:{createObjectURL:()=>"blob:ficticio",revokeObjectURL:x=>revoked.push(x)},setInterval:f=>{timer=f;return 1},clearInterval(){timer=null}});
 return {api:window.PassoSeguroFotosProfissional,db,calls,revoked,listeners,windows,setRows:r=>rows=r,setError:()=>error=true,poll:()=>timer()};
}
test("profissional só carrega fotos da inspeção selecionada e limpa ao sair",async()=>{
 const x=professional(),card=node("article");x.api.attach(x.db,card,{id:"inspection"});
 const [button,panel]=card.children;assert.equal(panel.hidden,true);await button.onclick();assert.equal(panel.hidden,false);
 assert.deepEqual(x.calls,[["fotos_inspecao_autorizadas","inspection"],["download","patient/inspection/photo.png"]]);
 x.listeners["ps-registros-profissional-limpar"]();assert.equal(panel.hidden,true);assert.deepEqual(x.revoked,["blob:ficticio"]);
});
test("profissional sem compartilhamento não baixa imagem; revogação remove imagem já aberta",async()=>{
 const x=professional(),card=node("article");x.api.attach(x.db,card,{id:"inspection"});
 const [button,panel]=card.children;x.setRows([]);await button.onclick();assert.equal(x.calls.filter(c=>c[0]==="download").length,0);
 x.api.close();x.setRows([row("photo")]);await button.onclick();x.setRows([]);await x.poll();
 assert.deepEqual(x.revoked,["blob:ficticio"]);assert.equal(panel.children[1].children.length,0);
});
test("falha de revalidação elimina imagens abertas",async()=>{
 const x=professional(),card=node("article");x.api.attach(x.db,card,{id:"inspection"});await card.children[0].onclick();x.setError();await x.poll();
 assert.deepEqual(x.revoked,["blob:ficticio"]);assert.equal(card.children[1].children[1].children.length,0);
});

test("interfaces incluem aviso no envio, atalho de perfil e compartilhamento único",()=>{
 const html=source("dashboard.html"),pro=source("profissional.html"),team=source("js/equipe-saude.js");
 assert.match(html,/data-page="fotos">Minhas fotografias/);assert.match(html,/profissionais vinculados com acesso ao histórico/);
 assert.match(html,/js\/foto-interface\.js\?rev=53/);assert.match(pro,/js\/fotos-profissional\.js\?rev=53/);
 assert.match(team,/autorizar_historico_e_fotos/);assert.doesNotMatch(team,/db\.rpc\(["']autorizar_fotos_vinculo/);
 assert.doesNotMatch(source("js/fotos-profissional.js"),/createSignedUrl/);
 assert.doesNotMatch(source("js/historico.js"),/fotosAtualizadas\[idReg\] \|\| item\.fotos/);
});

test("galeria permite excluir mesmo sem prévia; cancelar mantém a foto",async()=>{
 const els=Object.fromEntries(["galeria-fotos-paciente","ps-galeria-status","ps-galeria-anterior","ps-galeria-proxima","ps-galeria-atualizar"].map(id=>[id,node("div")]));
 const listeners={},events=[],removed=[],filters=[];
 let rows=[row("photo")],confirm=false;
 const q={select(){return q},eq(k,v){filters.push([k,v]);return q},order(){return q},range:async()=>({data:rows})};
 const db={auth:{getUser:async()=>({data:{user:{id:"patient"}}})},from:()=>q,storage:{from:()=>({download:async()=>({error:true})})}};
 const doc={getElementById:id=>els[id],createElement:node,addEventListener(k,f){listeners[k]=f},dispatchEvent(e){events.push(e.type)}};
 const win={supabaseClient:db,addEventListener(){},confirm:()=>confirm,PassoSeguroFotos:{traduzirLocal:x=>x,excluir:async id=>{removed.push(id);rows=[];}}};
 vm.runInNewContext(source("js/foto-interface.js"),{document:doc,window:win,URL:{revokeObjectURL(){}},CustomEvent:function(type,options){this.type=type;this.detail=options.detail}});
 listeners.DOMContentLoaded();listeners["ps:pagina"]({detail:{destino:"fotos"}});await new Promise(resolve=>setImmediate(resolve));
 const gallery=els["galeria-fotos-paciente"];assert.equal(gallery.children.length,1);assert.deepEqual(filters,[["inspecoes.paciente_id","patient"]]);
 const [preview,,del]=gallery.children[0].children;assert.match(preview.textContent,/indisponível/);
 await del.onclick();assert.equal(removed.length,0);confirm=true;await del.onclick();
 assert.deepEqual(removed,["photo"]);assert.deepEqual(events,["ps-foto-excluida"]);assert.equal(gallery.children.length,0);assert.match(els["ps-galeria-status"].textContent,/Foto excluída/);
});
