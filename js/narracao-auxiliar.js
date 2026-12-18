// Player auxiliar para a inspeção e o material educativo. Sem API remota.
(function(){
  const KEY="ps-sandrinha-auto-audio";
  const AUDIO_REVISION="sandrinha75";
  const RITMO=1; // Ritmo original das gravações fornecidas.
  const RITMO_DISPOSITIVO=0.95; // Síntese alternativa levemente mais pausada.
  const speech=window.speechSynthesis;
  const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
  const preferencia=()=>{try{return localStorage.getItem(KEY)!=="0";}catch{return true;}};
  function anunciar(origem){document.dispatchEvent(new CustomEvent("ps:narracao-iniciar",{detail:{origem}}));}
  function preferir(ativada,origem){try{localStorage.setItem(KEY,ativada?"1":"0");}catch{}document.dispatchEvent(new CustomEvent("ps:narracao-preferencia",{detail:{ativada,origem}}));}
  function ritmo(audio){
    audio.defaultPlaybackRate=RITMO;audio.playbackRate=RITMO;
    for(const prop of ["preservesPitch","webkitPreservesPitch","mozPreservesPitch"]){if(prop in audio)try{audio[prop]=true;}catch{}}
    return audio;
  }
  function voz(u,s=speech){
    if(!s)return false;u.lang="pt-BR";u.rate=RITMO_DISPOSITIVO;u.pitch=1;
    const voices=typeof s.getVoices==="function"?s.getVoices():[];
    const br=v=>/^pt[-_]br$/i.test(v.lang),pt=v=>/^pt(?:[-_]|$)/i.test(v.lang);
    const preferred=v=>/\b(helena|francisca|maria|luciana|helo[ií]sa|fernanda|vit[oó]ria|camila|let[ií]cia|raquel|female|feminina)\b/i.test(v.name);
    const choice=voices.find(v=>br(v)&&preferred(v))||voices.find(br)||voices.find(v=>pt(v)&&preferred(v))||voices.find(pt);
    if(choice){u.voice=choice;u.lang=choice.lang;return true;}
    return voices.length===0;
  }
  function criar(origem,getText,getSrc=()=>null){
    let state="idle",version=0,attempt=0,media=null,utterance=null,auto=preferencia();
    const root=el("div");root.className="ps-audio-aux";root.setAttribute("role","group");root.setAttribute("aria-label","Controles de narração");
    const automatic=el("button");automatic.type="button";automatic.className="ps-aux-switch";automatic.setAttribute("role","switch");automatic.setAttribute("aria-label","Narração automática");
    const track=el("span");track.className="ps-aux-track";track.setAttribute("aria-hidden","true");automatic.append(el("span","Narração automática"),track);
    const actions=el("div");actions.className="ps-aux-actions";
    const main=el("button"),repeat=el("button","↻ Repetir");main.type=repeat.type="button";main.className="ps-aux-main";repeat.className="ps-aux-repeat";repeat.setAttribute("aria-label","Repetir áudio");
    const status=el("div");status.className="ps-aux-status";status.setAttribute("role","status");status.hidden=true;actions.append(main,repeat);root.append(automatic,actions,status);
    function sync(){const title=state==="playing"||state==="loading"?"Pausar":state==="paused"?"Retomar":"Ouvir";main.textContent=title;main.setAttribute("aria-label",title+" áudio");automatic.setAttribute("aria-checked",String(auto));status.hidden=state!=="unavailable";status.textContent=status.hidden?"":"Áudio indisponível neste dispositivo. Continue usando o texto da orientação.";}
    function set(s){state=s;sync();}
    function dispose(){const a=media;media=null;if(a){a.onplaying=a.onpause=a.onended=a.onerror=null;a.pause();a.removeAttribute("src");a.load();}if(utterance){utterance=null;speech?.cancel();}}
    function stop(){version++;attempt++;dispose();set("idle");}
    function unavailable(v){if(v!==version)return;dispose();set("unavailable");}
    function speakDevice(v,t){if(v!==version)return;if(!speech||!window.SpeechSynthesisUtterance){unavailable(v);return;}try{
      const u=new SpeechSynthesisUtterance(t);if(!voz(u)){unavailable(v);return;}utterance=u;
      u.onstart=u.onresume=()=>{if(version!==v||utterance!==u)return;if(state==="paused"){speech.pause();return;}set("playing");};
      u.onpause=()=>{if(version===v&&utterance===u)set("paused");};
      u.onend=()=>{if(version===v&&utterance===u){utterance=null;set("idle");}};
      u.onerror=()=>{if(version===v&&utterance===u){utterance=null;unavailable(v);}};
      set("loading");speech.resume?.();speech.speak(u);
    }catch{unavailable(v);}}
    function playMedia(a,v,t){if(v!==version||media!==a)return;set("loading");const n=++attempt;const fail=()=>{if(v===version&&media===a&&n===attempt&&state!=="paused"){dispose();speakDevice(v,t);}};try{const p=a.play();if(p&&typeof p.catch==="function")p.catch(fail);}catch{fail();}}
    function start(){stop();const t=getText(),src=getSrc(),v=version;if(!t)return;anunciar(origem);if(!src||!window.Audio){speakDevice(v,t);return;}try{const a=ritmo(new Audio(src+"?rev="+AUDIO_REVISION));media=a;a.onplaying=()=>{if(v===version&&media===a&&state!=="paused")set("playing");};a.onended=()=>{if(v===version&&media===a){dispose();set("idle");}};a.onerror=()=>{if(v===version&&media===a&&state!=="paused"){dispose();speakDevice(v,t);}};playMedia(a,v,t);}catch{dispose();speakDevice(v,t);}}
    function pause(){if(state!=="playing"&&state!=="loading")return;attempt++;set("paused");if(media)media.pause();else if(utterance)speech?.pause();}
    function resume(){if(state!=="paused")return;if(media)playMedia(media,version,getText());else if(utterance){set("playing");speech?.resume();}else start();}
    main.onclick=()=>{if(state==="playing"||state==="loading")pause();else if(state==="paused")resume();else start();};
    repeat.onclick=start;
    automatic.onclick=()=>{auto=!auto;preferir(auto,origem);sync();if(auto)start();else stop();};
    const other=e=>{if(e.detail?.origem!==origem)stop();};
    const pref=e=>{if(e.detail?.origem===origem)return;auto=typeof e.detail?.ativada==="boolean"?e.detail.ativada:preferencia();if(!auto)stop();else sync();};
    const nav=()=>stop();
    document.addEventListener("ps:narracao-iniciar",other);document.addEventListener("ps:narracao-preferencia",pref);
    window.addEventListener("popstate",nav);window.addEventListener("hashchange",nav);window.addEventListener("pagehide",nav);
    sync();
    return{root,start,stop,auto:()=>auto,destroy(){stop();document.removeEventListener("ps:narracao-iniciar",other);document.removeEventListener("ps:narracao-preferencia",pref);window.removeEventListener("popstate",nav);window.removeEventListener("hashchange",nav);window.removeEventListener("pagehide",nav);}};
  }
  window.PSNarracaoAuxiliar={criar,voz,ritmo,preferencia,preferir,anunciar};
})();
