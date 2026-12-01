// =====================================================
// PASSO SEGURO
// Arquivo: js/orientacoes.js
// Módulo de orientações educativas e preventivas
// para o autocuidado dos pés.
// =====================================================

const OrientacoesModule = {
  diretrizes: [
    {
      id: 1,
      categoria: "Rotina diária",
      titulo: "Inspeção diária dos pés",
      icone: "fas fa-search",
      resumo: "Observe diariamente a planta, o calcanhar, o dorso e os espaços entre os dedos.",
      descricao:
        "Examine os dois pés todos os dias, de preferência com boa iluminação. Procure vermelhidão, bolhas, fissuras, calos, inchaço ou diferença de temperatura. Se tiver dificuldade para alcançar ou enxergar a planta dos pés, use um espelho com cabo ou peça ajuda a um familiar ou profissional de saúde.",
      pontosChave: [
        "Verifique planta, calcanhar, dorso e entre os dedos todos os dias",
        "Use espelho ou peça ajuda se houver dificuldade visual ou de mobilidade",
        "Compare um pé com o outro para notar assimetrias precoces"
      ]
    },
    {
      id: 2,
      categoria: "Higiene",
      titulo: "Higiene e secagem adequada",
      icone: "fas fa-soap",
      resumo: "Lave com cuidado e seque bem, com atenção especial entre os dedos.",
      descricao:
        "Lave os pés diariamente com água morna e sabão neutro. Teste sempre a temperatura da água antes de colocar os pés (por exemplo, com o dorso da mão ou antebraço) e evite deixar os pés de molho por muito tempo. Seque com toalha macia, pressionando suavemente sem esfregar, e seque muito bem entre os dedos.",
      pontosChave: [
        "Prefira água morna e sabão neutro; evite deixar de molho",
        "Seque com toques suaves, sem deixar umidade entre os dedos",
        "Mantenha a toalha sempre limpa e seca"
      ]
    },
    {
      id: 3,
      categoria: "Pele",
      titulo: "Hidratação correta da pele",
      icone: "fas fa-hand-holding-water",
      resumo: "Hidrate a pele seca para prevenir rachaduras, sem aplicar entre os dedos.",
      descricao:
        "Aplique creme ou loção hidratante nas áreas secas (como calcanhares e plantas) para manter a elasticidade da pele e reduzir o atrito. Nunca passe creme ou óleo entre os dedos, pois a umidade acumulada nessa região facilita o surgimento de micoses e infecções.",
      pontosChave: [
        "Hidrate áreas ressecadas após a higiene e secagem",
        "Nunca aplique hidratante entre os dedos",
        "Evite remover calos ou cutículas por conta própria com lâminas ou cortadores"
      ]
    },
    {
      id: 4,
      categoria: "Calçados e meias",
      titulo: "Cuidados essenciais com calçados",
      icone: "fas fa-shoe-prints",
      resumo: "Use calçados confortáveis e revise o interior antes de calçar.",
      descricao:
        "Escolha calçados fechados, macios, estáveis e com espaço suficiente para os dedos, evitando bicos finos, costuras internas ásperas ou solados rígidos demais. Sempre passe a mão por dentro do calçado antes de calçar para garantir que não há pedras, dobras ou objetos que possam machucar, e evite andar descalço.",
      pontosChave: [
        "Revise o interior do calçado com a mão antes de vestir",
        "Evite andar descalço em casa ou em áreas externas",
        "Prefira meias limpas, sem costuras grossas que apertem os dedos"
      ]
    },
    {
      id: 5,
      categoria: "Sinais de alerta",
      titulo: "Atenção a alterações percebidas",
      icone: "fas fa-exclamation-triangle",
      resumo: "Reconheça sinais precoces de alerta e antecipe o cuidado.",
      descricao:
        "Fique atento a sinais como vermelhidão nova ou persistente, inchaço, aumento de calor local, dor, dormência/formigamento, bolhas, feridas, sangramento ou secreção. Registrar essas observações no diário ajuda a acompanhar a evolução e agiliza a conversa com a equipe de saúde.",
      pontosChave: [
        "Observe vermelhidão, calor, inchaço, dor, bolhas ou feridas",
        "Reduza o esforço sobre a região alterada até ser avaliado",
        "Registre a alteração no aplicativo para levar ao atendimento"
      ]
    },
    {
      id: 6,
      categoria: "Acompanhamento",
      titulo: "Avaliação profissional regular",
      icone: "fas fa-user-md",
      resumo: "Mantenha consultas periódicas com a equipe de saúde.",
      descricao:
        "O autocuidado diário é essencial, mas não substitui o acompanhamento clínico periódico. Leve seu histórico de inspeções às consultas para apoiar a avaliação profissional, tirar dúvidas e ajustar condutas de prevenção ou tratamento com segurança.",
      pontosChave: [
        "Mantenha o acompanhamento regular na unidade ou serviço de saúde",
        "Leve o histórico salvo ou impresso nas consultas",
        "Conteúdo educativo de apoio — não substitui avaliação médica"
      ]
    }
  ],

  escaparHTML(texto) {
    if (!texto) return "";
    const div = document.createElement("div");
    div.textContent = String(texto);
    return div.innerHTML;
  },

  renderizarCards(lista = this.diretrizes) {
    const container = document.getElementById("container-orientacoes");
    if (!container) return;

    container.innerHTML = "";

    if (!Array.isArray(lista) || lista.length === 0) {
      container.innerHTML = `
        <div class="orientation-item" style="border:1px solid #dbeafe;border-radius:10px;padding:16px;background:#ffffff;">
          <p style="margin:0;color:#475569;">Nenhuma orientação encontrada para o filtro informado.</p>
        </div>
      `;
      return;
    }

    lista.forEach((item) => {
      const card = document.createElement("div");
      card.className = "orientation-item";
      card.style.cssText =
        "border:1px solid #dbeafe;border-radius:12px;padding:18px;margin-bottom:14px;background:#ffffff;";

      const pontosHtml = Array.isArray(item.pontosChave) && item.pontosChave.length > 0
        ? `<ul style="margin:10px 0 0;padding-left:18px;color:#1e3a8a;font-size:13px;">
            ${item.pontosChave.map((p) => `<li style="margin-bottom:4px;">${this.escaparHTML(p)}</li>`).join("")}
           </ul>`
        : "";

      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <h3 style="margin:0;color:#1e3a8a;font-size:16px;">
            <i class="${this.escaparHTML(item.icone)}" aria-hidden="true"></i>
            ${this.escaparHTML(item.titulo)}
          </h3>
          <span style="background:#eff6ff;color:#1d4ed8;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;">
            ${this.escaparHTML(item.categoria || "Prevenção")}
          </span>
        </div>
        <p style="margin:6px 0;color:#0f172a;font-size:14px;"><strong>${this.escaparHTML(item.resumo)}</strong></p>
        <p class="orientacao-detalhe" style="margin:6px 0 0;color:#334155;font-size:13.5px;line-height:1.5;">
          ${this.escaparHTML(item.descricao)}
        </p>
        ${pontosHtml}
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
    const container = document.getElementById("container-orientacoes");
    if (!container) return;

    this.renderizarCards(this.diretrizes);
    this.configurarBusca();
  }
};

document.addEventListener("DOMContentLoaded", () => {
  OrientacoesModule.inicializar();
});
