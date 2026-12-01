// =====================================================
// PASSO SEGURO
// Arquivo: js/historico.js
// Histórico de inspeções + detalhes + impressão
// =====================================================

const HistoricoModule = {
    inspecoes: [],
    inspecaoSelecionada: null
};

function getSupabase() {
    return window.supabaseClient || window.PASSO_SEGURO?.supabaseClient || null;
}

function getTabela(chave, padrao) {
    return window.PASSO_SEGURO?.TABELAS?.[chave] || padrao;
}

// -----------------------------------------------------
// INICIALIZAÇÃO AUTOMÁTICA (ao carregar e ao abrir a aba)
// -----------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    const btnFechar = document.getElementById("btn-fechar-modal-detalhes");
    if (btnFechar) {
        btnFechar.addEventListener("click", fecharModalDetalhes);
    }

    const modal = document.getElementById("modal-detalhes-inspecao");
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) fecharModalDetalhes();
        });
    }

    // Dispara carregarHistorico() sempre que clicar na aba Histórico
    const botoesHistorico = document.querySelectorAll('[data-page="historico"]');
    botoesHistorico.forEach((btn) => {
        btn.addEventListener("click", () => {
            carregarHistorico();
        });
    });

    // Se a página já abrir direto em #page-historico
    const pageHistorico = document.getElementById("page-historico");
    if (pageHistorico && pageHistorico.classList.contains("active")) {
        carregarHistorico();
    }
});

// -----------------------------------------------------
// CARREGAR HISTÓRICO
// -----------------------------------------------------
async function carregarHistorico() {
    const container = document.getElementById("lista-historico");
    const loader = document.getElementById("historico-loader");
    const mensagemVazia = document.getElementById("historico-vazio");
    const notif = document.getElementById("notificacao-historico");

    try {
        if (notif) {
            notif.style.display = "none";
            notif.textContent = "";
        }
        if (loader) loader.style.display = "block";
        if (mensagemVazia) mensagemVazia.style.display = "none";
        if (container) container.innerHTML = "";

        const supabase = getSupabase();
        if (!supabase) {
            throw new Error("Conexão com o sistema não encontrada.");
        }

        const { data: { session }, error: authError } = await supabase.auth.getSession();
        if (authError || !session?.user) {
            throw new Error("Usuário não autenticado. Faça login novamente.");
        }

        const userId = session.user.id;
        const viewHistorico = getTabela("VIEW_HISTORICO", "historico_inspecoes");

        const resView = await supabase
            .from(viewHistorico)
            .select("*")
            .eq("paciente_id", userId)
            .order("data_inspecao", { ascending: false });

        if (!resView.error && Array.isArray(resView.data)) {
            HistoricoModule.inspecoes = resView.data;

            if (loader) loader.style.display = "none";

            if (HistoricoModule.inspecoes.length === 0) {
                if (mensagemVazia) mensagemVazia.style.display = "block";
                return;
            }

            renderizarListaHistorico(HistoricoModule.inspecoes);
            return;
        }

        console.warn("View de histórico indisponível ou sem permissão, usando consulta direta:", resView.error?.message);
        await carregarHistoricoFallback(userId);
    } catch (error) {
        console.error("Erro ao carregar histórico:", error);
        if (loader) loader.style.display = "none";
        mostrarNotificacaoHistorico(error.message || "Erro ao carregar seu histórico.", "erro");
    }
}

