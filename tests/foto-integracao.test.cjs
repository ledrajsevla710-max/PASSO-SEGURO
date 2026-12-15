const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup({denied=false,metadataError=false}={}){
 const calls=[];let record;
 const storage={upload:async(path,file,opts)=>{calls.push(['upload',path,opts]);return {}},remove:async(paths)=>{calls.push(['remove',paths]);return {}},createSignedUrl:async(path,seconds)=>{calls.push(['signed',path,seconds]);return {data:{signedUrl:'https://example.invalid/ficticia'}}}};
 const db={auth:{getUser:async()=>({data:{user:{id:'fake-user'}}})},storage:{from:()=>storage},from(table){const q={select(){return q},eq(){return q},insert(r){record=r;calls.push(['insert',r]);return q},async single(){return table==='inspecoes'?(denied?{error:true}:{data:{id:'fake-inspection',paciente_id:'fake-user'}}):metadataError?{error:{message:'simulado'}}:{data:record}}};return q}};
 const window={supabaseClient:db};vm.runInNewContext(fs.readFileSync('js/foto.js','utf8'),{window,crypto:{randomUUID:()=> 'fake-photo'},console});return {api:window.PassoSeguroFotos,calls};
}
const file={type:'image/png',size:32};
test('upload e metadados preservam região e proprietário',async()=>{const x=setup();const r=await x.api.enviar(file,'fake-inspection','planta_direita');assert.equal(r.sucesso,true);assert.equal(x.calls[0][1],'fake-user/fake-inspection/fake-photo_planta_direita.png');assert.equal(x.calls[0][2].upsert,false);assert.equal(x.calls[1][1].local_pe,'planta_direita')});
test('nega upload de inspeção sem autorização',async()=>{const x=setup({denied:true});await assert.rejects(x.api.enviar(file,'fake-inspection','planta_direita'));assert.equal(x.calls.length,0)});
test('rejeita formato e tamanho inválidos',async()=>{const x=setup();await assert.rejects(x.api.enviar({type:'text/html',size:1},'fake-inspection','planta_direita'));await assert.rejects(x.api.enviar({type:'image/png',size:5242881},'fake-inspection','planta_direita'));assert.equal(x.calls.length,0)});
test('falha de metadados tenta remover objeto órfão',async()=>{const x=setup({metadataError:true});await assert.rejects(x.api.enviar(file,'fake-inspection','planta_direita'));assert.equal(x.calls[2][0],'remove')});
