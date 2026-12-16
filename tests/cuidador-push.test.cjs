const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
test('acesso público prioriza SAMU e UPA sem duplicar no painel',()=>{
 const html=read('unidades.html'),dash=read('dashboard.html');
 assert.ok(html.indexOf('href="tel:192"')<html.indexOf('data-tipo="upa"'));
 assert.ok(html.indexOf('data-tipo="upa"')<html.indexOf('data-tipo="ubs"'));
 assert.doesNotMatch(dash,/href="unidades.html/);
 assert.match(dash,/id="ps-cuidador-paciente"/);assert.match(dash,/id="ps-push-controles" data-role="paciente"/);
 assert.match(read('cuidador.html'),/id="ps-push-controles" data-role="cuidador"/);
 assert.match(read('login.html'),/Recebi um convite de cuidador/);
});
test('painel profissional tem cinco destinos, marca consistente e encerramento recolhido',()=>{
 const html=read('profissional.html'),nav=html.match(/<nav class="menu-profissional"[\s\S]*?<\/nav>/)[0],js=read('js/solicitacoes-profissional.js');
 assert.equal((nav.match(/data-secao="/g)||[]).length,5);
 assert.match(html,/ps-prof-logo.*passo-seguro-v2-192.png/);
 assert.match(html,/<details id="ps-vinculos-ativos">/);
 assert.match(js,/if\(acao==="aceitar"\)li.append\(b\);else details.append\(b\)/);
 assert.match(read('js/profissional.js'),/render\(alertas,filtrados.filter/);
});
test('push genérico sem nome ou dado de saúde e com clique no destino correto',async()=>{
 const events={},alerts=[],opened=[];
 const self={registration:{scope:'https://example.test/PASSO-SEGURO/',showNotification:async(...a)=>alerts.push(a)},addEventListener(n,fn){(events[n]??=[]).push(fn)},clients:{matchAll:async()=>[],openWindow:async u=>opened.push(u)}};
 vm.runInNewContext(read('sw.js'),{self,URL});
 let wait;events.push[0]({data:{json:()=>({kind:'cuidador',nome:'DADO PRIVADO'})},waitUntil:p=>{wait=p}});await wait;
 assert.equal(alerts.length,1);assert.match(alerts[0][0],/Sandrinha/);assert.doesNotMatch(JSON.stringify(alerts),/DADO PRIVADO/);
 assert.equal(alerts[0][1].data.kind,'cuidador');
 const evt={notification:{tag:'ps-cuidado-cuidador',data:{kind:'cuidador'},close(){}},waitUntil:p=>{wait=p}};
 for(const f of events.notificationclick)f(evt);await wait;
 assert.equal(opened[0],'https://example.test/PASSO-SEGURO/cuidador.html');
 events.push[0]({data:{json:()=>({kind:'outro'})},waitUntil:()=>assert.fail('payload desconhecido')});assert.equal(alerts.length,1);
});
