// =====================================================
// PASSO SEGURO
// Arquivo: js/orientacoes.js
// Módulo de orientações educativas e preventivas
// Acessibilidade visual: fontes ampliadas, controle de
// tamanho de texto e leitura em voz alta (pt-BR).
// =====================================================

const OrientacoesModule = {
  escalaFonte: 1.15, // Padrão ampliado para facilitar a leitura

  diretrizes: [
    {
      id: 1,
      categoria: "Rotina diária",
      titulo: "Inspeção diária dos pés",
      icone: "fas fa-search",
      resumo: "Observe diariamente a planta, o calcanhar, o dorso e os espaços entre os dedos.",
      descricao:
        "Examine os dois pés todos os dias, de preferência em local bem iluminado. Procure áreas avermelhadas, bolhas, rachaduras, calos, inchaço ou diferença de temperatura. Se tiver dificuldade para enxergar ou alcançar a planta dos pés, utilize um espelho com cabo ou peça ajuda a um familiar ou cuidador.",
      pontosChave: [
        "Verifique planta, calcanhar, dorso e entre os dedos todos os dias",
        "Use espelho ou peça ajuda se houver dificuldade visual ou de mobilidade",
        "Compare um pé com o outro para perceber mudanças logo no início"
      ]
    },
    {
      id: 2,
      categoria: "Higiene",
      titulo: "Higiene e secagem adequada",
      icone: "fas fa-soap",
      resumo: "Lave com cuidado e seque bem, com atenção especial entre os dedos.",
      descricao:
        "Lave os pés diariamente com água morna e sabão neutro. Teste sempre a temperatura da água antes de colocar os pés (por exemplo, com o dorso da mão ou antebraço) e evite deixar os pés de molho por muito tempo. Seque com toalha macia, com toques suaves, sem deixar umidade entre os dedos.",
      pontosChave: [
        "Use água morna e sabão neutro; evite deixar os pés de molho",
        "Seque com toques suaves e não deixe umidade entre os dedos",
        "Mantenha a toalha sempre limpa e seca"
      ]
    },
    {
      id: 3,
      categoria: "Pele",
      titulo: "Hidratação correta da pele",
      icone: "fas fa-hand-holding-water",
      resumo: "Hidrate a pele seca para evitar rachaduras, sem aplicar entre os dedos.",
      descricao:
        "Passe creme ou loção hidratante nas áreas secas, como calcanhares e plantas, para manter a pele macia e evitar fissuras. Nunca aplique hidratante entre os dedos, pois a umidade nessa área favorece micoses e infecções.",
      pontosChave: [
        "Hidrate áreas secas após lavar e secar bem os pés",
        "Nunca aplique creme ou hidratante entre os dedos",
        "Não retire calos ou cutículas por conta própria com lâminas"
      ]
    },
    {
      id: 4,
      categoria: "Calçados e meias",
      titulo: "Cuidados essenciais com calçados",
      icone: "fas fa-shoe-prints",
      resumo: "Use calçados confortáveis e passe a mão por dentro antes de calçar.",
      descricao:
        "Prefira calçados fechados, macios, firmes e com espaço confortável para os dedos, evitando bicos finos, costuras internas que machuquem ou solados duros demais. Sempre passe a mão por dentro do calçado antes de calçar para verificar se há pedrinhas, dobras ou objetos, e evite andar descalço.",
      pontosChave: [
        "Passe a mão por dentro do calçado antes de vestir",
        "Evite andar descalço dentro de casa ou na rua",
        "Use meias limpas e confortáveis, sem costuras que apertem"
      ]
    },
    {
      id: 5,
      categoria: "Sinais de alerta",
      titulo: "Atenção a alterações percebidas",
      icone: "fas fa-exclamation-triangle",
      resumo: "Fique atento a sinais de alerta e registre o que notar.",
      descricao:
        "Observe sinais como vermelhidão, inchaço, aumento de calor em um dos pés, dor, formigamento ou dormência, bolhas, feridas ou secreção. Anotar essas alterações no aplicativo ajuda a acompanhar a evolução e facilita na hora da consulta.",
      pontosChave: [
        "Observe vermelhidão, calor, inchaço, dor, bolhas ou feridas",
        "Evite apoiar peso excessivo na região alterada até ser avaliado",
        "Registre no aplicativo para levar à equipe de saúde"
      ]
    },
    {
      id: 6,
      categoria: "Acompanhamento",
      titulo: "Avaliação profissional regular",
      icone: "fas fa-user-md",
      resumo: "Mantenha consultas regulares com a equipe de saúde.",
      descricao:
        "O cuidado diário em casa é muito importante, mas não substitui o acompanhamento com profissional de saúde. Leve seu histórico de inspeções nas consultas para apoiar a avaliação e tirar dúvidas com segurança.",
      pontosChave: [
        "Faça acompanhamento periódico na unidade ou serviço de saúde",
        "Leve seu histórico salvo ou impresso nas consultas",
        "Material educativo de apoio — não substitui avaliação médica"
      ]
    }
  ],

  escaparHTML(texto) {
    if (!texto) return "";
    const div = document.createElement("div");
    div.textContent = String(texto);
    return div.innerHTML;
  },

  carregarEscalaFonte() {
    const salvo = parseFloat(localStorage.getItem("passo_seguro_escala_fonte"));
    if (!Number.isNaN(salvo) && salvo >= 1.0 && salvo <= 1.5) {
      this.escalaFonte = salvo;
    }
    this.aplicarEscalaFonte();
  },

  aplicarEscalaFonte() {
    localStorage.setItem("passo_seguro_escala_fonte", String(this.escalaFonte.toFixed(2)));
    document.documentElement.style.fontSize = `${Math.round(this.escalaFonte * 16)}px`;

    const indicador = document.getElementById("indicador-tamanho-fonte");
    if (indicador) {
      indicador.textContent = `${Math.round(this.escalaFonte * 100)}%`;
    }
  },

  alterarTamanhoFonte(delta) {
    const novaEscala = Math.min(1.5, Math.max(1.0, Number((this.escalaFonte + delta).toFixed(2))));
    this.escalaFonte = novaEscala;
    this.aplicarEscalaFonte();
  },

  pararFala() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  },

  lerOrientacao(id) {
    if (!("speechSynthesis" in window)) {
      alert("Seu navegador não suporta leitura em voz alta.");
      return;
    }

    const item = this.diretrizes.find((d) => d.id === id);
    if (!item) return;

    window.speechSynthesis.cancel();

    const pontosTexto = Array.isArray(item.pontosChave) && item.pontosChave.length > 0
      ? ` Pontos principais: ${item.pontosChave.join(". ")}.`
      : "";

    const fala = new SpeechSynthesisUtterance(
      `${item.titulo}. ${item.resumo} ${item.descricao}${pontosTexto}`
    );
    fala.lang = "pt-BR";
    fala.rate = 0.95; // Um pouco mais pausado para facilitar compreensão

    if(typeof psVozSandrinha==="function" && psVozSandrinha(fala)) window.speechSynthesis.speak(fala); else alert("Voz feminina em português indisponível. Consulte o texto.");
  },

  garantirBarraAcessibilidade(container) {
    if (document.getElementById("barra-acessibilidade-orientacoes")) return;

    const barra = document.createElement("div");
    barra.id = "barra-acessibilidade-orientacoes";
    barra.setAttribute("role", "region");
    barra.setAttribute("aria-label", "Controles de acessibilidade e tamanho da letra");
    barra.style.cssText =
      "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;margin-bottom:16px;background:#e9f5f1;border:2px solid #14675f;border-radius:12px;";

    barra.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="color:#104d47;font-size:1rem;">Tamanho da letra:</strong>
        <button type="button" id="btn-fonte-menos" aria-label="Diminuir tamanho da letra"
          style="padding:8px 14px;border-radius:8px;border:1px solid #14675f;background:#ffffff;color:#14675f;font-weight:700;cursor:pointer;font-size:1rem;">
          A-
        </button>
        <button type="button" id="btn-fonte-padrao" aria-label="Restaurar tamanho da letra"
          style="padding:8px 14px;border-radius:8px;border:1px solid #14675f;background:#ffffff;color:#14675f;font-weight:700;cursor:pointer;font-size:1rem;">
          A
        </button>
        <button type="button" id="btn-fonte-mais" aria-label="Aumentar tamanho da letra"
          style="padding:8px 14px;border-radius:8px;border:1px solid #14675f;background:#14675f;color:#ffffff;font-weight:700;cursor:pointer;font-size:1rem;">
          A+
        </button>
        <span id="indicador-tamanho-fonte" style="font-weight:700;color:#0f172a;margin-left:4px;">
          ${Math.round(this.escalaFonte * 100)}%
        </span>
      </div>
      <button type="button" id="btn-parar-voz" aria-label="Parar leitura em voz alta"
        style="padding:8px 14px;border-radius:8px;border:1px solid #0f172a;background:#ffffff;color:#0f172a;font-weight:600;cursor:pointer;font-size:0.95rem;">
        <i class="fas fa-volume-mute" aria-hidden="true"></i> Parar voz
      </button>
    `;

    container.parentNode.insertBefore(barra, container);

    document.getElementById("btn-fonte-menos")?.addEventListener("click", () => this.alterarTamanhoFonte(-0.1));
    document.getElementById("btn-fonte-padrao")?.addEventListener("click", () => {
      this.escalaFonte = 1.15;
      this.aplicarEscalaFonte();
    });
    document.getElementById("btn-fonte-mais")?.addEventListener("click", () => this.alterarTamanhoFonte(0.1));
    document.getElementById("btn-parar-voz")?.addEventListener("click", () => this.pararFala());
  },

  renderizarCards(lista = this.diretrizes) {
    const container = document.getElementById("container-orientacoes");
    if (!container) return;

    container.innerHTML = "";

    if (!Array.isArray(lista) || lista.length === 0) {
      container.innerHTML = `
        <div class="orientation-item" style="border:2px solid #14675f;border-radius:12px;padding:18px;background:#ffffff;">
          <p style="margin:0;color:#0f172a;font-size:1.05rem;">Nenhuma orientação encontrada para o filtro informado.</p>
        </div>
      `;
      return;
    }

    lista.forEach((item) => {
      const card = document.createElement("div");
      card.className = "orientation-item";
      card.style.cssText =
        "border:2px solid #cde2da;border-radius:14px;padding:20px;margin-bottom:16px;background:#ffffff;";

      const pontosHtml = Array.isArray(item.pontosChave) && item.pontosChave.length > 0
        ? `<ul style="margin:12px 0 14px;padding-left:22px;color:#0f172a;font-size:1.05rem;line-height:1.6;">
            ${item.pontosChave.map((p) => `<li style="margin-bottom:6px;">${this.escaparHTML(p)}</li>`).join("")}
           </ul>`
        : "";

      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
          <h3 style="margin:0;color:#104d47;font-size:1.3rem;line-height:1.35;">
            <i class="${this.escaparHTML(item.icone)}" aria-hidden="true"></i>
            ${this.escaparHTML(item.titulo)}
          </h3>
          <span style="background:#e9f5f1;color:#14675f;border:1px solid #9bbab1;padding:4px 12px;border-radius:999px;font-size:0.9rem;font-weight:700;">
            ${this.escaparHTML(item.categoria || "Prevenção")}
          </span>
        </div>
        <p style="margin:8px 0;color:#0f172a;font-size:1.12rem;line-height:1.5;">
          <strong>${this.escaparHTML(item.resumo)}</strong>
        </p>
        <p class="orientacao-detalhe" style="margin:8px 0 0;color:#1e293b;font-size:1.05rem;line-height:1.6;">
          ${this.escaparHTML(item.descricao)}
        </p>
        ${pontosHtml}
        <button type="button" onclick="OrientacoesModule.lerOrientacao(${item.id})"
          aria-label="Ouvir em voz alta: ${this.escaparHTML(item.titulo)}"
          style="padding:10px 16px;border-radius:10px;border:2px solid #14675f;background:#e9f5f1;color:#14675f;font-weight:700;font-size:1rem;cursor:pointer;">
          <i class="fas fa-volume-up" aria-hidden="true"></i> Ouvir esta orientação
        </button>
      `;

      container.appendChild(card);
    });
  },

  configurarBusca() {
    const campoBusca = document.getElementById("filtro-orientacoes");
    if (!campoBusca) return;

    campoBusca.addEventListener("input", (evento) => {
      const termo = (evento.target.value || "").toLowerCase().trim();
      if (!termo) {
        this.renderizarCards(this.diretrizes);
        return;
      }

      const filtradas = this.diretrizes.filter((item) => {
        const textoAlvo = [
          item.titulo,
          item.categoria,
          item.resumo,
          item.descricao,
          ...(item.pontosChave || [])
        ]
          .join(" ")
          .toLowerCase();

        return textoAlvo.includes(termo);
      });

      this.renderizarCards(filtradas);
    });
  },

  inicializar() {
    this.carregarEscalaFonte();

    const container = document.getElementById("container-orientacoes");
    if (!container) return;

    // Acessibilidade centralizada nos controles do painel.
    this.renderizarCards(this.diretrizes);
    this.configurarBusca();
  }
};

window.OrientacoesModule = OrientacoesModule;

document.addEventListener("DOMContentLoaded", () => {
  OrientacoesModule.inicializar();
});
