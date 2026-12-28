const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('js/foto-captura.js','utf8'),MAX=5*1024*1024;
const tick=()=>new Promise(r=>setImmediate(r));
class El{
 constructor(tag){this.tag=tag;this.value='';this.files=[];this.hidden=false;this.disabled=false;this.events={};this.clicks=0;this.children=[];this.options=[];this.attrs={};}
 addEventListener(k,f){this.events[k]=f;} click(){this.clicks++;}removeAttribute(k){delete this[k];}
 append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}setAttribute(k,v){this.attrs[k]=v;}focus(){this.focused=true;}
}
function setup({decode,encodedSize=1000}={}){
 const map={},events={},winEvents={},created=[],revoked=[],draws=[];let closed=0;
 const get=id=>map[id]??=new El(),canvas={width:0,height:0,getContext:()=>({fillRect(){},drawImage:(...a)=>draws.push(a)}),toBlob:f=>f({type:'image/jpeg',size:encodedSize})};
 get('ps-foto-local').options=[{value:''},{value:'planta_direita'},{value:'dorso_esquerdo'}];get('ps-foto-local').value='planta_direita';
 const window={addEventListener:(k,v)=>winEvents[k]=v},document={getElementById:get,addEventListener:(k,v)=>events[k]=v,createElement:t=>t==='canvas'?canvas:new El(t)};
 const URL={createObjectURL:f=>{const u='blob:fixture-'+created.length;created.push({u,f});return u},revokeObjectURL:u=>revoked.push(u)};
 const createImageBitmap=decode|| (async()=>({width:4000,height:3000,close:()=>closed++}));
 function File(blobs,name,opts){this.size=blobs[0].size;this.name=name;this.type=opts.type;}
 vm.runInNewContext(code,{document,window,URL,File,createImageBitmap,Error});events.DOMContentLoaded();
 const select=async(id,file)=>{get(id).files=file?[file]:[];await get(id).events.change();};
 return {get,select,api:window.PassoSeguroCapturaFoto,created,revoked,draws,closed:()=>closed,winEvents};
}
const arquivo=(name,type='image/jpeg',size=100)=>({name,type,size});
test('câmera e galeria mantêm fotografias de regiões diferentes e cancelamento mantém ambas',async()=>{
 const x=setup(),camera=arquivo('camera.jpg'),gallery=arquivo('galeria.png','image/png');
 x.get('ps-foto-tirar').events.click();assert.equal(x.get('ps-foto-camera').clicks,1);assert.equal(x.get('foto-inspecao').clicks,0);
 await x.select('ps-foto-camera',camera);assert.equal(x.api.fotos()[0].arquivo,camera);
 x.get('ps-foto-local').value='dorso_esquerdo';x.get('ps-foto-escolher').events.click();await x.select('foto-inspecao',gallery);
 assert.equal(x.api.fotos().length,2);assert.equal(x.api.fotos()[1].local_pe,'dorso_esquerdo');
 await x.select('foto-inspecao');assert.equal(x.api.fotos().length,2);
 x.get('ps-foto-local').value='planta_direita';const nova=arquivo('nova.jpg');await x.select('ps-foto-camera',nova);
 assert.equal(x.api.fotos().length,2);assert.equal(x.api.fotos()[1].arquivo,nova);assert.deepEqual(x.revoked,['blob:fixture-0']);
 const card=x.get('ps-foto-lista').children.find(e=>e.tag==='figure'&&e.children[0].textContent==='dorso_esquerdo');
 card.children.at(-1).onclick();assert.equal(x.api.fotos().length,1);assert.equal(x.api.fotos()[0].local_pe,'planta_direita');
});
test('imagem vinculada à região capturada mesmo se seleção mudar; desmarcar exige correção',async()=>{
 const x=setup();x.get('ps-foto-tirar').events.click();x.get('ps-foto-local').value='dorso_esquerdo';
 await x.select('ps-foto-camera',arquivo('foto.jpg'));assert.equal(x.api.fotos()[0].local_pe,'planta_direita');
 x.get('ps-foto-local').options=[{value:''},{value:'dorso_esquerdo'}];x.api.atualizarRegioes();assert.equal(x.api.validarRegioes(),false);
 x.get('ps-foto-local').options.push({value:'planta_direita'});assert.equal(x.api.validarRegioes(),true);
});
test('foto grande adaptada sem recorte; imagem pequena preservada',async()=>{
 const x=setup();await x.select('ps-foto-camera',arquivo('camera.jpg','image/jpeg',MAX+500));
 assert.equal(x.api.preparando(),false);assert.equal(x.api.fotos()[0].arquivo.type,'image/jpeg');
 assert.ok(x.api.fotos()[0].arquivo.size<MAX);assert.deepEqual(x.draws[0].slice(1),[0,0,3200,2400]);assert.equal(x.closed(),1);
 assert.match(x.get('ps-foto-status').textContent,/Adaptada ao limite de 5 MB/);
 x.get('ps-foto-local').value='dorso_esquerdo';const original=arquivo('orig.jpg');await x.select('ps-foto-camera',original);assert.equal(x.api.fotos()[1].arquivo,original);
 x.get('form-inspecao').events.reset();assert.equal(x.api.fotos().length,0);
});
test('arquivo inválido ou cancelamento de preparação não elimina fotografias anteriores',async()=>{
 let resolve;const x=setup({decode:()=>new Promise(r=>{resolve=r;})});
 await x.select('foto-inspecao',arquivo('foto.png','image/png'));
 await x.select('ps-foto-camera',arquivo('bad.html','text/html'));assert.equal(x.api.fotos().length,1);assert.match(x.get('ps-foto-status').textContent,/anterior foi mantida/);
 x.get('ps-foto-local').value='dorso_esquerdo';
 const pending=x.select('ps-foto-camera',arquivo('camera.jpg','image/jpeg',MAX+10));await tick();
 assert.equal(x.api.preparando(),true);x.get('ps-foto-cancelar').events.click();resolve({width:2000,height:1000,close(){}});await pending;
 assert.equal(x.api.fotos().length,1);assert.equal(x.api.preparando(),false);
});
test('interface nativa, multisseleção e envio por região associada',()=>{
 const html=fs.readFileSync('dashboard.html','utf8'),reg=fs.readFileSync('js/inspecao.js','utf8'),steps=fs.readFileSync('js/inspecao-etapas.js','utf8');
 assert.match(html,/id="ps-foto-camera"[^>]*type="file"[^>]*capture="environment"/);
 assert.doesNotMatch(html.match(/<input id="foto-inspecao"[^>]*>/)[0],/capture=/);
 assert.equal((html.match(/name="regiao_pe"/g)||[]).length,10);assert.match(html,/Adicionar outra região/);
 assert.ok(html.indexOf('js/foto-captura.js')<html.indexOf('js/inspecao.js'));
 assert.match(steps,/PassoSeguroCapturaFoto\?\.fotos\(\)/);
 assert.match(reg,/const arquivosFoto = fotosSelecionadas;/);assert.match(reg,/enviar\(arquivo, inspecaoId, local_pe/);
 assert.match(reg,/fotosSelecionadas\.some\(f=>!locaisExpandidos\.includes\(f.local_pe\)/);
 assert.doesNotMatch(code,/getUserMedia|\.upload\(|localStorage/);
});

test('um registro de inspeção envia duas fotografias de regiões distintas ao mesmo identificador',async()=>{
 const regions=[{value:'planta_direita',checked:true},{value:'dorso_esquerdo',checked:true}],sent=[],inserted=[],button={disabled:false};
 const status={style:{}},fields={'pe-observado':{value:'ambos'},'ps-confirma-visao':{checked:true},'ps-cobertura':{value:'observada'},'mensagem-inspecao':status};
 let resets=0;
 const form={querySelector:()=>button,reset:()=>resets++};
 const doc={addEventListener(){},getElementById:id=>fields[id],querySelector:s=>s==='input[name="regiao_pe"]'?regions[0]:null,querySelectorAll:s=>s.includes('regiao_pe')?regions:[]};
 const supabase={auth:{getSession:async()=>({data:{session:{user:{id:'fixture-user'}}}})},from:table=>table==='perfis_usuarios'?{select:()=>({eq:()=>({maybeSingle:async()=>({data:{id:'fixture-user'}})})})}:{insert:rows=>{inserted.push({table,rows});return {select:()=>({single:async()=>({data:{id:'fixture-inspection'}})})};}}};
 const photos=regions.map((r,i)=>({local_pe:r.value,arquivo:arquivo('fixture'+i+'.jpg')}));
 const window={supabaseClient:supabase,PassoSeguroCapturaFoto:{fotos:()=>photos,preparando:()=>false},PassoSeguroFotos:{enviar:async(...args)=>sent.push(args)}};
 vm.runInNewContext(fs.readFileSync('js/inspecao.js','utf8'),{window,document:doc,console});
 await window.PASSO_SEGURO.inspecao.registrarInspecao({preventDefault(){},currentTarget:form});
 assert.equal(inserted.length,1);assert.equal(inserted[0].table,'inspecoes');
 assert.equal(inserted[0].rows[0].pe_direito_inspecionado,true);assert.equal(inserted[0].rows[0].pe_esquerdo_inspecionado,true);
 assert.deepEqual(sent.map(x=>[x[1],x[2]]),[['fixture-inspection','planta_direita'],['fixture-inspection','dorso_esquerdo']]);assert.equal(resets,1);assert.match(status.textContent,/2 fotografia/);
});
