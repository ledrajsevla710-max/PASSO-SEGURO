/* Correções ortográficas determinísticas e locais; automação restrita a palavras inequívocas.
 * Não envia texto a serviços externos, não interpreta, resume nem faz diagnóstico. */
(function(root){
"use strict";
const dic=Object.freeze({
 "estomaterpia":"estomaterapia","estomatoterapia":"estomaterapia","estomoterapia":"estomaterapia",
 "amputacao":"amputação","amputacoes":"amputações","amputaçao":"amputação",
 "pododactilo":"pododáctilo","pododactilos":"pododáctilos","pododáctillo":"pododáctilo",
 "artelho":"artelho","transmetatarsica":"transmetatársica","tarsometatarsica":"tarsometatársica",
 "mediotarsica":"mediotársica","calcaneo":"calcâneo","falange":"falange",
 "inspecao":"inspeção","inspecoes":"inspeções","avaliaçao":"avaliação","avaliacao":"avaliação",
 "avaliacoes":"avaliações","observacao":"observação","observacoes":"observações",
 "orientacao":"orientação","orientacoes":"orientações","cicatrizacao":"cicatrização",
 "alteracao":"alteração","alteracoes":"alterações","hipertensao":"hipertensão",
 "pressao":"pressão","sensibilidade":"sensibilidade","infeccao":"infecção",
 "inflamacao":"inflamação","ulcera":"úlcera","ulceras":"úlceras","lesao":"lesão",
 "lesoes":"lesões","secrecao":"secreção","edemaciado":"edemaciado",
 "medicacao":"medicação","medicacoes":"medicações","ambulatorio":"ambulatório",
 "enfermagem":"enfermagem","regiao":"região","regioes":"regiões",
 "protecao":"proteção","prevencao":"prevenção","encaminhameto":"encaminhamento",
 "pacinte":"paciente","pacietne":"paciente","acompanhamento":"acompanhamento"
});
function analisar(texto){
 const changes=[];
 const corrected=texto.replace(/[\p{L}\p{M}]+/gu,word=>{
   const key=word.toLocaleLowerCase("pt-BR");if(!Object.prototype.hasOwnProperty.call(dic,key))return word;let replacement=dic[key];
   if(word===word.toLocaleUpperCase("pt-BR"))replacement=replacement.toLocaleUpperCase("pt-BR");
   else if(word[0]===word[0].toLocaleUpperCase("pt-BR"))replacement=replacement[0].toLocaleUpperCase("pt-BR")+replacement.slice(1);
   if(replacement!==word)changes.push({de:word,para:replacement});return replacement;
 });
 return {corrected,changes};
}
function mount(campo,host){
 if(!campo||!host)return null;
 // Não aciona o corretor remoto do navegador; a revisão abaixo roda neste dispositivo.
 campo.spellcheck=false;campo.lang="pt-BR";campo.setAttribute("autocorrect","off");campo.setAttribute("autocapitalize","sentences");
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const box=el("div");box.className="ps-revisor-clinico";
 const review=el("button","Revisar ortografia");review.type="button";review.className="ps-revisor-btn";
 const undo=el("button","Desfazer correção");undo.type="button";undo.className="ps-revisor-btn ps-revisor-undo";undo.hidden=true;
 const status=el("p");status.className="ps-revisor-status";status.setAttribute("role","status");
 const panel=el("div");panel.hidden=true;panel.className="ps-revisor-proposta";
 const list=el("ul"),apply=el("button","Aplicar correções"),cancel=el("button","Manter texto");apply.type=cancel.type="button";apply.className="ps-revisor-btn ps-revisor-aplicar";cancel.className="ps-revisor-btn";
 panel.append(el("p","Confira as sugestões antes de aplicar:"),list,apply,cancel);box.append(status,undo,review,panel);host.append(box);
 let snapshot=null,proposal=null,lastAuto=null;
 function reset(){snapshot=null;proposal=null;lastAuto=null;undo.hidden=true;panel.hidden=true;list.replaceChildren();status.textContent="";}
 // Somente ao terminar uma única palavra, sem alterar números, abreviações ou negação.
 const normalize=w=>w.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR");
 const safeTypos=new Set(["estomaterpia","pododáctillo","encaminhameto","pacinte","pacietne"]);
 campo.addEventListener("input",e=>{
  reset();
  if(!e||e.isComposing||campo.disabled||!["insertText","insertLineBreak","insertParagraph"].includes(e.inputType)||typeof campo.selectionStart!=="number"||campo.selectionStart!==campo.selectionEnd)return;
  const end=campo.selectionStart,before=campo.value.slice(0,end);
  const m=before.match(/(?:^|\s)([\p{L}\p{M}]+)(\s)$/u);if(!m)return;
  const word=m[1],key=word.toLocaleLowerCase("pt-BR"),change=analisar(word);
  if(!change.changes.length||!(normalize(word)===normalize(change.corrected)||safeTypos.has(key)))return;
  const start=end-m[2].length-word.length,old=campo.value,next=old.slice(0,start)+change.corrected+old.slice(start+word.length);
  if(campo.maxLength>0&&next.length>campo.maxLength)return;
  campo.value=next;const cursor=end+change.corrected.length-word.length;campo.setSelectionRange?.(cursor,cursor);
  lastAuto={old,next,end};undo.hidden=false;status.textContent="Ortografia: "+word+" → "+change.corrected+".";
 });
 undo.onclick=()=>{if(!lastAuto||campo.disabled||campo.value!==lastAuto.next){reset();return;}const {old,end}=lastAuto;campo.value=old;campo.setSelectionRange?.(end,end);reset();status.textContent="Correção desfeita.";campo.focus?.();};
 review.onclick=()=>{reset();if(campo.disabled)return;const value=campo.value;if(!value.trim()){status.textContent="Digite um texto para revisar.";return;}const data=analisar(value);if(!data.changes.length){status.textContent="Nenhuma correção do dicionário local foi encontrada. Revise o texto antes de salvar.";return;}if(campo.maxLength>0&&data.corrected.length>campo.maxLength){status.textContent="As sugestões ultrapassam o limite de texto; revise manualmente.";return;}snapshot=value;proposal=data.corrected;for(const item of new Map(data.changes.map(c=>[c.de,c])).values())list.append(el("li",item.de+" → "+item.para));panel.hidden=false;};
 apply.onclick=()=>{if(snapshot===null||campo.value!==snapshot||campo.disabled){reset();return;}campo.value=proposal;reset();status.textContent="Correções aplicadas. Confira o registro antes de salvar.";};
 cancel.onclick=reset;
 return {reset};
}
root.PassoSeguroRevisorClinico={analisar,mount};
})(typeof window!=="undefined"?window:globalThis);
