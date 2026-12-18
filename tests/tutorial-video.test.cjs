const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const read = p => fs.readFileSync(p,"utf8");
test("vídeo adicionado às duas páginas iniciais sem substituir o conteúdo",()=>{
  const home=read("index.html"), dash=read("dashboard.html");
  for(const html of [home,dash]){
    assert.match(html, /<video\b[^>]*\bcontrols\b[^>]*\bplaysinline\b[^>]*preload="none"/);
    assert.doesNotMatch(html.match(/<video\b[^>]*>/)[0],/\bautoplay\b/);
    assert.match(html,/poster="assets\/videos\/sandrinha-tutorial-capa.jpg"/);
    assert.match(html,/src="assets\/videos\/sandrinha-tutorial.mp4" type="video\/mp4"/);
    assert.match(html,/css\/tutorial-video.css\?rev=77/);
  }
  assert.ok(home.indexOf('id="video-sandrinha"') < home.indexOf('id="conheca-telas"'));
  assert.match(home,/id="ps-tutorial-titulo"/);
  assert.match(home,/id="ps-cuidador-tutorial-titulo"/);
  assert.ok(dash.indexOf('id="video-sandrinha"')<dash.indexOf('id="ps-calendario"'));
  assert.match(dash,/ps-welcome-sandrinha/);
  assert.match(dash,/id="form-inspecao"/);
  assert.match(dash,/js\/tutorial-video.js\?rev=77/);
  assert.ok(fs.statSync("assets/videos/sandrinha-tutorial.mp4").size>1000000);
  assert.ok(fs.statSync("assets/videos/sandrinha-tutorial-capa.jpg").size>1000);
});
test("pausa ao trocar de módulo ou ocultar a aba, sem iniciar reprodução",()=>{
  let cb, visibility, pauses=0, active=true;
  const home={classList:{contains:()=>active}}, video={pause:()=>pauses++};
  const document={getElementById:()=>home,querySelector:()=>video,hidden:false,addEventListener:(_,fn)=>visibility=fn};
  class MutationObserver{constructor(fn){cb=fn} observe(target,opts){assert.equal(target,home);assert.equal(opts.attributeFilter[0],"class")}}
  vm.runInNewContext(read("js/tutorial-video.js"),{document,MutationObserver});
  cb();assert.equal(pauses,0);active=false;cb();assert.equal(pauses,1);
  active=true;document.hidden=true;visibility();assert.equal(pauses,2);
});