// -----------------------------------------------------
// FALLBACK (consulta direta na tabela inspecoes + alteracoes)
// -----------------------------------------------------
async function carregarHistoricoFallback(userId) {
    const supabase = getSupabase();
    const loader = document.getElementById("historico-loader");
    const mensagemVazia = document.getElementById("historico-vazio");

    const tabelaInspecoes = getTabela("INSPECOES", "inspecoes");
    const tabelaAlteracoes = getTabela("ALTERACOES", "alteracoes");

    const { data: inspecoesRaw, error: inspError } = await supabase
        .from(tabelaInspecoes)
        .select("*")
        .eq("paciente_id", userId)
        .order("created_at", { ascending: false });

    if (inspError) throw inspError;

    const listaInspecoes = inspecoesRaw || [];
    const ids = listaInspecoes.map((item) => item.id).filter(Boolean);

    let alteracoesPorInspecao = {};
    if (ids.length > 0) {
        const { data: altRaw, error: altError } = await supabase
            .from(tabelaAlteracoes)
            .select("*")
            .in("inspecao_id", ids);

        if (!altError && Array.isArray(altRaw)) {
            altRaw.forEach((alt) => {
                if (!alteracoesPorInspecao[alt.inspecao_id]) {
                    alteracoesPorInspecao[alt.inspecao_id] = [];
                }
                alteracoesPorInspecao[alt.inspecao_id].push(alt);
            });
        }
    }

    HistoricoModule.inspecoes = listaInspecoes.map((item) => {
        let pe = "ambos";
        if (item.pe_direito_inspecionado && !item.pe_esquerdo_inspecionado) pe = "direito";
        if (!item.pe_direito_inspecionado && item.pe_esquerdo_inspecionado) pe = "esquerdo";

        const alts = alteracoesPorInspecao[item.id] || [];

        return {
            inspecao_id: item.id,
            id: item.id,
            data_inspecao: item.created_at || item.data_inspecao,
            pe_avaliado: pe,
            observacoes: item.observacoes,
            qtd_alteracoes: alts.length,
            qtd_fotos: 0,
            alteracoes: alts,
            fotos: []
        };
    });

    if (loader) loader.style.display = "none";

    if (HistoricoModule.inspecoes.length === 0) {
        if (mensagemVazia) mensagemVazia.style.display = "block";
        return;
    }

    renderizarListaHistorico(HistoricoModule.inspecoes);
}

// -----------------------------------------------------
// RENDERIZAR LISTA
// -----------------------------------------------------
function renderizarListaHistorico(lista) {
    const container = document.getElementById("lista-historico");
    if (!container) return;

    container.innerHTML = "";

    lista.forEach((item) => {
        const idRegistro = item.inspecao_id || item.id;
        const dataFormatada = formatarDataHora(item.data_inspecao);
        const card = document.createElement("div");
        card.className = "card-historico";
        card.setAttribute("data-id", idRegistro);
        card.style.cssText = "border:1px solid #dbeafe;border-radius:10px;padding:16px;margin-bottom:12px;background:#ffffff;";

        const totalAlteracoes = item.qtd_alteracoes ?? (item.alteracoes ? item.alteracoes.length : 0);
        const totalFotos = item.qtd_fotos ?? (item.fotos ? item.fotos.length : 0);
        const peTexto = traduzirPeAvaliado(item.pe_avaliado);

        card.innerHTML = `
            <div class="historico-header" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;">
                <span class="historico-data" style="font-weight:700;color:#1e3a8a;">
                    <i class="far fa-calendar-alt"></i> ${dataFormatada}
                </span>
                <span class="badge-pe" style="background:#eff6ff;color:#1d4ed8;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;">
                    ${escaparHTML(peTexto)}
                </span>
            </div>
            <div class="historico-body" style="font-size:13px;color:#334155;">
                <p class="historico-resumo" style="margin:4px 0;">
                    <strong><i class="fas fa-exclamation-triangle"></i> Alterações:</strong> ${totalAlteracoes}
                </p>
                <p class="historico-resumo" style="margin:4px 0;">
                    <strong><i class="fas fa-camera"></i> Fotografias:</strong> ${totalFotos}
                </p>
                ${item.observacoes ? `<p class="historico-obs" style="margin:8px 0 0;color:#475569;"><em>"${escaparHTML(item.observacoes)}"</em></p>` : ""}
            </div>
            <div class="historico-footer" style="margin-top:12px;">
                <button type="button" class="btn-secundario" onclick="abrirDetalhesInspecao('${idRegistro}')">
                    Ver detalhes <i class="fas fa-chevron-right"></i>
                </button>
            </div>
        `;

        container.appendChild(card);
    });
}

