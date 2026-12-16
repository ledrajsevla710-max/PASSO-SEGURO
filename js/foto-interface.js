/* Galeria privada: consulta autenticada e exclusão do arquivo mais metadados. */
document.addEventListener("DOMContentLoaded", () => {
  const gallery = document.getElementById("galeria-fotos-paciente");
  if (!gallery) return;
  const db = window.PASSO_SEGURO?.supabaseClient || window.supabaseClient;
  const status = document.getElementById("ps-galeria-status");
  const previous = document.getElementById("ps-galeria-anterior");
  const next = document.getElementById("ps-galeria-proxima");
  const refreshButton = document.getElementById("ps-galeria-atualizar");
  const pageSize = 12;
  const urls = new Map();
  let generation = 0, page = 0, active = false, deleting = false;

  function clear() {
    generation++;
    for (const url of urls.values()) URL.revokeObjectURL(url);
    urls.clear();
    gallery.replaceChildren();
  }
  function controls(disabled, more = false) {
    previous.disabled = disabled || page === 0;
    next.disabled = disabled || !more;
    refreshButton.disabled = disabled;
  }
  async function refresh(message = "") {
    if (!active) return;
    clear();
    const token = generation;
    controls(true);
    status.textContent = "Carregando fotografias…";
    try {
      const { data: auth, error: ae } = await db.auth.getUser();
      if (ae || !auth?.user) throw Error();
      const { data, error } = await db.from("fotos_inspecao")
        .select("id,local_pe,created_at,caminho_arquivo,inspecoes!inner(paciente_id)")
        .eq("inspecoes.paciente_id", auth.user.id)
        .order("created_at", { ascending: false }).order("id")
        .range(page * pageSize, page * pageSize + pageSize);
      if (token !== generation) return;
      if (error) throw error;
      const rows = (data || []).slice(0, pageSize);
      if (!rows.length && page > 0) { page--; return refresh(message); }
      status.textContent = message || (rows.length ? "" : "Nenhuma fotografia salva.");
      controls(false, (data || []).length > pageSize);
      for (const f of rows) {
        const figure = document.createElement("figure");
        figure.className = "ps-foto-card";
        const caption = document.createElement("figcaption");
        caption.textContent = window.PassoSeguroFotos.traduzirLocal(f.local_pe) + " — " + new Date(f.created_at).toLocaleString("pt-BR");
        const preview = document.createElement("div");
        preview.className = "ps-foto-previa";
        preview.textContent = "Carregando imagem…";
        const del = document.createElement("button");
        del.type = "button";
        del.className = "ps-foto-excluir";
        del.textContent = "Excluir foto";
        del.setAttribute("aria-label", "Excluir foto: " + caption.textContent);
        figure.append(preview, caption, del);
        gallery.append(figure);
        del.onclick = async () => {
          if (deleting || !active) return;
          if (!window.confirm("Excluir esta foto definitivamente do aplicativo? A inspeção será mantida. Profissionais autorizados não poderão abrir a foto novamente. Cópias já feitas fora do aplicativo não podem ser apagadas.")) return;
          deleting = true;
          controls(true);
          for (const btn of gallery.querySelectorAll("button")) btn.disabled = true;
          status.textContent = "Excluindo fotografia…";
          try {
            await window.PassoSeguroFotos.excluir(f.id);
            document.dispatchEvent(new CustomEvent("ps-foto-excluida", { detail: { id: f.id } }));
            if (active) await refresh("Foto excluída. A inspeção foi mantida.");
          } catch (e) {
            if (active) await refresh(e.message || "Não foi possível confirmar a exclusão. Tente novamente.");
          } finally { deleting = false; }
        };
        // Usar download autenticado (não link público nem URL assinada).
        (async () => {
          try {
            const { data: blob, error: err } = await db.storage.from("fotos-inspecao")
              .download(f.caminho_arquivo, {}, { cache: "no-store" });
            if (token !== generation) return;
            if (err || !blob) throw Error();
            const url = URL.createObjectURL(blob);
            urls.set(f.id, url);
            const img = document.createElement("img");
            img.src = url;
            img.alt = "Fotografia de " + window.PassoSeguroFotos.traduzirLocal(f.local_pe);
            img.referrerPolicy = "no-referrer";
            img.onerror = () => { URL.revokeObjectURL(url); urls.delete(f.id); preview.textContent = "Imagem indisponível. Você ainda pode excluí-la."; };
            preview.replaceChildren(img);
          } catch { if (token === generation) preview.textContent = "Imagem indisponível. Você ainda pode excluí-la."; }
        })();
      }
    } catch {
      if (token === generation) {
        status.textContent = "Não foi possível carregar as fotografias. Tente atualizar.";
        controls(false);
      }
    }
  }
  previous.onclick = () => { if (!deleting && page > 0) { page--; refresh(); } };
  next.onclick = () => { if (!deleting) { page++; refresh(); } };
  refreshButton.onclick = () => { if (!deleting) refresh(); };
  // O evento unifica cliques, navegação pelo botão voltar e acesso por link.
  document.addEventListener("ps:pagina", e => {
    const opening = e.detail.destino === "fotos";
    if (opening) { active = true; page = 0; refresh(); }
    else { active = false; clear(); status.textContent = ""; }
  });
  window.addEventListener("pagehide", () => { active = false; clear(); });
  window.addEventListener("pageshow", e => {
    if (e.persisted && document.getElementById("page-fotos")?.classList.contains("active")) {
      active = true; refresh();
    }
  });
});
