/* Sandrinha — apoio documental local, sem modelo remoto.
 * Distingue relato, histórico e formulário; não interpreta imagens nem infere achados. */
(function(root){
"use strict";
const asText=v=>typeof v==="string"?v.trim():"";
function inspectionText(context){
 const i=context?.inspecoes;
 if(!i||i.estado!=="disponivel")return "Inspeções compartilhadas: consulta indisponível; não foi possível verificá-las.";
 if(!i.total)return "Nenhuma inspeção compartilhada localizada nesta consulta (não confirma ausência de inspeções).";
 const parts=["Inspeções compartilhadas consultadas: "+i.total+(i.limitado?" (limite da consulta pode ter sido atingido)":"")+"; "+i.alteracoes+" com alteração relatada."];
 for(const r of i.registros||[]){
  const state=r.alteracao===true?"alteração relatada":r.alteracao===false?"sem alteração relatada (não confirma normalidade)":"situação não informada";
  parts.push(asText(r.data)+" — "+state+(asText(r.trecho)?" · Trecho do registro: "+asText(r.trecho):"")+".");
 }
 return parts.join("\n");
}
function suggestions(context){
 const i=context?.inspecoes,f=context?.campos||{},items=[];
 if(i?.estado==="disponivel"&&i.total>0){
  if(i.alteracoes>0)items.push("Revisar os relatos de alteração com o paciente e esclarecer localização, evolução e cobertura da inspeção; registrar o que for confirmado pelo profissional.");
  else items.push("Revisar as inspeções e as regiões efetivamente observadas, sem concluir normalidade pela ausência de relato de alteração.");
 }else items.push("Conferir com o paciente se houve inspeções não compartilhadas e registrar as informações disponíveis.");
 if(f.situacao==="sim")items.push("Confirmar se a classificação anatômica registrada permanece aplicável; atualizar apenas se necessário.");
 items.push("Investigar e registrar dificuldades relatadas na rotina de autocuidado; documentar o plano individual e as orientações definidos pelo profissional.");
 items.push(asText(context?.retorno)?"Conferir o retorno informado no formulário.":"Definir e registrar o retorno conforme a avaliação profissional.");
 return "Sugestão de acompanhamento — pontos para confirmar (não são condutas prescritas):\n"+items.map(x=>"• "+x).join("\n");
}
function draft(context){
 const report=asText(context?.relato),previous=asText(context?.anterior),current=asText(context?.atual),notes=asText(context?.observacoes),retorno=asText(context?.retorno);
 const parts=[];
 if(report)parts.push("Relato informado pelo paciente: "+report);
 if(previous)parts.push("Avaliação anterior registrada (histórico, não avaliação atual): "+previous);
 if(current)parts.push("Dados preenchidos neste atendimento (a conferir): "+current);
 if(context?.inspecoes)parts.push(inspectionText(context));
 if(notes)parts.push("Observações do profissional: "+notes);
 if(retorno)parts.push("Retorno informado no formulário: "+retorno);
 if(context?.inspecoes)parts.push(suggestions(context));
 return parts.join("\n\n");
}
function soap(context){
 if(!context)return "";
 const report=asText(context.relato),current=asText(context.atual),notes=asText(context.observacoes),retorno=asText(context.retorno);
 // Nenhum dado pré-carregado é transformado em achado objetivo ou avaliação.
 return [
  "S — Subjetivo"+(report?"\nRelato registrado no perfil do paciente: "+report:"")+(context.inspecoes?"\n"+inspectionText(context):""),
  "O — Objetivo",
  "A — Avaliação",
  "P — Plano"+(retorno?"\nRetorno informado no formulário: "+retorno:"")+(context.inspecoes?"\n"+suggestions(context):""),
  current?"Dados do formulário a conferir: "+current:"",
  notes?"Observações já digitadas (reorganize conforme sua avaliação): "+notes:""
 ].filter(Boolean).join("\n\n");
}
function pending(context){
 if(!context)return [];
 const f=context.campos||{},items=[];
 if(!asText(context.relato))items.push("Relato do perfil não disponível.");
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
 const details=el("details"),historyList=el("ul");details.append(el("summary","Registros recentes"),historyList);
 const missing=el("details"),missingTitle=el("summary","Conferir preenchimento"),missingList=el("ul");
 missing.append(missingTitle,missingList,el("p","Os campos pendentes não são alertas clínicos e não impedem o registro."));
 overview.append(count,last,inspectionInfo,details,missing);
 const formatLabel=el("label","Formato do acompanhamento"),format=el("select");
 for(const [value,label] of [["narrativa","Narrativa"],["soap","SOAP — Subjetivo, Objetivo, Avaliação e Plano"]]){const o=el("option",label);o.value=value;format.append(o);}
 format.value="narrativa";formatLabel.append(format);
 const generate=el("button","Gerar sugestão de acompanhamento");generate.type="button";generate.className="botao-profissional";
 const panel=el("div");panel.className="ps-sandrinha-prof-draft";panel.hidden=true;
 const instructions=el("p");instructions.className="ps-sandrinha-instructions";
 const label=el("label","Rascunho editável");const preview=el("textarea");preview.maxLength=2000;preview.rows=8;label.append(preview);
 const length=el("p");length.className="ps-sandrinha-length";length.setAttribute("aria-live","off");
 const actions=el("div");actions.className="ps-sandrinha-prof-actions";
 const apply=el("button","Validar e inserir no rascunho");apply.type="button";apply.className="botao-profissional";
 const discard=el("button","Descartar");discard.type="button";discard.className="ps-vinculo-secundario";
 const status=el("p");status.setAttribute("role","status");status.className="ps-sandrinha-prof-status";
 actions.append(apply,discard);panel.append(instructions,label,length,actions);card.append(header,overview,formatLabel,generate,panel,status);host.append(card);
 let source=null,lastInserted=null,originalNotes="",generatedText="",reusable=false,generatedFresh=false;
 function closeDraft(){source=null;generatedText="";generatedFresh=false;preview.value="";panel.hidden=true;status.textContent="";}
 function reset(){closeDraft();lastInserted=null;originalNotes="";reusable=false;overview.hidden=true;count.textContent="";last.textContent="";inspectionInfo.textContent="";historyList.replaceChildren();missingList.replaceChildren();details.open=false;missing.open=false;format.value="narrativa";generate.disabled=true;}
 function refresh(){
  const context=getContext();
  if(!context||field.disabled){overview.hidden=true;generate.disabled=true;return;}
  generate.disabled=false;overview.hidden=false;
  const stats=summary(context),items=pending(context);
  count.textContent=stats.count?(stats.limit?"50 registros recentes":stats.count+(stats.count===1?" atendimento registrado":" atendimentos registrados")):"Nenhum atendimento registrado";
  last.textContent=stats.latest?"Último registro: "+asText(stats.latest.data):"";
  const i=context.inspecoes;inspectionInfo.textContent=i?.estado==="disponivel"?i.total+" inspeções consultadas · "+i.alteracoes+" com alteração relatada":i?"Inspeções compartilhadas indisponíveis.":"";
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
  const alreadyFormatted=/^(?:S — Subjetivo|Relato informado pelo paciente:|Avaliação anterior registrada \(histórico, não avaliação atual\):|Dados preenchidos neste atendimento \(a conferir\):|Observações do profissional:)/u.test(notes);
  const canRegenerate=reusable&&lastInserted!==null&&notes===lastInserted;
  const keepText=!canRegenerate&&(alreadyFormatted||(lastInserted!==null&&notes===lastInserted));
  const cleanContext={...context,observacoes:canRegenerate?originalNotes:notes};
  const text=keepText?notes:(format.value==="soap"?soap(cleanContext):draft(cleanContext));
  if(!text){status.textContent="Preencha ou consulte informações antes de gerar o rascunho.";return;}
  source=JSON.stringify(context);originalNotes=cleanContext.observacoes;generatedText=text;generatedFresh=!keepText;preview.value=text;panel.hidden=false;updateLength();
  instructions.textContent=format.value==="soap"?"Complete O, A e P conforme sua avaliação; os dados do formulário não são achados confirmados.":"Confira os dados, sem confundir histórico com avaliação atual.";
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
