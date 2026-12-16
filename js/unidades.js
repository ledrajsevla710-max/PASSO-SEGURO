/* Busca por categoria via Maps URLs, sem GPS capturado pelo PASSO SEGURO. */
(function(){
 "use strict";
 const categorias=Object.freeze({ubs:"Unidade Básica de Saúde UBS",upa:"Unidade de Pronto Atendimento UPA"});
 function mapa(tipo,local=""){
   if(!Object.prototype.hasOwnProperty.call(categorias,tipo))throw Error("Categoria inválida");
   const lugar=String(local).trim().slice(0,120);
   const url=new URL("https://www.google.com/maps/search/");
   url.searchParams.set("api","1");
   url.searchParams.set("query",categorias[tipo]+(lugar?" em "+lugar+", Brasil":" perto de mim"));
   return url.href;
 }
 const input=document.getElementById("ps-local-cidade");
 const info=document.getElementById("ps-local-info");
 const manual=[...document.querySelectorAll("[data-manual]")];
 for(const a of document.querySelectorAll("[data-tipo]"))a.href=mapa(a.dataset.tipo);
 const refresh=()=>{const lugar=input.value.trim();for(const a of manual){a.href=mapa(a.dataset.manual,lugar);a.setAttribute("aria-disabled",String(!lugar));}
   info.textContent=lugar?"Escolha UBS ou UPA para pesquisar nesta região.":"Informe sua cidade ou bairro.";
 };
 input.addEventListener("input",refresh);
 for(const a of manual)a.addEventListener("click",event=>{if(!input.value.trim()){event.preventDefault();info.textContent="Digite sua cidade ou bairro.";input.focus();}});
 refresh();
 const params=new URLSearchParams(location.search);
 if(params.get("origem")==="paciente")document.getElementById("ps-local-voltar").href="dashboard.html#inicio";
})();
