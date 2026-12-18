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
 const undo=el("button","Desfazer correção");undo.type="button";undo.className="ps-revisor-btn ps-revisor-undo";undo.hidden=true;
 const status=el("p");status.className="ps-revisor-status";status.setAttribute("role","status");
 box.hidden=true;box.append(status,undo);host.append(box);
 let lastAuto=null;
 function reset(){lastAuto=null;undo.hidden=true;box.hidden=true;status.textContent="";}
 // Somente ao terminar uma única palavra, sem alterar números, abreviações ou negação.
 const normalize=w=>w.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR");
 const safeTypos=new Set(["estomaterpia","pododáctillo","encaminhameto","pacinte","pacietne"]);
 campo.addEventListener("input",e=>{
  reset();
  if(!e||e.isComposing||campo.disabled||!["insertText","insertLineBreak","insertParagraph"].includes(e.inputType)||typeof campo.selectionStart!=="number"||campo.selectionStart!==campo.selectionEnd)return;
  const end=campo.selectionStart,before=campo.value.slice(0,end);
  const m=before.match(/(?:^|\s)([\p{L}\p{M}]+)([\s.,;:!?])$/u);if(!m)return;
  const word=m[1],key=word.toLocaleLowerCase("pt-BR"),change=analisar(word);
  if(!change.changes.length||!(normalize(word)===normalize(change.corrected)||safeTypos.has(key)))return;
  const start=end-m[2].length-word.length,old=campo.value,next=old.slice(0,start)+change.corrected+old.slice(start+word.length);
  if(campo.maxLength>0&&next.length>campo.maxLength)return;
  campo.value=next;const cursor=end+change.corrected.length-word.length;campo.setSelectionRange?.(cursor,cursor);
  lastAuto={old,next,end};box.hidden=false;undo.hidden=false;status.textContent="Ortografia: "+word+" → "+change.corrected+".";
 });
 undo.onclick=()=>{if(!lastAuto||campo.disabled||campo.value!==lastAuto.next){reset();return;}const {old,end}=lastAuto;campo.value=old;campo.setSelectionRange?.(end,end);reset();campo.focus?.();};
 return {reset};
}
root.PassoSeguroRevisorClinico={analisar,mount};
})(typeof window!=="undefined"?window:globalThis);
