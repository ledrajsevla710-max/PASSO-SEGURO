// =====================================================
// PASSO SEGURO
// Arquivo: js/perfil.js
// Gerenciamento do perfil do paciente
// Integração: Supabase
// =====================================================

document.addEventListener("DOMContentLoaded", () => {
    inicializarPerfil();
});

let usuarioPerfil = null;
let dadosPerfil = null;

function getSupabase() {
    return window.supabaseClient || window.PASSO_SEGURO?.supabaseClient || null;
}

function getTabelaPerfis() {
    return window.PASSO_SEGURO?.TABELAS?.PERFIS || "perfis_usuarios";
}

function paraBooleano(valor, padrao = false) {
    if (typeof valor === "boolean") return valor;
    if (typeof valor === "number") return valor !== 0;
    if (typeof valor === "string") {
        const limpo = valor.trim().toLowerCase();
        if (["true", "sim", "s", "1", "yes", "y"].includes(limpo)) return true;
        if (["false", "nao", "não", "n", "0", "no"].includes(limpo)) return false;
    }
    return padrao;
}

function limparCartaoSus(valor) {
    if (!valor) return null;
    const apenasDigitos = String(valor).replace(/\D/g, "").trim();
    return apenasDigitos.length > 0 ? apenasDigitos : null;
}

function aplicarTemaAzulBranco() {
    const temaSalvo = localStorage.getItem("passo_seguro_tema") || "azul_branco";
    localStorage.setItem("passo_seguro_tema", temaSalvo);

    document.body.dataset.tema = temaSalvo;
    document.body.classList.remove("tema-verde", "tema-padrao");
    document.body.classList.add("tema-azul-branco");

    document.documentElement.style.setProperty("--cor-primaria", "#1d4ed8");
    document.documentElement.style.setProperty("--cor-primaria-escura", "#1e40af");
    document.documentElement.style.setProperty("--cor-fundo", "#f4f7fa");
    document.documentElement.style.setProperty("--cor-superficie", "#ffffff");
    document.documentElement.style.setProperty("--cor-texto", "#0f172a");
}

function mostrarMensagem(texto, tipo = "sucesso") {
    const el =
        document.getElementById("mensagem-perfil") ||
        document.getElementById("mensagem");

    if (!el) {
        if (tipo === "erro") {
            console.error("Passo Seguro:", texto);
        } else {
            console.log("Passo Seguro:", texto);
        }
        return;
    }

    el.textContent = texto;
    el.style.display = "block";
    el.className = tipo === "sucesso"
        ? "notificacao notificacao-sucesso"
        : "notificacao notificacao-erro";
}

function preencherCampo(id, valor) {
    const campo = document.getElementById(id);
    if (!campo) return;
    campo.value = valor ?? "";
}

function marcarRadio(nome, valor) {
    if (valor === undefined || valor === null || valor === "") return;
    const boolVal = paraBooleano(valor, false);
    const candidatos = boolVal ? ["sim", "true", "1"] : ["nao", "não", "false", "0"];

    for (const val of candidatos) {
        const radio = document.querySelector(`input[name="${nome}"][value="${val}"]`);
        if (radio) {
            radio.checked = true;
            return;
        }
    }
}

// -----------------------------------------------------
// 1. INICIALIZAÇÃO
// -----------------------------------------------------
async function inicializarPerfil() {
    aplicarTemaAzulBranco();

    try {
        const supabase = getSupabase();
        if (!supabase) {
            console.error("Supabase não encontrado.");
            return;
        }

        let sessao = null;
        let tentativas = 0;

        while (tentativas < 5) {
            const { data, error } = await supabase.auth.getSession();

            if (error) {
                console.error("Erro ao obter sessão:", error);
                mostrarMensagem("Não foi possível verificar sua sessão. Verifique a conexão e recarregue a página.");
                return;
            }

            if (data?.session) {
                sessao = data.session;
                break;
            }

            await new Promise((resolve) => setTimeout(resolve, 300));
            tentativas++;
        }

        if (!sessao) {
            console.warn("Nenhuma sessão encontrada após tentativas. Redirecionando para login...");
            window.location.replace("login.html");
            return;
        }

        usuarioPerfil = sessao.user;
        console.log("Sessão recuperada.");

        await carregarPerfil();

        const formulario = document.getElementById("form-perfil");
        if (formulario) {
            formulario.removeEventListener("submit", salvarPerfil);
            formulario.addEventListener("submit", salvarPerfil);
        }
    } catch (error) {
        console.error("Erro ao inicializar perfil:", error);
    }
}

