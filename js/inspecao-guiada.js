const PS_INSPECAO_GUIA_FALAS=Object.freeze([
  "Escolha o pé e a região que deseja registrar. Se precisar, solicite ajuda.",
  "Informe se conseguiu observar toda a região, apenas uma parte ou se não conseguiu observar. Marque somente as alterações percebidas. Se não conseguiu observar, não conclua que está tudo bem.",
  "Você pode inspecionar várias regiões. Indique abaixo qual foi fotografada. A imagem serve para documentação, não para diagnóstico.",
  "Revise as informações e registre. Se perceber ferida nova, calor, vermelhidão ou inchaço, procure avaliação profissional prontamente."
]);
const PS_INSPECAO_GUIA_GRAVACOES=Object.freeze({"1":"assets/audio/sandrinha/inspecao/etapa-01.mp3","2":"assets/audio/sandrinha/inspecao/etapa-02.mp3","3":"assets/audio/sandrinha/inspecao/etapa-03.mp3","4":"assets/audio/sandrinha/inspecao/etapa-04.mp3"});
document.addEventListener("DOMContentLoaded",()=>{
  const root=document.getElementById("ps-inspecao-guia"),form=document.getElementById("form-inspecao"),txt=document.getElementById("ps-guia-texto"),progress=document.getElementById("ps-guia-progresso"),host=document.getElementById("ps-guia-player");
  if(!root||!form||!txt||!progress||!host||!window.PSNarracaoAuxiliar)return;
  let index=0;
  const labels=["Região observada","Observação","Fotografia opcional","Revisão"];
  const player=window.PSNarracaoAuxiliar.criar("inspecao",()=>"Etapa "+(index+1)+" de 4. "+PS_INSPECAO_GUIA_FALAS[index],()=>PS_INSPECAO_GUIA_GRAVACOES[index+1]||null);
  host.append(player.root);
  function show(i,narrate=false){if(!Number.isInteger(i)||i<0||i>=4)return;player.stop();index=i;progress.textContent="Etapa "+(i+1)+" de 4 · "+labels[i];txt.textContent=PS_INSPECAO_GUIA_FALAS[i];if(narrate&&player.auto()&&document.getElementById("page-inspecao")?.classList.contains("active"))player.start();}
  form.addEventListener("ps:inspecao-etapa",e=>show(e.detail?.index,e.detail?.narrate===true));
  document.addEventListener("ps:pagina",e=>{if(e.detail?.destino==="inspecao"&&e.detail?.porAcao&&player.auto())player.start();else if(e.detail?.destino!=="inspecao")player.stop();});
  document.querySelectorAll("[data-page],#btn-sair").forEach(b=>b.addEventListener("click",()=>player.stop()));
  show(Number(form.dataset.psEtapaAtual)||0);
});
