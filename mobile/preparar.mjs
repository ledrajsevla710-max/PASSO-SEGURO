import {cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync, existsSync} from "node:fs";
import {resolve,join} from "node:path";
import {build} from "esbuild";
import assert from "node:assert/strict";
const root = resolve(process.env.PASSO_ROOT || "..");
assert(existsSync(join(root,"dashboard.html")));
rmSync("www",{recursive:true,force:true});
mkdirSync("www/vendor",{recursive:true});
for (const dir of ["js","assets","css"]) cpSync(join(root,dir),"www/"+dir,{
  recursive:true,filter:p=>!/[.](zip|sql|map|psd|bak)$/i.test(p)
});
for (const name of ["instalacao","push-cuidado","atualizacoes","lembrete-sandrinha"])
  rmSync("www/js/"+name+".js",{force:true});
cpSync("node_modules/@supabase/supabase-js/dist/umd/supabase.js","www/vendor/supabase.js");
for (const file of ["css/all.min.css","webfonts","LICENSE.txt"])
  cpSync("node_modules/@fortawesome/fontawesome-free/"+file,"www/vendor/fa/"+file,{recursive:true});
const web="https://ledrajsevla710-max.github.io/PASSO-SEGURO/";
for (const name of ["cuidador","cadastro-profissional","conta-senha"]) {
  const path="www/js/"+name+".js";
  const js=readFileSync(path,"utf8");
  const saida=js.replace(/new URL\(("(?:cuidador|cadastro-profissional|senha)\.html[^"]*"),location\.href\)/g,
    (_,page)=>'new URL('+page+',"'+web+'")');
  assert.notEqual(saida,js,name);
  writeFileSync(path,saida);
}
await build({entryPoints:["nativo.js"],bundle:true,format:"iife",outfile:"www/vendor/nativo.js",target:"chrome90"});
const pages=readdirSync(root).filter(p=>p.endsWith(".html"));
for (const page of pages) {
  const html=readFileSync(join(root,page),"utf8")
    .replace(/<script\b[^>]*src="js\/(?:instalacao|push-cuidado|atualizacoes|lembrete-sandrinha)\.js[^"]*"[^>]*>\s*<\/script>/gi,"")
    .replace(/<link\b[^>]*(?:manifest.webmanifest|fonts.googleapis.com|fonts.gstatic.com)[^>]*>/gi,"")
    .replaceAll("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2","vendor/supabase.js")
    .replaceAll("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css","vendor/fa/css/all.min.css")
    .replace(/<\/head>/i,'<script src="vendor/nativo.js" defer></script></head>');
  assert(html.includes("vendor/nativo.js"),page);
  assert(!/<script[^>]+src="(?:https?:|js\/instalacao)/i.test(html),page);
  for (const [,src] of html.matchAll(/(?:src|href)="((?:assets|css|js|vendor)\/[^"?#]+|[\w-]+\.html)/g))
    assert(pages.includes(src)||existsSync("www/"+src),page+" → "+src);
  writeFileSync("www/"+page,html);
}
console.log(pages.length+" telas preparadas para Android.");
