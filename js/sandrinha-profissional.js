/* Sandrinha — apoio documental local, sem modelo remoto.
 * Distingue relato, histórico e formulário; não interpreta imagens nem infere achados. */
(function(root){
"use strict";
const asText=v=>typeof v==="string"?v.trim():"";
function inspectionText(context){
 const i=context?.inspecoes;
 if(!i||i.estado!=="disponivel")return "Inspeções compartilhadas indisponíveis nesta consulta.";
 if(!i.total)return "Nenhuma inspeção compartilhada localizada.";
 return "Inspeções consultadas: "+i.total+(i.limitado?" (consulta limitada)":"")+", "+i.alteracoes+" com alteração relatada.";
}
function historyText(context){
 const latest=summary(context).latest;
 const date=asText(latest?.data)||(/^(\d{2}\/\d{2}\/\d{4})/u.exec(asText(context?.anterior))?.[1]||"");
 return date?"Último atendimento registrado: "+date+".":context?.historico?"Nenhum atendimento anterior localizado.":"";
}
function classificationText(context){
 const current=asText(context?.classificacaoAtual);
 if(context?.classificacaoAlterada)return (current?"Classificação selecionada: "+current+". ":"")+"Diverge do registro anterior; conferir nível, lado e detalhamento.";
 // A classificação já consta em campos próprios: não copiá-la outra vez na observação.
 return !context?.anterior&&current?"Classificação do formulário: "+current+" (a conferir).":"";
}
function suggestions(context){
 const i=context?.inspecoes,items=[];
 if(i?.estado==="disponivel"&&i.total>0){
  items.push(i.alteracoes>0?"Revisar as alterações relatadas e sua evolução com o paciente.":"Conferir as regiões observadas e as dificuldades de autocuidado.");
 }else items.push("Conferir o relato e os registros disponíveis com o paciente.");
 if(context?.anterior)items.push("Revisar o plano do último atendimento.");
 if(context?.classificacaoAlterada)items.push("Conferir a classificação divergente.");
 items.push(asText(context?.retorno)?"Validar as orientações e o retorno informado.":"Registrar as orientações e o retorno definidos pelo profissional.");
 return "Acompanhamento sugerido: "+items.join(" ");
}
function draft(context){
 if(!context)return "";
 const notes=asText(context.observacoes),retorno=asText(context.retorno);
 return [
  historyText(context),
  context.inspecoes?inspectionText(context):"",
  classificationText(context),
  context.inspecoes?suggestions(context):"",
  notes?"Observações do profissional: "+notes:"",
  retorno?"Retorno informado: "+retorno:""
 ].filter(Boolean).join("\n\n");
}
function soap(context){
 if(!context)return "";
 const notes=asText(context.observacoes),retorno=asText(context.retorno);
 return [
  "S — Subjetivo"+(context.inspecoes?"\n"+inspectionText(context):""),
  "O — Objetivo",
  "A — Avaliação",
  "P — Plano"+(context.inspecoes?"\n"+suggestions(context):"")+(retorno?"\nRetorno informado: "+retorno:""),
  historyText(context),classificationText(context),
  notes?"Observações já digitadas: "+notes:""
 ].filter(Boolean).join("\n\n");
}
function pending(context){
 if(!context)return [];
 const f=context.campos||{},items=[];
 if(!asText(context.relato))items.push("Relato do perfil não disponível.");
 if(context.classificacaoAlterada)items.push("Classificação do formulário diverge da anterior; confira antes de registrar.");
 if(f.situacao==="nao_sei"||!f.situacao)items.push("Histórico de amputação ainda não definido.");
 if(f.situacao==="sim"){
  if(!f.lado||f.lado==="nao_sei")items.push("Lado ainda não definido.");
  if(!f.nivel||f.nivel==="nao_sei")items.push("Nível anatômico ainda não definido.");
  if(!asText(f.localizacao))items.push("Detalhamento anatômico em branco.");
 }
 return items;
}
function summary(context){
 const entries=Array.isArray(context?.historico)?context.historico:[];
 return {count:entries.length,limit:entries.length===50,latest:entries[0]||null,recent:entries.slice(0,3)};
}
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n;};
function mount(host,field,getContext){
 const card=el("section");card.className="ps-sandrinha-prof";
 const header=el("div");header.className="ps-sandrinha-prof-header";
 const img=el("img");img.src="assets/sandrinha-expressoes-dica.png";img.alt="";img.loading="lazy";
 const copy=el("div");copy.append(el("h4","Sandrinha · Assistente de registro"),el("p","Prepare um acompanhamento com base no relato e nos registros disponíveis."));
 header.append(img,copy);
 const overview=el("div");overview.className="ps-sandrinha-overview";overview.hidden=true;
 const count=el("strong"),last=el("p"),inspectionInfo=el("p");last.className="ps-sandrinha-last";
 const details=el("details"),historyList=el("ul");details.append(el("summary","Atendimentos recentes"),historyList);
 const inspections=el("details"),inspectionList=el("ul");inspections.append(el("summary","Inspeções recentes · consultar"),inspectionList);
 const missing=el("details"),missingTitle=el("summary","Conferir preenchimento"),missingList=el("ul");
 missing.append(missingTitle,missingList,el("p","Os campos pendentes não são alertas clínicos e não impedem o registro."));
 overview.append(count,last,inspectionInfo,details,inspections,missing);
 const formatLabel=el("label","Formato do acompanhamento"),format=el("select");
 for(const [value,label] of [["narrativa","Narrativa"],["soap","SOAP — Subjetivo, Objetivo, Avaliação e Plano"]]){const o=el("option",label);o.value=value;format.append(o);}
 format.value="narrativa";formatLabel.append(format);
 const generate=el("button","Gerar sugestão de acompanhamento");generate.type="button";generate.className="botao-profissional";
 const panel=el("div");panel.className="ps-sandrinha-prof-draft";panel.hidden=true;
 const instructions=el("p");instructions.className="ps-sandrinha-instructions";
 const label=el("label","Rascunho editável");const preview=el("textarea");preview.maxLength=2000;preview.rows=6;label.append(preview);
 const length=el("p");length.className="ps-sandrinha-length";length.setAttribute("aria-live","off");
 const actions=el("div");actions.className="ps-sandrinha-prof-actions";
 const apply=el("button","Validar e inserir no rascunho");apply.type="button";apply.className="botao-profissional";
 const discard=el("button","Descartar");discard.type="button";discard.className="ps-vinculo-secundario";
 const status=el("p");status.setAttribute("role","status");status.className="ps-sandrinha-prof-status";
 actions.append(apply,discard);panel.append(instructions,label,length,actions);card.append(header,overview,formatLabel,generate,panel,status);host.append(card);
 let source=null,lastInserted=null,originalNotes="",generatedText="",reusable=false,generatedFresh=false;
 function closeDraft(){source=null;generatedText="";generatedFresh=false;preview.value="";panel.hidden=true;status.textContent="";}
 function reset(){closeDraft();lastInserted=null;originalNotes="";reusable=false;overview.hidden=true;count.textContent="";last.textContent="";inspectionInfo.textContent="";historyList.replaceChildren();inspectionList.replaceChildren();missingList.replaceChildren();details.open=false;inspections.open=false;missing.open=false;format.value="narrativa";generate.disabled=true;}
 function refresh(){
  const context=getContext();
  if(!context||field.disabled){overview.hidden=true;generate.disabled=true;return;}
  generate.disabled=false;overview.hidden=false;
  const stats=summary(context),items=pending(context);
  count.textContent=stats.count?(stats.limit?"50 registros recentes":stats.count+(stats.count===1?" atendimento registrado":" atendimentos registrados")):"Nenhum atendimento registrado";
  last.textContent=stats.latest?"Último registro: "+asText(stats.latest.data):"";
  const i=context.inspecoes;inspectionInfo.textContent=i?inspectionText(context):"";
  const recent=i?.estado==="disponivel"&&Array.isArray(i.registros)?i.registros:[];
  inspections.hidden=!recent.length;inspectionList.replaceChildren(...recent.map(rec=>el("li",asText(rec.data)+" — "+(rec.alteracao===true?"alteração relatada":rec.alteracao===false?"sem alteração relatada (não confirma normalidade)":"não informado")+(asText(rec.trecho)?" · Trecho: "+asText(rec.trecho):""))));
  details.hidden=!stats.recent.length;
  historyList.replaceChildren(...stats.recent.map(rec=>el("li",asText(rec.data)+" — "+asText(rec.resumo))));
  missingTitle.textContent=items.length?items.length+(items.length===1?" item a conferir":" itens a conferir"):"Nenhuma pendência nos campos essenciais";
  missingList.replaceChildren(...items.map(item=>el("li",item)));missing.hidden=!items.length;
 }
 function updateLength(){
  const limit=field.maxLength>0?Math.min(field.maxLength,preview.maxLength):preview.maxLength;
  length.textContent=preview.value.length+" / "+limit+" caracteres";
  apply.disabled=!preview.value.trim()||preview.value.length>limit;
 }
 preview.addEventListener("input",updateLength);
 generate.onclick=()=>{
  closeDraft();const context=getContext();if(!context||field.disabled){status.textContent="Selecione um paciente autorizado.";return;}
  const notes=asText(context.observacoes);
  // Regerar sem repetir um rascunho recém inserido. Se houve edição, preserva o texto.
  const alreadyFormatted=/^(?:S — Subjetivo|Último atendimento registrado:|Nenhum atendimento anterior localizado|Inspeções consultadas:|Inspeções compartilhadas indisponíveis|Nenhuma inspeção compartilhada localizada|Classificação selecionada:|Classificação do formulário:|Acompanhamento sugerido:|Relato informado pelo paciente:|Avaliação anterior registrada \(histórico, não avaliação atual\):|Dados preenchidos neste atendimento \(a conferir\):|Observações do profissional:)/u.test(notes);
  const canRegenerate=reusable&&lastInserted!==null&&notes===lastInserted;
  const keepText=!canRegenerate&&(alreadyFormatted||(lastInserted!==null&&notes===lastInserted));
  const cleanContext={...context,observacoes:canRegenerate?originalNotes:notes};
  const text=keepText?notes:(format.value==="soap"?soap(cleanContext):draft(cleanContext));
  if(!text){status.textContent="Preencha ou consulte informações antes de gerar o rascunho.";return;}
  source=JSON.stringify(context);originalNotes=cleanContext.observacoes;generatedText=text;generatedFresh=!keepText;preview.value=text;panel.hidden=false;updateLength();
  instructions.textContent=format.value==="soap"?"Complete O, A e P conforme sua avaliação; os dados do formulário não são achados confirmados.":"Rascunho breve. Os detalhes permanecem disponíveis no histórico; confirme o plano antes de registrar.";
  status.textContent=apply.disabled?"Reduza o texto até o limite antes de inserir. Nenhuma informação foi cortada.":"Revise a sugestão antes de inserir.";
 };
 discard.onclick=closeDraft;
 apply.onclick=()=>{
  const context=getContext();
  if(!source||!context||JSON.stringify(context)!==source||field.disabled){closeDraft();status.textContent="Os dados mudaram. Gere novamente com o registro atual.";return;}
  const text=preview.value.trim();if(!text||text.length>preview.maxLength||(field.maxLength>0&&text.length>field.maxLength)){status.textContent="Confira o texto e o limite do registro.";return;}
  reusable=generatedFresh&&text===generatedText.trim();lastInserted=text;field.value=text;field.dispatchEvent?.(new Event("input",{bubbles:true}));closeDraft();status.textContent="Rascunho inserido. Revise e use Registrar atendimento para salvar.";
 };
 return {reset,refresh};
}
root.PassoSeguroSandrinhaProfissional={draft,soap,pending,summary,inspectionText,suggestions,mount};
})(typeof window!=="undefined"?window:globalThis);
