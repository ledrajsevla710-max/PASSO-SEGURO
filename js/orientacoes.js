// =====================================================
// PASSO SEGURO
// Arquivo: js/orientacoes.js
// Módulo de orientações educativas e preventivas
// Acessibilidade visual: fontes ampliadas, controle de
// tamanho de texto e leitura em voz alta (pt-BR).
// =====================================================

const OrientacoesModule = {
  escalaFonte: 1.15, // Padrão ampliado para facilitar a leitura
  players: new Map(),
  gravacoes: Object.freeze({"1":"assets/audio/sandrinha/material/orientacao-01.mp3","2":"assets/audio/sandrinha/material/orientacao-02.mp3","3":"assets/audio/sandrinha/material/orientacao-03.mp3","4":"assets/audio/sandrinha/material/orientacao-04.mp3","5":"assets/audio/sandrinha/material/orientacao-05.mp3","6":"assets/audio/sandrinha/material/orientacao-06.mp3"}),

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
    this.players.forEach(player=>player.stop());
  },

  textoOrientacao(item) {
    const pontos = item.pontosChave?.length ? " Pontos principais: "+item.pontosChave.join(". ")+ "." : "";
    return item.titulo+". "+item.resumo+" "+item.descricao+pontos;
  },

  lerOrientacao(id) {
    this.players.get(id)?.start();
  },

  renderizarCards(lista = this.diretrizes) {
    const container = document.getElementById("container-orientacoes");
    if (!container) return;
    this.players.forEach(player=>player.destroy());this.players.clear();
    container.replaceChildren();
    if (!Array.isArray(lista) || !lista.length) {
      const p=document.createElement("p");p.textContent="Nenhuma orientação encontrada.";container.append(p);return;
    }

    lista.forEach(item=>{
      const card=document.createElement("details");card.className="orientation-item ps-material-card";
      const summary=document.createElement("summary");summary.className="ps-material-summary";
      const titulo=document.createElement("strong");titulo.textContent=item.titulo;
      const resumo=document.createElement("span");resumo.textContent=item.resumo;summary.append(titulo,resumo);
      const panel=document.createElement("div");panel.className="ps-material-panel";
      const detalhe=document.createElement("p");detalhe.textContent=item.descricao;panel.append(detalhe);
      if(item.pontosChave?.length){
        const ul=document.createElement("ul");item.pontosChave.forEach(p=>{const li=document.createElement("li");li.textContent=p;ul.append(li);});panel.append(ul);
      }
      const player=window.PSNarracaoAuxiliar?.criar("material-"+item.id,()=>this.textoOrientacao(item),()=>this.gravacoes[item.id]||null);
      if(player){panel.append(player.root);this.players.set(item.id,player);}
      card.append(summary,panel);container.append(card);
      summary.addEventListener("click",e=>{
        e.preventDefault();
        const opening=!card.open;
        this.pararFala();
        container.querySelectorAll("details.ps-material-card").forEach(other=>{if(other!==card)other.open=false;});
        card.open=opening;
        if(opening&&player?.auto())player.start();
      });
      card.addEventListener("toggle",()=>{if(!card.open)player?.stop();});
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
    container.closest('details')?.addEventListener('toggle',e=>{if(e.target===container.closest('details')&&!e.target.open)this.pararFala();});
    document.addEventListener('ps:pagina',e=>{if(e.detail?.destino!=='orientacoes')this.pararFala();});
    document.querySelectorAll('[data-page],#btn-sair').forEach(b=>b.addEventListener('click',()=>this.pararFala()));
  }
};

window.OrientacoesModule = OrientacoesModule;

document.addEventListener("DOMContentLoaded", () => {
  OrientacoesModule.inicializar();
});
