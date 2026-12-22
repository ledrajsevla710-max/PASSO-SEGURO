// =====================================================
// PASSO SEGURO
// Arquivo: js/historico.js
// Histórico de inspeções + detalhes + fotos + impressão
// =====================================================

const HistoricoModule = {
    inspecoes: [],
    inspecaoSelecionada: null,
    versao: 0,
    detalheVersao: 0
};

function getSupabase() {
    return window.supabaseClient || window.PASSO_SEGURO?.supabaseClient || null;
}

function getTabela(chave, padrao) {
    return window.PASSO_SEGURO?.TABELAS?.[chave] || padrao;
}

function getBucketFotos() {
    return window.PASSO_SEGURO?.BUCKETS?.FOTOS || "fotos-inspecao";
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

    document.addEventListener("ps:pagina", e => {
        if (e.detail.destino === "historico") carregarHistorico();
        else fecharModalDetalhes();
    });
    document.addEventListener("ps-foto-excluida", e => {
        HistoricoModule.versao++;
        HistoricoModule.inspecoes = HistoricoModule.inspecoes.map(item => {
            const fotos = (item.fotos || []).filter(f => f.id !== e.detail.id);
            return {...item, fotos, qtd_fotos: fotos.length};
        });
        document.getElementById("lista-historico")?.replaceChildren();
        fecharModalDetalhes();
    });
});

// -----------------------------------------------------
// CARREGAR HISTÓRICO
// -----------------------------------------------------
async function carregarHistorico() {
    const versao = ++HistoricoModule.versao;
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
            const atualizados = await enriquecerRegistros(resView.data, userId);
            if (versao !== HistoricoModule.versao) return;
            HistoricoModule.inspecoes = atualizados;

            if (loader) loader.style.display = "none";

            if (HistoricoModule.inspecoes.length === 0) {
                if (mensagemVazia) mensagemVazia.style.display = "block";
                return;
            }

            renderizarListaHistorico(HistoricoModule.inspecoes);
            return;
        }

        console.warn("View de histórico indisponível ou sem permissão, usando consulta direta:", resView.error?.message);
        await carregarHistoricoFallback(userId, versao);
    } catch (error) {
        if (versao !== HistoricoModule.versao) return;
        console.error("Erro ao carregar histórico:", error);
        if (loader) loader.style.display = "none";
        mostrarNotificacaoHistorico(error.message || "Erro ao carregar seu histórico.", "erro");
    }
}

// -----------------------------------------------------
// BUSCAR FOTOS POR LISTA DE INSPEÇÕES (COM URL ASSINADA)
// -----------------------------------------------------
async function buscarFotosPorInspecoes(ids) {
    const supabase = getSupabase();
    if (!supabase || !Array.isArray(ids) || ids.length === 0) return {};

    const tabelaFotos = getTabela("FOTOS_INSPECAO", "fotos_inspecao");
    const bucket = getBucketFotos();

    const { data: fotosRows, error } = await supabase
        .from(tabelaFotos)
        .select("*")
        .in("inspecao_id", ids)
        .order("created_at", { ascending: false });

    if (error) throw new Error("Não foi possível consultar as fotografias.");
    if (!Array.isArray(fotosRows) || fotosRows.length === 0) {
        return {};
    }

    const fotosComUrl = await Promise.all(
        fotosRows.map(async (foto) => {
            let urlAssinada = null;
            if (foto.caminho_arquivo) {
                const { data: signed } = await supabase.storage
                    .from(bucket)
                    .createSignedUrl(foto.caminho_arquivo, 600);
                urlAssinada = signed?.signedUrl || null;
            }
            return {
                ...foto,
                local_pe_label: traduzirLocalPe(foto.local_pe),
                url_assinada: urlAssinada
            };
        })
    );

    const mapa = {};
    fotosComUrl.forEach((foto) => {
        if (!mapa[foto.inspecao_id]) {
            mapa[foto.inspecao_id] = [];
        }
        mapa[foto.inspecao_id].push(foto);
    });

    return mapa;
}

