/* Interface de fotografias: acesso restrito ao paciente autenticado. */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-envio-foto");
  if (!form) return;
  const db = window.PASSO_SEGURO?.supabaseClient || window.supabaseClient;
  const api = window.PassoSeguroFotos;
  const select = document.getElementById("select-inspecao-foto");
  const region = document.getElementById("local-foto-galeria");
  const file = document.getElementById("input-foto-arquivo");
  const message = document.getElementById("mensagem-foto");
  const gallery = document.getElementById("galeria-fotos-paciente");
  const button = form.querySelector('button[type="submit"]');
  let busy = false, generation = 0;
  const say = value => { message.textContent = value; };
  const regions = ["planta_direita","planta_esquerda","calcanhar_direito","calcanhar_esquerdo","dedos_direito","dedos_esquerdo","dorso_direito","dorso_esquerdo","entre_dedos_direito","entre_dedos_esquerdo","outro"];
  for (const key of regions) region.add(new Option(api.traduzirLocal(key),key));
  async function loadGallery() {
    const token = ++generation;
    gallery.replaceChildren();
    if (!select.value) { gallery.textContent = "Selecione uma inspeção para visualizar suas fotos."; return; }
    try {
      const photos = await api.listar(select.value,{incluirUrls:true,tempoSegundos:120});
      if (token !== generation) return;
      if (!photos.length) gallery.textContent = "Nenhuma fotografia nesta inspeção.";
      for (const photo of photos) {
        const card = document.createElement("figure");
        const caption = document.createElement("figcaption");
        caption.textContent = photo.local_pe_label;
        if (photo.url_assinada) {
          const img = document.createElement("img");
          img.src = photo.url_assinada;
          img.alt = photo.local_pe_label;
          img.style.maxWidth = "100%";
          img.referrerPolicy = "no-referrer";
          card.append(img);
        } else card.append(document.createTextNode("Imagem indisponível."));
        card.append(caption); gallery.append(card);
      }
    } catch { if (token === generation) gallery.textContent = "Não foi possível carregar as fotografias."; }
  }
  async function refresh() {
    if (busy) return;
    busy = true; button.disabled = true;
    try {
      const {data:auth,error:authError} = await db.auth.getUser();
      if (authError || !auth?.user) throw Error("Sessão inválida.");
      const {data,error} = await db.from("inspecoes").select("id,data_inspecao").eq("paciente_id",auth.user.id).order("data_inspecao",{ascending:false});
      if (error) throw error;
      const previous = select.value;
      select.replaceChildren(new Option("Selecione uma inspeção",""));
      for (const row of data || []) select.add(new Option(new Date(row.data_inspecao).toLocaleString("pt-BR"),row.id));
      if ([...select.options].some(o=>o.value===previous)) select.value=previous;
      if (!data?.length) say("Registre uma inspeção antes de enviar fotos.");
      else say("");
      await loadGallery();
    } catch { say("Não foi possível consultar suas inspeções. Tente novamente."); }
    finally { busy=false; button.disabled=false; }
  }
  select.addEventListener("change",loadGallery);
  document.querySelectorAll('[data-page="fotos"]').forEach(el=>el.addEventListener("click",refresh));
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    busy=true; button.disabled=true; say("Enviando fotografia...");
    try {
      await api.enviar(file.files[0],select.value,region.value);
      file.value=""; say("Fotografia registrada com sucesso.");
      await loadGallery();
    } catch { say("Não foi possível registrar a fotografia. Verifique o formato, tamanho e conexão e tente novamente."); }
    finally { busy=false; button.disabled=false; }
  });
  refresh();
});
