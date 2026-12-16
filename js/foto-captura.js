/* Uma fotografia por região da inspeção, obtida pela câmera nativa ou pela galeria.
   A imagem permanece local até o registro da inspeção. */
(function(){
"use strict";
const MAX=5*1024*1024, MAX_ORIGEM=32*1024*1024;
const TIPOS=new Set(["image/jpeg","image/png","image/webp"]);
const HEIC=new Set(["image/heic","image/heif"]);
async function decodificar(arquivo){
 if(typeof createImageBitmap==="function"){
  try{const bitmap=await createImageBitmap(arquivo);return {imagem:bitmap,largura:bitmap.width,altura:bitmap.height,fechar:()=>bitmap.close()};}catch{}
 }
 const url=URL.createObjectURL(arquivo),imagem=new Image();
 try{
  await new Promise((resolve,reject)=>{imagem.onload=resolve;imagem.onerror=reject;imagem.src=url;});
  return {imagem,largura:imagem.naturalWidth,altura:imagem.naturalHeight,fechar:()=>URL.revokeObjectURL(url)};
 }catch(e){URL.revokeObjectURL(url);throw e;}
}
async function preparar(arquivo){
 if(!arquivo||arquivo.size<=0)throw new Error("A fotografia está vazia. Tire outra ou escolha da galeria.");
 if(arquivo.size>MAX_ORIGEM)throw new Error("Arquivo muito grande para este aparelho. Tire outra foto ou escolha uma imagem menor.");
 const semTipo=!arquivo.type&&/\.(jpe?g|png|webp|heic|heif)$/i.test(arquivo.name||"");
 if(!TIPOS.has(arquivo.type)&&!HEIC.has(arquivo.type)&&!semTipo)throw new Error("Escolha uma fotografia JPEG, PNG ou WebP. Se a câmera produzir outro formato, tente a galeria.");
 if(TIPOS.has(arquivo.type)&&arquivo.size<=MAX)return {arquivo,adaptada:false};
 // Somente quando necessário: mantém enquadramento, proporção e não aplica filtros.
 // A fotografia original do dispositivo não é modificada.
 const origem=await decodificar(arquivo);
 try{
  if(!origem.largura||!origem.altura)throw new Error("Não foi possível abrir a fotografia.");
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Não foi possível preparar a fotografia neste aparelho.");
  try{
   for(const [max,qualidade] of [[3200,.94],[2600,.91],[2000,.88]]){
    const escala=Math.min(1,max/Math.max(origem.largura,origem.altura));
    canvas.width=Math.max(1,Math.round(origem.largura*escala));canvas.height=Math.max(1,Math.round(origem.altura*escala));
    ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(origem.imagem,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",qualidade));
    if(blob?.type==="image/jpeg"&&blob.size>0&&blob.size<=MAX)return {arquivo:new File([blob],"foto-inspecao.jpg",{type:"image/jpeg"}),adaptada:true};
   }
   throw new Error("Fotografia maior que 5 MB. Tente tirar outra foto ou escolher uma imagem menor.");
  }finally{canvas.width=0;canvas.height=0;}
 }finally{origem.fechar();}
}
document.addEventListener("DOMContentLoaded",()=>{
 const form=document.getElementById("form-inspecao"),camera=document.getElementById("ps-foto-camera"),galeria=document.getElementById("foto-inspecao"),tirar=document.getElementById("ps-foto-tirar"),escolher=document.getElementById("ps-foto-escolher"),regiao=document.getElementById("ps-foto-local"),lista=document.getElementById("ps-foto-lista"),status=document.getElementById("ps-foto-status"),cancelar=document.getElementById("ps-foto-cancelar");
 if(!form||!camera||!galeria||!tirar||!escolher||!regiao||!lista||!status||!cancelar)return;
 const fotos=new Map();
 let pendente=false,geracao=0,localDaEscolha="";
 const rotulo=local=>window.PassoSeguroFotos?.traduzirLocal(local)||local;
 const valido=local=>!!local&&[...regiao.options].some(o=>o.value===local);
 const el=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
 function controles(){tirar.disabled=escolher.disabled=regiao.disabled=pendente;cancelar.hidden=!pendente;}
 function excluir(local){
  const foto=fotos.get(local);if(!foto)return;
  URL.revokeObjectURL(foto.url);fotos.delete(local);
 }
 function render(){
  lista.replaceChildren();
  if(fotos.size)lista.append(el("p",fotos.size+" fotografia(s) adicionada(s)"));
  for(const [local,foto] of fotos){
   const card=el("figure");card.className="ps-foto-anexo";
   const cap=el("figcaption",rotulo(local)),img=el("img");img.alt="Prévia: "+rotulo(local);img.src=foto.url;
   img.onerror=()=>{if(fotos.get(local)===foto){excluir(local);render();status.textContent="Não foi possível abrir a imagem de "+rotulo(local)+". Escolha outra fotografia.";}};
   const remover=el("button","Remover foto");remover.type="button";remover.className="btn-secundario";remover.setAttribute("aria-label","Remover foto de "+rotulo(local));
   remover.onclick=()=>{excluir(local);render();status.textContent="Fotografia removida: "+rotulo(local)+".";};
   card.append(cap,img);if(!valido(local))card.append(el("p","Região retirada da inspeção. Inclua novamente ou remova esta foto."));
   card.append(remover);lista.append(card);
  }
 }
 function limpar(){
  geracao++;pendente=false;localDaEscolha="";for(const local of fotos.keys())excluir(local);
  camera.value=galeria.value="";status.textContent="";render();controles();
 }
 function abrir(input){
  if(pendente)return;
  if(!valido(regiao.value)){status.textContent="Selecione a região que deseja fotografar.";regiao.focus();return;}
  localDaEscolha=regiao.value;input.value="";input.click();
 }
 async function selecionar(input){
  const f=input.files?.[0];if(!f){localDaEscolha="";return;}
  const local=localDaEscolha||regiao.value;localDaEscolha="";input.value="";
  if(!valido(local)){status.textContent="Selecione uma região observada antes de fotografar.";return;}
  const token=++geracao;pendente=true;status.textContent="Preparando fotografia de "+rotulo(local)+"…";controles();
  try{
   const nova=await preparar(f);if(token!==geracao)return;
   if(!valido(local))throw new Error("A região foi retirada da inspeção. Inclua-a novamente e fotografe.");
   const url=URL.createObjectURL(nova.arquivo),substituida=fotos.has(local);
   excluir(local);fotos.set(local,{arquivo:nova.arquivo,url});render();
   status.textContent=(substituida?"Fotografia substituída: ":"Fotografia adicionada: ")+rotulo(local)+". "+(nova.adaptada?"Adaptada ao limite de 5 MB: confira a nitidez. ":"")+"Escolha outra região para adicionar mais fotos.";
  }catch(e){if(token===geracao)status.textContent=(e instanceof Error&&e.message?e.message:"Não foi possível preparar a fotografia.")+(fotos.has(local)?" A fotografia anterior foi mantida.":"");}
  finally{if(token===geracao){pendente=false;controles();}}
 }
 tirar.addEventListener("click",()=>abrir(camera));escolher.addEventListener("click",()=>abrir(galeria));
 camera.addEventListener("change",()=>selecionar(camera));galeria.addEventListener("change",()=>selecionar(galeria));
 cancelar.addEventListener("click",()=>{geracao++;pendente=false;localDaEscolha="";status.textContent="Preparação cancelada. As fotos já adicionadas foram mantidas.";controles();});
 form.addEventListener("reset",limpar);window.addEventListener("pagehide",limpar);
 window.PassoSeguroCapturaFoto=Object.freeze({
  fotos:()=>[...fotos].map(([local_pe,f])=>({local_pe,arquivo:f.arquivo})),
  preparando:()=>pendente,
  atualizarRegioes:render,
  validarRegioes:()=>{if([...fotos.keys()].some(local=>!valido(local))){status.textContent="Uma fotografia está associada a uma região que não foi selecionada. Inclua a região ou remova a foto.";return false;}return true;}
 });
 controles();render();
});
})();