// Completa pé avaliado, alterações e fotografias
async function enriquecerRegistros(lista, userId) {
    const supabase = getSupabase();
    const tabelaInspecoes = getTabela("INSPECOES", "inspecoes");
    const tabelaAlteracoes = getTabela("ALTERACOES", "alteracoes");

    const ids = lista.map((item) => item.inspecao_id || item.id).filter(Boolean);
    let mapaInspecoes = {};
    let mapaAlteracoes = {};
    let mapaFotos = {};
    let mapaRegioes = {};

    if (supabase && ids.length > 0) {
        const precisaInspecao = lista.some(
            (item) =>
                !item.pe_avaliado &&
                item.pe_direito_inspecionado === undefined &&
                item.pe_esquerdo_inspecionado === undefined
        );

        const precisaAlteracoes = lista.some((item) => !Array.isArray(item.alteracoes));

        const [resInsp, resAlt, fotosRes, regioesMapa] = await Promise.all([
            precisaInspecao
                ? supabase
                    .from(tabelaInspecoes)
                    .select("id, pe_direito_inspecionado, pe_esquerdo_inspecionado, identificou_alteracao, observacoes, created_at")
                    .eq("paciente_id", userId)
                    .in("id", ids)
                : Promise.resolve({ data: [] }),
            precisaAlteracoes
                ? supabase
                    .from(tabelaAlteracoes)
                    .select("*")
                    .in("inspecao_id", ids)
                : Promise.resolve({ data: [] }),
            buscarFotosPorInspecoes(ids), buscarRegioesPorInspecoes(ids)
        ]);
        mapaRegioes = regioesMapa;

        if (Array.isArray(resInsp.data)) {
            resInsp.data.forEach((r) => {
                mapaInspecoes[r.id] = r;
            });
        }

        if (Array.isArray(resAlt.data)) {
            resAlt.data.forEach((alt) => {
                if (!mapaAlteracoes[alt.inspecao_id]) {
                    mapaAlteracoes[alt.inspecao_id] = [];
                }
                mapaAlteracoes[alt.inspecao_id].push(alt);
            });
        }

        mapaFotos = fotosRes || {};
    }

    return lista.map((item) => {
        const idReg = item.inspecao_id || item.id;
        const baseInsp = mapaInspecoes[idReg] || {};
        const combinado = { ...baseInsp, ...item, regioes: mapaRegioes[idReg] || [] };
        const alts = Array.isArray(item.alteracoes) ? item.alteracoes : (mapaAlteracoes[idReg] || []);
        const fotos = mapaFotos[idReg] || [];
        const qtdAlt = item.qtd_alteracoes ?? alts.length;
        const peResolvido = resolverPeAvaliado(combinado, alts);

        return {
            ...combinado,
            inspecao_id: idReg,
            id: idReg,
            data_inspecao: combinado.data_inspecao || combinado.created_at,
            pe_avaliado: peResolvido,
            qtd_alteracoes: qtdAlt,
            qtd_fotos: fotos.length,
            alteracoes: alts,
            fotos,
            o_que_fazer: gerarOrientacaoOQueFazer(combinado, alts, qtdAlt, peResolvido)
        };
    });
}

