// =====================================================
// PASSO SEGURO
// Arquivo: js/historico.js
// Histórico de inspeções + detalhes + impressão completa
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

    const botoesHistorico = document.querySelectorAll('[data-page="historico"]');
    botoesHistorico.forEach((btn) => {
        btn.addEventListener("click", () => {
            carregarHistorico();
        });
    });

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
            const listaNormalizada = await enriquecerAlteracoesSeNecessario(resView.data);
            HistoricoModule.inspecoes = listaNormalizada;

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

// Busca alterações detalhadas caso a view não retorne o array `alteracoes`
async function enriquecerAlteracoesSeNecessario(lista) {
    const supabase = getSupabase();
    const tabelaAlteracoes = getTabela("ALTERACOES", "alteracoes");

    const precisaBuscar = lista.some((item) => !Array.isArray(item.alteracoes));
    if (!precisaBuscar || !supabase || lista.length === 0) {
        return lista.map((item) => ({
            ...item,
            pe_avaliado: resolverPeAvaliado(item),
            alteracoes: Array.isArray(item.alteracoes) ? item.alteracoes : []
        }));
    }

    const ids = lista.map((item) => item.inspecao_id || item.id).filter(Boolean);
    let mapaAlteracoes = {};

    if (ids.length > 0) {
        const { data: altRows } = await supabase
            .from(tabelaAlteracoes)
            .select("*")
            .in("inspecao_id", ids);

        if (Array.isArray(altRows)) {
            altRows.forEach((alt) => {
                if (!mapaAlteracoes[alt.inspecao_id]) {
                    mapaAlteracoes[alt.inspecao_id] = [];
                }
                mapaAlteracoes[alt.inspecao_id].push(alt);
            });
        }
    }

    return lista.map((item) => {
        const idReg = item.inspecao_id || item.id;
        const alts = Array.isArray(item.alteracoes) ? item.alteracoes : (mapaAlteracoes[idReg] || []);
        return {
            ...item,
            pe_avaliado: resolverPeAvaliado(item),
            qtd_alteracoes: item.qtd_alteracoes ?? alts.length,
            alteracoes: alts
        };
    });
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
        const alts = alteracoesPorInspecao[item.id] || [];
        return {
            inspecao_id: item.id,
            id: item.id,
            data_inspecao: item.created_at || item.data_inspecao,
            pe_avaliado: resolverPeAvaliado(item),
            pe_direito_inspecionado: item.pe_direito_inspecionado,
            pe_esquerdo_inspecionado: item.pe_esquerdo_inspecionado,
            identificou_alteracao: item.identificou_alteracao,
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

        const alts = Array.isArray(item.alteracoes) ? item.alteracoes : [];
        const totalAlteracoes = item.qtd_alteracoes ?? alts.length;
        const totalFotos = item.qtd_fotos ?? (item.fotos ? item.fotos.length : 0);
        const peTexto = traduzirPeAvaliado(resolverPeAvaliado(item));

        const resumoAlteracoesHtml = alts.length > 0
            ? `<p class="historico-resumo" style="margin:6px 0 0;color:#1e3a8a;">
                <strong>Sinais/Alterações:</strong> ${escaparHTML(alts.map((a) => `${traduzirTipoAlteracao(a.tipo_alteracao)} (${traduzirLocalPe(a.local_pe)})`).join(", "))}
               </p>`
            : "";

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
                ${resumoAlteracoesHtml}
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
function renderizarModalDetalhes(inspecao, alteracoes) {
    const conteudoModal = document.getElementById("detalhes-inspecao-conteudo");
    if (!conteudoModal) return;

    const dataFormatada = formatarDataHora(inspecao.created_at || inspecao.data_inspecao);
    const peTexto = traduzirPeAvaliado(resolverPeAvaliado(inspecao));

    let htmlAlteracoes = "";
    if (alteracoes.length === 0) {
        htmlAlteracoes = `<p style="color:#137333;"><i class="fas fa-check-circle"></i> Nenhuma alteração registrada.</p>`;
    } else {
        htmlAlteracoes = `<ul style="padding-left:18px;margin:8px 0;">`;
        alteracoes.forEach((alt) => {
            htmlAlteracoes += `
                <li style="margin-bottom:6px;">
                    <strong>${escaparHTML(traduzirTipoAlteracao(alt.tipo_alteracao))}</strong> —
                    Local: ${escaparHTML(traduzirLocalPe(alt.local_pe || alt.localizacao))}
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
// IMPRIMIR HISTÓRICO (COMPLETO E DETALHADO)
// -----------------------------------------------------
function imprimirHistorico() {
    const lista = HistoricoModule.inspecoes || [];
    const nomePaciente = localStorage.getItem("usuario_nome") || "Paciente";

    if (lista.length === 0) {
        alert("Não há registros de inspeção para imprimir.");
        return;
    }

    const totalInspecoes = lista.length;
    const totalAlteracoesGeral = lista.reduce((acc, item) => {
        const qtd = item.qtd_alteracoes ?? (Array.isArray(item.alteracoes) ? item.alteracoes.length : 0);
        return acc + qtd;
    }, 0);
    const inspecoesComAlteracao = lista.filter((item) => {
        const qtd = item.qtd_alteracoes ?? (Array.isArray(item.alteracoes) ? item.alteracoes.length : 0);
        return qtd > 0;
    }).length;

    let html = `
        <html>
        <head>
            <title>Relatório de Inspeções - Passo Seguro</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; line-height: 1.45; }
                h1 { color: #1d4ed8; margin: 0 0 4px; font-size: 24px; }
                .subtitulo { color: #475569; margin: 0 0 14px; font-size: 14px; }
                .meta { font-size: 12px; color: #64748b; margin-bottom: 18px; }
                .resumo-box { display: flex; gap: 16px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px; margin-bottom: 22px; }
                .resumo-item { flex: 1; }
                .resumo-numero { font-size: 18px; font-weight: bold; color: #1e3a8a; }
                .resumo-rotulo { font-size: 12px; color: #334155; }
                .registro { border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; margin-bottom: 14px; background: #ffffff; }
                .registro-topo { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 10px; }
                .data { font-weight: bold; color: #1e3a8a; font-size: 14px; }
                .badge { background: #dbeafe; color: #1d4ed8; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: bold; }
                .linha { margin-bottom: 6px; font-size: 13px; }
                .lista-alt { margin: 6px 0 10px 18px; padding: 0; font-size: 13px; }
                .lista-alt li { margin-bottom: 4px; }
                .obs { background: #f8fafc; border-left: 3px solid #1d4ed8; padding: 8px 12px; color: #334155; font-size: 13px; margin-top: 8px; }
                .sem-alt { color: #15803d; font-size: 13px; margin: 6px 0 8px; }
                .rodape { margin-top: 28px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
                @media print {
                    body { padding: 12px; }
                    .registro { break-inside: avoid; }
                }
            </style>
        </head>
        <body>
            <h1>Passo Seguro</h1>
            <p class="subtitulo">Relatório Detalhado de Inspeções dos Pés — <strong>${escaparHTML(nomePaciente)}</strong></p>
            <div class="meta">Emitido em: ${escaparHTML(new Date().toLocaleString("pt-BR"))}</div>

            <div class="resumo-box">
                <div class="resumo-item">
                    <div class="resumo-numero">${totalInspecoes}</div>
                    <div class="resumo-rotulo">Inspeções registradas</div>
                </div>
                <div class="resumo-item">
                    <div class="resumo-numero">${inspecoesComAlteracao}</div>
                    <div class="resumo-rotulo">Inspeções com alteração</div>
                </div>
                <div class="resumo-item">
                    <div class="resumo-numero">${totalAlteracoesGeral}</div>
                    <div class="resumo-rotulo">Total de alterações</div>
                </div>
            </div>
    `;

    lista.forEach((item, index) => {
        const data = formatarDataHora(item.data_inspecao);
        const pe = traduzirPeAvaliado(resolverPeAvaliado(item));
        const alts = Array.isArray(item.alteracoes) ? item.alteracoes : [];
        const qtdAlt = item.qtd_alteracoes ?? alts.length;

        let blocoAlteracoes = "";
        if (alts.length > 0) {
            blocoAlteracoes = `
                <div class="linha"><strong>Alterações identificadas (${qtdAlt}):</strong></div>
                <ul class="lista-alt">
                    ${alts.map((alt) => {
                        const tipo = traduzirTipoAlteracao(alt.tipo_alteracao);
                        const local = traduzirLocalPe(alt.local_pe || alt.localizacao);
                        const desc = alt.descricao ? ` — <em>${escaparHTML(alt.descricao)}</em>` : "";
                        return `<li><strong>${escaparHTML(tipo)}</strong> na região: <strong>${escaparHTML(local)}</strong>${desc}</li>`;
                    }).join("")}
                </ul>
            `;
        } else if (qtdAlt > 0) {
            blocoAlteracoes = `<div class="linha"><strong>Alterações identificadas:</strong> ${qtdAlt}</div>`;
        } else {
            blocoAlteracoes = `<div class="sem-alt">Nenhuma alteração registrada nesta inspeção.</div>`;
        }

        html += `
            <div class="registro">
                <div class="registro-topo">
                    <span class="data">Inspeção #${index + 1} — ${escaparHTML(data)}</span>
                    <span class="badge">${escaparHTML(pe)}</span>
                </div>
                ${blocoAlteracoes}
                <div class="obs">
                    <strong>Observações:</strong> ${item.observacoes ? escaparHTML(item.observacoes) : "Nenhuma observação informada."}
                </div>
            </div>
        `;
    });

    html += `
            <div class="rodape">
                Passo Seguro — Ferramenta de apoio ao autocuidado e acompanhamento.<br>
                Este relatório auxilia o acompanhamento clínico e não substitui avaliação presencial por profissional de saúde.
            </div>
        </body>
        </html>
    `;

    const janela = window.open("", "_blank", "width=850,height=650");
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
// FUNÇÕES AUXILIARES E TRADUÇÕES
// -----------------------------------------------------
function resolverPeAvaliado(item = {}) {
    if (item.pe_avaliado) return item.pe_avaliado;
    if (item.pe_observado) return item.pe_observado;

    const dir = Boolean(item.pe_direito_inspecionado);
    const esq = Boolean(item.pe_esquerdo_inspecionado);

    if (dir && esq) return "ambos";
    if (dir) return "direito";
    if (esq) return "esquerdo";
    return "nao_informado";
}

function traduzirPeAvaliado(valor) {
    const mapa = {
        direito: "Pé direito",
        esquerdo: "Pé esquerdo",
        ambos: "Ambos os pés",
        nao_informado: "Não informado"
    };
    return mapa[valor] || valor || "Não informado";
}

function traduzirTipoAlteracao(tipo) {
    const mapa = {
        vermelhidao: "Vermelhidão",
        "vermelhidão": "Vermelhidão",
        inchaco: "Inchaço / Pé quente",
        "inchaço": "Inchaço / Pé quente",
        calor: "Calor local",
        bolha: "Bolha",
        calo: "Calosidade / Pele seca",
        ferimento: "Ferimento / Curativo ativo",
        secrecao: "Secreção",
        "secreção": "Secreção",
        dor: "Dor / Alteração de sensibilidade",
        outro: "Outra alteração"
    };
    const chave = (tipo || "").toLowerCase().trim();
    return mapa[chave] || tipo || "Alteração";
}

function traduzirLocalPe(local) {
    const mapa = {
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
        outro: "Não especificado"
    };
    const chave = (local || "").toLowerCase().trim();
    return mapa[chave] || local || "Não especificado";
}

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
