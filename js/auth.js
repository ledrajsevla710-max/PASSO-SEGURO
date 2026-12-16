// =====================================================
// PASSO SEGURO
// Arquivo: js/auth.js
// AUTENTICAÇÃO REAL - SUPABASE
// Login + Cadastro + Recuperação de Perfil
// =====================================================

(function () {
    "use strict";

    // -------------------------------------------------
    // SUPABASE E CONFIGURAÇÃO
    // -------------------------------------------------

    function getSupabase() {
        return window.supabaseClient ||
            window.PASSO_SEGURO?.supabaseClient ||
            null;
    }

    function getTabelaPerfis() {
        return window.PASSO_SEGURO?.TABELAS?.PERFIS || "perfis_usuarios";
    }

    // -------------------------------------------------
    // INICIALIZAÇÃO
    // -------------------------------------------------

    function iniciarAutenticacao() {
        const formLogin = document.getElementById("form-login");
        const formCadastro = document.getElementById("form-cadastro");

        if (formLogin) {
            formLogin.addEventListener("submit", lidarComLogin);
        }

        if (formCadastro) {
            formCadastro.addEventListener("submit", lidarComCadastro);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciarAutenticacao);
    } else {
        iniciarAutenticacao();
    }

    // -------------------------------------------------
    // FUNÇÕES AUXILIARES
    // -------------------------------------------------

    function obterValor(id) {
        return document.getElementById(id)?.value?.trim() || "";
    }

    function obterRadio(nome, padrao = "nao") {
        return document.querySelector(
            `input[name="${nome}"]:checked`
        )?.value?.trim().toLowerCase() || padrao;
    }

    function normalizarOpcao(valor) {
        if (typeof valor === "boolean") return valor ? "sim" : "nao";
        if (!valor) return "nao";
        const resposta = String(valor).trim().toLowerCase();
        if (["sim", "s", "true", "1", "yes"].includes(resposta)) return "sim";
        if (["nao", "não", "n", "false", "0", "no"].includes(resposta)) return "nao";
        return resposta;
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

    function mostrarMensagem(mensagem, tipo = "erro") {
        const div = document.getElementById("mensagem");

        if (!div) {
            if (tipo === "erro") {
                console.error("Passo Seguro:", mensagem);
            } else {
                console.log("Passo Seguro:", mensagem);
            }
            return;
        }

        div.textContent = mensagem;
        div.style.display = "block";

        div.className = tipo === "sucesso"
            ? "notificacao notificacao-sucesso"
            : "notificacao notificacao-erro";
    }

    function salvarNomeLocal(nome) {
        if (nome) {
            localStorage.setItem("usuario_nome", nome);
        }
    }

    // -------------------------------------------------
    // VERIFICAR SESSÃO
    // -------------------------------------------------

    async function encaminharProfissional(db,user) {
 const {data,error}=await db.from("profissionais").select("id,status").eq("id",user.id).maybeSingle();
 if(error)throw error;
 if(data){window.location.replace("profissional.html");return true;}
 if(user.user_metadata?.cadastro_solicitado==="profissional"){
 const p=user.user_metadata.perfil_profissional||{};
 const {error:pe}=await db.from("profissionais").insert({id:user.id,nome_completo:p.nome_completo,conselho:p.conselho,registro_profissional:p.registro_profissional,especialidade:p.especialidade,cidade:p.cidade,uf:p.uf,status:"pendente"});
 if(pe)throw pe;window.location.replace("profissional.html");return true;
 }return false;
 }
 async function encaminharCuidador(db,user) {
 const {data,error}=await db.rpc("ps_destino_cuidador");
 if(error)throw error;
 if(data===true||user.user_metadata?.cadastro_solicitado==="cuidador"){window.location.replace("cuidador.html");return true;}return false;
 }
 async function verificarSessaoExistente() {
        const supabase = getSupabase();
        if (!supabase) return;

        try {
            const { data, error } = await supabase.auth.getSession();
            if (error) throw error;

            if (data.session && !new URLSearchParams(location.search).has("saiu")) {
                if(await encaminharProfissional(supabase,data.session.user))return;
                if(await encaminharCuidador(supabase,data.session.user))return;
                window.location.replace("dashboard.html");
            }
        } catch (error) {
            console.error("Erro ao verificar sessão:", error);
        }
    }

    // -------------------------------------------------
    // MONTAR DADOS DO PERFIL (COMPATÍVEL COM POSTGRES BOOLEAN)
    // -------------------------------------------------

    function montarPerfil(user, dados = {}) {
        const possuiDiabetesRaw =
            dados.possui_diabetes ??
            user.user_metadata?.possui_diabetes ??
            true;

        const historicoUlceraRaw =
            dados.historico_ulcera ??
            user.user_metadata?.historico_ulcera ??
            false;

        const historicoAmputacaoRaw =
            dados.historico_amputacao ??
            user.user_metadata?.historico_amputacao ??
            false;

        return {
            id: user.id,
            nome_completo:
                dados.nome_completo ||
                user.user_metadata?.nome_completo ||
                "",
            data_nascimento:
                dados.data_nascimento ||
                user.user_metadata?.data_nascimento ||
                null,
            telefone:
                dados.telefone ||
                user.user_metadata?.telefone ||
                null,
            cidade:
                dados.cidade ||
                user.user_metadata?.cidade ||
                null,
            uf:
                (dados.uf || user.user_metadata?.uf || "").toUpperCase() ||
                null,
            cartao_sus: limparCartaoSus(
                dados.cartao_sus ?? user.user_metadata?.cartao_sus ?? null
            ),
            situacao_clinica:
                dados.situacao_clinica ||
                user.user_metadata?.situacao_clinica ||
                "remissao",
            possui_diabetes: paraBooleano(possuiDiabetesRaw, true),
            historico_ulcera: paraBooleano(historicoUlceraRaw, false),
            data_cicatrizacao:
                dados.data_cicatrizacao ||
                user.user_metadata?.data_cicatrizacao ||
                null,
            historico_amputacao: paraBooleano(historicoAmputacaoRaw, false),
            local_amputacao:
                dados.local_amputacao ||
                user.user_metadata?.local_amputacao ||
                null
        };
    }

    // -------------------------------------------------
    // GARANTIR QUE O PERFIL EXISTA
    // -------------------------------------------------

    async function garantirPerfil(supabase, user) {
        const tabelaPerfis = getTabelaPerfis();

        const { data: perfil, error: consultaError } = await supabase
            .from(tabelaPerfis)
            .select("id, nome_completo")
            .eq("id", user.id)
            .maybeSingle();

        if (consultaError) {
            throw consultaError;
        }

        // Perfil já existe: não sobrescrever os dados.
        if (perfil) {
            salvarNomeLocal(perfil.nome_completo);
            return perfil;
        }

        // Perfil ainda não existe: recupera os dados guardados no Auth.
        const metadata = user.user_metadata || {};
        const novosDados = montarPerfil(user, metadata);

        if (!novosDados.nome_completo) {
            throw new Error("Não foi possível recuperar o nome do cadastro.");
        }

        const { data: novoPerfil, error: insercaoError } = await supabase
            .from(tabelaPerfis)
            .upsert(novosDados, { onConflict: "id" })
            .select()
            .single();

        if (insercaoError) {
            console.error("Detalhes ao garantir perfil:", {
                code: insercaoError.code,
                message: insercaoError.message,
                details: insercaoError.details,
                hint: insercaoError.hint
            });
            throw insercaoError;
        }

        salvarNomeLocal(novoPerfil.nome_completo);
        return novoPerfil;
    }

    // -------------------------------------------------
    // LOGIN
    // -------------------------------------------------

    async function lidarComLogin(event) {
        event.preventDefault();

        const supabase = getSupabase();
        if (!supabase) {
            mostrarMensagem("Erro de conexão com o sistema.", "erro");
            return;
        }

        const email = obterValor("email");
        const senha = document.getElementById("senha")?.value || "";

        if (!email || !senha) {
            mostrarMensagem("Preencha e-mail e senha.", "erro");
            return;
        }

        try {
            mostrarMensagem("Entrando...", "sucesso");

            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password: senha
            });

            if (error) throw error;

            if (!data.user) {
                throw new Error("Usuário não encontrado.");
            }

            if(await encaminharProfissional(supabase,data.user))return;
            if(await encaminharCuidador(supabase,data.user))return;
            const perfil = await garantirPerfil(supabase, data.user);
            salvarNomeLocal(perfil.nome_completo);

            mostrarMensagem("Login realizado com sucesso!", "sucesso");
            window.location.replace("dashboard.html");
        } catch (error) {
            console.error("Erro no login:", error);

            let mensagem = "Não foi possível entrar. Verifique seus dados.";

            if (error.message?.includes("Invalid login credentials")) {
                mensagem = "E-mail ou senha incorretos.";
            } else if (error.message?.includes("Email not confirmed")) {
                mensagem = "Confirme seu e-mail antes de entrar.";
            } else if (error.message) {
                mensagem = error.message;
            }

            mostrarMensagem(mensagem, "erro");
        }
    }

    // -------------------------------------------------
    // CADASTRO
    // -------------------------------------------------

    async function lidarComCadastro(event) {
        event.preventDefault();

        const supabase = getSupabase();
        if (!supabase) {
            mostrarMensagem("Erro de conexão com o sistema.", "erro");
            return;
        }

        const nome = obterValor("nome");
        const email = obterValor("email");
        const senha = document.getElementById("senha")?.value || "";
        const confirmarSenha = document.getElementById("confirmar-senha")?.value || "";
        const dataNascimento = obterValor("data-nascimento") || null;
        const telefone = obterValor("telefone") || null;
        const cidade = obterValor("cidade") || null;
        const uf = obterValor("uf").toUpperCase() || null;
        const cartaoSus = limparCartaoSus(obterValor("cartao-sus"));
        const possuiDiabetes = normalizarOpcao(obterRadio("possui_diabetes", "sim"));
        const historicoUlcera = normalizarOpcao(obterRadio("historico_ulcera", "nao"));
        const dataCicatrizacao = obterValor("data-cicatrizacao") || null;
        const historicoAmputacao = normalizarOpcao(obterRadio("amputacao", "nao"));
        const localAmputacao = obterValor("local-amputacao") || null;
        const aceite = document.getElementById("aceite")?.checked || false;

        if (!nome) {
            mostrarMensagem("Preencha seu nome completo.", "erro");
            return;
        }

        if (!email) {
            mostrarMensagem("Preencha seu e-mail.", "erro");
            return;
        }

        if (!senha || senha.length < 6) {
            mostrarMensagem("A senha deve ter no mínimo 6 caracteres.", "erro");
            return;
        }

        if (senha !== confirmarSenha) {
            mostrarMensagem("As senhas não coincidem.", "erro");
            return;
        }

        if (uf && !/^[A-Z]{2}$/.test(uf)) {
            mostrarMensagem("Informe uma UF válida com duas letras.", "erro");
            return;
        }

        if (!aceite) {
            mostrarMensagem("Você precisa aceitar o termo para continuar.", "erro");
            return;
        }

        const dadosPerfil = {
            nome_completo: nome,
            data_nascimento: dataNascimento,
            telefone,
            cidade,
            uf,
            cartao_sus: cartaoSus,
            situacao_clinica: "remissao",
            possui_diabetes: possuiDiabetes,
            historico_ulcera: historicoUlcera,
            data_cicatrizacao: dataCicatrizacao,
            historico_amputacao: historicoAmputacao,
            local_amputacao: localAmputacao
        };

        try {
            mostrarMensagem("Criando sua conta...", "sucesso");

            const { data: authData, error: authError } = await supabase.auth.signUp({
                email,
                password: senha,
                options: {
                    data: dadosPerfil
                }
            });

            if (authError) throw authError;

            const user = authData.user;
            if (!user) {
                throw new Error("Não foi possível criar sua conta.");
            }

            if (!authData.session) {
                mostrarMensagem(
                    "Conta criada! Verifique seu e-mail para confirmar o cadastro. Depois, faça login para concluir a criação do perfil.",
                    "sucesso"
                );
                return;
            }

            const tabelaPerfis = getTabelaPerfis();
            const perfilCompleto = montarPerfil(user, dadosPerfil);

            const { data: perfil, error: perfilError } = await supabase
                .from(tabelaPerfis)
                .upsert(perfilCompleto, { onConflict: "id" })
                .select()
                .single();

            if (perfilError) {
                console.error("Erro ao salvar perfil:", {
                    code: perfilError.code,
                    message: perfilError.message,
                    details: perfilError.details,
                    hint: perfilError.hint
                });
                throw new Error(
                    `A conta foi criada, mas não foi possível salvar o perfil (${perfilError.message || "erro de banco"}). Faça login novamente para recuperar os dados.`
                );
            }

            salvarNomeLocal(perfil.nome_completo);
            mostrarMensagem("Cadastro realizado com sucesso!", "sucesso");
            window.location.replace("dashboard.html");
        } catch (error) {
            console.error("Erro no cadastro:", error);

            let mensagem = "Não foi possível concluir o cadastro.";

            if (error.message?.includes("User already registered")) {
                mensagem = "Este e-mail já está cadastrado. Faça login.";
            } else if (error.message?.includes("Password should be")) {
                mensagem = "A senha não atende aos requisitos de segurança.";
            } else if (error.message) {
                mensagem = error.message;
            }

            mostrarMensagem(mensagem, "erro");
        }
    }

    // -------------------------------------------------
    // SAIR DA CONTA (AUXILIAR)
    // -------------------------------------------------

    async function sair(redirecionarPara = "login.html") {
        const supabase = getSupabase();
        if (!supabase) return;

        try {
            await supabase.auth.signOut();
            localStorage.removeItem("usuario_nome");
            if (redirecionarPara) {
                window.location.replace(redirecionarPara);
            }
        } catch (error) {
            console.error("Erro ao sair:", error);
        }
    }

    window.PASSO_SEGURO = {
        ...(window.PASSO_SEGURO || {}),
        auth: {
            sair
        }
    };
})();
