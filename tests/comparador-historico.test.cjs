const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('comparador restringe região e usuário, ordena datas e usa URLs temporárias',async()=>{
 const el=()=>({value:'',children:[],events:{},add(x){this.children.push(x)},append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},addEventListener(k,f){this.events[k]=f}});
 const region=el(),a=el(),b=el(),out=el(),status=el(),button=el(),refresh=el(),filters=[],signed=[];
 const rows=[{id:'new',inspecoes:{data_inspecao:'2026-02-01'}},{id:'old',inspecoes:{data_inspecao:'2026-01-01'}}];
 const q={select(){return q},eq(k,v){filters.push([k,v]);return q},order(){return q},limit:async()=>({data:rows})};
 const root={querySelector:s=>({'#ps-comp-regiao':region,'#ps-comp-a':a,'#ps-comp-b':b,'#ps-comp-imagens':out,'#ps-comp-status':status,'button':button,'#ps-comp-atualizar':refresh}[s])};
 const document={addEventListener:(k,f)=>f(),getElementById:()=>root,createElement:el,querySelectorAll:()=>[]};
 const window={supabaseClient:{auth:{getUser:async()=>({data:{user:{id:'fake'}}})},from:()=>q},PassoSeguroFotos:{traduzirLocal:x=>x,obterUrl:async(id,t)=>{signed.push([id,t]);return 'https://example.invalid/'+id}}};
 vm.runInNewContext(fs.readFileSync('js/comparador-fotos.js','utf8'),{document,window,Option:function(label,value){this.value=value;this.label=label}});
 region.value='planta_direita';await region.events.change();assert.deepEqual(filters,[['local_pe','planta_direita'],['inspecoes.paciente_id','fake']]);
 a.value='new';b.value='new';a.events.change();assert.equal(button.disabled,true);b.value='old';b.events.change();assert.equal(button.disabled,false);await button.events.click();assert.deepEqual(signed,[['old',120],['new',120]]);assert.equal(out.children.length,2);assert.equal(out.children[0].children[0].referrerPolicy,'no-referrer');
});
test('histórico escapa caracteres de HTML e distingue cobertura incompleta',()=>{
 const window={},document={addEventListener(){}};const ctx=vm.createContext({window,document,console});vm.runInContext(fs.readFileSync('js/historico.js','utf8'),ctx);
 assert.equal(vm.runInContext('escaparHTML("<b>")',ctx),'&lt;b&gt;');
 const html=vm.runInContext('htmlCoberturaRegional({regioes:[{local_pe:"planta_direita",cobertura:"parcial",observacoes:"<b>"}]})',ctx);assert.match(html,/1\/10/);assert.match(html,/&lt;b&gt;/);assert.match(html,/não têm cobertura/);
});