// -----------------------------------------------------
// 2. CARREGAR PERFIL DO SUPABASE
// -----------------------------------------------------
async function carregarPerfil() {
    try {
        const supabase = getSupabase();
        if (!supabase || !usuarioPerfil) return;

        const tabelaPerfis = getTabelaPerfis();

        const { data, error } = await supabase
            .from(tabelaPerfis)
            .select("*")
            .eq("id", usuarioPerfil.id)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            console.warn("Perfil não encontrado. Criando registro básico...");
            await criarPerfilBasico();
            return;
        }

        dadosPerfil = data;
        preencherFormulario(data);

        const nomeAtual =
            data.nome_completo ||
            usuarioPerfil.user_metadata?.nome_completo ||
            localStorage.getItem("usuario_nome") ||
            "";

        if (nomeAtual) {
            localStorage.setItem("usuario_nome", nomeAtual);
            const nomeDisplay = document.getElementById("nome-paciente-display");
            if (nomeDisplay) {
                nomeDisplay.textContent = nomeAtual;
            }
        }
    } catch (error) {
        console.error("Erro ao buscar perfil:", error);
        mostrarMensagem("Não foi possível consultar os dados cadastrados.", "erro");
    }
}

// -----------------------------------------------------
// 3. CRIAR PERFIL BÁSICO
// -----------------------------------------------------
async function criarPerfilBasico() {
    try {
        const supabase = getSupabase();
        if (!supabase || !usuarioPerfil) return;

        const tabelaPerfis = getTabelaPerfis();
        const nomeFallback =
            localStorage.getItem("usuario_nome") ||
            usuarioPerfil.user_metadata?.nome_completo ||
            "Paciente";

        const { error } = await supabase
            .from(tabelaPerfis)
            .insert([{
                id: usuarioPerfil.id,
                nome_completo: nomeFallback,
                possui_diabetes: true,
                situacao_clinica: "remissao"
            }]);

        if (error) throw error;

        await carregarPerfil();
    } catch (error) {
        console.error("Erro ao criar perfil básico:", error);
        mostrarMensagem("Não foi possível criar o perfil básico do paciente.", "erro");
    }
}

// -----------------------------------------------------
// 4. PREENCHER FORMULÁRIO
// -----------------------------------------------------
function preencherFormulario(data = {}) {
    const nomeFinal =
        data?.nome_completo ||
        usuarioPerfil?.user_metadata?.nome_completo ||
        localStorage.getItem("usuario_nome") ||
        "";

    const emailFinal =
        usuarioPerfil?.email ||
        data?.email ||
        "";

    if (nomeFinal) {
        localStorage.setItem("usuario_nome", nomeFinal);
    }

    const nomeDisplay = document.getElementById("nome-paciente-display");
    if (nomeDisplay && nomeFinal) {
        nomeDisplay.textContent = nomeFinal;
    }

    const emailDisplay = document.getElementById("email-paciente-display");
    if (emailDisplay && emailFinal) {
        emailDisplay.textContent = emailFinal;
    }

    preencherCampo("perfil-nome", nomeFinal);
    preencherCampo("perfil-email", emailFinal);
    preencherCampo("perfil-cartao-sus", data.cartao_sus);
    preencherCampo("perfil-status-clinico", data.situacao_clinica || data.status_clinico || "remissao");

    preencherCampo("nome", nomeFinal);
    preencherCampo("nome-completo", nomeFinal);
    preencherCampo("email", emailFinal);
    preencherCampo("data-nascimento", data.data_nascimento);
    preencherCampo("telefone", data.telefone);
    preencherCampo("cidade", data.cidade);
    preencherCampo("uf", data.uf);
    preencherCampo("cartao-sus", data.cartao_sus);
    preencherCampo("data-cicatrizacao", data.data_cicatrizacao);
    preencherCampo("local-amputacao", data.local_amputacao);

    marcarRadio("possui_diabetes", data.possui_diabetes);
    marcarRadio("historico_ulcera", data.historico_ulcera);
    marcarRadio("amputacao", data.historico_amputacao);
}

