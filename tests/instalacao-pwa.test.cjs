const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"..");
const script=fs.readFileSync(path.join(root,"js/instalacao.js"),"utf8");
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.listeners={};this.hidden=false;this.classList={add(){}};this.disabled=false;}
 append(...n){this.children.push(...n)}
 replaceChildren(...n){this.children=n}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this.listeners[k]=f}
}
function boot({ua,standalone=false,mobile,displayMode=false}){
 const host=new Element("div"),events={},registration=[];
 const document={readyState:"complete",querySelectorAll:()=>[host],querySelector:()=>({href:"https://example.com/PASSO-SEGURO/manifest.webmanifest"}),createElement:t=>new Element(t)};
 const navigator={userAgent:ua,platform:"Linux",maxTouchPoints:1,standalone,userAgentData:{mobile},serviceWorker:{register:(...args)=>{registration.push(args);return Promise.resolve()}}};
 const window={matchMedia:()=>({matches:displayMode,addEventListener(){}}),isSecureContext:true,addEventListener:(k,f)=>events[k]=f};
 vm.runInNewContext(script,{document,navigator,window,URL,console});
 return{host,events,registration,button:host.children[0],details:host.children[1],status:host.children[2]};
}
(async()=>{
 const android=boot({ua:"Android Chrome",mobile:true});assert.equal(android.host.hidden,false);
 assert.equal(android.registration.length,1);assert.equal(String(android.registration[0][0]),"https://example.com/PASSO-SEGURO/sw.js");
 assert.equal(android.registration[0][1].scope,"https://example.com/PASSO-SEGURO/");assert.equal(android.registration[0][1].updateViaCache,"none");
 await android.button.listeners.click();assert.equal(android.details.hidden,false);assert.match(android.details.children[1].children[2].textContent,/Instalar app/);
 await android.button.listeners.click();assert.equal(android.details.hidden,true);
 let prompted=0,prevented=0;android.events.beforeinstallprompt({preventDefault(){prevented++},prompt(){prompted++;return Promise.resolve()},userChoice:Promise.resolve({outcome:"accepted"})});
 await android.button.listeners.click();assert.equal(prompted,1);assert.equal(prevented,1);assert.equal(android.status.hidden,false);
 android.events.appinstalled();assert.equal(android.host.hidden,true);
 const ios=boot({ua:"iPhone Safari",mobile:true});await ios.button.listeners.click();assert.equal(ios.details.hidden,false);
 assert.match(ios.details.children[1].children[0].textContent,/Safari/);assert.match(ios.details.children[1].children[2].textContent,/Tela de Início/);
 assert.equal(boot({ua:"iPhone",standalone:true}).host.hidden,true);
 assert.equal(boot({ua:"Android",displayMode:true}).host.hidden,true);
 assert.equal(boot({ua:"Desktop",mobile:false}).host.hidden,true);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,"manifest.webmanifest")));
 assert.equal(manifest.display,"standalone");assert.equal(manifest.start_url,"./index.html?app=1");
 assert.equal(manifest.scope,"./");assert.equal(manifest.id,"./");
 for(const icon of manifest.icons){const png=fs.readFileSync(path.join(root,icon.src));assert.equal(png.readUInt32BE(16),Number(icon.sizes.split("x")[0]));assert.equal(png.readUInt32BE(20),Number(icon.sizes.split("x")[1]));}
 for(const file of ["index.html","login.html","dashboard.html","cadastro.html","profissional.html","cuidador.html"]){const html=fs.readFileSync(path.join(root,file),"utf8");assert.match(html,/rel="manifest"/);assert.match(html,/data-ps-install hidden/);assert.match(html,/apple-touch-icon/);}
 // Worker não intercepta dados de saúde, APIs ou fotos. Apenas navegações GET no escopo.
 const handlers={},added=[],deleted=[],matches=[];let fail=false,network=0,claimed=false,waiting=false,fetchOptions=null;
 const self={registration:{scope:"https://example.com/PASSO-SEGURO/"},addEventListener:(k,f)=>handlers[k]=f,skipWaiting:async()=>{waiting=true},clients:{claim:async()=>{claimed=true}}};
 const cache={add:async r=>added.push(r.url),match:async u=>{matches.push(u);return {offline:true}}};
 const caches={open:async()=>cache,keys:async()=>["passo-seguro-offline-v0","passo-seguro-offline-v1","other-app"],delete:async k=>deleted.push(k)};
 vm.runInNewContext(fs.readFileSync(path.join(root,"sw.js"),"utf8"),{self,caches,URL,Request,Response,fetch:async(r,options)=>{network++;fetchOptions=options;if(fail)throw Error("offline");return {network:true}}});
 let wait;handlers.install({waitUntil:p=>wait=p});await wait;assert.deepEqual(added,["https://example.com/PASSO-SEGURO/offline.html"]);assert.equal(waiting,true);
 handlers.activate({waitUntil:p=>wait=p});await wait;assert.deepEqual(deleted,["passo-seguro-offline-v0"]);assert.equal(claimed,true);
 let response;const req=(method,mode,url)=>{response=null;handlers.fetch({request:{method,mode,url},respondWith:p=>response=p});return response};
 assert.equal(req("POST","cors","https://example.com/PASSO-SEGURO/api"),null);
 assert.equal(req("GET","cors","https://example.com/PASSO-SEGURO/photos/1"),null);
 assert.equal(req("GET","navigate","https://example.com/OTHER/"),null);
 assert.equal(req("GET","cors","https://db.supabase.co/rest/v1/inspecoes"),null);
 assert.deepEqual(await req("GET","navigate","https://example.com/PASSO-SEGURO/dashboard.html"),{network:true});assert.equal(matches.length,0);assert.equal(fetchOptions.cache,"no-store");
 fail=true;assert.deepEqual(await req("GET","navigate","https://example.com/PASSO-SEGURO/dashboard.html"),{offline:true});assert.deepEqual(matches,["https://example.com/PASSO-SEGURO/offline.html"]);assert.equal(added.length,1);
 console.log("PASS: instalação Android/iOS, ícones e manifesto, modo instalado, escopo e cache somente da página offline.");
})().catch(e=>{console.error(e);process.exitCode=1;});
