/* =====================================================
   PASSO SEGURO
   Arquivo: js/inspecao.js
   Módulo: Inspeção guiada dos pés
   Banco: Supabase (tabelas inspecoes + alteracoes)
===================================================== */

(function () {
  "use strict";

  const LOCAIS_VALIDOS = [
    "planta_direita",
    "planta_esquerda",
    "calcanhar_direito",
    "calcanhar_esquerdo",
    "dedos_direito",
    "dedos_esquerdo",
    "dorso_direito",
    "dorso_esquerdo",
    "entre_dedos_direito",
    "entre_dedos_esquerdo",
    "outro"
  ];

  const SET_LOCAIS = new Set(LOCAIS_VALIDOS);

  const MAPA_TIPO_ALTERACAO = {
    vermelhidao: "vermelhidao",
    "vermelhidão": "vermelhidao",
    "vermelhidao ou manchas": "vermelhidao",
    inchaco: "inchaco",
    "inchaço": "inchaco",
    inchado: "inchaco",
    "pe quente ou inchado": "inchaco",
    "pé quente ou inchado": "inchaco",
    calor: "calor",
    "calor local": "calor",
    bolha: "bolha",
    calo: "calo",
    "calosidade/pele seca": "calo",
    "calosidade ou pele seca": "calo",
    ferimento: "ferimento",
    "ferida/curativo ativo": "ferimento",
    "ferida ou curativo ativo": "ferimento",
    secrecao: "secrecao",
    "secreção": "secrecao",
    dor: "dor",
    "dor ou sensibilidade alterada": "dor",
    outro: "outro"
  };

  const MAPA_REGIAO_BASE = {
    planta: "planta",
    planta_do_pe: "planta",
    calcanhar: "calcanhar",
    dedos: "dedos",
    entre_dedos: "entre_dedos",
    "entre os dedos": "entre_dedos",
    dorso: "dorso",
    outro: "outro"
  };

  let usuarioInspecao = null;
  let salvandoInspecao = false;

  function obterCliente() {
    return (
      window.PASSO_SEGURO?.supabaseClient ||
      window.supabaseClient ||
      window.supabase ||
      null
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    inicializarInspecao();
  });

  async function inicializarInspecao() {
    try {
      const supabase = obterCliente();
      if (!supabase) throw new Error("Supabase não inicializado.");

      const { data, error } = await supabase.auth.getUser();
      if (error || !data?.user) {
        window.location.href = "login.html";
        return;
      }

      usuarioInspecao = data.user;

      const formulario = document.getElementById("form-inspecao");
      if (formulario) {
        formulario.addEventListener("submit", registrarInspecao);
      }

      if (typeof window.carregarHistorico === "function") {
        await window.carregarHistorico();
      } else if (typeof carregarHistoricoInspecao === "function") {
        await carregarHistoricoInspecao();
      }
    } catch (erro) {
      console.error("Erro na inspeção:", erro);
      mostrarMensagemInspecao("Não foi possível iniciar a inspeção.", "erro");
    }
  }

  function normalizarLocalPe(valor) {
    if (valor == null) return "outro";

    let bruto = String(valor).trim().toLowerCase();
    if (!bruto) return "outro";

    bruto = bruto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "");

    if (SET_LOCAIS.has(bruto)) return bruto;

    const sinonimos = {
      planta_dir: "planta_direita",
      planta_esq: "planta_esquerda",
      calcanhar_dir: "calcanhar_direito",
      calcanhar_esq: "calcanhar_esquerdo",
      dedos_dir: "dedos_direito",
      dedos_esq: "dedos_esquerdo",
      dorso_dir: "dorso_direito",
      dorso_esq: "dorso_esquerdo",
      entre_dedos_dir: "entre_dedos_direito",
      entre_dedos_esq: "entre_dedos_esquerdo",
      planta: "outro",
      calcanhar: "outro",
      dedos: "outro",
      dorso: "outro",
      entre_dedos: "outro"
    };

    if (sinonimos[bruto]) return sinonimos[bruto];
    return "outro";
  }

  function normalizarTipoAlteracao(valor) {
    if (valor == null) return "outro";

    const bruto = String(valor).trim().toLowerCase();
    if (!bruto) return "outro";

    if (MAPA_TIPO_ALTERACAO[bruto]) return MAPA_TIPO_ALTERACAO[bruto];

    const semAcento = bruto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (MAPA_TIPO_ALTERACAO[semAcento]) return MAPA_TIPO_ALTERACAO[semAcento];

    const slug = semAcento
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40);

    return slug || "outro";
  }

  function expandirPeERegiao(pe, regiaoBase) {
    const base =
      MAPA_REGIAO_BASE[String(regiaoBase || "").trim().toLowerCase()] ||
      String(regiaoBase || "").trim().toLowerCase();

    const peNorm = String(pe || "").trim().toLowerCase();

    const lados =
      peNorm === "ambos" || peNorm === "both"
        ? ["direito", "esquerda"]
        : peNorm === "esquerdo" || peNorm === "esquerda" || peNorm === "left"
          ? ["esquerda"]
          : ["direito"];

    const sufixo = (lado) => {
      if (base === "planta" || base === "entre_dedos") {
        return lado === "direito" ? "direita" : "esquerda";
      }
      return lado === "direito" ? "direito" : "esquerdo";
    };

    if (!base || base === "outro") return ["outro"];

    const locais = lados.map((lado) =>
      normalizarLocalPe(`${base}_${sufixo(lado)}`)
    );

    return [...new Set(locais)];
  }

  function coletarLocaisSelecionados() {
    const locais = [];

    document
      .querySelectorAll(
        'input[name="local_pe"]:checked, input[name="regiao_pe"]:checked, input[name="regiao-pe"]:checked'
      )
      .forEach((el) => locais.push(normalizarLocalPe(el.value)));

    const multi = document.querySelector(
      'select[name="local_pe"][multiple], select#local-pe[multiple], select#regiao-pe[multiple]'
    );
    if (multi) {
      Array.from(multi.selectedOptions).forEach((opt) =>
        locais.push(normalizarLocalPe(opt.value))
      );
    }

    if (locais.length === 0) {
      const peEl = document.getElementById("pe-observado");
      const regiaoEl = document.getElementById("regiao-pe");
      const pe = peEl ? peEl.value : "";
      const regiao = regiaoEl ? regiaoEl.value : "";
      if (regiao) {
        expandirPeERegiao(pe || "direito", regiao).forEach((l) =>
          locais.push(l)
        );
      }
    }

    if (locais.length === 0) {
      const localEl =
        document.getElementById("local-pe") ||
        document.getElementById("local_pe");
      if (localEl && localEl.value) {
        locais.push(normalizarLocalPe(localEl.value));
      }
    }

    return [...new Set(locais.filter((l) => SET_LOCAIS.has(l)))];
  }

  function coletarTiposAlteracao() {
    const tipos = Array.from(
      document.querySelectorAll('input[name="alteracao"]:checked')
    ).map((el) => normalizarTipoAlteracao(el.value));

    return [...new Set(tipos.filter(Boolean))];
  }

  function obterObservacoes() {
    const el =
      document.getElementById("observacoes-inspecao") ||
      document.getElementById("observacoes") ||
      document.querySelector('textarea[name="observacoes"]');
    return el ? String(el.value || "").trim() : "";
  }

  function obterArquivoFoto() {
    const input =
      document.getElementById("foto-inspecao") ||
      document.querySelector("#form-inspecao input[type='file']") ||
      document.getElementById("input-foto-arquivo");

    if (!input || !input.files || input.files.length === 0) return null;
    return input.files[0];
  }

  function obterLocalFoto(locaisInspecao) {
    const seletorFoto =
      document.getElementById("local-foto") ||
      document.getElementById("regiao-foto") ||
      document.querySelector('[name="local_foto"]');

    if (seletorFoto && seletorFoto.value) {
      return normalizarLocalPe(seletorFoto.value);
    }
    if (locaisInspecao && locaisInspecao.length > 0) return locaisInspecao[0];
    return "outro";
  }

  async function garantirPerfilExiste(userId) {
    const supabase = obterCliente();
    if (!supabase || !userId) {
      throw new Error("Não foi possível validar o perfil.");
    }

    const { data, error } = await supabase
      .from("perfis_usuarios")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (error) console.warn("Aviso ao consultar perfil:", error.message);
    if (data?.id) return data;

    const { data: userData } = await supabase.auth.getUser();
    const email = userData?.user?.email || null;

    const { data: criado, error: erroInsert } = await supabase
      .from("perfis_usuarios")
      .upsert(
        {
          id: userId,
          email: email,
          tipo: "paciente",
          status_clinico: "remissao"
        },
        { onConflict: "id" }
      )
      .select("id")
      .single();

    if (erroInsert) {
      throw new Error(
        "Não foi possível preparar seu perfil antes da inspeção: " +
          erroInsert.message
      );
    }

    return criado;
  }

  async function registrarInspecao(event) {
    if (event) event.preventDefault();
    if (salvandoInspecao) return;

    const btn =
      document.querySelector('#form-inspecao button[type="submit"]') ||
      document.querySelector("#form-inspecao .btn-primary");
    const textoOriginalBtn = btn ? btn.textContent : "";

    try {
      salvandoInspecao = true;
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Salvando...";
      }

      const supabase = obterCliente();
      if (!supabase) throw new Error("Supabase não inicializado.");

      if (!usuarioInspecao) {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data?.user) throw new Error("Usuário não autenticado.");
        usuarioInspecao = data.user;
      }

      await garantirPerfilExiste(usuarioInspecao.id);

      let locais = coletarLocaisSelecionados();
      const tipos = coletarTiposAlteracao();
      const observacoes = obterObservacoes();

      if (locais.length === 0 && tipos.length > 0) locais = ["outro"];

      if (locais.length === 0 && tipos.length === 0 && !observacoes) {
        mostrarMensagemInspecao(
          "Selecione a região observada ou marque o que você observou.",
          "erro"
        );
        return;
      }

      if (locais.length === 0) locais = ["outro"];

      const { data: inspecao, error: erroInspecao } = await supabase
        .from("inspecoes")
        .insert({
          paciente_id: usuarioInspecao.id,
          observacoes: observacoes || null
        })
        .select("id")
        .single();

      if (erroInspecao) {
        throw new Error(
          "Não foi possível salvar a inspeção: " + erroInspecao.message
        );
      }

      const inspecaoId = inspecao.id;
      const linhasAlteracao = [];

      if (tipos.length > 0) {
        const vistos = new Set();
        for (const local of locais) {
          const localOk = normalizarLocalPe(local);
          for (const tipo of tipos) {
            const tipoOk = normalizarTipoAlteracao(tipo);
            const chave = localOk + "|" + tipoOk;
            if (vistos.has(chave)) continue;
            vistos.add(chave);
            linhasAlteracao.push({
              inspecao_id: inspecaoId,
              local_pe: localOk,
              tipo_alteracao: tipoOk
            });
          }
        }
      }

      if (linhasAlteracao.length > 0) {
        const { error: erroAlt } = await supabase
          .from("alteracoes")
          .insert(linhasAlteracao);

        if (erroAlt) {
          console.error("Erro ao salvar alterações:", erroAlt);
          mostrarMensagemInspecao(
            "Inspeção salva, mas houve problema ao registrar as alterações: " +
              erroAlt.message,
            "erro"
          );
        }
      }

      let avisoFoto = "";
      const arquivo = obterArquivoFoto();
      if (arquivo) {
        if (
          window.PassoSeguroFotos &&
          typeof window.PassoSeguroFotos.enviar === "function"
        ) {
          try {
            const localFoto = obterLocalFoto(locais);
            await window.PassoSeguroFotos.enviar(
              arquivo,
              inspecaoId,
              localFoto
            );
          } catch (erroFoto) {
            console.error("Erro ao enviar foto:", erroFoto);
            avisoFoto =
              " A inspeção foi salva, mas a fotografia não pôde ser enviada: " +
              (erroFoto.message || "erro desconhecido") +
              ".";
          }
        } else {
          avisoFoto =
            " A inspeção foi salva, mas o módulo de fotografias não está disponível.";
        }
      }

      mostrarMensagemInspecao(
        avisoFoto
          ? "Inspeção registrada." + avisoFoto
          : "Inspeção registrada com sucesso!",
        avisoFoto ? "aviso" : "sucesso"
      );

      limparFormularioInspecao();
      await atualizarHistorico();
    } catch (erro) {
      console.error("Erro ao registrar:", erro);
      mostrarMensagemInspecao(
        "Erro ao salvar inspeção: " + (erro.message || "tente novamente."),
        "erro"
      );
    } finally {
      salvandoInspecao = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = textoOriginalBtn || "Registrar inspeção";
      }
    }
  }

  function limparFormularioInspecao() {
    const form = document.getElementById("form-inspecao");
    if (form) form.reset();

    document
      .querySelectorAll(
        '#form-inspecao input[type="checkbox"], input[name="alteracao"], input[name="local_pe"], input[name="regiao_pe"]'
      )
      .forEach((el) => {
        el.checked = false;
      });

    const fotoInput =
      document.getElementById("foto-inspecao") ||
      document.querySelector("#form-inspecao input[type='file']");
    if (fotoInput) fotoInput.value = "";

    const preview =
      document.getElementById("preview-foto-inspecao") ||
      document.querySelector("#form-inspecao .preview-foto");
    if (preview) {
      if (preview.tagName === "IMG") {
        preview.removeAttribute("src");
        preview.style.display = "none";
      } else {
        preview.innerHTML = "";
      }
    }
  }

  async function atualizarHistorico() {
    try {
      if (typeof window.carregarHistorico === "function") {
        await window.carregarHistorico();
      } else if (typeof carregarHistoricoInspecao === "function") {
        await carregarHistoricoInspecao();
      }
    } catch (e) {
      console.warn("Não foi possível atualizar o histórico:", e);
    }
  }

  async function carregarHistoricoInspecao() {
    const container =
      document.getElementById("lista-historico") ||
      document.getElementById("container-historico-inspecoes");

    if (!container || !usuarioInspecao) return;

    container.textContent = "Carregando histórico...";

    try {
      const supabase = obterCliente();
      const { data, error } = await supabase
        .from("inspecoes")
        .select(
          `
          id,
          created_at,
          observacoes,
          alteracoes (
            local_pe,
            tipo_alteracao
          )
        `
        )
        .eq("paciente_id", usuarioInspecao.id)
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) throw error;

      if (!data || data.length === 0) {
        container.textContent =
          "Nenhuma inspeção registrada até o momento.";
        return;
      }

      const lista = document.createElement("div");

      data.forEach((registro) => {
        const card = document.createElement("div");
        card.style.cssText =
          "padding:12px;margin-bottom:10px;border:1px solid #dbe3ea;border-radius:8px;";

        const titulo = document.createElement("strong");
        titulo.textContent = new Date(registro.created_at).toLocaleString(
          "pt-BR"
        );

        const alts = Array.isArray(registro.alteracoes)
          ? registro.alteracoes
          : [];

        const pAlt = document.createElement("p");
        pAlt.textContent =
          "Alterações: " +
          (alts.length === 0
            ? "Nenhuma alteração relatada"
            : alts
                .map(
                  (a) =>
                    (a.tipo_alteracao || "alteração") +
                    " (" +
                    (a.local_pe || "outro") +
                    ")"
                )
                .join(", "));

        card.append(titulo, pAlt);

        if (registro.observacoes) {
          const pObs = document.createElement("p");
          pObs.textContent = "Obs.: " + registro.observacoes;
          card.appendChild(pObs);
        }

        lista.appendChild(card);
      });

      container.replaceChildren(lista);
    } catch (erro) {
      console.error("Erro no histórico:", erro);
      container.textContent = "Não foi possível carregar o histórico.";
    }
  }

  function mostrarMensagemInspecao(mensagem, tipo) {
    const elemento = document.getElementById("mensagem-inspecao");
    if (!elemento) {
      alert(mensagem);
      return;
    }

    elemento.textContent = mensagem;
    elemento.className = "message";

    if (tipo === "sucesso") {
      elemento.classList.add("alerta-sucesso");
      elemento.style.color = "#1b5e20";
    } else if (tipo === "aviso") {
      elemento.classList.add("alerta-aviso");
      elemento.style.color = "#5d4037";
    } else if (tipo === "erro") {
      elemento.classList.add("alerta-erro");
      elemento.style.color = "#b71c1c";
    }
  }

  window.registrarInspecao = registrarInspecao;
  window.garantirPerfilExiste = garantirPerfilExiste;
  window.normalizarLocalPe = normalizarLocalPe;
  window.normalizarTipoAlteracao = normalizarTipoAlteracao;
  window.mostrarMensagemInspecao = mostrarMensagemInspecao;
  window.carregarHistoricoInspecao = carregarHistoricoInspecao;
})();