// -----------------------------------------------------
// 5. SALVAR PERFIL NO SUPABASE
// -----------------------------------------------------
async function salvarPerfil(event) {
    event.preventDefault();

    try {
        const supabase = getSupabase();
        if (!supabase || !usuarioPerfil) return;

        const tabelaPerfis = getTabelaPerfis();
        const nomeDigitado =
            document.getElementById("perfil-nome")?.value?.trim() ||
            document.getElementById("nome")?.value?.trim() ||
            document.getElementById("nome-completo")?.value?.trim() ||
            dadosPerfil?.nome_completo ||
            usuarioPerfil.user_metadata?.nome_completo ||
            "";

        if (!nomeDigitado) {
            mostrarMensagem("Preencha o nome completo antes de salvar.", "erro");
            return;
        }

        const cartaoBruto =
            document.getElementById("perfil-cartao-sus")?.value ??
            document.getElementById("cartao-sus")?.value ??
            dadosPerfil?.cartao_sus ??
            "";

        const cartaoSusLimpo = limparCartaoSus(cartaoBruto);

        const situacaoClinica =
            document.getElementById("perfil-status-clinico")?.value ||
            dadosPerfil?.situacao_clinica ||
            "remissao";

        const radioDiabetes = document.querySelector('input[name="possui_diabetes"]:checked')?.value;
        const possuiDiabetesBool = radioDiabetes
            ? paraBooleano(radioDiabetes, true)
            : paraBooleano(dadosPerfil?.possui_diabetes, true);

        const radioUlcera = document.querySelector('input[name="historico_ulcera"]:checked')?.value;
        const historicoUlceraVal = radioUlcera !== undefined
            ? paraBooleano(radioUlcera, false)
            : (dadosPerfil?.historico_ulcera ?? null);

        const radioAmputacao = document.querySelector('input[name="amputacao"]:checked')?.value;
        const historicoAmputacaoVal = radioAmputacao !== undefined
            ? paraBooleano(radioAmputacao, false)
            : (dadosPerfil?.historico_amputacao ?? null);

        const payload = {
            id: usuarioPerfil.id,
            nome_completo: nomeDigitado,
            data_nascimento: document.getElementById("data-nascimento")?.value || dadosPerfil?.data_nascimento || null,
            telefone: document.getElementById("telefone")?.value?.trim() || dadosPerfil?.telefone || null,
            cidade: document.getElementById("cidade")?.value?.trim() || dadosPerfil?.cidade || null,
            uf: document.getElementById("uf")?.value?.trim().toUpperCase() || dadosPerfil?.uf || null,
            cartao_sus: cartaoSusLimpo,
            situacao_clinica: situacaoClinica,
            possui_diabetes: possuiDiabetesBool,
            historico_ulcera: historicoUlceraVal,
            data_cicatrizacao: document.getElementById("data-cicatrizacao")?.value || dadosPerfil?.data_cicatrizacao || null,
            historico_amputacao: historicoAmputacaoVal,
            local_amputacao: document.getElementById("local-amputacao")?.value?.trim() || dadosPerfil?.local_amputacao || null
        };

        const { error } = await supabase
            .from(tabelaPerfis)
            .upsert(payload, { onConflict: "id" });

        if (error) {
            console.error("Detalhes do erro ao salvar perfil:", {
                code: error.code,
                message: error.message,
                details: error.details,
                hint: error.hint
            });
            throw error;
        }

        localStorage.setItem("usuario_nome", nomeDigitado);
        aplicarTemaAzulBranco();
        mostrarMensagem("Dados do perfil salvos com sucesso!", "sucesso");
        await carregarPerfil();
    } catch (error) {
        console.error("Erro ao salvar perfil:", error);
        const detalhe = error?.message ? ` (${error.message})` : "";
        mostrarMensagem("Não foi possível salvar os dados do perfil." + detalhe, "erro");
    }
}
