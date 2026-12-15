const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../js/inspecao-regioes-dados.js');
require('../js/inspecao-regioes-servico.js');
const regioes=[{local_pe:'planta_direita',cobertura:'observada',identificou_alteracao:false,alteracoes:[]}];
function mock(error=false){let calls=0;return {get calls(){return calls},auth:{getUser:async()=>({data:{user:{id:'ficticio'}}})},rpc:async()=>{calls++;return error?{error:{message:'falha'}}:{data:'id-ficticio'};}};}
test('não duplica inspeção ao repetir salvamento',async()=>{const db=mock();const s=window.PassoSeguroRegistroRegional.criar(db,regioes);await s.salvar();await s.salvar();assert.equal(db.calls,1);});
test('bloqueia reenvio quando resultado é incerto',async()=>{const db=mock(true);const s=window.PassoSeguroRegistroRegional.criar(db,regioes);await assert.rejects(s.salvar());await assert.rejects(s.salvar());assert.equal(db.calls,1);});
test('rejeita foto de região não selecionada',()=>assert.throws(()=>window.PassoSeguroRegistroRegional.criar(mock(),regioes,[{local_pe:'dedos_esquerdo',arquivo:{type:'image/jpeg',size:10}}])));
test('não repete upload incerto',async()=>{let uploads=0;window.PassoSeguroFotos={enviar:async()=>{uploads++;throw Error('falha');}};const s=window.PassoSeguroRegistroRegional.criar(mock(),regioes,[{local_pe:'planta_direita',arquivo:{type:'image/jpeg',size:10}}]);const r=await s.salvar();assert.equal(r.fotos[0].status,'incerto');await s.salvar();assert.equal(uploads,1);});