// -----------------------------------------------------
// FALLBACK (consulta direta na tabela inspecoes + alteracoes + fotos)
// -----------------------------------------------------
async function carregarHistoricoFallback(userId, versao) {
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
    let fotosPorInspecao = {};

    if (ids.length > 0) {
        const [resAlt, fotosRes] = await Promise.all([
            supabase.from(tabelaAlteracoes).select("*").in("inspecao_id", ids),
            buscarFotosPorInspecoes(ids)
        ]);

        if (!resAlt.error && Array.isArray(resAlt.data)) {
            resAlt.data.forEach((alt) => {
                if (!alteracoesPorInspecao[alt.inspecao_id]) {
                    alteracoesPorInspecao[alt.inspecao_id] = [];
                }
                alteracoesPorInspecao[alt.inspecao_id].push(alt);
            });
        }

        fotosPorInspecao = fotosRes || {};
    }

    const mapaRegioes = await buscarRegioesPorInspecoes(ids);
    if (versao !== HistoricoModule.versao) return;
    HistoricoModule.inspecoes = listaInspecoes.map((item) => {
        item = {...item, regioes: mapaRegioes[item.id] || []};
        const alts = alteracoesPorInspecao[item.id] || [];
        const fotos = fotosPorInspecao[item.id] || [];
        const qtdAlt = alts.length;
        const peResolvido = resolverPeAvaliado(item, alts);

        return {
            regioes: item.regioes,
            inspecao_id: item.id,
            id: item.id,
            data_inspecao: item.created_at || item.data_inspecao,
            pe_avaliado: peResolvido,
            pe_direito_inspecionado: item.pe_direito_inspecionado,
            pe_esquerdo_inspecionado: item.pe_esquerdo_inspecionado,
            identificou_alteracao: item.identificou_alteracao,
            observacoes: item.observacoes,
            qtd_alteracoes: qtdAlt,
            qtd_fotos: fotos.length,
            alteracoes: alts,
            fotos,
            o_que_fazer: gerarOrientacaoOQueFazer(item, alts, qtdAlt, peResolvido)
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
// RENDERIZAR LISTA NA TELA
// -----------------------------------------------------
function renderizarListaHistorico(lista) {
    const container = document.getElementById("lista-historico");
    if (!container) return;

    container.innerHTML = "";
    const controls=document.createElement("div");
    controls.style.cssText="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px";
    const label=document.createElement("label"), all=document.createElement("input");
    all.type="checkbox";label.append(all,document.createTextNode(" Selecionar todas"));
    const print=document.createElement("button");print.type="button";print.className="btn-primary";print.disabled=true;
    const boxes=()=>Array.from(container.querySelectorAll("input[data-ps-print-id]"));
    function sync(){const items=boxes(),n=items.filter(b=>b.checked).length;print.textContent="Imprimir selecionadas ("+n+")";print.disabled=!n;all.checked=items.length>0&&n===items.length;all.indeterminate=n>0&&n<items.length;}
    all.onchange=()=>{boxes().forEach(b=>b.checked=all.checked);sync();};
    print.onclick=()=>imprimirHistorico(boxes().filter(b=>b.checked).map(b=>b.dataset.psPrintId));
    controls.append(label,print);container.append(controls);
    lista.forEach((item) => {
        const idRegistro = item.inspecao_id || item.id;
        const dataFormatada = formatarDataHora(item.data_inspecao);
        const card = document.createElement("div");
        card.className = "card-historico";
        card.setAttribute("data-id", idRegistro);
        card.style.cssText = "border:1px solid #dbeafe;border-radius:10px;padding:16px;margin-bottom:12px;background:#ffffff;";

        const alts = Array.isArray(item.alteracoes) ? item.alteracoes : [];
        const fotos = Array.isArray(item.fotos) ? item.fotos : [];
        const totalAlteracoes = item.qtd_alteracoes ?? alts.length;
        const totalFotos = item.qtd_fotos ?? fotos.length;
        const peTexto = traduzirPeAvaliado(resolverPeAvaliado(item, alts));
        const oQueFazer = item.o_que_fazer || gerarOrientacaoOQueFazer(item, alts, totalAlteracoes, peTexto);

        const resumoAlteracoesHtml = alts.length > 0
            ? `<p class="historico-resumo" style="margin:6px 0 0;color:#1e3a8a;">
                <strong>Sinais/Alterações:</strong> ${escaparHTML(alts.map((a) => `${traduzirTipoAlteracao(a.tipo_alteracao)} (${traduzirLocalPe(a.local_pe)})`).join(", "))}
               </p>`
            : "";

        const miniaturasHtml = fotos.length > 0
            ? `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
                ${fotos.filter((f) => f.url_assinada).map((f) => `
                    <div style="border:1px solid #cbd5e1;border-radius:8px;padding:4px;background:#f8fafc;width:96px;">
                        <img src="${escaparHTML(f.url_assinada)}" alt="${escaparHTML(f.local_pe_label || traduzirLocalPe(f.local_pe))}"
                             style="width:100%;height:70px;object-fit:cover;border-radius:5px;display:block;">
                        <span style="display:block;font-size:11px;color:#334155;margin-top:4px;line-height:1.2;">
                            ${escaparHTML(f.local_pe_label || traduzirLocalPe(f.local_pe))}
                        </span>
                    </div>
                `).join("")}
               </div>`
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
                    <strong><i class="fas fa-exclamation-triangle"></i> Alterações:</strong> ${totalAlteracoes} ${observacaoIncompleta(item) ? "· Inspeção incompleta" : ""}
                </p>
                <p class="historico-resumo" style="margin:4px 0;">
                    <strong><i class="fas fa-camera"></i> Fotografias:</strong> ${totalFotos}
                </p>
                ${htmlCoberturaRegional(item)}
                ${resumoAlteracoesHtml}
                ${miniaturasHtml}
                ${item.observacoes ? `<p class="historico-obs" style="margin:8px 0 0;color:#475569;"><em>"${escaparHTML(item.observacoes)}"</em></p>` : ""}
                <p style="margin:8px 0 0;padding:8px 10px;background:#f8fafc;border-left:3px solid #1d4ed8;border-radius:4px;color:#0f172a;">
                    <strong>O que fazer:</strong> ${escaparHTML(oQueFazer)}
                </p>
            </div>
            <div class="historico-footer" style="margin-top:12px;">
                <button type="button" class="btn-secundario" onclick="abrirDetalhesInspecao('${idRegistro}')">
                    Ver detalhes <i class="fas fa-chevron-right"></i>
                </button>
            </div>
        `;

        const label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.dataset.psPrintId=idRegistro;check.onchange=sync;label.append(check,document.createTextNode(" Selecionar para impressão"));card.prepend(label);
        const individual=document.createElement("button");individual.type="button";individual.className="btn-secundario";individual.textContent="Imprimir esta inspeção";individual.onclick=()=>imprimirHistorico([idRegistro]);card.querySelector(".historico-footer").append(individual);
        container.appendChild(card);
    });
    sync();
}

// -----------------------------------------------------
// ABRIR DETALHES
// -----------------------------------------------------
async function abrirDetalhesInspecao(inspecaoId) {
    const versao = ++HistoricoModule.detalheVersao;
    const modal = document.getElementById("modal-detalhes-inspecao");
    const conteudoModal = document.getElementById("detalhes-inspecao-conteudo");

    try {
        if (conteudoModal) conteudoModal.innerHTML = "<div class='spinner'>Carregando detalhes...</div>";
        if (modal) modal.style.display = "flex";

        const supabase = getSupabase();
        const tabelaInspecoes = getTabela("INSPECOES", "inspecoes");
        const tabelaAlteracoes = getTabela("ALTERACOES", "alteracoes");

        const [resInspecao, resAlteracoes, fotosMapa, regioesMapa] = await Promise.all([
            supabase.from(tabelaInspecoes).select("*").eq("id", inspecaoId).single(),
            supabase.from(tabelaAlteracoes).select("*").eq("inspecao_id", inspecaoId),
            buscarFotosPorInspecoes([inspecaoId]), buscarRegioesPorInspecoes([inspecaoId])
        ]);

        if (resInspecao.error) throw resInspecao.error;

        const inspecao = {...resInspecao.data, regioes: regioesMapa[inspecaoId] || []};
        const alteracoes = resAlteracoes.data || [];
        const fotos = fotosMapa[inspecaoId] || [];

        if (versao === HistoricoModule.detalheVersao) renderizarModalDetalhes(inspecao, alteracoes, fotos);
    } catch (error) {
        console.error("Erro ao abrir detalhes:", error);
        if (versao === HistoricoModule.detalheVersao && conteudoModal) {
            conteudoModal.innerHTML = "<p class='notificacao notificacao-erro'>Não foi possível carregar os detalhes desta inspeção.</p>";
        }
    }
}

// -----------------------------------------------------
// RENDERIZAR MODAL DE DETALHES
// -----------------------------------------------------
function renderizarModalDetalhes(inspecao, alteracoes, fotos = []) {
    const conteudoModal = document.getElementById("detalhes-inspecao-conteudo");
    if (!conteudoModal) return;

    const dataFormatada = formatarDataHora(inspecao.created_at || inspecao.data_inspecao);
    const peTexto = traduzirPeAvaliado(resolverPeAvaliado(inspecao, alteracoes));
    const oQueFazer = gerarOrientacaoOQueFazer(inspecao, alteracoes, alteracoes.length, peTexto);

    let htmlAlteracoes = "";
    if (alteracoes.length === 0) {
        htmlAlteracoes = observacaoIncompleta(inspecao) ? "<p>Inspeção incompleta</p>" : `<p style="color:#15803d;"><i class="fas fa-check-circle"></i> Nenhuma alteração registrada.</p>`;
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

    const htmlFotos = fotos.length > 0
        ? `<div style="margin-bottom:14px;">
            <h4 style="margin:0 0 8px;"><i class="fas fa-camera"></i> Fotografias Registradas (${fotos.length})</h4>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;">
                ${fotos.filter((f) => f.url_assinada).map((f) => `
                    <figure style="margin:0;border:1px solid #cbd5e1;border-radius:8px;padding:6px;background:#f8fafc;">
                        <a href="${escaparHTML(f.url_assinada)}" target="_blank" rel="noopener noreferrer">
                            <img src="${escaparHTML(f.url_assinada)}" alt="${escaparHTML(f.local_pe_label || traduzirLocalPe(f.local_pe))}"
                                 style="width:100%;height:120px;object-fit:cover;border-radius:6px;display:block;">
                        </a>
                        <figcaption style="margin-top:6px;font-size:12px;font-weight:600;color:#1e3a8a;">
                            ${escaparHTML(f.local_pe_label || traduzirLocalPe(f.local_pe))}
                        </figcaption>
                    </figure>
                `).join("")}
            </div>
           </div>`
        : "";

    conteudoModal.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
            <h3 style="margin:0;color:#1e3a8a;">Inspeção de ${dataFormatada}</h3>
            <span style="background:#eff6ff;color:#1d4ed8;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;">
                ${escaparHTML(peTexto)}
            </span>
        </div>

        <div style="margin-bottom:14px;">
            <h4 style="margin:0 0 6px;"><i class="fas fa-notes-medical"></i> Alterações Encontradas</h4>
            ${htmlCoberturaRegional(inspecao)}
        ${htmlAlteracoes}
        </div>

        ${htmlFotos}

        <div style="margin-bottom:14px;">
            <h4 style="margin:0 0 6px;"><i class="fas fa-comment-alt"></i> Observações</h4>
            <p style="margin:0;">${inspecao.observacoes ? escaparHTML(inspecao.observacoes) : "<em>Nenhuma observação informada.</em>"}</p>
        </div>

        <div style="padding:10px 12px;background:#eff6ff;border-left:3px solid #1d4ed8;border-radius:6px;">
            <h4 style="margin:0 0 4px;color:#1e3a8a;">O que fazer</h4>
            <p style="margin:0;font-size:13px;">${escaparHTML(oQueFazer)}</p>
        </div>
    `;
}

// -----------------------------------------------------
// FECHAR MODAL
// -----------------------------------------------------
function fecharModalDetalhes() {
    HistoricoModule.detalheVersao++;
    document.getElementById("detalhes-inspecao-conteudo")?.replaceChildren();
    const modal = document.getElementById("modal-detalhes-inspecao");
    if (modal) modal.style.display = "none";
}

// -----------------------------------------------------
// IMPRIMIR HISTÓRICO (COM FOTOS POR REGIÃO NO RELATÓRIO)
// -----------------------------------------------------
async function imprimirHistorico(selecionados) {
    const registros = HistoricoModule.inspecoes || [];
    const lista = Array.isArray(selecionados) ? registros.filter(item=>selecionados.includes(item.inspecao_id || item.id)) : registros;
    const nomePaciente = localStorage.getItem("usuario_nome") || "Paciente";

    if (lista.length === 0) {
        alert("Não há registros de inspeção para imprimir.");
        return;
    }

    const janela = window.open("", "_blank", "width=850,height=650");
    if (!janela) { alert("Permita a abertura da janela de impressão e tente novamente."); return; }
    janela.document.body.textContent="Preparando relatório e fotografias...";
    const orientacoesUnicas = new Map();
    // Renova URLs assinadas das fotos antes de abrir a janela de impressão
    const ids = lista.map((item) => item.inspecao_id || item.id).filter(Boolean);
    let fotosAtualizadas; try { fotosAtualizadas = await buscarFotosPorInspecoes(ids); } catch { janela.document.body.textContent="Não foi possível consultar as fotografias. Feche esta janela e tente novamente."; return; }

    const totalInspecoes = lista.length;
    const totalAlteracoesGeral = lista.reduce((acc, item) => {
        const qtd = item.qtd_alteracoes ?? (Array.isArray(item.alteracoes) ? item.alteracoes.length : 0);
        return acc + qtd;
    }, 0);
    const inspecoesComAlteracao = lista.filter((item) => {
        const qtd = item.qtd_alteracoes ?? (Array.isArray(item.alteracoes) ? item.alteracoes.length : 0);
        return qtd > 0;
    }).length;
    const emitidoEm = new Date().toLocaleString("pt-BR");

    let html = `
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <title>Relatório de Inspeções - Passo Seguro</title>
            <style>
                @page {
                    size: A4 portrait;
                    margin: 14mm;
                }

                * {
                    box-sizing: border-box;
                }

                body {
                    font-family: "Segoe UI", Arial, sans-serif;
                    padding: 20px;
                    margin: 0 auto;
                    max-width: 900px;
                    color: #0f172a;
                    background: #ffffff;
                    line-height: 1.48;
                }

                .relatorio-topo {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 16px;
                    border-bottom: 3px solid #1d4ed8;
                    padding-bottom: 14px;
                    margin-bottom: 18px;
                }

                .marca {
                    font-size: 11.5px;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                    color: #1d4ed8;
                    margin-bottom: 4px;
                }

                h1 {
                    color: #0f172a;
                    margin: 0;
                    font-size: 21px;
                }

                .subtitulo {
                    color: #334155;
                    margin: 5px 0 0;
                    font-size: 13.5px;
                }

                .meta {
                    text-align: right;
                    font-size: 12px;
                    color: #475569;
                    line-height: 1.5;
                    white-space: nowrap;
                }

                .relatorio-kpis {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 12px;
                    margin-bottom: 20px;
                }

                .kpi-box {
                    border: 1px solid #cbd5e1;
                    border-left: 4px solid #1d4ed8;
                    border-radius: 8px;
                    padding: 12px 14px;
                    background: #f8fafc;
                }

                .kpi-valor {
                    font-size: 21px;
                    font-weight: 700;
                    color: #0f172a;
                    line-height: 1.2;
                }

                .kpi-rotulo {
                    font-size: 12px;
                    color: #475569;
                    margin-top: 4px;
                }

                .registro {
                    border: 1px solid #cbd5e1;
                    border-radius: 10px;
                    padding: 15px 16px;
                    margin-bottom: 14px;
                    background: #ffffff;
                    break-inside: avoid;
                    page-break-inside: avoid;
                }

                .registro-topo {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 12px;
                    border-bottom: 1px solid #e2e8f0;
                    padding-bottom: 8px;
                    margin-bottom: 10px;
                }

                .data {
                    font-weight: 700;
                    color: #1e3a8a;
                    font-size: 14.5px;
                }

                .badges {
                    display: flex;
                    gap: 6px;
                    flex-wrap: wrap;
                    justify-content: flex-end;
                }

                .badge {
                    background: #eff6ff;
                    color: #1d4ed8;
                    border: 1px solid #bfdbfe;
                    padding: 3px 10px;
                    border-radius: 999px;
                    font-size: 12px;
                    font-weight: 600;
                    white-space: nowrap;
                }

                .badge-alerta {
                    background: #fef2f2;
                    color: #b91c1c;
                    border-color: #fecaca;
                }

                .badge-ok {
                    background: #f0fdf4;
                    color: #15803d;
                    border-color: #bbf7d0;
                }

                .linha {
                    margin-bottom: 6px;
                    font-size: 13px;
                }

                .lista-alt {
                    margin: 6px 0 10px 18px;
                    padding: 0;
                    font-size: 13px;
                }

                .lista-alt li {
                    margin-bottom: 4px;
                }

                .grade-fotos {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 10px;
                    margin: 10px 0;
                }

                .foto-item {
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    padding: 6px;
                    background: #f8fafc;
                    break-inside: avoid;
                }

                .foto-item img {
                    width: 100%;
                    height: 130px;
                    object-fit: cover;
                    border-radius: 5px;
                    display: block;
                }

                .foto-legenda {
                    margin-top: 5px;
                    font-size: 11.5px;
                    font-weight: 600;
                    color: #1e3a8a;
                }

                .obs {
                    background: #f8fafc;
                    border-left: 3px solid #64748b;
                    border-radius: 6px;
                    padding: 8px 12px;
                    color: #334155;
                    font-size: 13px;
                    margin-top: 8px;
                }

                .o-que-fazer {
                    background: #eff6ff;
                    border-left: 3px solid #1d4ed8;
                    border-radius: 6px;
                    padding: 8px 12px;
                    color: #0f172a;
                    font-size: 13px;
                    margin-top: 8px;
                }

                .sem-alt {
                    color: #15803d;
                    font-size: 13px;
                    margin: 6px 0 8px;
                    font-weight: 500;
                }

                .rodape {
                    margin-top: 24px;
                    font-size: 11.5px;
                    color: #475569;
                    border-top: 1px solid #cbd5e1;
                    padding-top: 12px;
                    line-height: 1.5;
                }

                @media print {
                    body {
                        padding: 0;
                        max-width: none;
                    }
                    .meta {
                        white-space: normal;
                    }
                }
            </style>
        </head>
        <body>
            <div class="relatorio-topo">
                <div>
                    <div class="marca">Passo Seguro • Autocuidado e Prevenção</div>
                    <h1>Relatório Detalhado de Inspeções dos Pés</h1>
                    <p class="subtitulo">Paciente: <strong>${escaparHTML(nomePaciente)}</strong></p>
                </div>
                <div class="meta">
                    <div><strong>Emitido em:</strong></div>
                    <div>${escaparHTML(emitidoEm)}</div>
                </div>
            </div>

            <div class="relatorio-kpis">
                <div class="kpi-box">
                    <div class="kpi-valor">${totalInspecoes}</div>
                    <div class="kpi-rotulo">Inspeções registradas</div>
                </div>
                <div class="kpi-box">
                    <div class="kpi-valor">${inspecoesComAlteracao}</div>
                    <div class="kpi-rotulo">Inspeções com alteração</div>
                </div>
                <div class="kpi-box">
                    <div class="kpi-valor">${totalAlteracoesGeral}</div>
                    <div class="kpi-rotulo">Total de alterações</div>
                </div>
            </div>
    `;

    lista.forEach((item, index) => {
        const idReg = item.inspecao_id || item.id;
        const data = formatarDataHora(item.data_inspecao);
        const alts = Array.isArray(item.alteracoes) ? item.alteracoes : [];
        const fotos = fotosAtualizadas[idReg] || [];
        const pe = traduzirPeAvaliado(resolverPeAvaliado(item, alts));
        const qtdAlt = item.qtd_alteracoes ?? alts.length;
        const oQueFazer = item.o_que_fazer || gerarOrientacaoOQueFazer(item, alts, qtdAlt, pe);
        if(!orientacoesUnicas.has(oQueFazer)) orientacoesUnicas.set(oQueFazer,[]);
        orientacoesUnicas.get(oQueFazer).push(index+1);
        const obsGeralNormalizada = (item.observacoes || "").trim().toLowerCase();
        const classeStatus = qtdAlt > 0 ? "badge badge-alerta" : "badge";
        const textoStatus = qtdAlt > 0
            ? `${qtdAlt} ${qtdAlt === 1 ? "alteração" : "alterações"}`
            : observacaoIncompleta(item) ? "Inspeção incompleta" : "Sem alteração registrada";

        let blocoAlteracoes = "";
        if (alts.length > 0) {
            blocoAlteracoes = `
                <div class="linha"><strong>Alterações identificadas (${qtdAlt}):</strong></div>
                <ul class="lista-alt">
                    ${alts.map((alt) => {
                        const tipo = traduzirTipoAlteracao(alt.tipo_alteracao);
                        const local = traduzirLocalPe(alt.local_pe || alt.localizacao);
                        const descLimpa = (alt.descricao || "").trim();
                        const mostrarDesc = descLimpa && descLimpa.toLowerCase() !== obsGeralNormalizada;
                        const descHtml = mostrarDesc ? ` — <em>${escaparHTML(descLimpa)}</em>` : "";
                        return `<li><strong>${escaparHTML(tipo)}</strong> na região: <strong>${escaparHTML(local)}</strong>${descHtml}</li>`;
                    }).join("")}
                </ul>
            `;
        } else if (qtdAlt > 0) {
            blocoAlteracoes = `<div class="linha"><strong>Alterações identificadas:</strong> ${qtdAlt}</div>`;
        } else {
            blocoAlteracoes = observacaoIncompleta(item) ? "<p>Observação incompleta.</p>" : `<div class="sem-alt">Nenhuma alteração registrada nesta inspeção.</div>`;
        }

        const blocoFotos = fotos.length > 0
            ? `
                <div class="linha"><strong>Fotografias da inspeção (${fotos.length}):</strong></div>
                <div class="grade-fotos">
                    ${fotos.map((f) => `
                        <div class="foto-item">
                            ${f.url_assinada ? `<img referrerpolicy="no-referrer" src="${escaparHTML(f.url_assinada)}" alt="${escaparHTML(f.local_pe_label || traduzirLocalPe(f.local_pe))}">` : `<p>Fotografia registrada, mas indisponível para impressão.</p>`}
                            <div class="foto-legenda">${escaparHTML(f.local_pe_label || traduzirLocalPe(f.local_pe))}</div>
                        </div>
                    `).join("")}
                </div>
            `
            : "";

        const blocoObservacoes = item.observacoes
            ? `<div class="obs"><strong>Observações:</strong> ${escaparHTML(item.observacoes)}</div>`
            : `<div class="obs"><strong>Observações:</strong> <em>Nenhuma observação informada.</em></div>`;

        html += `
            <div class="registro">
                <div class="registro-topo">
                    <span class="data">Inspeção #${index + 1} — ${escaparHTML(data)}</span>
                    <div class="badges">
                        <span class="${classeStatus}">${escaparHTML(textoStatus)}</span>
                        <span class="badge">${escaparHTML(pe)}</span>
                    </div>
                </div>
                ${htmlCoberturaRegional(item)}
                ${blocoAlteracoes}
                ${blocoFotos}
                ${blocoObservacoes}

            </div>
        `;
    });

    html += `
            <section class="registro"><h2>Orientações de cuidado</h2>${Array.from(orientacoesUnicas,([orientacao,numeros])=>`<p><strong>Inspeções ${numeros.join(", ")}:</strong> ${escaparHTML(orientacao)}</p>`).join("")}</section>
            <div class="rodape">
                <strong>Passo Seguro</strong> — Ferramenta de apoio ao autocuidado e acompanhamento.<br>
                Este relatório auxilia o acompanhamento clínico e não substitui avaliação presencial por profissional de saúde.
            </div>
            <div id="ps-print-status" style="padding:12px" class="no-print" role="status">Carregando fotografias...</div><button class="no-print" id="ps-print-button" disabled>Imprimir relatório</button><style>@media print{.no-print{display:none!important}.foto-item{break-inside:avoid}}</style>
            <script>
            (async function(){const imgs=Array.from(document.images);const status=document.getElementById("ps-print-status"),button=document.getElementById("ps-print-button");await Promise.all(imgs.map(img=>new Promise(resolve=>{if(img.complete)return resolve();img.addEventListener("load",resolve,{once:true});img.addEventListener("error",resolve,{once:true});})));let failures=0;for(const img of imgs){if(!img.naturalWidth){failures++;const p=document.createElement("p");p.textContent="Fotografia indisponível para impressão.";img.replaceWith(p);}else if(img.decode){try{await img.decode();}catch{}}}status.textContent=failures?failures+" fotografia(s) não carregaram. Confira o relatório antes de imprimir.":"Relatório pronto para impressão.";button.disabled=false;button.onclick=()=>window.print();})();
            </script>
        </body>
        </html>
    `;

    janela.document.open();
    janela.document.write(html);
    janela.document.close();
    janela.focus();
}

// -----------------------------------------------------
// FUNÇÕES AUXILIARES, RESOLUÇÃO E ORIENTAÇÃO
// -----------------------------------------------------
function resolverPeAvaliado(item = {}, alteracoes = []) {
    const diretoRaw = item.pe_avaliado || item.pe_observado;
    if (diretoRaw) {
        const limpo = String(diretoRaw).toLowerCase().trim();
        if (["direito", "pe_direito", "pé direito"].includes(limpo)) return "direito";
        if (["esquerdo", "pe_esquerdo", "pé esquerdo"].includes(limpo)) return "esquerdo";
        if (["ambos", "ambos_pes", "ambos os pés"].includes(limpo)) return "ambos";
        return diretoRaw;
    }

    const dir = Boolean(item.pe_direito_inspecionado);
    const esq = Boolean(item.pe_esquerdo_inspecionado);

    if (dir && esq) return "ambos";
    if (dir) return "direito";
    if (esq) return "esquerdo";

    if (Array.isArray(alteracoes) && alteracoes.length > 0) {
        const temDireito = alteracoes.some((a) => String(a.local_pe || "").includes("direit"));
        const temEsquerdo = alteracoes.some((a) => String(a.local_pe || "").includes("esquerd"));
        if (temDireito && temEsquerdo) return "ambos";
        if (temDireito) return "direito";
        if (temEsquerdo) return "esquerdo";
    }

    return "nao_informado";
}

function observacaoIncompleta(item){return /^Cobertura declarada: (observação parcial|região não observada)/.test(item.observacoes);}

function gerarOrientacaoOQueFazer(item = {}, alteracoes = [], qtdAlt = 0, peResolvido = "") {
    const alts = Array.isArray(alteracoes) ? alteracoes : [];
    const total = qtdAlt || alts.length || (item.identificou_alteracao ? 1 : 0);
    const temUrgencia = alts.some((a) => {
        const t = String(a.tipo_alteracao || "").toLowerCase();
        return ["ferimento", "secrecao", "secreção", "inchaco", "inchaço", "calor", "dor"].some((k) => t.includes(k));
    });

    if (temUrgencia || alts.some(a => /vermelhid[aã]o/i.test(String(a.tipo_alteracao || "")))) {
        return "Procure avaliação profissional prontamente. Se houver febre, mal-estar importante ou piora rápida, procure atendimento de urgência. O aplicativo não realiza diagnóstico.";
    }
    if (total > 0) {
        return "Evite sobrecarga e atrito no local afetado, mantenha a área limpa/protegida conforme orientação da equipe e procure avaliação profissional de saúde para acompanhar a evolução.";
    }

    if (observacaoIncompleta(item)) return "Inspeção incompleta. Peça ajuda para verificar o que faltou.";
    if (item.observacoes && String(item.observacoes).trim().length > 0) {
        return "Acompanhe diariamente a evolução da observação relatada, evite calçados apertados ou andar descalço e comunique a equipe de saúde se surgirem vermelhidão, calor, inchaço, dor ou secreção.";
    }

    if (item.regioes?.length) return "Consulte a cobertura registrada. Ausência de alteração registrada não confirma ausência de problemas.";
    const peLabel = traduzirPeAvaliado(peResolvido);
    return `Nenhuma alteração identificada em ${peLabel.toLowerCase()}. Mantenha a inspeção diária, higiene adequada, hidratação fora dos espaços entre os dedos e uso de calçados confortáveis.`;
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
        rachadura: "Rachaduras na pele",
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
    return String(texto).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\x27/g, "&#39;");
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

async function buscarRegioesPorInspecoes(ids) {
    if (!ids.length) return {};
    const {data,error} = await getSupabase().from("inspecoes_regioes").select("inspecao_id,local_pe,cobertura,identificou_alteracao,observacoes").in("inspecao_id",ids);
    if (error) throw new Error("Não foi possível verificar a cobertura regional.");
    const mapa = {};
    for (const r of data || []) (mapa[r.inspecao_id] ||= []).push(r);
    return mapa;
}
function htmlCoberturaRegional(item) {
    if (!item.regioes?.length) return "";
    const labels = {observada:"Observada",parcial:"Parcialmente observada",nao_observada:"Não observada"};
    return '<div><strong>Cobertura regional ('+item.regioes.length+'/10 regiões registradas)</strong><ul>'+item.regioes.map(r=>'<li>'+escaparHTML(traduzirLocalPe(r.local_pe))+': '+escaparHTML(labels[r.cobertura] || "Não informada")+(r.observacoes?' — '+escaparHTML(r.observacoes):'')+'</li>').join("")+'</ul><p>Regiões não listadas não têm cobertura registrada.</p></div>';
}

