// Ao mudar de módulo, interrompe o vídeo para não competir com a narração automática.
(() => {
  const home = document.getElementById("page-inicio");
  const video = document.querySelector("#video-sandrinha video");
  if (!home || !video) return;
  const pauseIfHidden = () => {
    if (!home.classList.contains("active") || document.hidden) video.pause();
  };
  new MutationObserver(pauseIfHidden).observe(home, {attributes:true, attributeFilter:["class"]});
  document.addEventListener("visibilitychange", pauseIfHidden);
})();
