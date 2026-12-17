(function(root){
"use strict";
function iniciar(db,perfil){
 const form=document.getElementById("form-perfil-profissional"),campo=document.getElementById("prof-especialidade"),save=document.getElementById("prof-salvar-area"),msg=document.getElementById("prof-area-status");
 if(!form||!campo||!save||!msg||perfil.status!=="ativo")return;
 let original=perfil.especialidade||"",busy=false;
 campo.value=original;campo.disabled=false;
 const dirty=()=>{save.disabled=busy||campo.value.trim()===original;};
 campo.addEventListener("input",()=>{msg.textContent="";dirty();});dirty();
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||save.disabled)return;
  const area=campo.value.trim();
  if(area.length<2||area.length>120||/[\u0000-\u001f\u007f]/.test(area)){msg.textContent="Informe uma área de atuação entre 2 e 120 caracteres.";return;}
  busy=true;campo.disabled=true;dirty();msg.textContent="Salvando…";
  try{
   const {data,error}=await db.rpc("atualizar_area_profissional",{p_area:area});
   if(error||typeof data!=="string"||data!==area)throw Error();
   original=data;campo.value=data;
   const tipo=document.getElementById("tipo-profissional");if(tipo)tipo.textContent=data;
   msg.textContent="Área de atuação atualizada no seu perfil e no catálogo.";
  }catch{msg.textContent="Não foi possível atualizar. Confira sua conexão e sua autorização profissional.";}
  finally{busy=false;campo.disabled=false;dirty();}
 });
}
root.PassoSeguroPerfilProfissional={iniciar};
})(typeof window!=="undefined"?window:globalThis);
