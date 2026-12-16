function psVozSandrinha(u){if(window.PSNarracaoAuxiliar)return window.PSNarracaoAuxiliar.voz(u,window.speechSynthesis);u.lang="pt-BR";u.rate=.88;return true;}
document.addEventListener("DOMContentLoaded",()=>{
const root=document.getElementById("ps-sandrinha");if(!root)return;
const groups={"Inspeção diária":["Observe os pés diariamente, inclusive a planta e o calcanhar.","Observe entre os dedos. Se não conseguir ver alguma região, peça ajuda.","Registre somente o que conseguiu observar. Uma região não observada tem condição desconhecida.","Compare registros anteriores apenas para documentar mudanças, não para diagnosticar."],"Higiene e pele":["Lave os pés com água morna e sabonete suave. Evite água quente.","Seque delicadamente, inclusive entre os dedos.","Se a pele estiver seca, converse com a equipe sobre hidratante adequado. Evite aplicá-lo entre os dedos.","Evite deixar os pés de molho por períodos prolongados."],"Calçados e proteção":["Evite andar descalço, inclusive dentro de casa.","Examine o interior dos calçados antes de usá-los. Peça ajuda se necessário.","Use meias limpas e calçados adequados, sem apertar os pés.","Converse com a equipe sobre calçados terapêuticos e palmilhas indicadas para você."],"Unhas e calos":["Peça orientação profissional para o cuidado das unhas, especialmente se tiver dificuldade de enxergar.","Não corte calos nem use produtos para removê-los por conta própria.","Evite bolsas de água quente e aquecedores diretamente nos pés."],"Quando procurar ajuda":["Uma nova ferida precisa de avaliação profissional prontamente. Não espere pela próxima consulta.","Vermelhidão, calor ou inchaço novos precisam de avaliação profissional prontamente.","Se houver febre, mal-estar importante ou piora rápida associada a alterações nos pés, procure atendimento de urgência.","A ausência de dor não garante que os pés estejam bem."],"Acompanhamento e acessibilidade":["Mesmo após a cicatrização, mantenha o acompanhamento com a equipe de saúde.","Leve seus registros às consultas para ajudar na comunicação.","Peça apoio de uma pessoa de confiança quando não conseguir inspecionar os pés.","Não compartilhe sua senha. Utilize somente os mecanismos autorizados de acompanhamento.","O aplicativo não é um serviço de emergência nem substitui avaliação profissional."]};
const extras={"Inspeção diária":["Escolha um horário tranquilo e um local bem iluminado para observar os pés.","Use um espelho para observar a planta, se conseguir fazê-lo com segurança.","Observe mudanças na cor da pele, bolhas e áreas de pressão.","Se não conseguir observar uma região, registre essa limitação e peça ajuda."],"Higiene e pele":["Evite esfregar a pele com força ou utilizar produtos abrasivos.","Se perceber rachaduras ou mudanças na pele, converse com a equipe de saúde.","Não aplique receitas caseiras sobre feridas."],"Calçados e proteção":["Verifique se há pedras, costuras salientes ou objetos dentro dos calçados.","Não use calçados que provoquem marcas ou atrito. Peça orientação sobre alternativas adequadas.","Siga as orientações individuais sobre proteção e descarga de pressão."],"Unhas e calos":["Não utilize lâminas para retirar pele endurecida.","Procure orientação se notar alterações nas unhas ou na pele ao redor."],"Quando procurar ajuda":["Uma bolha nova ou secreção merece avaliação profissional prontamente.","Não tente tratar uma nova ferida apenas com as orientações do aplicativo.","Se perceber mudança súbita de cor ou temperatura do pé, procure avaliação urgente."],"Acompanhamento e acessibilidade":["A cicatrização não elimina o risco de uma nova úlcera.","Mantenha as consultas programadas mesmo quando não houver sintomas.","Converse com a equipe sobre os cuidados necessários na região que já apresentou úlcera.","Registre fotografias apenas quando conseguir fazê-lo com segurança.","Siga o plano individual de cuidados definido pela equipe de saúde."]};for(const name of Object.keys(extras))groups[name].push(...extras[name]);

const names=Object.keys(groups), poses=[["expressoes-inspecao","gestos-apontar-pes","expressoes-checklist","gestos-pensar"],["expressoes-dica","gestos-apresentar","expressoes-carinho","gestos-proteger"],["expressoes-calcado","gestos-mostrar-calcado","expressoes-protecao","gestos-lembrar"],["gestos-apresentar","expressoes-alerta","gestos-proteger","expressoes-dica"],["expressoes-alerta","gestos-sinalizar","interacoes-ajuda-profissional","expressoes-duvida"],["expressoes-calendario","gestos-mostrar-checklist","expressoes-carinho","gestos-lembrar"]];
const quizzes=[
[["Quando observar os pés?",["Todos os dias","Somente quando doer"],0],["Se não conseguir ver a planta?",["Registrar como normal","Pedir ajuda e registrar a limitação"],1]],
[["Onde evitar hidratante?",["Entre os dedos","Na pele seca, conforme orientação"],0],["Como secar os pés?",["Delicadamente, inclusive entre os dedos","Esfregando com força"],0]],
[["Antes de calçar?",["Verificar o interior","Calçar sem verificar"],0],["Andar descalço em casa?",["Sim","Evitar"],1]],
[["Como retirar calos?",["Com lâmina","Buscar orientação profissional"],1],["Usar bolsa quente nos pés?",["Evitar","Sim"],0]],
[["Nova ferida no pé?",["Esperar a consulta de rotina","Procurar avaliação prontamente"],1],["Ausência de dor garante segurança?",["Não","Sim"],0]],
[["Após cicatrizar, manter consultas?",["Sim","Não"],0],["O aplicativo substitui avaliação clínica?",["Sim","Não"],1]]
];
// Mapa estático gerado de assets/audio/sandrinha/manifesto.json.
// Manter os dois sincronizados ao acrescentar gravações: a reprodução começa
// no mesmo gesto do usuário, sem esperar uma requisição ao manifesto.
const recordings=Object.freeze({
  "Observe os pés diariamente, inclusive a planta e o calcanhar.": "assets/audio/sandrinha/modulo-01/9bc27bbe5241e39adf0e.mp3",
  "Observe entre os dedos. Se não conseguir ver alguma região, peça ajuda.": "assets/audio/sandrinha/modulo-01/b32cab4e770327cff61b.mp3",
  "Registre somente o que conseguiu observar. Uma região não observada tem condição desconhecida.": "assets/audio/sandrinha/modulo-01/f028641ff727a92f53bb.mp3",
  "Compare registros anteriores apenas para documentar mudanças, não para diagnosticar.": "assets/audio/sandrinha/modulo-01/4d2ffb4c0719e9e3e69b.mp3",
  "Escolha um horário tranquilo e um local bem iluminado para observar os pés.": "assets/audio/sandrinha/modulo-01/4a3965b341b2bedd0375.mp3",
  "Use um espelho para observar a planta, se conseguir fazê-lo com segurança.": "assets/audio/sandrinha/modulo-01/b952273006daef560302.mp3",
  "Observe mudanças na cor da pele, bolhas e áreas de pressão.": "assets/audio/sandrinha/modulo-01/ed720130bc2de0c75e00.mp3",
  "Se não conseguir observar uma região, registre essa limitação e peça ajuda.": "assets/audio/sandrinha/modulo-01/5777c1740d6d06a67097.mp3",
  "Quando observar os pés?. Alternativa 1: Todos os dias. Alternativa 2: Somente quando doer": "assets/audio/sandrinha/modulo-01/d6db71c93b14fb703781.mp3",
  "Muito bem! Resposta correta: Todos os dias": "assets/audio/sandrinha/modulo-01/28076f25ee4594de1f24.mp3",
  "Vamos revisar. Resposta correta: Todos os dias": "assets/audio/sandrinha/modulo-01/1f44734bb56477338399.mp3",
  "Se não conseguir ver a planta?. Alternativa 1: Registrar como normal. Alternativa 2: Pedir ajuda e registrar a limitação": "assets/audio/sandrinha/modulo-01/3c5b2835a24e3e7e581f.mp3",
  "Muito bem! Resposta correta: Pedir ajuda e registrar a limitação": "assets/audio/sandrinha/modulo-01/3aa37f34fbaac9511ddc.mp3",
  "Vamos revisar. Resposta correta: Pedir ajuda e registrar a limitação": "assets/audio/sandrinha/modulo-01/e22d8776497dcd167086.mp3",
  "Parabéns! Módulo concluído. Você acertou 0 de 2 perguntas.": "assets/audio/sandrinha/modulo-06/ced7c39a6f2dc2df59f8.mp3",
  "Parabéns! Módulo concluído. Você acertou 1 de 2 perguntas.": "assets/audio/sandrinha/modulo-06/f1f5f281b242cb1895d7.mp3",
  "Parabéns! Módulo concluído. Você acertou 2 de 2 perguntas.": "assets/audio/sandrinha/modulo-06/f6df47b6459d486f5f7f.mp3",
  "Lave os pés com água morna e sabonete suave. Evite água quente.": "assets/audio/sandrinha/modulo-02/cf5c58d0150dcdfdcd5d.mp3",
  "Seque delicadamente, inclusive entre os dedos.": "assets/audio/sandrinha/modulo-02/a0b0081eb3aa567f6468.mp3",
  "Se a pele estiver seca, converse com a equipe sobre hidratante adequado. Evite aplicá-lo entre os dedos.": "assets/audio/sandrinha/modulo-02/1c674b8fc816bffb0aec.mp3",
  "Evite deixar os pés de molho por períodos prolongados.": "assets/audio/sandrinha/modulo-02/a99791ec2fa42f33159d.mp3",
  "Evite esfregar a pele com força ou utilizar produtos abrasivos.": "assets/audio/sandrinha/modulo-02/3f3d4d7183c52c696440.mp3",
  "Se perceber rachaduras ou mudanças na pele, converse com a equipe de saúde.": "assets/audio/sandrinha/modulo-02/47bb18c85aa8a5095341.mp3",
  "Não aplique receitas caseiras sobre feridas.": "assets/audio/sandrinha/modulo-02/93fc9ae185e129e07b86.mp3",
  "Onde evitar hidratante?. Alternativa 1: Entre os dedos. Alternativa 2: Na pele seca, conforme orientação": "assets/audio/sandrinha/modulo-02/0f000c0459dc04e723c3.mp3",
  "Muito bem! Resposta correta: Entre os dedos": "assets/audio/sandrinha/modulo-02/ba6a04909581ac6384bb.mp3",
  "Vamos revisar. Resposta correta: Entre os dedos": "assets/audio/sandrinha/modulo-02/320bb51672aef9ea89bd.mp3",
  "Como secar os pés?. Alternativa 1: Delicadamente, inclusive entre os dedos. Alternativa 2: Esfregando com força": "assets/audio/sandrinha/modulo-02/cae69e4fed67bd035e5f.mp3",
  "Muito bem! Resposta correta: Delicadamente, inclusive entre os dedos": "assets/audio/sandrinha/modulo-02/85372fd4232711e6c4e2.mp3",
  "Vamos revisar. Resposta correta: Delicadamente, inclusive entre os dedos": "assets/audio/sandrinha/modulo-02/7d5107e05299f65fb105.mp3",
  "Evite andar descalço, inclusive dentro de casa.": "assets/audio/sandrinha/modulo-03/cd83397d6123235c71dc.mp3",
  "Examine o interior dos calçados antes de usá-los. Peça ajuda se necessário.": "assets/audio/sandrinha/modulo-03/5d667f223bec5c7f8885.mp3",
  "Use meias limpas e calçados adequados, sem apertar os pés.": "assets/audio/sandrinha/modulo-03/6fe6be46c0d2ac36c946.mp3",
  "Converse com a equipe sobre calçados terapêuticos e palmilhas indicadas para você.": "assets/audio/sandrinha/modulo-03/1564b0df5bd659015f73.mp3",
  "Verifique se há pedras, costuras salientes ou objetos dentro dos calçados.": "assets/audio/sandrinha/modulo-03/e3ff756fb98c8e76966b.mp3",
  "Não use calçados que provoquem marcas ou atrito. Peça orientação sobre alternativas adequadas.": "assets/audio/sandrinha/modulo-03/b517a49007ca4d876eb1.mp3",
  "Siga as orientações individuais sobre proteção e descarga de pressão.": "assets/audio/sandrinha/modulo-03/fcc18df042f31e471183.mp3",
  "Antes de calçar?. Alternativa 1: Verificar o interior. Alternativa 2: Calçar sem verificar": "assets/audio/sandrinha/modulo-03/4371d71e5d4f51aa1f28.mp3",
  "Muito bem! Resposta correta: Verificar o interior": "assets/audio/sandrinha/modulo-03/c38e731d0dfb284cbca4.mp3",
  "Vamos revisar. Resposta correta: Verificar o interior": "assets/audio/sandrinha/modulo-03/de662df9a5716e8be3d7.mp3",
  "Andar descalço em casa?. Alternativa 1: Sim. Alternativa 2: Evitar": "assets/audio/sandrinha/modulo-03/cc35677fc64ce38a93a4.mp3",
  "Muito bem! Resposta correta: Evitar": "assets/audio/sandrinha/modulo-04/d9a7d94394bd533c873c.mp3",
  "Vamos revisar. Resposta correta: Evitar": "assets/audio/sandrinha/modulo-04/ae8044076db013d22cf8.mp3",
  "Peça orientação profissional para o cuidado das unhas, especialmente se tiver dificuldade de enxergar.": "assets/audio/sandrinha/modulo-04/f3ac2c8143a7e512d29a.mp3",
  "Não corte calos nem use produtos para removê-los por conta própria.": "assets/audio/sandrinha/modulo-04/dcaf2da86a38419146b9.mp3",
  "Evite bolsas de água quente e aquecedores diretamente nos pés.": "assets/audio/sandrinha/modulo-04/4d8a314e9dcbf92cbc74.mp3",
  "Não utilize lâminas para retirar pele endurecida.": "assets/audio/sandrinha/modulo-04/bf425ef8e0bbcddee85e.mp3",
  "Procure orientação se notar alterações nas unhas ou na pele ao redor.": "assets/audio/sandrinha/modulo-04/b6d3ef836d5b799c8b10.mp3",
  "Como retirar calos?. Alternativa 1: Com lâmina. Alternativa 2: Buscar orientação profissional": "assets/audio/sandrinha/modulo-04/9260419fda4d0f1416fb.mp3",
  "Muito bem! Resposta correta: Buscar orientação profissional": "assets/audio/sandrinha/modulo-04/077cabe7118e5f9c1cba.mp3",
  "Vamos revisar. Resposta correta: Buscar orientação profissional": "assets/audio/sandrinha/modulo-04/f4aa5515fb34875da049.mp3",
  "Usar bolsa quente nos pés?. Alternativa 1: Evitar. Alternativa 2: Sim": "assets/audio/sandrinha/modulo-04/7ba7dd0bfc88b07af00c.mp3",
  "Uma nova ferida precisa de avaliação profissional prontamente. Não espere pela próxima consulta.": "assets/audio/sandrinha/modulo-05/5b70b8b79dbc59a89000.mp3",
  "Vermelhidão, calor ou inchaço novos precisam de avaliação profissional prontamente.": "assets/audio/sandrinha/modulo-05/eac4de955a0462ece189.mp3",
  "Se houver febre, mal-estar importante ou piora rápida associada a alterações nos pés, procure atendimento de urgência.": "assets/audio/sandrinha/modulo-05/5a537dd9732aebffda5a.mp3",
  "A ausência de dor não garante que os pés estejam bem.": "assets/audio/sandrinha/modulo-05/88a25c5199a1cc54e21a.mp3",
  "Uma bolha nova ou secreção merece avaliação profissional prontamente.": "assets/audio/sandrinha/modulo-05/060696ba79a9391f1a50.mp3",
  "Não tente tratar uma nova ferida apenas com as orientações do aplicativo.": "assets/audio/sandrinha/modulo-05/a04d0aee75b7b3aa0818.mp3",
  "Se perceber mudança súbita de cor ou temperatura do pé, procure avaliação urgente.": "assets/audio/sandrinha/modulo-05/bbb4b9e2df1490cebf0f.mp3",
  "Nova ferida no pé?. Alternativa 1: Esperar a consulta de rotina. Alternativa 2: Procurar avaliação prontamente": "assets/audio/sandrinha/modulo-05/4ead330fab6745ce2fa5.mp3",
  "Muito bem! Resposta correta: Procurar avaliação prontamente": "assets/audio/sandrinha/modulo-05/871fdcf47a03cbcf44d2.mp3",
  "Vamos revisar. Resposta correta: Procurar avaliação prontamente": "assets/audio/sandrinha/modulo-05/4ef2e862530269b3bdb3.mp3",
  "Ausência de dor garante segurança?. Alternativa 1: Não. Alternativa 2: Sim": "assets/audio/sandrinha/modulo-05/917023e706b7281d3521.mp3",
  "Muito bem! Resposta correta: Não": "assets/audio/sandrinha/modulo-06/9f3af886a44d8caa9f2e.mp3",
  "Vamos revisar. Resposta correta: Não": "assets/audio/sandrinha/modulo-06/dc703ba43e183337920c.mp3",
  "Mesmo após a cicatrização, mantenha o acompanhamento com a equipe de saúde.": "assets/audio/sandrinha/modulo-06/cd488f1eede02b10f206.mp3",
  "Leve seus registros às consultas para ajudar na comunicação.": "assets/audio/sandrinha/modulo-06/5b44358d205223703c87.mp3",
  "Peça apoio de uma pessoa de confiança quando não conseguir inspecionar os pés.": "assets/audio/sandrinha/modulo-06/16f603f9c8ce1a7dcb8b.mp3",
  "Não compartilhe sua senha. Utilize somente os mecanismos autorizados de acompanhamento.": "assets/audio/sandrinha/modulo-06/5554fabe3da854333367.mp3",
  "O aplicativo não é um serviço de emergência nem substitui avaliação profissional.": "assets/audio/sandrinha/modulo-06/cd849e915c9756a5f664.mp3",
  "A cicatrização não elimina o risco de uma nova úlcera.": "assets/audio/sandrinha/modulo-06/35f52c5ca7ec42630a6b.mp3",
  "Mantenha as consultas programadas mesmo quando não houver sintomas.": "assets/audio/sandrinha/modulo-06/3fa728df3b65f0b6787f.mp3",
  "Converse com a equipe sobre os cuidados necessários na região que já apresentou úlcera.": "assets/audio/sandrinha/modulo-06/00d6497b6c1a96fc7066.mp3",
  "Registre fotografias apenas quando conseguir fazê-lo com segurança.": "assets/audio/sandrinha/modulo-06/9b66b18f57e753361e79.mp3",
  "Siga o plano individual de cuidados definido pela equipe de saúde.": "assets/audio/sandrinha/modulo-06/641842e677484a8d5f66.mp3",
  "Após cicatrizar, manter consultas?. Alternativa 1: Sim. Alternativa 2: Não": "assets/audio/sandrinha/modulo-06/fadefb773a1e8e035ac5.mp3",
  "Muito bem! Resposta correta: Sim": "assets/audio/sandrinha/modulo-06/ee3d265ccbe29a5f2a98.mp3",
  "Vamos revisar. Resposta correta: Sim": "assets/audio/sandrinha/modulo-06/bccfee9d28247929b106.mp3",
  "O aplicativo substitui avaliação clínica?. Alternativa 1: Sim. Alternativa 2: Não": "assets/audio/sandrinha/modulo-06/df3baaf6a5e033546c6f.mp3"
});
const AUDIO_REVISION="helena47";
let activeRecording=null,playerView=null,playbackState="idle";
const speech=window.speechSynthesis;let topic=0,step=0,answer=-1,checked=false,correct=0,mode="map",done=new Set(),key=null,version=0;
const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
const el=(tag,t)=>{const n=document.createElement(tag);if(t)n.textContent=t;return n;};
let autoAudio=true;
try{autoAudio=localStorage.getItem("ps-sandrinha-auto-audio")!=="0";}catch{}
function animateSpeech(on){root.querySelector(".ps-mascote-animado")?.classList.toggle("ps-falando",on);}
function syncPlayer(){
  if(!playerView)return;
  const {toggle,label,automatic,status}=playerView;
  const action=playbackState==="playing"||playbackState==="loading"?"pause":playbackState==="paused"?"resume":"play";
  const title=action==="pause"?"Pausar":action==="resume"?"Retomar":"Ouvir";
  toggle.dataset.action=action;label.textContent=title;toggle.setAttribute("aria-label",title+" áudio");
  automatic.setAttribute("aria-checked",String(autoAudio));
  status.hidden=playbackState!=="unavailable";
  status.textContent=status.hidden?"":"Áudio indisponível. Você pode tentar ouvir novamente.";
}
function setPlayback(state){playbackState=state;syncPlayer();}
function disposeRecording(){const r=activeRecording;if(!r)return;activeRecording=null;const a=r.audio;a.onplaying=a.onpause=a.onended=a.onerror=null;a.pause();a.removeAttribute("src");a.load();}
function stop(){version++;disposeRecording();speech?.cancel();animateSpeech(false);setPlayback("idle");}
function pauseAudio(){
  if(playbackState!=="playing"&&playbackState!=="loading")return;
  const r=activeRecording;setPlayback("paused");
  if(r){r.paused=true;r.attempt++;r.audio.pause();}else speech?.pause();
  animateSpeech(false);
}
function resumeAudio(){
  if(playbackState!=="paused")return;
  const r=activeRecording;
  if(r){r.paused=false;if(r.failed)fallbackRecording(r);else playRecording(r);}
  else{setPlayback("playing");speech?.resume();}
}
function button(t,fn){const b=el("button",t);b.type="button";b.className="btn-secundario";b.onclick=fn;return b;}
function primaryButton(t,fn){const b=button(t,fn);b.className="btn-primary ps-jornada-next";return b;}
function speakDevice(t,v){
  if(v!==version)return;
  if(!speech||!window.SpeechSynthesisUtterance){setPlayback("unavailable");return;}
  setPlayback("loading");
  try{
    const u=new SpeechSynthesisUtterance(t);u.lang="pt-BR";if(!psVozSandrinha(u)){setPlayback("unavailable");return;}
    u.onstart=u.onresume=()=>{if(v!==version)return;if(playbackState==="paused"){speech.pause();return;}setPlayback("playing");animateSpeech(true);};
    u.onpause=()=>{if(v===version){setPlayback("paused");animateSpeech(false);}};
    u.onend=()=>{if(v===version){setPlayback("idle");animateSpeech(false);}};
    u.onerror=()=>{if(v===version){setPlayback("unavailable");animateSpeech(false);}};
    speech.resume();speech.speak(u);
  }catch{setPlayback("unavailable");animateSpeech(false);}
}
function fallbackRecording(r){if(activeRecording!==r||r.version!==version)return;disposeRecording();animateSpeech(false);speakDevice(r.text,r.version);}
function playRecording(r){
  if(activeRecording!==r||r.paused)return;
  setPlayback("loading");
  const attempt=++r.attempt;
  try{const p=r.audio.play();if(p&&typeof p.catch==="function")p.catch(()=>{if(activeRecording===r&&r.attempt===attempt&&!r.paused)fallbackRecording(r);});}catch{if(activeRecording===r&&r.attempt===attempt&&!r.paused)fallbackRecording(r);}
}
function speak(t){
  stop();document.dispatchEvent(new CustomEvent("ps:narracao-iniciar",{detail:{origem:"jornada"}}));const v=version;const src=Object.prototype.hasOwnProperty.call(recordings,t)?recordings[t]:null;
  if(!src||!window.Audio){speakDevice(t,v);return;}
  let a;try{a=new Audio(src+"?rev="+AUDIO_REVISION);if(window.PSNarracaoAuxiliar?.ritmo)window.PSNarracaoAuxiliar.ritmo(a);else{a.defaultPlaybackRate=.88;a.playbackRate=.88;if("preservesPitch" in a)a.preservesPitch=true;}}catch{speakDevice(t,v);return;}
  const r={audio:a,text:t,version:v,attempt:0,paused:false,failed:false};activeRecording=r;a.preload="auto";
  a.onplaying=()=>{if(activeRecording===r&&!r.paused){setPlayback("playing");animateSpeech(true);}};
  a.onpause=()=>{if(activeRecording===r)animateSpeech(false);};
  a.onended=()=>{if(activeRecording===r){disposeRecording();animateSpeech(false);setPlayback("idle");}};
  a.onerror=()=>{if(activeRecording!==r)return;r.failed=true;if(!r.paused)fallbackRecording(r);};
  playRecording(r);
}
function audioPlayer(narration){
  const box=el("div");box.className="ps-audio-player";box.setAttribute("role","group");box.setAttribute("aria-label","Controles de narração");
  const automatic=button("",()=>{
    autoAudio=!autoAudio;try{localStorage.setItem("ps-sandrinha-auto-audio",autoAudio?"1":"0");}catch{}document.dispatchEvent(new CustomEvent("ps:narracao-preferencia",{detail:{origem:"jornada",ativada:autoAudio}}));
    syncPlayer();if(autoAudio)speak(narration);else stop();
  });
  automatic.className="ps-audio-switch";automatic.setAttribute("role","switch");automatic.setAttribute("aria-label","Narração automática");
  const switchLabel=el("span","Narração automática"),track=el("span");switchLabel.className="ps-audio-switch-label";track.className="ps-audio-switch-track";track.setAttribute("aria-hidden","true");automatic.append(switchLabel,track);
  const row=el("div");row.className="ps-audio-actions";
  const toggle=button("",()=>{if(playbackState==="playing"||playbackState==="loading")pauseAudio();else if(playbackState==="paused")resumeAudio();else speak(narration);});
  toggle.className="ps-audio-action ps-audio-main";
  const icon=el("span"),label=el("span");icon.className="ps-audio-symbol";icon.setAttribute("aria-hidden","true");label.className="ps-audio-action-label";toggle.append(icon,label);
  const repeat=button("",()=>speak(narration));repeat.className="ps-audio-action ps-audio-repeat";repeat.setAttribute("aria-label","Repetir áudio");
  const repeatIcon=el("span","↻");repeatIcon.className="ps-audio-repeat-symbol";repeatIcon.setAttribute("aria-hidden","true");repeat.append(repeatIcon,el("span","Repetir"));
  row.append(toggle,repeat);
  const status=el("div");status.className="ps-audio-status";status.setAttribute("role","status");status.hidden=true;
  box.append(automatic,row,status);playerView={toggle,label,automatic,status};syncPlayer();return box;
}
function portrait(p){const wrap=el("div");wrap.className="ps-mascote-animado";const img=el("img");img.className="ps-jornada-pose";img.alt="Sandrinha";img.onerror=()=>{img.onerror=null;img.src="assets/sandrinha-oficial.png";};img.src="assets/sandrinha-"+(p.includes("-")&&/^(expressoes|gestos|interacoes)-/.test(p)?p:"expressoes-"+p)+".png";wrap.append(img);return wrap;}
function save(){if(key)try{localStorage.setItem(key,JSON.stringify([...done]));}catch{}}
function reveal(elm){elm.tabIndex=-1;elm.focus({preventScroll:true});elm.scrollIntoView({block:"nearest"});}
function render(narrate=false,moveFocus=false){
  stop();playerView=null;root.replaceChildren();
  const title=el("h2","Jornada do Cuidado com a Sandrinha");title.id="ps-sandrinha-title";root.append(title);
  if(mode==="map"){
    root.append(el("p","Aprenda no seu ritmo. As orientações não substituem a equipe de saúde."));
    const top=el("div");top.className="ps-jornada-layout";const info=el("div");
    info.append(el("h3",done.size+" de "+names.length+" módulos concluídos"));
    const bar=el("progress");bar.max=names.length;bar.value=done.size;bar.setAttribute("aria-label","Progresso educativo");
    info.append(bar,el("p","Escolha qualquer módulo para aprender ou revisar. Progresso salvo neste navegador."));
    top.append(portrait("boas-vindas"),info);root.append(top);
    const nav=el("div");nav.className="ps-jornada-trilha";
    names.forEach((n,i)=>{const b=button((done.has(i)?"✓ ":"")+(i+1)+". "+n,()=>{topic=i;step=0;answer=-1;checked=false;correct=0;mode="lesson";render(true,true);});nav.append(b);});
    root.append(nav);if(moveFocus)reveal(title);return;
  }
  if(mode==="finish"){
    const heading=el("h3","Módulo concluído!");
    const narration="Parabéns! Módulo concluído. Você acertou "+correct+" de "+quizzes[topic].length+" perguntas.";
    const panel=el("div");panel.className="ps-jornada-card ps-jornada-finish";
    panel.append(heading,el("p",correct+" de "+quizzes[topic].length+" respostas corretas. Você pode revisar quando quiser."),audioPlayer(narration),primaryButton("Voltar à jornada",()=>{mode="map";render(false,true);}));
    const layout=el("div");layout.className="ps-jornada-layout";layout.append(portrait("comemoracao"),panel);root.append(layout);
    if(moveFocus)reveal(heading);if(narrate&&autoAudio)speak(narration);return;
  }
  const lessons=groups[names[topic]],qs=quizzes[topic],total=lessons.length+qs.length;
  const back=button("← Voltar à jornada",()=>{mode="map";render(false,true);});back.className="ps-jornada-back";root.append(back);
  const progressText=el("p",names[topic]+" · "+(step+1)+" de "+total);progressText.className="ps-jornada-progress";
  const bar=el("progress");bar.max=total;bar.value=step+1;bar.setAttribute("aria-label","Progresso da lição");root.append(progressText,bar);
  const layout=el("div");layout.className="ps-jornada-layout";
  const panel=el("div");panel.className="ps-jornada-card";
  const isQuiz=step>=lessons.length,q=qs[step-lessons.length],phrase=isQuiz?q[0]:lessons[step];
  const narration=isQuiz?(checked?(answer===q[2]?"Muito bem! ":"Vamos revisar. ")+"Resposta correta: "+q[1][q[2]]:phrase+". "+q[1].map((t,i)=>"Alternativa "+(i+1)+": "+t).join(". ")):phrase;
  const heading=el("h3",isQuiz?"Vamos praticar?":"Aprenda com a Sandrinha");
  const lessonText=el("p",phrase);lessonText.className="ps-jornada-phrase";
  layout.append(portrait(isQuiz?(checked?(answer===q[2]?"positivo":"dica"):"duvida"):poses[topic][step%poses[topic].length]),panel);
  panel.append(heading,lessonText);root.append(layout);
  let feedback=null;
  if(isQuiz){
    const opts=el("div");opts.className="ps-jornada-opcoes";opts.setAttribute("role","group");opts.setAttribute("aria-label","Alternativas");
    const verify=primaryButton("Verificar resposta",()=>{checked=true;if(answer===q[2])correct++;render(true,true);});
    const choices=q[1].map((t,i)=>{
      const b=button(t,()=>{answer=i;choices.forEach((choice,j)=>choice.setAttribute("aria-pressed",String(i===j)));verify.disabled=false;});
      b.setAttribute("aria-pressed",String(answer===i));b.disabled=checked;return b;
    });
    opts.append(...choices);panel.append(opts);
    if(!checked){
      panel.append(audioPlayer(narration));verify.disabled=answer<0;panel.append(verify);
      if(moveFocus)reveal(heading);if(narrate&&autoAudio)speak(narration);return;
    }
    feedback=el("p",(answer===q[2]?"Muito bem! ":"Vamos revisar. ")+"Resposta correta: "+q[1][q[2]]+".");
    feedback.className="ps-jornada-feedback";feedback.setAttribute("role","status");panel.append(feedback);
  }
  panel.append(audioPlayer(narration));
  panel.append(primaryButton("Continuar",()=>{step++;answer=-1;checked=false;if(step>=total){done.add(topic);save();mode="finish";}render(true,true);}));
  if(moveFocus)reveal(feedback||heading);if(narrate&&autoAudio)speak(narration);
}
document.addEventListener("ps:narracao-iniciar",e=>{if(e.detail?.origem!=="jornada")stop();});
document.addEventListener("ps:narracao-preferencia",e=>{if(e.detail?.origem==="jornada"||typeof e.detail?.ativada!=="boolean")return;autoAudio=e.detail.ativada;if(!autoAudio)stop();else syncPlayer();});
document.querySelectorAll("[data-page],#btn-sair").forEach(b=>b.addEventListener("click",stop));window.addEventListener("pagehide",stop);window.addEventListener("popstate",stop);window.addEventListener("hashchange",stop);
for(const [id,cls] of [["ps-contrast","ps-high-contrast"],["ps-large","ps-large-text"]]){const b=document.getElementById(id);if(!b)continue;let enabled=false;try{enabled=localStorage.getItem(cls)==="1";}catch{}const apply=()=>{document.body.classList.toggle(cls,enabled);b.setAttribute("aria-pressed",String(enabled));};apply();b.onclick=()=>{enabled=!enabled;apply();try{localStorage.setItem(cls,enabled?"1":"0");}catch{}};}
render();if(db)db.auth.getUser().then(({data})=>{if(!data?.user)return;key="ps-jornada-v1-"+data.user.id;try{done=new Set(JSON.parse(localStorage.getItem(key)||"[]").filter(i=>Number.isInteger(i)&&i>=0&&i<names.length));}catch{}if(mode==="map")render();}).catch(()=>{});
});