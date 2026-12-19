const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");const read=n=>fs.readFileSync(n,"utf8");
test("opções de exclusão e senha somente em configurações de conta autenticadas",()=>{
 const admin=read("admin.html"),pre=admin.split('<section id="painel" hidden>')[0],panel=admin.split('<section id="painel" hidden>')[1];
 assert.doesNotMatch(pre,/href="excluir-conta.html"|modo=alterar/);assert.match(panel,/<details id="ps-admin-conta-config"[^>]*><summary>Segurança da conta<\/summary>/);
 assert.doesNotMatch(read("senha.html"),/href="excluir-conta.html"/);assert.doesNotMatch(read("cadastro-profissional.html"),/href="excluir-conta.html"/);
 const patient=read("dashboard.html");assert.doesNotMatch(patient.split('id="page-perfil"')[0],/href="excluir-conta.html"|modo=alterar/);assert.match(patient,/<details id="ps-paciente-conta-config"[^>]*>/);
 const prof=read("profissional.html");assert.match(prof,/<details id="ps-prof-gate-conta"[^>]*hidden>/);assert.match(prof.split('id="secao-perfil"')[1],/<details id="ps-prof-conta-config"[^>]*>/);
 const cuid=read("cuidador.html");assert.match(cuid.split('id="ps-cuidador-conta" hidden')[1],/<details id="ps-cuidador-conta-config"/);
});
test("avisos de vínculo aparecem apenas no perfil profissional, recolhidos",()=>{const prof=read("profissional.html"),[before,profile]=prof.split('id="secao-perfil"');assert.doesNotMatch(before,/id="ps-push-controles"|Notificações de vínculo/);assert.match(profile,/<details class="ps-config-grupo card-profissional"><summary>Notificações<\/summary>/);assert.match(profile,/id="ps-push-controles" data-role="profissional"/);assert.equal((prof.match(/id="ps-push-controles"/g)||[]).length,1);});
test("revisão do manifesto coincide com o texto das configurações",()=>{const rev=JSON.parse(read("versao-app.json")).revisao;for(const file of ["dashboard.html","profissional.html"]){const s=read(file);assert.match(s,new RegExp('data-ps-update="'+rev+'"'));assert.match(s,new RegExp('data-ps-current-version>'+rev+'<'));assert.doesNotMatch(s,/Versão 79/);assert.match(s,/id="ps-update-apply-settings" hidden/);}});