// -----------------------------------------------------
// ABRIR DETALHES
// -----------------------------------------------------
async function abrirDetalhesInspecao(inspecaoId) {
    const modal = document.getElementById("modal-detalhes-inspecao");
    const conteudoModal = document.getElementById("detalhes-inspecao-conteudo");

    try {
        if (conteudoModal) conteudoModal.innerHTML = "<div class='spinner'>Carregando detalhes...</div>";
        if (modal) modal.style.display = "flex";

        const supabase = getSupabase();
        const tabelaInspecoes = getTabela("INSPECOES", "inspecoes");
        const tabelaAlteracoes = getTabela("ALTERACOES", "alteracoes");

        const [resInspecao, resAlteracoes] = await Promise.all([
            supabase.from(tabelaInspecoes).select("*").eq("id", inspecaoId).single(),
            supabase.from(tabelaAlteracoes).select("*").eq("inspecao_id", inspecaoId)
        ]);

        if (resInspecao.error) throw resInspecao.error;

        const inspecao = resInspecao.data;
        const alteracoes = resAlteracoes.data || [];

        renderizarModalDetalhes(inspecao, alteracoes, []);
    } catch (error) {
        console.error("Erro ao abrir detalhes:", error);
        if (conteudoModal) {
            conteudoModal.innerHTML = "<p class='notificacao notificacao-erro'>Não foi possível carregar os detalhes desta inspeção.</p>";
        }
    }
}

