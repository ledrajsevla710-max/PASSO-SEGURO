// =====================================================
// PASSO SEGURO
// Arquivo: js/inspecao.js
// Registro de Inspeções, Múltiplas Regiões e Fotografias
// =====================================================

(function () {
    "use strict";

    // -------------------------------------------------
    // CONSTANTES EXATAS DAS CONSTRAINTS DO BANCO
    // -------------------------------------------------

    const SET_LOCAIS = new Set([
        "planta_direita",
        "planta_esquerda",
        "calcanhar_direito",
        "calcanhar_esquerdo",
        "dedos_direito",
        "dedos_esquerdo",
        "dorso_direito",
        "dorso_esquerdo",
        "entre_dedos_direito",
        "entre_dedos_esquerdo",
        "outro"
    ]);

    const MAPA_REGIAO_BASE = {
        planta: "planta",
        plantar: "planta",
        planta_do_pe: "planta",
        "planta do pé": "planta",
        "planta do pe": "planta",
        calcanhar: "calcanhar",
        dedos: "dedos",
        dorso: "dorso",
        dorsal: "dorso",
        entre_dedos: "entre_dedos",
        "entre os dedos": "entre_dedos",
        outro: "outro",
        outra: "outro"
    };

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
        "vermelhidão ou manchas": "vermelhidao",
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

    // -------------------------------------------------
    // INICIALIZAÇÃO
    // -------------------------------------------------

    document.addEventListener("DOMContentLoaded", () => {
        const formInspecao = document.getElementById("form-inspecao");
        if (formInspecao) {
            formInspecao.addEventListener("submit", registrarInspecao);
            const input=document.getElementById("foto-inspecao"), preview=document.getElementById("ps-foto-previa"), status=document.getElementById("ps-foto-status");let url;
            function clear(){if(url)URL.revokeObjectURL(url);url=null;preview?.removeAttribute("src");if(preview)preview.hidden=true;if(status)status.textContent="";}
            input?.addEventListener("change",()=>{clear();const f=input.files[0];if(!f)return;if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>5*1024*1024||!f.size){input.value="";status.textContent="Escolha uma imagem JPEG, PNG ou WebP de até 5 MB.";return;}url=URL.createObjectURL(f);preview.src=url;preview.hidden=false;status.textContent="Fotografia selecionada. Será enviada ao registrar a inspeção.";});
            document.getElementById("ps-foto-remover")?.addEventListener("click",()=>{input.value="";clear();});
            const fotoLocal=document.getElementById("ps-foto-local"),altLocal=document.getElementById("ps-alt-local");
            function atualizarLocais(){const locais=expandirPeERegioes(obterPeObservado(),obterRegioesSelecionadas()).filter(l=>l!=="outro");for(const select of [fotoLocal,altLocal]){if(!select)continue;const anterior=select.value;select.replaceChildren(new Option("Selecione a região",""));for(const local of locais)select.add(new Option(window.PassoSeguroFotos?.traduzirLocal(local)||local,local));select.value=locais.includes(anterior)?anterior:locais.length===1?locais[0]:"";}}
            formInspecao.addEventListener("change",atualizarLocais);formInspecao.addEventListener("click",()=>queueMicrotask(atualizarLocais));formInspecao.addEventListener("reset",()=>{clear();queueMicrotask(atualizarLocais);});atualizarLocais();
        }
    });

    function getSupabase() {
        return window.supabaseClient || window.PASSO_SEGURO?.supabaseClient || null;
    }

    function getTabela(chave, padrao) {
        return window.PASSO_SEGURO?.TABELAS?.[chave] || padrao;
    }

    // -------------------------------------------------
    // COLETA DE CAMPOS DO FORMULÁRIO (SIMPLES OU MÚLTIPLO)
    // -------------------------------------------------

    function obterPeObservado() {
        const radioPe = document.querySelector('input[name="pe_observado"]:checked, input[name="pe-observado"]:checked');
        if (radioPe?.value) return radioPe.value.trim().toLowerCase();

        const selectPe = document.getElementById("pe-observado") || document.getElementById("pe_observado");
        if (selectPe?.value) return selectPe.value.trim().toLowerCase();

        return "";
    }

    function obterRegioesSelecionadas() {
        // 1. Checkboxes marcados (ex.: name="regiao_pe", name="regiao-pe", name="local_pe", name="local-pe")
        const checkboxes = document.querySelectorAll(
            'input[name="regiao_pe"]:checked, input[name="regiao-pe"]:checked, input[name="local_pe"]:checked, input[name="local-pe"]:checked'
        );
        if (checkboxes.length > 0) {
            return Array.from(checkboxes)
                .map((cb) => cb.value)
                .filter(Boolean);
        }

        // 2. Select único ou múltiplo (#regiao-pe ou #regiao_pe ou #local-pe)
        const selectRegiao =
            document.getElementById("regiao-pe") ||
            document.getElementById("regiao_pe") ||
            document.getElementById("local-pe") ||
            document.getElementById("local_pe");

        if (selectRegiao) {
            if (selectRegiao.multiple) {
                const selecionadas = Array.from(selectRegiao.selectedOptions)
                    .map((opt) => opt.value)
                    .filter(Boolean);
                if (selecionadas.length > 0) return selecionadas;
            } else if (selectRegiao.value) {
                return [selectRegiao.value];
            }
        }

        return ["outro"];
    }

    function obterArquivosFoto() {
        const inputFoto =
            document.getElementById("foto-inspecao") ||
            document.getElementById("fotos-inspecao") ||
            document.querySelector('#form-inspecao input[type="file"]');

        if (!inputFoto || !inputFoto.files || inputFoto.files.length === 0) {
            return [];
        }

        return Array.from(inputFoto.files);
    }

    // -------------------------------------------------
    // NORMALIZAÇÃO SEGURA (CONSTRAINTS SQL)
    // -------------------------------------------------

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

        return correcoes[bruto] || "outro";
    }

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

    function expandirPeERegioes(pe, regioesBase) {
        const listaRegioes = Array.isArray(regioesBase) && regioesBase.length > 0
            ? regioesBase
            : ["outro"];

        const peNorm = String(pe || "").trim().toLowerCase();

        const lados =
            peNorm === "ambos" || peNorm === "both"
                ? ["direito", "esquerdo"]
                : peNorm === "esquerdo" || peNorm === "esquerda" || peNorm === "left"
                    ? ["esquerdo"]
                    : ["direito"];

        const resultado = [];

        for (const regiaoItem of listaRegioes) {
            const chaveLimpa = String(regiaoItem || "").trim().toLowerCase();
            const semAcento = chaveLimpa
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/\s+/g, " ");

            // Se o valor já vier completo (ex.: "planta_direita" ou "dorso_esquerdo"), preserva
            const direto = normalizarLocalPe(chaveLimpa);
            if (direto !== "outro" && SET_LOCAIS.has(direto)) {
                resultado.push(direto);
                continue;
            }

            const base =
                MAPA_REGIAO_BASE[chaveLimpa] ||
                MAPA_REGIAO_BASE[semAcento] ||
                semAcento.replace(/\s+/g, "_");

            if (!base || base === "outro") {
                resultado.push("outro");
                continue;
            }

            for (const lado of lados) {
                const candidato =
                    base === "planta"
                        ? (lado === "direito" ? "planta_direita" : "planta_esquerda")
                        : `${base}_${lado}`;

                resultado.push(normalizarLocalPe(candidato));
            }
        }

        const unicos = [...new Set(resultado)];
        return unicos.length > 0 ? unicos : ["outro"];
    }

    // -------------------------------------------------
    // REGISTRAR INSPEÇÃO + ALTERAÇÕES + FOTOS
    // -------------------------------------------------

    async function registrarInspecao(event) {
        event.preventDefault();

        const form = event.currentTarget || document.getElementById("form-inspecao");
        const botaoSubmit = form?.querySelector('button[type="submit"]');

        const supabase = getSupabase();
        if (!supabase) {
            mostrarMensagemInspecao("Erro de conexão com o sistema.", "erro");
            return;
        }

        if (botaoSubmit) botaoSubmit.disabled = true;

        try {
            const { data: sessaoData, error: sessaoError } = await supabase.auth.getSession();
            if (sessaoError) throw sessaoError;

            const session = sessaoData?.session;
            if (!session?.user) {
                mostrarMensagemInspecao("Sessão expirada. Faça login novamente.", "erro");
                window.location.replace("login.html");
                return;
            }

            const pacienteId = session.user.id;
            await garantirPerfilExiste(supabase, pacienteId, session.user);

            const peObservado = obterPeObservado();
            if (!["direito","esquerdo","ambos"].includes(peObservado)) throw new Error("Selecione o pé observado.");
            const regioesSelecionadas = obterRegioesSelecionadas();
            const locaisExpandidos = expandirPeERegioes(peObservado, regioesSelecionadas);

            const observacaoOriginal =
                document.getElementById("observacoes-inspecao")?.value.trim() ||
                document.getElementById("observacoes")?.value.trim() ||
                null;

            const checkboxesAlteracao = document.querySelectorAll(
                'input[name="alteracao"]:checked, input[name="alteracoes"]:checked'
            );
            const alteracoesSelecionadas = Array.from(checkboxesAlteracao)
                .map((cb) => cb.value)
                .filter(Boolean);

            const fotosSelecionadas = obterArquivosFoto();
            const localFotoEscolhido=document.getElementById("ps-foto-local")?.value || (locaisExpandidos.length===1?locaisExpandidos[0]:"");
            if(fotosSelecionadas.length && (!locaisExpandidos.includes(localFotoEscolhido)||localFotoEscolhido==="outro")) throw new Error("Volte à etapa Fotografia e indique a região fotografada.");
            if(fotosSelecionadas.length && !window.PassoSeguroFotos?.enviar) throw new Error("Envio de fotografias indisponível. Tente novamente ou remova a foto.");
            const identificouAlteracao = alteracoesSelecionadas.length > 0;
            const localAlteracao=document.getElementById("ps-alt-local")?.value || (locaisExpandidos.length===1?locaisExpandidos[0]:"");
            if(identificouAlteracao && !locaisExpandidos.includes(localAlteracao)) throw new Error("Volte à etapa Fotografia e indique a região das alterações selecionadas. Se forem diferentes, registre separadamente.");
            const cobertura = document.getElementById("ps-cobertura")?.value;
            if (!["observada","parcial","nao_observada"].includes(cobertura)) throw new Error("Informe se conseguiu observar a região.");
            if (cobertura === "nao_observada" && identificouAlteracao) throw new Error("Selecione observação parcial se percebeu alguma alteração.");
            const observacoes = ["Cobertura declarada: "+({observada:"região observada",parcial:"observação parcial; avaliação incompleta",nao_observada:"região não observada; condição desconhecida"}[cobertura]), "Região selecionada: "+locaisExpandidos.join(", "), observacaoOriginal].filter(Boolean).join("\n");

            const peDireitoInspecionado =
                peObservado === "direito" ||
                peObservado === "ambos" ||
                locaisExpandidos.some((l) => l.includes("direit"));

            const peEsquerdoInspecionado =
                peObservado === "esquerdo" ||
                peObservado === "ambos" ||
                locaisExpandidos.some((l) => l.includes("esquerd"));

            mostrarMensagemInspecao("Registrando inspeção...", "sucesso");

            const tabelaInspecoes = getTabela("INSPECOES", "inspecoes");
            const tabelaAlteracoes = getTabela("ALTERACOES", "alteracoes");

            const { data: inspecaoData, error: inspecaoError } = await supabase
                .from(tabelaInspecoes)
                .insert([{
                    paciente_id: pacienteId,
                    pe_direito_inspecionado: cobertura === "observada" && peDireitoInspecionado,
                    pe_esquerdo_inspecionado: cobertura === "observada" && peEsquerdoInspecionado,
                    identificou_alteracao: identificouAlteracao,
                    observacoes: observacoes
                }])
                .select()
                .single();

            if (inspecaoError) throw inspecaoError;

            const inspecaoId = inspecaoData.id;

            // Inserir alterações (uma linha por tipo x local selecionado, sem duplicar)
            if (identificouAlteracao && inspecaoId) {
                const chavesUnicas = new Set();
                const listaAlteracoesParaInserir = [];

                for (const altLabel of alteracoesSelecionadas) {
                    const tipoAlteracao = normalizarTipoAlteracao(altLabel);

                    for (const localPe of [localAlteracao]) {
                        const localSeguro = normalizarLocalPe(localPe);
                        const chave = `${tipoAlteracao}::${localSeguro}`;

                        if (!chavesUnicas.has(chave)) {
                            chavesUnicas.add(chave);
                            listaAlteracoesParaInserir.push({
                                inspecao_id: inspecaoId,
                                tipo_alteracao: tipoAlteracao,
                                local_pe: localSeguro,
                                descricao: observacoes
                            });
                        }
                    }
                }

                if (listaAlteracoesParaInserir.length > 0) {
                    const { error: altError } = await supabase
                        .from(tabelaAlteracoes)
                        .insert(listaAlteracoesParaInserir);

                    if (altError) {
                        mostrarMensagemInspecao("A inspeção foi salva, mas os detalhes das alterações não foram registrados. Consulte o histórico antes de tentar novamente.", "erro");
                        return;
                    }
                }
            }

            // Enviar fotografias vinculadas à inspeção e região (se houver)
            const arquivosFoto = obterArquivosFoto();
            let avisoFoto = "";

            if (arquivosFoto.length > 0 && window.PassoSeguroFotos?.enviar) {
                const localFoto = localFotoEscolhido;

                for (const arquivo of arquivosFoto) {
                    try {
                        await window.PassoSeguroFotos.enviar(arquivo, inspecaoId, localFoto, { compartilharEquipe: true });
                    } catch (erroFoto) {
                        console.error("Erro ao enviar foto da inspeção:", erroFoto);
                        avisoFoto = " (inspeção salva, mas houve falha ao enviar uma fotografia: " + (erroFoto.message || "verifique o arquivo") + ")";
                    }
                }
            }

            mostrarMensagemInspecao(
                avisoFoto
                    ? "Inspeção registrada!" + avisoFoto
                    : "Inspeção registrada com sucesso!",
                avisoFoto ? "erro" : "sucesso"
            );

            if(!avisoFoto) form?.reset();

            if (typeof window.carregarHistorico === "function") {
                setTimeout(() => window.carregarHistorico(), 400);
            }
        } catch (error) {
            console.error("Falha no registro de inspeção.");
            mostrarMensagemInspecao(
                "Erro ao registrar: " + (error.message || "tente novamente"),
                "erro"
            );
        } finally {
            if (botaoSubmit) botaoSubmit.disabled = false;
        }
    }

    // -------------------------------------------------
    // GARANTIR PERFIL DO PACIENTE
    // -------------------------------------------------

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
            .upsert([{
                id: userId,
                nome_completo: nome,
                possui_diabetes: true
            }], { onConflict: "id" });

        if (insertError) {
            console.error("Erro ao criar perfil básico:", insertError);
            throw new Error("Não foi possível criar o perfil do paciente. Tente fazer o cadastro novamente.");
        }
    }

    // -------------------------------------------------
    // NOTIFICAÇÕES NA TELA
    // -------------------------------------------------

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

    // Expõe helpers globalmente caso outros módulos precisem
    window.PASSO_SEGURO = {
        ...(window.PASSO_SEGURO || {}),
        inspecao: {
            registrarInspecao,
            normalizarLocalPe,
            normalizarTipoAlteracao,
            expandirPeERegioes
        }
    };
})();
