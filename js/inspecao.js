  // Tipos exatamente como na constraint tipo_alteracao_valido
  const TIPOS_VALIDOS = new Set([
    "vermelhidao",
    "vermelhidão",
    "inchaco",
    "inchaço",
    "calor",
    "bolha",
    "calo",
    "ferimento",
    "secrecao",
    "secreção",
    "dor",
    "outro"
  ]);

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

  /**
   * Retorna SEMPRE um único valor da constraint local_pe_valido.
   */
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

    // Corrige o erro clássico: entre_dedos_direita → entre_dedos_direito
    const correcoes = {
      entre_dedos_direita: "entre_dedos_direito",
      entre_dedos_esquerda: "entre_dedos_esquerdo",
      planta_direito: "planta_direita",
      planta_esquerdo: "planta_esquerda",
      calcanhar_direita: "calcanhar_direito",
      calcanhar_esquerda: "calcanhar_esquerdo",
      dedos_direita: "dedos_direito",
      dedos_esquerda: "dedos_esquerdo",
      dorso_direita: "dorso_direito",
      dorso_esquerda: "dorso_esquerdo"
    };

    if (correcoes[bruto]) return correcoes[bruto];
    return "outro";
  }

  /**
   * tipo_alteracao: só valores da constraint (senão "outro")
   */
  function normalizarTipoAlteracao(valor) {
    if (valor == null) return "outro";

    const bruto = String(valor).trim().toLowerCase();
    if (!bruto) return "outro";

    if (MAPA_TIPO_ALTERACAO[bruto]) {
      const mapeado = MAPA_TIPO_ALTERACAO[bruto];
      return TIPOS_VALIDOS.has(mapeado) ? mapeado : "outro";
    }

    const semAcento = bruto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (MAPA_TIPO_ALTERACAO[semAcento]) {
      const mapeado = MAPA_TIPO_ALTERACAO[semAcento];
      return TIPOS_VALIDOS.has(mapeado) ? mapeado : "outro";
    }

    if (TIPOS_VALIDOS.has(bruto)) return bruto;
    if (TIPOS_VALIDOS.has(semAcento)) return semAcento;

    return "outro";
  }

  /**
   * Combina pé + região base nos ids EXATOS da constraint.
   * planta → _direita / _esquerda
   * demais → _direito / _esquerdo
   */
  function expandirPeERegiao(pe, regiaoBase) {
    const base =
      MAPA_REGIAO_BASE[String(regiaoBase || "").trim().toLowerCase()] ||
      String(regiaoBase || "").trim().toLowerCase();

    const peNorm = String(pe || "").trim().toLowerCase();

    // Lados sempre no masculino interno: direito | esquerdo
    const lados =
      peNorm === "ambos" || peNorm === "both"
        ? ["direito", "esquerdo"]
        : peNorm === "esquerdo" || peNorm === "esquerda" || peNorm === "left"
          ? ["esquerdo"]
          : ["direito"];

    if (!base || base === "outro") return ["outro"];

    const locais = lados.map((lado) => {
      // Apenas "planta" usa feminino na constraint
      if (base === "planta") {
        return lado === "direito" ? "planta_direita" : "planta_esquerda";
      }
      // calcanhar, dedos, dorso, entre_dedos → masculino
      return `${base}_${lado}`;
    });

    // Garante constraint e remove duplicatas
    return [...new Set(locais.map((l) => normalizarLocalPe(l)))];
  }
