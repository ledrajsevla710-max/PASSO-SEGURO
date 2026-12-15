/* Serviço experimental. Não carregar até validar e publicar a função SQL. */
(function(){
"use strict";
function criar(db,regioes,fotos=[]){
 const dados=window.PassoSeguroRegioes.preparar(regioes);
 const locais=new Set(dados.map(r=>r.local_pe));
 const pendentes=fotos.map(f=>{
 if(!locais.has(f.local_pe)||!f.arquivo||!["image/jpeg","image/png","image/webp"].includes(f.arquivo.type)||f.arquivo.size<=0||f.arquivo.size>5242880)throw Error("Fotografia inválida.");
 return {local_pe:f.local_pe,arquivo:f.arquivo,status:"pendente"};
 });
 let id=null,ocupado=false,incerto=false;
 async function salvar(){
 if(ocupado)throw Error("Aguarde o registro atual.");
 if(incerto)throw Error("Não foi possível confirmar o registro. Consulte o histórico antes de tentar novamente.");
 ocupado=true;
 try{
 if(!id){
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user)throw Error("Entre novamente para registrar.");
 incerto=true;
 const {data,error}=await db.rpc("ps_salvar_inspecao_regional",{regioes:dados});
 if(error||typeof data!=="string")throw Error("Não foi possível confirmar o salvamento. Consulte o histórico.");
 id=data;incerto=false;
 }
 for(const f of pendentes){
 if(f.status!=="pendente")continue;
 f.status="incerto";
 try{await window.PassoSeguroFotos.enviar(f.arquivo,id,f.local_pe);f.status="enviado";}catch{ /* não repetir automaticamente upload de resultado incerto */ }
 }
 return {id,fotos:pendentes.map(({local_pe,status})=>({local_pe,status}))};
 }finally{ocupado=false;}
 }
 return Object.freeze({salvar});
}
window.PassoSeguroRegistroRegional=Object.freeze({criar});
})();