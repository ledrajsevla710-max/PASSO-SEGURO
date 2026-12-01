// =====================================================
// PASSO SEGURO
// Arquivo: js/inspecao.js
// Registro de Inspeções e Alterações dos Pés
// =====================================================

document.addEventListener("DOMContentLoaded", () => {
    const formInspecao = document.getElementById("form-inspecao");
    if (formInspecao) {
        formInspecao.addEventListener("submit", registrarInspecao);
    }
});

// Helper para obter o cliente Supabase
function getSupabase() {
    return window.supabaseClient || window.PASSO_SEGURO?.supabaseClient || null;
}

function getTabela(chave, padrao) {
    return window.PASSO_SEGURO?.TABELAS?.[chave] || padrao;
}

// -----------------------------------------------------
// FUNÇÃO PRINCIPAL DE REGISTRO DE INSPEÇÃO
// -----------------------------------------------------
async function registrarInspecao(event) {
    event.preventDefault();

    const supabase = getSupabase();
    if (!supabase) {
        mostrarMensagemInspecao("Erro de conexão com o sistema.", "erro");
        return;
    }

    try {
        // 1. Verificar usuário autenticado
        const { data: sessaoData, error: sessaoError } = await supabase.auth.getSession();
        if (sessaoError) throw sessaoError;

        const session = sessaoData?.session;
        if (!session) {
            mostrarMensagemInspecao("Sessão expirada. Faça login novamente.", "erro");
            window.location.replace("login.html");
            return;
        }

        const pacienteId = session.user.id;

        // 2. GARANTIR que o perfil existe (resolve o erro de foreign key)
        await garantirPerfilExiste(supabase, pacienteId, session.user);

        // 3. Capturar valores do formulário
        const peObservado = document.getElementById("pe-observado")?.value || "direito";
        const regiaoBase = document.getElementById("regiao-pe")?.value || "planta";
        const observacoes = document.getElementById("observacoes-inspecao")?.value.trim() || null;

        const checkboxesMarcados = document.querySelectorAll('input[name="alteracao"]:checked');
        const alteracoesSelecionadas = Array.from(checkboxesMarcados).map((cb) => cb.value);

        const identificouAlteracao = alteracoesSelecionadas.length > 0;

        const peDireitoInspecionado = (peObservado === "direito" || peObservado === "ambos");
        const peEsquerdoInspecionado = (peObservado === "esquerdo" || peObservado === "ambos");

        mostrarMensagemInspecao("Registrando inspeção...", "sucesso");

        const tabelaInspecoes = getTabela("INSPECOES", "inspecoes");
        const tabelaAlteracoes = getTabela("ALTERACOES", "alteracoes");

        // 4. Inserir o registro principal na tabela `inspecoes`
        const { data: inspecaoData, error: inspecaoError } = await supabase
            .from(tabelaInspecoes)
            .insert([{
                paciente_id: pacienteId,
                pe_direito_inspecionado: peDireitoInspecionado,
                pe_esquerdo_inspecionado: peEsquerdoInspecionado,
                identificou_alteracao: identificouAlteracao,
                observacoes: observacoes
            }])
            .select()
            .single();

        if (inspecaoError) throw inspecaoError;

        const inspecaoId = inspecaoData.id;

        // 5. Se houver alterações, inserir na tabela `alteracoes`
        if (identificouAlteracao && inspecaoId) {
            let sufixoPes = [];
            if (peObservado === "direito") sufixoPes = ["_direito"];
            else if (peObservado === "esquerdo") sufixoPes = ["_esquerdo"];
            else sufixoPes = ["_direito", "_esquerdo"];

            const listaAlteracoesParaInserir = [];

            alteracoesSelecionadas.forEach((altLabel) => {
                const tipoAlteracao = normalizarTipoAlteracao(altLabel);

                sufixoPes.forEach((sufixo) => {
                    const localPe = normalizarLocalPe(regiaoBase, sufixo);

                    listaAlteracoesParaInserir.push({
                        inspecao_id: inspecaoId,
                        tipo_alteracao: tipoAlteracao,
                        local_pe: localPe,
                        descricao: observacoes
                    });
                });
            });

            if (listaAlteracoesParaInserir.length > 0) {
                const { error: altError } = await supabase
                    .from(tabelaAlteracoes)
                    .insert(listaAlteracoesParaInserir);

                if (altError) throw altError;
            }
        }

        mostrarMensagemInspecao("Inspeção registrada com sucesso!", "sucesso");

        // Limpar formulário
        document.getElementById("form-inspecao")?.reset();

        // Atualiza o histórico se a função existir
        if (typeof carregarHistorico === "function") {
            setTimeout(() => carregarHistorico(), 500);
        }
    } catch (error) {
        console.error("Erro ao registrar inspeção:", error);
        mostrarMensagemInspecao(
            "Erro ao registrar: " + (error.message || "tente novamente"),
            "erro"
        );
    }
}

