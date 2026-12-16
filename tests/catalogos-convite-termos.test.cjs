const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('catalogo profissional não exige publicação manual e paciente conserva opção pessoal',()=>{
 const sql=read('docs/sql/catalogos-convite-cuidador.sql');
 assert.match(sql,/after insert or update of status/);
 assert.match(sql,/new.status='ativo'/);
 assert.match(sql,/publicado=false/);
 assert.doesNotMatch(read('js/profissional.js'),/Publicar meu perfil|Retirar meu perfil/);
 assert.match(read('cadastro.html'),/id="catalogo-paciente"/);
 assert.doesNotMatch(read('cadastro.html'),/id="catalogo-paciente"[^>]*\bchecked\b/);
 assert.match(read('js/equipe-saude.js'),/publicar_paciente/);
});
test('convite compartilhável com mensagem genérica e correção restrita ao dono pendente',()=>{
 const js=read('js/cuidador.js'),sql=read('docs/sql/catalogos-convite-cuidador.sql');
 assert.match(js,/https:\/\/wa.me\/\?text=/);
 assert.match(js,/mailto:/);
 assert.match(js,/ps_corrigir_convite_cuidador/);
 assert.match(sql,/paciente_id=auth.uid\(\) and status='pendente'/);
 assert.match(js,/não envia e-mail automaticamente/i);
});
test('novos cadastros têm termos versionados e aceite privado',()=>{
 const v='2026-12-16-r59';
 for(const [html,js] of [['cadastro.html','js/auth.js'],['cadastro-profissional.html','js/cadastro-profissional.js'],['cuidador.html','js/cuidador.js']]){
  assert.match(read(html),/termos-privacidade\.html/);
  assert.ok(read(js).includes(v));
 }
 assert.ok(read('termos-privacidade.html').includes(v));
 const sql=read('docs/sql/catalogos-convite-cuidador.sql');
 assert.match(sql,/aceites_termos enable row level security/);
 assert.match(sql,/revoke all on ps_privado.aceites_termos from public,anon,authenticated/);
});
