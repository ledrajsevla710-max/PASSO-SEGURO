/* Módulo independente, ainda não conectado ao banco. */
(function(){
"use strict";
const locais=new Set(["planta_direita","planta_esquerda","calcanhar_direito","calcanhar_esquerdo","dedos_direito","dedos_esquerdo","dorso_direito","dorso_esquerdo","entre_dedos_direito","entre_dedos_esquerdo"]);
const tipos=new Set(["vermelhidao","inchaco","calor","bolha","rachadura","calo","ferimento","secrecao","dor","outro"]);
function preparar(regioes){
 if(!Array.isArray(regioes)||!regioes.length||regioes.length>10)throw Error("Selecione de uma a dez regiões.");
 const vistos=new Set();
 return regioes.map(r=>{
 if(!locais.has(r.local_pe)||vistos.has(r.local_pe))throw Error("Região inválida ou repetida.");
 vistos.add(r.local_pe);
 if(!["observada","parcial","nao_observada"].includes(r.cobertura))throw Error("Informe a cobertura de cada região.");
 if(!Array.isArray(r.alteracoes)||r.alteracoes.some(t=>!tipos.has(t)))throw Error("Alterações inválidas.");
 const alteracoes=[...new Set(r.alteracoes)];
 if(r.cobertura==="nao_observada"&&alteracoes.length)throw Error("Use observação parcial quando perceber uma alteração.");
 if(r.cobertura==="observada"&&typeof r.identificou_alteracao!=="boolean")throw Error("Informe se percebeu alterações.");
 if(r.cobertura==="observada"&&r.identificou_alteracao!==Boolean(alteracoes.length))throw Error("Confira as alterações selecionadas.");
 const observacoes=String(r.observacoes||"").trim();if(observacoes.length>4000)throw Error("Observações muito longas.");
 return {local_pe:r.local_pe,cobertura:r.cobertura,identificou_alteracao:alteracoes.length?true:r.cobertura==="observada"?false:null,alteracoes,observacoes};
 });
}
window.PassoSeguroRegioes=Object.freeze({preparar});
})();