// -----------------------------------------------------
// Garante que o perfil existe na tabela perfis_usuarios
// -----------------------------------------------------
async function garantirPerfilExiste(supabase, userId, user) {
    const tabelaPerfis = getTabela("PERFIS", "perfis_usuarios");

    const { data, error } = await supabase
        .from(tabelaPerfis)
        .select("id")
        .eq("id", userId)
        .maybeSingle();

    if (error) throw error;

    if (data) return;

    const nome =
        localStorage.getItem("usuario_nome") ||
        user?.user_metadata?.nome_completo ||
        "Paciente";

    const { error: insertError } = await supabase
        .from(tabelaPerfis)
        .insert([{
            id: userId,
            nome_completo: nome,
            possui_diabetes: "sim"
        }]);

    if (insertError) {
        console.error("Erro ao criar perfil básico:", insertError);
        throw new Error("Não foi possível criar o perfil do paciente. Tente fazer o cadastro novamente.");
    }
}

// -----------------------------------------------------
// Normaliza o local do pé para bater com o padrão do config.js
// -----------------------------------------------------
function normalizarLocalPe(regiaoBase, sufixo) {
    const lado = sufixo === "_esquerdo" ? "esquerda" : "direita";
    const mapaBase = {
        "planta": `planta_${lado}`,
        "calcanhar": `calcanhar_${lado}`,
        "entre_dedos": `entre_dedos_${lado}`,
        "dorso": `dorso_${lado}`,
        "dedos": `dedos_${lado}`
    };
    return mapaBase[regiaoBase] || `${regiaoBase}${sufixo}`;
}

// -----------------------------------------------------
// Normaliza o tipo de alteração
// -----------------------------------------------------
function normalizarTipoAlteracao(label) {
    const chave = (label || "").toLowerCase().trim();

    if (chave.includes("vermelh")) return "vermelhidao";
    if (chave.includes("inchac") || chave.includes("inchaç") || chave.includes("quente")) return "inchaco";
    if (chave.includes("calor")) return "calor";
    if (chave.includes("bolha")) return "bolha";
    if (chave.includes("calo") || chave.includes("seca")) return "calo";
    if (chave.includes("ferid") || chave.includes("feriment") || chave.includes("curativo")) return "ferimento";
    if (chave.includes("secrec") || chave.includes("secreç")) return "secrecao";
    if (chave.includes("dor") || chave.includes("sensibilidad")) return "dor";

    return "outro";
}

// -----------------------------------------------------
// Mensagens na tela de inspeção
// -----------------------------------------------------
function mostrarMensagemInspecao(mensagem, tipo) {
    const elemento =
        document.getElementById("mensagem-inspecao") ||
        document.getElementById("mensagem") ||
        document.querySelector(".notificacao");

    if (elemento) {
        elemento.textContent = mensagem;
        elemento.style.display = "block";
        elemento.className = tipo === "sucesso"
            ? "notificacao notificacao-sucesso"
            : "notificacao notificacao-erro";
        return;
    }

    console.log(`[Passo Seguro - ${tipo}]:`, mensagem);
}
