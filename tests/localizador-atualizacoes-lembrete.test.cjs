const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=p=>fs.readFileSync(p,"utf8");
function el(ds={}){
 return {dataset:ds,value:"",textContent:"",hidden:true,attrs:{},handlers:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this.handlers[k]=f},focus(){this.focused=true},click(){this.clicked=true},remove(){this.removed=true}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v))};};
test("localizador usa categorias, consulta manual codificada e retorno ao painel",()=>{
 const input=el(),info=el(),back=el(),near=[el({tipo:"ubs"}),el({tipo:"upa"})],manual=[el({manual:"ubs"}),el({manual:"upa"})];
 const document={getElementById:id=>({"ps-local-cidade":input,"ps-local-info":info,"ps-local-voltar":back})[id],querySelectorAll:s=>s==="[data-tipo]"?near:manual};
 vm.runInNewContext(read("js/unidades.js"),{document,URL,URLSearchParams,location:{search:"?origem=paciente"}});
 assert.equal(back.href,"dashboard.html#inicio");
 assert.match(new URL(near[0].href).searchParams.get("query"),/UBS perto de mim/);
 assert.match(new URL(near[1].href).searchParams.get("query"),/UPA perto de mim/);
 let blocked=false;manual[0].handlers.click({preventDefault(){blocked=true}});assert.equal(blocked,true);
 input.value="Cidade & bairro <teste>";input.handlers.input();
 for(const a of manual){const u=new URL(a.href);assert.equal(u.hostname,"www.google.com");assert.match(u.searchParams.get("query"),/Cidade & bairro <teste>/);assert.equal([...u.searchParams.keys()].length,2);}
 assert.match(read("unidades.html"),/href="tel:192"/);assert.match(read("unidades.html"),/estabelecimentos\.saude\.gov\.br/);assert.doesNotMatch(read("js/unidades.js"),/geolocation|localStorage|fetch\(/);
});
function updates({revision=62,permission="default",optin=false,page="dashboard.html#inspecao",build=61,seen=0,storageInstance=null,active=true}={}){
 const settings=el({psUpdate:String(build)}),map=Object.fromEntries(["ps-update-banner","ps-update-message","ps-update-apply","ps-update-apply-settings","ps-update-status","ps-update-permission","ps-update-check","ps-update-toggle","ps-update-test","ps-update-dismiss"].map(k=>[k,el()]));
 const notifications=[],fetches=[],replaced=[],ls=storageInstance||storage();let permCalls=0,confirmed=false;
 if(optin)ls.setItem("ps-app-update-notify-v1","1");if(seen)ls.setItem("ps-app-version-seen-v1",seen);
 const notification={permission,async requestPermission(){permCalls++;this.permission="granted";return "granted"}};
 const listeners={};const window={Notification:notification,isSecureContext:true,confirm:()=>confirmed,addEventListener:(name,fn)=>listeners[name]=fn};
 const navigator={serviceWorker:{getRegistration:async()=>({active,showNotification:async(...args)=>notifications.push(args),getNotifications:async()=>[]})}};
 const document={querySelector:()=>settings,getElementById:id=>map[id],addEventListener(){},hidden:false};
 const location={href:"https://example.test/PASSO-SEGURO/"+page,replace:url=>replaced.push(url)};
 const fetch=async(url,opt)=>{fetches.push([url.href,opt]);return {ok:true,json:async()=>({revisao:revision})};};
 vm.runInNewContext(read("js/atualizacoes.js"),{document,window,navigator,location,fetch,URL,localStorage:ls,setInterval(){}});
 return {map,notifications,fetches,replaced,ls,listeners,count:()=>permCalls,confirm:()=>{confirmed=true},activate:()=>{active=true}};
}
test("verifica atualização sem recarregar ou pedir permissão automaticamente",async()=>{
 const x=updates();await tick();assert.equal(x.count(),0);assert.equal(x.notifications.length,0);assert.equal(x.map["ps-update-banner"].hidden,false);
 const endpoint=new URL(x.fetches[0][0]);assert.equal(endpoint.pathname,"/PASSO-SEGURO/versao-app.json");assert.ok(endpoint.searchParams.has("v"));assert.equal(x.fetches[0][1].cache,"no-store");
 x.map["ps-update-apply"].onclick();assert.equal(x.replaced.length,0);
 x.confirm();x.map["ps-update-apply"].onclick();assert.equal(new URL(x.replaced[0]).hash,"#inspecao");assert.equal(new URL(x.replaced[0]).searchParams.get("atualizacao"),"62");assert.ok(new URL(x.replaced[0]).searchParams.has("ps-cache"));
});
test("avisos de atualização opt-in, sem repetição e sem dados de saúde",async()=>{
 const x=updates();await tick();await x.map["ps-update-toggle"].onclick();
 assert.equal(x.count(),1);assert.equal(x.notifications.length,1);assert.equal(x.notifications[0][1].tag,"ps-atualizacao-app");
 await x.map["ps-update-check"].onclick();assert.equal(x.notifications.length,1);
 await x.map["ps-update-toggle"].onclick();assert.equal(x.ls.getItem("ps-app-update-notify-v1"),"0");
});
test("versão atual não exibe botão de atualização",async()=>{const x=updates({revision:61});await tick();assert.equal(x.map["ps-update-banner"].hidden,true);assert.match(x.map["ps-update-status"].textContent,/atualizado/);});
function reminder(){
 const ids=["ps-reminder-settings","ps-reminder-time","ps-reminder-toggle","ps-reminder-calendar","ps-reminder-status","ps-reminder-banner","ps-reminder-dismiss"];
 const map=Object.fromEntries(ids.map(k=>[k,el()])),ls=storage(),alerts=[],downloads=[],ics=[];
 let requests=0;const fixed=new Date(2026,11,16,8,30,0);
 class FakeDate extends Date{constructor(...args){super(...(args.length?args:[fixed.getTime()]));}static now(){return fixed.getTime();}}
 const notification={permission:"default",async requestPermission(){requests++;this.permission="granted";return "granted";}};
 const window={isSecureContext:true,Notification:notification,crypto:{randomUUID:()=>"test-uid"},addEventListener(){}};
 const navigator={serviceWorker:{getRegistration:async()=>({active:true,showNotification:async(...args)=>alerts.push(args),getNotifications:async()=>[]})}};
 const document={getElementById:id=>map[id],addEventListener(){},hidden:false,body:{append(){}},createElement:()=>{const a=el();a.click=()=>downloads.push(a.download);return a}};
 class FakeURL extends URL{static createObjectURL(blob){ics.push(blob.parts.join(""));return "blob:test"}static revokeObjectURL(){}}
 class FakeBlob{constructor(parts){this.parts=parts}}
 vm.runInNewContext(read("js/lembrete-sandrinha.js"),{document,window,navigator,location:{href:"https://example.test/PASSO-SEGURO/dashboard.html"},URL:FakeURL,Blob:FakeBlob,Date:FakeDate,Math,localStorage:ls,setTimeout:f=>f(),setInterval(){}});
 return {map,ls,alerts,downloads,ics,requests:()=>requests};
}
test("lembrete diário pede permissão só no toque, e avisa no máximo uma vez por dia",async()=>{
 const x=reminder();await tick();assert.equal(x.requests(),0);assert.equal(x.map["ps-reminder-time"].value,"08:00");
 await x.map["ps-reminder-toggle"].onclick();assert.equal(x.requests(),1);assert.equal(x.alerts.length,1);assert.equal(x.alerts[0][1].tag,"ps-lembrete-sandrinha");assert.equal(x.map["ps-reminder-banner"].hidden,false);
 x.map["ps-reminder-time"].handlers.change();await tick();assert.equal(x.alerts.length,1);
 await x.map["ps-reminder-toggle"].onclick();assert.equal(x.map["ps-reminder-banner"].hidden,true);
});
test("agenda gera ICS privado, recorrência diária e alarme sem dados pessoais",()=>{
 const x=reminder();x.map["ps-reminder-calendar"].onclick();
 assert.deepEqual(x.downloads,["Sandrinha_lembrete_diario.ics"]);
 const text=x.ics[0];assert.match(text,/DTSTART:20261217T080000\r\n/);assert.match(text,/RRULE:FREQ=DAILY\r\n/);assert.match(text,/BEGIN:VALARM\r\nTRIGGER:PT0M/);assert.match(text,/CLASS:PRIVATE/);
 assert.match(x.map["ps-reminder-status"].textContent,/confirme a repetição diária/);assert.equal(x.requests(),0);
});
test("dashboard e página pública expõem localizador e lembrete; a revisão é consistente",()=>{
 const dash=read("dashboard.html"),home=read("index.html"),release=JSON.parse(read("versao-app.json"));
 assert.match(dash,new RegExp('data-ps-update="'+release.revisao+'"'));assert.match(read("profissional.html"),new RegExp('data-ps-update="'+release.revisao+'"'));assert.match(dash,/id="ps-reminder-settings"/);assert.doesNotMatch(dash,/href="unidades.html/);assert.match(home,/href="unidades.html"/);
 assert.match(read("sw.js"),/\["ps-atualizacao-app","ps-lembrete-sandrinha","ps-atualizacao-teste"\]/);
});

test("painel profissional verifica versão ao abrir e retornar, avisa apenas com autorização e preserva a rota",async()=>{
 const x=updates({page:"profissional.html",permission:"granted",optin:true});
 await tick();assert.equal(x.count(),0);assert.equal(x.notifications.length,1);
 assert.equal(x.notifications[0][1].data.page,"profissional.html");
 assert.equal(x.map["ps-update-banner"].hidden,false);
 x.listeners.focus();await tick();assert.ok(x.fetches.length>1);assert.equal(x.notifications.length,1);
 x.confirm();x.map["ps-update-apply"].onclick();assert.equal(new URL(x.replaced[0]).pathname,"/PASSO-SEGURO/profissional.html");
 const p=read("profissional.html");assert.match(p,new RegExp('data-ps-update="'+JSON.parse(read("versao-app.json")).revisao+'"'));assert.match(p,/js\/atualizacoes\.js\?rev=\d+/);assert.match(p,/id="ps-update-banner"/);assert.match(p,new RegExp('data-ps-current-version>'+JSON.parse(read("versao-app.json")).revisao+'<'));
});
test("notificação abre o painel profissional, não desvia para o paciente e rejeita destino arbitrário",async()=>{
 const events={},opened=[],focused=[];
 const self={registration:{scope:"https://example.test/PASSO-SEGURO/"},addEventListener:(n,f)=>(events[n]??=[]).push(f),clients:{matchAll:async()=>[{url:"https://example.test/PASSO-SEGURO/dashboard.html",focus:async()=>focused.push("paciente")},{url:"https://example.test/PASSO-SEGURO/profissional.html",focus:async()=>focused.push("profissional")}],openWindow:async url=>opened.push(url)}};
 vm.runInNewContext(read("sw.js"),{self,URL});
 async function click(page){let wait;const evt={notification:{tag:"ps-atualizacao-app",data:{page},close(){}},waitUntil:p=>wait=p};for(const fn of events.notificationclick)fn(evt);await wait;}
 await click("profissional.html");assert.deepEqual(focused,["profissional"]);assert.deepEqual(opened,[]);
 await click("https://outside.example/");assert.deepEqual(opened,["https://example.test/PASSO-SEGURO/index.html"]);
});

test("aviso de versão já instalada sobrevive à reabertura até ser dispensado; teste não altera deduplicação",async()=>{
 const x=updates({revision:70,build:70,seen:69,permission:"granted",optin:true,active:false});
 await tick();assert.equal(x.map["ps-update-banner"].hidden,false);assert.match(x.map["ps-update-message"].textContent,/atualizado para a versão 70/);assert.equal(x.notifications.length,0);
 const y=updates({revision:70,build:70,permission:"granted",storageInstance:x.ls});await tick();
 assert.equal(y.notifications.length,1);assert.equal(y.map["ps-update-banner"].hidden,false);assert.equal(y.map["ps-update-apply"].hidden,true);
 await y.map["ps-update-test"].onclick();assert.equal(y.notifications.length,2);assert.equal(y.notifications[1][1].tag,"ps-atualizacao-teste");
 assert.equal(y.ls.getItem("ps-app-version-notified-v1"),"70");
 y.map["ps-update-dismiss"].onclick();assert.equal(y.map["ps-update-banner"].hidden,true);
 await y.map["ps-update-check"].onclick();assert.equal(y.map["ps-update-banner"].hidden,true);assert.equal(y.notifications.length,2);
});

test("atualização tem ação no próprio menu e confirmação, além do banner",async()=>{const x=updates();await tick();assert.equal(x.map["ps-update-apply-settings"].hidden,false);x.map["ps-update-apply-settings"].onclick();assert.equal(x.replaced.length,0);x.confirm();x.map["ps-update-apply-settings"].onclick();assert.equal(x.replaced.length,1);assert.equal(new URL(x.replaced[0]).searchParams.get("atualizacao"),"62");const y=updates({revision:61});await tick();assert.equal(y.map["ps-update-apply-settings"].hidden,true);});
