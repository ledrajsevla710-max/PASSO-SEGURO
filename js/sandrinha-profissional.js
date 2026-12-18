/* Sandrinha — composição local de documentação, sem modelo remoto.
 * Não interpreta fotos, inventa achados, recomenda tratamento ou atribui diagnóstico. */
(function(root){
"use strict";
const asText=v=>typeof v==="string"?v.trim():"";
function draft(context){
 const report=asText(context?.relato),previous=asText(context?.anterior),current=asText(context?.atual),notes=asText(context?.observacoes);
 const parts=[];
 if(report)parts.push("Relato informado pelo paciente: "+report);
 if(previous)parts.push("Avaliação anterior registrada (histórico, não avaliação atual): "+previous);
 if(current)parts.push("Dados preenchidos neste atendimento: "+current);
 if(notes)parts.push("Observações do profissional: "+notes);
 if(!parts.length)return "";
 return parts.join("\n\n");
}
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n;};
function mount(host,field,getContext){
 const card=el("section");card.className="ps-sandrinha-prof";
 const header=el("div");header.className="ps-sandrinha-prof-header";
 const img=el("img");img.src="assets/sandrinha-expressoes-dica.png";img.alt="";img.loading="lazy";
 const copy=el("div");copy.append(el("h4","Sandrinha · Assistente de registro"),el("p","Organiza o relato, o histórico e os dados já preenchidos em um rascunho para sua revisão."));
 header.append(img,copy);
 const generate=el("button","Gerar sugestão de acompanhamento");generate.type="button";generate.className="botao-profissional";
 const panel=el("div");panel.className="ps-sandrinha-prof-draft";panel.hidden=true;
 const label=el("label","Rascunho editável");const preview=el("textarea");preview.maxLength=2000;preview.rows=6;label.append(preview);
 const actions=el("div");actions.className="ps-sandrinha-prof-actions";
 const apply=el("button","Validar e inserir no rascunho");apply.type="button";apply.className="botao-profissional";
 const discard=el("button","Descartar");discard.type="button";discard.className="ps-vinculo-secundario";
 const status=el("p");status.setAttribute("role","status");status.className="ps-sandrinha-prof-status";
 actions.append(apply,discard);panel.append(label,actions);card.append(header,generate,panel,status);host.append(card);
 let source=null;
 function reset(){source=null;preview.value="";panel.hidden=true;status.textContent="";}
 generate.onclick=()=>{
  reset();const context=getContext();if(!context||field.disabled){status.textContent="Selecione um paciente autorizado.";return;}
  const text=draft(context);if(!text){status.textContent="Preencha ou consulte informações antes de gerar o rascunho.";return;}
  if(text.length>preview.maxLength){status.textContent="O texto ultrapassa o limite de 2.000 caracteres. Reduza as observações antes de gerar.";return;}
  source=JSON.stringify(context);preview.value=text;panel.hidden=false;status.textContent="Confira as informações e edite se necessário. A sugestão não determina diagnóstico, nível anatômico ou conduta.";
 };
 discard.onclick=reset;
 apply.onclick=()=>{
  const context=getContext();
  if(!source||!context||JSON.stringify(context)!==source||field.disabled){reset();status.textContent="Os dados mudaram. Gere novamente com o registro atual.";return;}
  const text=preview.value.trim();if(!text||text.length>preview.maxLength){status.textContent="Confira o texto antes de inserir.";return;}
  if(field.maxLength>0&&text.length>field.maxLength){status.textContent="Texto acima do limite do registro.";return;}
  field.value=text;field.dispatchEvent?.(new Event("input",{bubbles:true}));reset();status.textContent="Rascunho inserido. Revise e use Registrar atendimento para salvar.";
 };
 return {reset};
}
root.PassoSeguroSandrinhaProfissional={draft,mount};
})(typeof window!=="undefined"?window:globalThis);
