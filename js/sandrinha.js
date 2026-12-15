document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("ps-sandrinha");if(!root)return;
 const lessons=["Observe seus pés diariamente. Se não conseguir observar alguma região, peça ajuda a uma pessoa de confiança ou à equipe de saúde.","Lave os pés com água morna e sabonete suave. Seque cuidadosamente, inclusive entre os dedos.","Use calçados confortáveis e examine o interior antes de calçá-los.","Se perceber uma ferida nova, vermelhidão, calor ou inchaço, procure avaliação profissional prontamente. Não espere pelo aplicativo."];
 let index=0;const text=root.querySelector("#ps-lesson"),status=root.querySelector("#ps-voice-status"),speech=window.speechSynthesis;
 function stop(){speech?.cancel();}
 function show(){stop();text.textContent=lessons[index];root.querySelector("#ps-step").textContent="Orientação "+(index+1)+" de "+lessons.length;root.querySelector("#ps-prev").disabled=index===0;root.querySelector("#ps-next").disabled=index===lessons.length-1;}
 root.querySelector("#ps-prev").onclick=()=>{if(index>0){index--;show();}};
 root.querySelector("#ps-next").onclick=()=>{if(index<lessons.length-1){index++;show();}};
 root.querySelector("#ps-speak").onclick=()=>{if(!speech||!window.SpeechSynthesisUtterance){status.textContent="Leitura por voz indisponível neste navegador. Utilize o texto ou seu leitor de tela.";return;}stop();const u=new SpeechSynthesisUtterance(lessons[index]);u.lang="pt-BR";u.rate=.9;u.onend=()=>{status.textContent="Leitura concluída.";};u.onerror=()=>{status.textContent="Não foi possível reproduzir a voz.";};status.textContent="Leitura iniciada.";speech.speak(u);};
 root.querySelector("#ps-stop").onclick=()=>{stop();status.textContent="Leitura interrompida.";};
 root.querySelector("#ps-pause").onclick=()=>{speech?.pause();status.textContent="Leitura pausada.";};
 root.querySelector("#ps-resume").onclick=()=>{speech?.resume();status.textContent="Leitura retomada.";};
 document.querySelectorAll("[data-page],#btn-sair").forEach(b=>b.addEventListener("click",stop));
 for(const [id,cls] of [["ps-contrast","ps-high-contrast"],["ps-large","ps-large-text"]]){
 const btn=document.getElementById(id);let enabled=false;try{enabled=localStorage.getItem(cls)==="1";}catch{}function apply(){document.body.classList.toggle(cls,enabled);btn.setAttribute("aria-pressed",String(enabled));}apply();btn.onclick=()=>{enabled=!enabled;apply();try{localStorage.setItem(cls,enabled?"1":"0");}catch{}};
 }show();
});