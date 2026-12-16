/* Visualização privada em registros, sem URL assinada, com limpeza ao trocar de paciente. */
(function () {
  "use strict";
  let opened = null;
  const element = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  function close() {
    if (!opened) return;
    const current = opened;
    opened = null;
    current.generation++;
    clearInterval(current.timer);
    for (const u of current.urls.values()) URL.revokeObjectURL(u);
    current.urls.clear();
    current.panel.replaceChildren();
    current.panel.hidden = true;
    current.button.setAttribute("aria-expanded", "false");
    current.button.textContent = "Ver fotografias";
  }
  const regions = {
    planta_direita:"Planta do pé direito", planta_esquerda:"Planta do pé esquerdo",
    calcanhar_direito:"Calcanhar direito", calcanhar_esquerdo:"Calcanhar esquerdo",
    dedos_direito:"Dedos do pé direito", dedos_esquerdo:"Dedos do pé esquerdo",
    dorso_direito:"Dorso do pé direito", dorso_esquerdo:"Dorso do pé esquerdo",
    entre_dedos_direito:"Entre os dedos do pé direito", entre_dedos_esquerdo:"Entre os dedos do pé esquerdo"
  };
  async function load(db, current, checking = false) {
    const version = ++current.generation;
    const valid = () => opened === current && version === current.generation;
    try {
      const {data, error} = await db.rpc("fotos_inspecao_autorizadas", { p_inspecao: current.id });
      if (!valid()) return;
      if (error) throw Error();
      const rows = data || [];
      if (checking) {
        // Remove imagens que perderam autorização ou foram excluídas.
        const fresh = new Set(rows.map(f => f.id));
        for (const [id, figure] of current.figures) {
          if (!fresh.has(id)) {
            const url = current.urls.get(id);
            if (url) URL.revokeObjectURL(url);
            current.urls.delete(id);
            current.figures.delete(id);
            figure.remove();
          }
        }
        if (!rows.length) current.status.textContent = "Nenhuma fotografia disponível ou compartilhamento encerrado.";
        else if (rows.some(row => !current.figures.has(row.id))) current.status.textContent = "Há novas fotografias. Feche e abra novamente para atualizar.";
        return;
      }
      if (!rows.length) {
        current.status.textContent = "Nenhuma fotografia compartilhada nesta inspeção.";
        return;
      }
      current.status.textContent = rows.length + (rows.length===1?" fotografia":" fotografias");
      for (const f of rows) {
        if (!valid()) return;
        const fig=element("figure"),caption=element("figcaption",(regions[f.local_pe]||"Região não informada")+" — "+new Date(f.created_at).toLocaleString("pt-BR"));
        fig.className="ps-foto-card";
        const preview=element("div","Carregando imagem…");preview.className="ps-foto-previa";
        fig.append(preview,caption);current.grid.append(fig);current.figures.set(f.id,fig);
        try {
          const {data:blob,error:err}=await db.storage.from("fotos-inspecao").download(f.caminho_arquivo, {}, {cache:"no-store"});
          if (!valid()) return;
          if (err||!blob) throw Error();
          const url=URL.createObjectURL(blob);current.urls.set(f.id,url);
          const img=element("img");img.src=url;img.alt=regions[f.local_pe]||"Fotografia da inspeção";img.referrerPolicy="no-referrer";
          img.onerror=()=>{URL.revokeObjectURL(url);current.urls.delete(f.id);preview.textContent="Fotografia indisponível.";};
          preview.replaceChildren(img);
        } catch { if(valid())preview.textContent="Fotografia indisponível."; }
      }
    } catch {
      if(valid()){
        for(const u of current.urls.values())URL.revokeObjectURL(u);
        current.urls.clear();current.figures.clear();current.grid.replaceChildren();
        current.status.textContent="Não foi possível confirmar o acesso. Abra novamente para tentar.";
      }
    }
  }
  function attach(db, card, inspection) {
    const button=element("button","Ver fotografias");
    button.type="button";button.className="botao-profissional";button.setAttribute("aria-expanded","false");
    const panel=element("section");panel.className="ps-fotos-profissional";panel.hidden=true;
    panel.id="ps-fotos-"+inspection.id;button.setAttribute("aria-controls",panel.id);
    card.append(button,panel);
    button.onclick=async()=>{
      if(opened?.button===button){close();return;}
      close();
      const status=element("p","Carregando fotografias…");status.setAttribute("role","status");
      const grid=element("div");grid.className="ps-foto-grid";
      panel.append(status,grid);panel.hidden=false;button.setAttribute("aria-expanded","true");button.textContent="Ocultar fotografias";
      const current={id:inspection.id,panel,button,status,grid,urls:new Map(),figures:new Map(),generation:0,timer:null};
      opened=current;
      await load(db,current);
      if(opened===current)current.timer=setInterval(()=>load(db,current,true),30000);
    };
  }
  document.addEventListener("ps-registros-profissional-limpar",close);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)close();});
  window.addEventListener("pagehide",close);
  document.addEventListener("DOMContentLoaded",()=>{
    document.querySelectorAll("[data-secao]").forEach(b=>b.addEventListener("click",close));
    document.getElementById("btn-sair-profissional")?.addEventListener("click",close);
  });
  window.PassoSeguroFotosProfissional=Object.freeze({attach,close});
})();
