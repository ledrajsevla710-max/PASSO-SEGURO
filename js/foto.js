/* =====================================================
   PASSO SEGURO
   ARQUIVO: js/foto.js
   MÓDULO DE FOTOGRAFIAS DAS INSPEÇÕES (POR REGIÃO)
   ===================================================== */

(function () {
  "use strict";

  // ---------------------------------------------------
  // 1. CONFIGURAÇÕES
  // ---------------------------------------------------

  const BUCKET_PADRAO = "fotos-inspecao";
  const TABELA_FOTOS_PADRAO = "fotos_inspecao";
  const TABELA_INSPECOES_PADRAO = "inspecoes";

  const TAMANHO_MAXIMO = 5 * 1024 * 1024; // 5 MB

  const TIPOS_PERMITIDOS = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  const ROTULOS_LOCAIS = {
    planta_direita: "Planta do pé direito",
    planta_esquerda: "Planta do pé esquerdo",
    calcanhar_direito: "Calcanhar direito",
    calcanhar_esquerdo: "Calcanhar esquerdo",
    dedos_direito: "Dedos do pé direito",
    dedos_esquerdo: "Dedos do pé esquerdo",
    dorso_direito: "Dorso do pé direito",
    dorso_esquerdo: "Dorso do pé esquerdo",
    entre_dedos_direito: "Entre os dedos (pé direito)",
    entre_dedos_esquerdo: "Entre os dedos (pé esquerdo)",
    outro: "Outra região do pé"
  };

  const LOCAIS_PERMITIDOS = Object.keys(ROTULOS_LOCAIS);

  // ---------------------------------------------------
  // 2. CLIENTE E TABELAS
  // ---------------------------------------------------

  function obterCliente() {
    const cliente =
      window.PASSO_SEGURO?.supabaseClient ||
      window.supabaseClient;

    if (!cliente) {
      throw new Error(
        "Supabase não inicializado. Verifique config.js."
      );
    }

    return cliente;
  }

  function obterTabelaFotos() {
    return window.PASSO_SEGURO?.TABELAS?.FOTOS_INSPECAO || TABELA_FOTOS_PADRAO;
  }

  function obterTabelaInspecoes() {
    return window.PASSO_SEGURO?.TABELAS?.INSPECOES || TABELA_INSPECOES_PADRAO;
  }

  function obterBucket() {
    return window.PASSO_SEGURO?.BUCKETS?.FOTOS || BUCKET_PADRAO;
  }

  // ---------------------------------------------------
  // 3. VERIFICAR USUÁRIO AUTENTICADO
  // ---------------------------------------------------

  async function obterUsuario() {
    const supabase = obterCliente();

    const { data, error } =
      await supabase.auth.getUser();

    if (error || !data?.user) {
      throw new Error(
        "Usuário não autenticado. Faça login novamente."
      );
    }

    return data.user;
  }

  // ---------------------------------------------------
  // 4. VALIDAR INSPEÇÃO
  // ---------------------------------------------------

  async function validarInspecao(inspecaoId, usuarioId) {
    const supabase = obterCliente();
    const tabelaInspecoes = obterTabelaInspecoes();

    if (!inspecaoId) {
      throw new Error("Informe a inspeção.");
    }

    const { data, error } = await supabase
      .from(tabelaInspecoes)
      .select("id, paciente_id")
      .eq("id", inspecaoId)
      .eq("paciente_id", usuarioId)
      .single();

    if (error || !data) {
      throw new Error(
        "Inspeção não encontrada ou sem autorização."
      );
    }

    return data;
  }

  // ---------------------------------------------------
  // 5. VALIDAR ARQUIVO
  // ---------------------------------------------------

  function validarArquivo(arquivo) {
    if (!arquivo) {
      throw new Error("Selecione uma fotografia.");
    }

    if (!TIPOS_PERMITIDOS.includes(arquivo.type)) {
      throw new Error(
        "Formato inválido. Utilize JPEG, PNG ou WebP."
      );
    }

    if (arquivo.size <= 0 || arquivo.size > TAMANHO_MAXIMO) {
      throw new Error(
        "A fotografia deve ter no máximo 5 MB."
      );
    }
  }

  // ---------------------------------------------------
  // 6. NORMALIZAR E VALIDAR LOCAL DO PÉ
  // ---------------------------------------------------

  function normalizarLocal(localPe) {
    if (!localPe) return "";
    const chave = String(localPe).trim().toLowerCase();

    const alias = {
      "planta do pé direito": "planta_direita",
      "planta do pe direito": "planta_direita",
      "planta do pé esquerdo": "planta_esquerda",
      "planta do pe esquerdo": "planta_esquerda",
      "calcanhar direito": "calcanhar_direito",
      "calcanhar esquerdo": "calcanhar_esquerdo",
      "dedos do pé direito": "dedos_direito",
      "dedos do pe direito": "dedos_direito",
      "dedos do pé esquerdo": "dedos_esquerdo",
      "dedos do pe esquerdo": "dedos_esquerdo",
      "dorso do pé direito": "dorso_direito",
      "dorso do pe direito": "dorso_direito",
      "dorso do pé esquerdo": "dorso_esquerdo",
      "dorso do pe esquerdo": "dorso_esquerdo",
      "entre os dedos (pé direito)": "entre_dedos_direito",
      "entre os dedos (pe direito)": "entre_dedos_direito",
      "entre os dedos (pé esquerdo)": "entre_dedos_esquerdo",
      "entre os dedos (pe esquerdo)": "entre_dedos_esquerdo"
    };

    return alias[chave] || chave;
  }

  function validarLocal(localPe) {
    const normalizado = normalizarLocal(localPe);
    if (!LOCAIS_PERMITIDOS.includes(normalizado)) {
      throw new Error(
        "Informe uma região válida do pé."
      );
    }
    return normalizado;
  }

  function traduzirLocal(localPe) {
    const normalizado = normalizarLocal(localPe);
    return ROTULOS_LOCAIS[normalizado] || localPe || "Região não informada";
  }

  // ---------------------------------------------------
  // 7. GERAR NOME DO ARQUIVO
  // ---------------------------------------------------

  function gerarExtensao(tipo) {
    const extensoes = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp"
    };

    return extensoes[tipo];
  }

  function gerarNomeArquivo(tipo, localNormalizado = "") {
    const extensao = gerarExtensao(tipo);
    const sufixoLocal = localNormalizado ? `_${localNormalizado}` : "";
    return `${crypto.randomUUID()}${sufixoLocal}.${extensao}`;
  }

  // ---------------------------------------------------
  // 8. ENVIAR FOTOGRAFIA VINCULADA À INSPEÇÃO E REGIÃO
  // ---------------------------------------------------

  async function enviar(arquivo, inspecaoId, localPe, opcoes = {}) {
    const supabase = obterCliente();
    const bucket = obterBucket();
    const tabelaFotos = obterTabelaFotos();

    validarArquivo(arquivo);
    const localNormalizado = validarLocal(localPe);

    const usuario = await obterUsuario();
    await validarInspecao(inspecaoId, usuario.id);

    const nomeArquivo = gerarNomeArquivo(arquivo.type, localNormalizado);
    const caminhoArquivo = `${usuario.id}/${inspecaoId}/${nomeArquivo}`;

    const { error: erroUpload } = await supabase
      .storage
      .from(bucket)
      .upload(caminhoArquivo, arquivo, {
        contentType: arquivo.type,
        cacheControl: "0",
        upsert: false
      });

    if (erroUpload) {
      throw new Error(
        "Não foi possível enviar a fotografia: " +
        erroUpload.message
      );
    }

    const registro = {
      inspecao_id: inspecaoId,
      nome_arquivo: nomeArquivo,
      caminho_arquivo: caminhoArquivo,
      tipo_mime: arquivo.type,
      tamanho_bytes: arquivo.size,
      local_pe: localNormalizado,
      compartilhavel_equipe: opcoes.compartilharEquipe === true
    };

    const { data, error } = await supabase
      .from(tabelaFotos)
      .insert(registro)
      .select()
      .single();

    if (error) {
      const { error: erroRemocao } = await supabase
        .storage
        .from(bucket)
        .remove([caminhoArquivo]);

      if (erroRemocao) {
        console.error(
          "Não foi possível remover o arquivo órfão:",
          erroRemocao.message
        );
      }

      throw new Error(
        "Fotografia enviada, mas não foi possível " +
        "registrar seus dados: " + error.message
      );
    }

    return {
      sucesso: true,
      mensagem: "Fotografia registrada com sucesso.",
      fotografia: {
        ...data,
        local_pe_label: traduzirLocal(data.local_pe)
      }
    };
  }

  // ---------------------------------------------------
  // 9. LISTAR FOTOGRAFIAS DE UMA INSPEÇÃO
  // ---------------------------------------------------

  async function listar(inspecaoId, opcoes = {}) {
    const supabase = obterCliente();
    const usuario = await obterUsuario();
    const tabelaFotos = obterTabelaFotos();
    const bucket = obterBucket();

    await validarInspecao(inspecaoId, usuario.id);

    const { data, error } = await supabase
      .from(tabelaFotos)
      .select("*")
      .eq("inspecao_id", inspecaoId)
      .order("created_at", {
        ascending: false
      });

    if (error) {
      throw new Error(
        "Erro ao consultar fotografias: " +
        error.message
      );
    }

    const lista = data || [];
    const incluirUrls = Boolean(opcoes.incluirUrls);
    const tempoSegundos = opcoes.tempoSegundos || 120;

    if (!incluirUrls || lista.length === 0) {
      return lista.map((foto) => ({
        ...foto,
        local_pe_label: traduzirLocal(foto.local_pe)
      }));
    }

    return Promise.all(
      lista.map(async (foto) => {
        let urlAssinada = null;
        if (foto.caminho_arquivo) {
          const { data: signed } = await supabase
            .storage
            .from(bucket)
            .createSignedUrl(foto.caminho_arquivo, tempoSegundos);
          urlAssinada = signed?.signedUrl || null;
        }

        return {
          ...foto,
          local_pe_label: traduzirLocal(foto.local_pe),
          url_assinada: urlAssinada
        };
      })
    );
  }

  // ---------------------------------------------------
  // 10. GERAR URL TEMPORÁRIA
  // ---------------------------------------------------

  async function obterUrl(fotografiaId, tempoSegundos = 60) {
    const supabase = obterCliente();
    const usuario = await obterUsuario();
    const tabelaFotos = obterTabelaFotos();
    const bucket = obterBucket();

    const { data: foto, error: erroConsulta } =
      await supabase
        .from(tabelaFotos)
        .select("*")
        .eq("id", fotografiaId)
        .single();

    if (erroConsulta || !foto) {
      throw new Error(
        "Fotografia não encontrada ou sem autorização."
      );
    }

    await validarInspecao(
      foto.inspecao_id,
      usuario.id
    );

    const { data, error } = await supabase
      .storage
      .from(bucket)
      .createSignedUrl(
        foto.caminho_arquivo,
        tempoSegundos
      );

    if (error) {
      throw new Error(
        "Não foi possível acessar a fotografia: " +
        error.message
      );
    }

    return data.signedUrl;
  }

  // ---------------------------------------------------
  // 11. EXCLUIR FOTOGRAFIA
  // ---------------------------------------------------

  async function excluir(fotografiaId) {
    const supabase = obterCliente();
    const usuario = await obterUsuario();
    const tabelaFotos = obterTabelaFotos();
    const bucket = obterBucket();

    const { data: foto, error: erroConsulta } =
      await supabase
        .from(tabelaFotos)
        .select("*")
        .eq("id", fotografiaId)
        .single();

    if (erroConsulta || !foto) {
      throw new Error(
        "Fotografia não encontrada ou sem autorização."
      );
    }

    await validarInspecao(
      foto.inspecao_id,
      usuario.id
    );

    // Nunca manipular arquivos de outro paciente ou de outra inspeção.
    const parts = String(foto.caminho_arquivo || "").split("/");
    if (parts.length !== 3 || parts[0] !== usuario.id ||
        parts[1] !== String(foto.inspecao_id) || !parts[2]) {
      throw new Error("O caminho da fotografia não é válido. Procure o suporte.");
    }
    const arquivos = supabase.storage.from(bucket);
    const { data: removidos, error: erroStorage } = await arquivos.remove([foto.caminho_arquivo]);
    if (erroStorage) {
      throw new Error("Não foi possível excluir o arquivo. Tente novamente.");
    }

    // Permite concluir uma exclusão interrompida após a remoção do arquivo.
    // Se o Storage não confirma nenhuma remoção, verifica a pasta do próprio paciente.
    if (!Array.isArray(removidos) || !removidos.length) {
      const { data: restantes, error: erroLista } = await arquivos.list(parts.slice(0,2).join("/"), {
        search: parts[2], limit: 100
      });
      if (erroLista || !Array.isArray(restantes) || restantes.some(r => r.name === parts[2])) {
        throw new Error("Não foi possível confirmar a remoção do arquivo. Tente novamente.");
      }
    }

    const { data: apagado, error: erroBanco } = await supabase
      .from(tabelaFotos)
      .delete()
      .eq("id", fotografiaId)
      .select("id")
      .maybeSingle();

    if (erroBanco || !apagado) {
      throw new Error("Arquivo removido, mas seu registro não pôde ser confirmado. Atualize a galeria e tente novamente.");
    }

    return {
      sucesso: true,
      mensagem: "Fotografia excluída com sucesso."
    };
  }

  // ---------------------------------------------------
  // 12. DISPONIBILIZAR FUNÇÕES
  // ---------------------------------------------------

  window.PassoSeguroFotos = {
    enviar,
    listar,
    obterUrl,
    excluir,
    traduzirLocal
  };

  console.log(
    "Passo Seguro: módulo de fotografias carregado."
  );

})();
