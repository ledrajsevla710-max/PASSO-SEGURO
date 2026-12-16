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
function updates({revision=55,permission="default",optin=false}={}){
 const settings=el({psUpdate:"54"}),map=Object.fromEntries(["ps-update-banner","ps-update-message","ps-update-apply","ps-update-status","ps-update-permission","ps-update-check","ps-update-toggle"].map(k=>[k,el()]));
 const notifications=[],fetches=[],replaced=[],ls=storage();let permCalls=0,confirmed=false;
 if(optin)ls.setItem("ps-app-update-notify-v1","1");
 const notification={permission,async requestPermission(){permCalls++;this.permission="granted";return "granted"}};
 const window={Notification:notification,isSecureContext:true,confirm:()=>confirmed,addEventListener(){}};
 const navigator={serviceWorker:{getRegistration:async()=>({active:true,showNotification:async(...args)=>notifications.push(args),getNotifications:async()=>[]})}};
 const document={querySelector:()=>settings,getElementById:id=>map[id],addEventListener(){},hidden:false};
 const location={href:"https://example.test/PASSO-SEGURO/dashboard.html#inspecao",replace:url=>replaced.push(url)};
 const fetch=async(url,opt)=>{fetches.push([url.href,opt]);return {ok:true,json:async()=>({revisao:revision})};};
 vm.runInNewContext(read("js/atualizacoes.js"),{document,window,navigator,location,fetch,URL,localStorage:ls,setInterval(){}});
 return {map,notifications,fetches,replaced,ls,count:()=>permCalls,confirm:()=>{confirmed=true}};
}
test("verifica atualização sem recarregar ou pedir permissão automaticamente",async()=>{
 const x=updates();await tick();assert.equal(x.count(),0);assert.equal(x.notifications.length,0);assert.equal(x.map["ps-update-banner"].hidden,false);
 assert.equal(x.fetches[0][0],"https://example.test/PASSO-SEGURO/versao-app.json");assert.equal(x.fetches[0][1].cache,"no-store");
 x.map["ps-update-apply"].onclick();assert.equal(x.replaced.length,0);
 x.confirm();x.map["ps-update-apply"].onclick();assert.equal(new URL(x.replaced[0]).hash,"#inspecao");assert.equal(new URL(x.replaced[0]).searchParams.get("atualizacao"),"55");
});
test("avisos de atualização opt-in, sem repetição e sem dados de saúde",async()=>{
 const x=updates();await tick();await x.map["ps-update-toggle"].onclick();
 assert.equal(x.count(),1);assert.equal(x.notifications.length,1);assert.equal(x.notifications[0][1].tag,"ps-atualizacao-app");
 await x.map["ps-update-check"].onclick();assert.equal(x.notifications.length,1);
 await x.map["ps-update-toggle"].onclick();assert.equal(x.ls.getItem("ps-app-update-notify-v1"),"0");
});
test("versão atual não exibe botão de atualização",async()=>{const x=updates({revision:54});await tick();assert.equal(x.map["ps-update-banner"].hidden,true);assert.match(x.map["ps-update-status"].textContent,/atualizado/);});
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
 assert.equal(release.revisao,54);assert.match(dash,/data-ps-update="54"/);assert.match(dash,/id="ps-reminder-settings"/);assert.match(dash,/href="unidades.html\?origem=paciente"/);assert.match(home,/href="unidades.html"/);
 assert.match(read("sw.js"),/\["ps-atualizacao-app","ps-lembrete-sandrinha"\]/);
});
