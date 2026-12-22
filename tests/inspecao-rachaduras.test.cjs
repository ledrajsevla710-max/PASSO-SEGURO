const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const context={window:{},document:{addEventListener(){}}};
vm.runInNewContext(read('js/inspecao.js'),context);
vm.runInNewContext(read('js/inspecao-regioes-dados.js'),context);
test('rachaduras têm código próprio e tradução no histórico',()=>{
 const tipo=context.window.PASSO_SEGURO.inspecao.normalizarTipoAlteracao;
 const valor=read('dashboard.html').match(/name="alteracao" value="(Rachaduras na pele)"/)[1];
 assert.equal(tipo(valor),'rachadura');
 assert.equal(tipo('Calosidade/Pele seca'),'calo');
 const func=read('js/historico.js').match(/function traduzirTipoAlteracao[\s\S]*?\n}/)[0];
 assert.equal(vm.runInNewContext('('+func+')("rachadura")'),'Rachaduras na pele');
});
test('rachaduras e calos podem coexistir na região observada',()=>{
 const preparar=context.window.PassoSeguroRegioes.preparar;
 const reg={local_pe:'calcanhar_direito',cobertura:'observada',identificou_alteracao:true,alteracoes:['rachadura','calo','rachadura']};
 const [item]=preparar([reg]);
 assert.deepEqual([...item.alteracoes],['rachadura','calo']);
 assert.equal(item.local_pe,reg.local_pe);
 assert.throws(()=>preparar([{...reg,cobertura:'nao_observada'}]));
});