// -----------------------------------------------------
// RENDERIZAR MODAL DE DETALHES
// -----------------------------------------------------
function renderizarModalDetalhes(inspecao, alteracoes, fotos) {
    const conteudoModal = document.getElementById("detalhes-inspecao-conteudo");
    if (!conteudoModal) return;

    const dataFormatada = formatarDataHora(inspecao.created_at || inspecao.data_inspecao);

    let peTexto = "Não informado";
    if (inspecao.pe_direito_inspecionado && inspecao.pe_esquerdo_inspecionado) peTexto = "Ambos os pés";
    else if (inspecao.pe_direito_inspecionado) peTexto = "Pé direito";
    else if (inspecao.pe_esquerdo_inspecionado) peTexto = "Pé esquerdo";

    let htmlAlteracoes = "";
    if (alteracoes.length === 0) {
        htmlAlteracoes = `<p style="color:#137333;"><i class="fas fa-check-circle"></i> Nenhuma alteração registrada.</p>`;
    } else {
        htmlAlteracoes = `<ul style="padding-left:18px;margin:8px 0;">`;
        alteracoes.forEach((alt) => {
            htmlAlteracoes += `
                <li style="margin-bottom:6px;">
                    <strong>${escaparHTML(alt.tipo_alteracao || "Alteração")}</strong> —
                    Local: ${escaparHTML(alt.local_pe || alt.localizacao || "Não especificado")}
                </li>
            `;
        });
        htmlAlteracoes += `</ul>`;
    }

    conteudoModal.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
            <h3 style="margin:0;color:#1e3a8a;">Inspeção de ${dataFormatada}</h3>
            <span style="background:#eff6ff;color:#1d4ed8;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;">
                ${escaparHTML(peTexto)}
            </span>
        </div>

        <div style="margin-bottom:14px;">
            <h4 style="margin:0 0 6px;"><i class="fas fa-notes-medical"></i> Alterações Encontradas</h4>
            ${htmlAlteracoes}
        </div>

        <div>
            <h4 style="margin:0 0 6px;"><i class="fas fa-comment-alt"></i> Observações</h4>
            <p style="margin:0;">${inspecao.observacoes ? escaparHTML(inspecao.observacoes) : "<em>Nenhuma observação informada.</em>"}</p>
        </div>
    `;
}

// -----------------------------------------------------
// FECHAR MODAL
// -----------------------------------------------------
function fecharModalDetalhes() {
    const modal = document.getElementById("modal-detalhes-inspecao");
    if (modal) modal.style.display = "none";
}

// -----------------------------------------------------
// IMPRIMIR HISTÓRICO
// -----------------------------------------------------
function imprimirHistorico() {
    const lista = HistoricoModule.inspecoes || [];
    const nomePaciente = localStorage.getItem("usuario_nome") || "Paciente";

    if (lista.length === 0) {
        alert("Não há registros de inspeção para imprimir.");
        return;
    }

    let html = `
        <html>
        <head>
            <title>Histórico de Inspeções - Passo Seguro</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 30px; color: #0f172a; }
                h1 { color: #1d4ed8; margin-bottom: 5px; }
                .subtitulo { color: #475569; margin-bottom: 20px; }
                .registro { border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; margin-bottom: 14px; }
                .data { font-weight: bold; color: #1e3a8a; margin-bottom: 6px; }
                .obs { font-style: italic; color: #334155; margin-top: 8px; }
                .rodape { margin-top: 32px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
                @media print {
                    body { padding: 15px; }
                    .registro { break-inside: avoid; }
                }
            </style>
        </head>
        <body>
            <h1>Passo Seguro</h1>
            <p class="subtitulo">Histórico de Inspeções — ${escaparHTML(nomePaciente)}</p>
            <p>Data de emissão: ${new Date().toLocaleString("pt-BR")}</p>
            <hr>
    `;

    lista.forEach((item, index) => {
        const data = formatarDataHora(item.data_inspecao);
        const pe = traduzirPeAvaliado(item.pe_avaliado);
        const qtdAlt = item.qtd_alteracoes ?? (item.alteracoes ? item.alteracoes.length : 0);

        html += `
            <div class="registro">
                <div class="data">${index + 1}. ${data}</div>
                <div>Pé avaliado: <strong>${escaparHTML(pe)}</strong></div>
                <div>Alterações encontradas: <strong>${qtdAlt}</strong></div>
                ${item.observacoes ? `<div class="obs">"${escaparHTML(item.observacoes)}"</div>` : ""}
            </div>
        `;
    });

    html += `
            <div class="rodape">
                Passo Seguro — Ferramenta de apoio ao autocuidado.<br>
                Este documento não substitui avaliação profissional de saúde.
            </div>
        </body>
        </html>
    `;

    const janela = window.open("", "_blank", "width=800,height=600");
    if (!janela) {
        window.print();
        return;
    }

    janela.document.write(html);
    janela.document.close();
    janela.focus();

    setTimeout(() => {
        janela.print();
    }, 300);
}

// -----------------------------------------------------
// FUNÇÕES AUXILIARES
// -----------------------------------------------------
function formatarDataHora(dataISO) {
    if (!dataISO) return "Data não informada";
    try {
        const data = new Date(dataISO);
        return data.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    } catch {
        return dataISO;
    }
}

function traduzirPeAvaliado(valor) {
    const mapa = {
        direito: "Pé direito",
        esquerdo: "Pé esquerdo",
        ambos: "Ambos os pés"
    };
    return mapa[valor] || valor || "Não informado";
}

function escaparHTML(texto) {
    if (!texto) return "";
    const div = document.createElement("div");
    div.textContent = texto;
    return div.innerHTML;
}

function mostrarNotificacaoHistorico(mensagem, tipo) {
    const el = document.getElementById("notificacao-historico");
    if (!el) {
        console.error("Passo Seguro:", mensagem);
        return;
    }
    el.textContent = mensagem;
    el.style.display = "block";
    el.className = tipo === "sucesso"
        ? "notificacao notificacao-sucesso"
        : "notificacao notificacao-erro";
}

window.carregarHistorico = carregarHistorico;
window.abrirDetalhesInspecao = abrirDetalhesInspecao;
window.imprimirHistorico = imprimirHistorico;
window.fecharModalDetalhes = fecharModalDetalhes;
