const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs");
const read = p => fs.readFileSync(p,"utf8");
test("vídeo permanece exclusivamente antes do login sem substituir o conteúdo",()=>{
  const home=read("index.html"), dash=read("dashboard.html");
  for(const html of [home]){
    assert.match(html, /<video\b[^>]*\bcontrols\b[^>]*\bplaysinline\b[^>]*preload="none"/);
    assert.doesNotMatch(html.match(/<video\b[^>]*>/)[0],/\bautoplay\b/);
    assert.match(html,/poster="assets\/videos\/sandrinha-tutorial-capa.jpg"/);
    assert.match(html,/src="assets\/videos\/sandrinha-tutorial.mp4" type="video\/mp4"/);
    assert.match(html,/css\/tutorial-video.css\?rev=77/);
  }
  assert.ok(home.indexOf('id="video-sandrinha"') < home.indexOf('id="conheca-telas"'));
  assert.match(home,/id="ps-tutorial-titulo"/);
  assert.match(home,/id="ps-cuidador-tutorial-titulo"/);
  assert.doesNotMatch(dash,/video-sandrinha|sandrinha-tutorial\.mp4|tutorial-video\.(?:js|css)/);
  assert.match(dash,/id="ps-calendario"/);
  assert.match(dash,/ps-welcome-sandrinha/);
  assert.match(dash,/id="form-inspecao"/);
  assert.ok(fs.statSync("assets/videos/sandrinha-tutorial.mp4").size>1000000);
  assert.ok(fs.statSync("assets/videos/sandrinha-tutorial-capa.jpg").size>1000);
});
test("narração e acolhimento permanecem no painel do paciente",()=>{
  assert.match(read("dashboard.html"),/ps-welcome-sandrinha/);
  assert.match(read("dashboard.html"),/id="ps-inspecao-guia"/);
  assert.match(read("dashboard.html"),/js\/inspecao-guiada\.js/);
  assert.match(read("dashboard.html"),/Aprenda com a Sandrinha/);
});
