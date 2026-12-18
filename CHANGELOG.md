# Histórico de alterações

## 2026-12-18 — Vínculos e notificações profissionais (revisão 79)
- Mostra avisos separados apenas a pacientes sem vínculo profissional ativo ou sem cuidador ativo; preserva autorizações e gerenciamento existentes.
- Destaca solicitações recebidas no painel profissional e adiciona Web Push opcional, com aviso genérico, revalidação e fila privada.
- Utiliza o serviço de notificações existente, com disparo após o cadastro da solicitação e rotina agendada de contingência.

## 2026-12-18 — Tutorial somente antes do login (revisão 78)
- Mantém o vídeo da Sandrinha exclusivamente na página pública; remove o player e seus recursos exclusivos do painel do paciente.
- Preserva os demais tutoriais, a jornada educativa, áudios narrados, dados e funcionalidades existentes.

## 2026-12-18 — Tutorial em vídeo da Sandrinha (revisão 77)
- Acrescenta o vídeo educativo fornecido pelo projeto à página pública e à página inicial do painel do paciente, sem remover tutoriais, galeria ou funcionalidades existentes.
- Player MP4 responsivo, capa do próprio vídeo, controles nativos, sem reprodução automática e carregamento sob demanda. Pausa ao sair da área inicial do paciente.
- Hospedagem no próprio repositório; nenhuma mudança de banco de dados, permissões ou registros clínicos.

## 2026-12-18 — Página inicial simplificada e Sandrinha na inspeção (revisão 76)
- Oculta o aviso de vínculo na página inicial quando todos os vínculos ativos estão autorizados e não há solicitações pendentes; gerenciamento e revogação permanecem na equipe de saúde.
- Ilustração da Sandrinha junto à inspeção narrada, responsiva e sem alterar arquivos de áudio ou o formulário.
- Nenhuma alteração de tabelas, registros ou permissões.

## 2026-12-18 — Narração gravada da Sandrinha (revisão 75)
- Substituição das 79 gravações da jornada educativa e integração de quatro etapas da inspeção e seis orientações do material educativo.
- Reprodução automática conforme preferência do dispositivo; revisão dos arquivos para evitar cache antigo. Síntese do dispositivo somente como alternativa caso a gravação não possa tocar. Nenhuma alteração de dados, tabelas ou permissões.

## 2026-12-17 — Visibilidade e compartilhamento na página inicial (revisão 74)
- Card em destaque para descoberta por profissionais aprovados, solicitações de vínculo e autorizações pendentes. Permite autorizar histórico e fotos diretamente para cada profissional vinculado, mediante confirmação individual.
- Esclarece que nome e cidade no catálogo não tornam histórico ou fotografias públicos. Nenhuma publicação ou autorização automática; revogação preservada.
- Controle de visibilidade aberto na equipe de saúde. Nenhuma alteração de políticas, tabelas ou cadastros.

## 2026-12-17 — Tutorial do cuidador e apresentação (revisão 73)
- Sandrinha ampliada na página pública, com layout responsivo que mantém imagem e texto separados.
- Tutorial de convite, primeiro acesso, aceitação e gerenciamento do cuidador, com duas prévias ilustrativas adicionais e acesso à área do cuidador.
- Nenhuma alteração nos cadastros, vínculos, voz ou registros existentes.

## 2026-12-17 — Apresentação e primeiros passos (revisão 72)
- Página pública com ações de acesso, cadastro e instalação, galeria horizontal de sete prévias ilustrativas baseadas nas telas e elementos existentes do aplicativo, sem dados de pacientes.
- Tutorial de cadastro, inspeção, fotografia opcional, revisão, histórico e orientações, acessível sem entrar na conta.
- Sem alteração da voz da Sandrinha, autenticação, dados clínicos ou funções dos painéis.

## 2026-12-17 — Sandrinha concisa (revisão 71)
- Rascunho breve com a data do último atendimento, contagem das inspeções compartilhadas e proposta documental de acompanhamento, sem transcrever a anatomia ou descrições de regiões repetidamente.
- Mantém os detalhes consultáveis separadamente e as observações digitadas integralmente. Indica divergência da classificação atual em relação à anterior para conferência, sem mudar ou excluir histórico.

## 2026-12-17 — Continuidade no acompanhamento e avisos (revisão 70)
- Última classificação anatômica profissional recuperada automaticamente, com indicação de origem e conferência; observações e retorno anteriores não são copiados.
- Sandrinha incorpora inspeções autorizadas do paciente selecionado e sugere pontos documentais de acompanhamento para validação profissional. Não analisa imagens nem indica tratamento.
- Aviso persistente de versão atualizada, verificação mais frequente enquanto aberto, botão de teste de notificação e mensagens explícitas sobre permissões e limite de avisos locais. Não há push remoto de versões com app fechado.
- Sem alterações de banco, vínculos ou registros existentes.

## 2026-12-17 — Sandrinha profissional (revisão 69)
- Resumo dos atendimentos autorizados, com contagem, data mais recente e até três registros anteriores.
- Conferência de campos anatômicos em branco, sem alertas de risco ou classificação automática.
- Rascunho narrativo ou modelo SOAP editável, distinguindo relato e campos a conferir de achados profissionais. Regeração evita repetir rascunhos inseridos; controle de comprimento sem cortar texto.
- Sem análise clínica de imagens, alteração de registros, modelos externos ou serviços pagos.

## 2026-12-17 — Inspeção e ajustes de acompanhamento (revisão 68)
- Planta e dorso agrupados em pares com hálux voltados para o centro, preservando rótulos e lateralidade de cada seleção, inclusive na fotografia.
- Seleção por toque das regiões e nomes no mapa transversal, sem alternância involuntária para a vista longitudinal.
- Remoção dos botões de revisão ortográfica manual: correção local de termos inequívocos ao concluir a palavra, com desfazer discreto. Sandrinha e registros existentes preservados.

## 2026-12-17 — Atualização do aplicativo (revisão 67)
- Verificação de versão e avisos optativos também no painel profissional, com versão visível no perfil e botão de atualização após salvar registros.
- Consulta de versão com identificador de requisição exclusivo e verificação ao voltar ao aplicativo; navegações consultam a rede sem reutilizar o HTML do cache HTTP local.
- A notificação de atualização abre ou focaliza o painel de origem. Não há recarregamento automático, nem aviso em segundo plano garantido sem serviço de push de versão.
- Nenhum dado de saúde, credencial ou página autenticada armazenado pelo service worker. Nenhuma alteração de banco de dados.

## 2026-12-17 — Painel profissional e Sandrinha (revisão 66)
- Referência anatômica realista lateral para níveis transversais e dorsal para marcações longitudinais (pododáctilos e raios), com lateralidade e inserção explícita da localização no detalhamento. As linhas são aproximadas e não determinam a classificação clínica.
- Painel profissional compacto e responsivo, priorizando vínculos autorizados, busca e ações de acompanhamento.
- Correção ortográfica local ao completar palavras inequívocas, com opção de desfazer e revisão manual complementar.
- Sandrinha profissional compõe um rascunho editável a partir do relato, histórico e campos digitados, sem análise de fotos, diagnóstico, inferência clínica ou envio de dados a terceiros. O profissional valida e registra.
- Nenhuma alteração de políticas, tabelas ou registros existentes.

## 2026-12-17 — Inspeção anatômica e acompanhamento (revisão 65)
- Vistas realistas originais de planta e dorso dos pés, com espelhamento por lateralidade, limites tracejados e cores distintas por região selecionada, mantendo a lista acessível e a seleção de fotografias.
- Relato de amputação salvo no perfil pré-carrega os campos de revisão do profissional autorizado, mantendo o nível técnico inicialmente indefinido e sem registrar classificação automática.
- Relatório de acompanhamento clínico para impressão com relato e avaliações salvas, revalidando a autorização do vínculo antes de imprimir.
- Nenhuma alteração de tabelas, políticas ou registros existentes.

## 2026-12-17 — Acompanhamento profissional (revisão 64)
- Referência anatômica do pé com destaque conforme nível de amputação; classificação profissional ampliada com Boyd e Pirogoff, sem exposição dos termos ao paciente.
- Revisão ortográfica local com confirmação explícita das sugestões nos registros e orientações.
- Edição da própria área de atuação por profissional aprovado, sincronizada ao catálogo; não altera validação, registro ou permissões.
- Migração e testes sintéticos; nenhum registro existente alterado.

## 2026-12-16 — Catálogo e instalação do cuidador (revisão 63)
- Atalho de visibilidade do paciente na página inicial, exibido quando seu perfil está oculto. Navegação e preferências sincronizadas com a área de equipe.
- Instalação do PWA na área autenticada do cuidador, mantendo o mesmo manifesto e a retomada de sessão.
- Sem publicação automática dos pacientes, alteração de autorizações clínicas, migração do banco ou novos serviços pagos.

## 2026-12-16 — Mapa visual restaurado e inspeção simplificada (revisão 62)
- Mapa interativo dos dois pés: seleção independente de múltiplas regiões, com indicação visual e alternativa textual recolhida.
- Inclusão de outra região pelo mapa durante a fotografia, sem perder as imagens já selecionadas.
- Remoção do seletor de pé redundante, botão separado de inclusão, repetição de áudio na inspeção e navegação desabilitada na primeira etapa.
- Campo de região das alterações aparece apenas quando necessário; permissões e armazenamento permanecem inalterados.

## 2026-12-16 — Câmera e fotografias de várias regiões (revisão 61)
- Botões distintos para tirar foto pela câmera traseira e escolher uma fotografia da galeria.
- Prévia, substituição e remoção antes de registrar; preparação local de imagens grandes/HEIC quando suportada, mantendo a restrição de 5 MB.
- Seleção acessível de várias regiões por pé e inclusão de outra região durante a etapa de fotografia.
- Uma foto por região, prévias e remoção individuais; o resumo indica as regiões fotografadas e o envio mantém o vínculo individual.

## 2026-12-16 — Equipe de cuidadores e atendimento clínico (revisão 60)
- Separa primeiro acesso e login na área do cuidador; corrige a dimensão do checkbox de termos, inclui mostrar senha e retorno de confirmação de e-mail.
- Até três cuidadores ou convites vigentes por paciente, aceite e revogação individuais e validação no banco contra duplicidades.
- Relato de amputação em destaque, classificação técnica mais detalhada e reutilização manual da classificação anterior; relato afirmativo registrado no novo cadastro sem duplicação.
- Web Push existente alcança os cuidadores vinculados com avisos ativados; envio automático via WhatsApp não habilitado.

## 2026-12-16 — Catálogos automáticos, convites e privacidade (revisão 59)
- Profissionais aprovados aparecem automaticamente para pacientes autenticados; suspensão/rejeição retira a visibilidade.
- Pesquisa de pacientes por profissionais aprovados com divulgação mínima e escolha do paciente, sem alteração de opt-ins existentes ou permissões clínicas.
- Compartilhamento de convite de cuidador por WhatsApp, aplicativo de e-mail ou cópia de link; correção e renovação de convite pendente.
- Termos de uso e aviso de privacidade acessíveis nos novos cadastros; registro privado de versão e data do aceite informado. Revisão institucional ainda necessária.

## 2026-12-16 — Identidade visual e carregamento profissional (revisão 58)
- Tela de verificação apresenta somente indicador de carregamento e texto; ações de entrada/saída aparecem apenas após resultado da autorização.
- Menu verde institucional, cabeçalho com maior destaque, indicadores com três acentos cromáticos, cartões legíveis e botões secundários contrastantes.
- Layout responsivo, redução de movimento e impressão monocromática preservados. Nenhuma alteração nas permissões ou dados.

## 2026-12-16 — Continuidade da sessão no celular (revisão 57)
- Confirmação de saída nas áreas de paciente, profissional, cuidador e administração.
- Saída explícita apenas da sessão local, sem encerrar outros dispositivos.
- Retomada de sessão válida no lançamento instalado e botão Continuar minha conta na página pública e login; sem login por preenchimento automático.
- Histórico de navegação interna para os painéis paciente e profissional, incluindo abertura direta de seção.
- Falha de conexão não aciona logout; sessão efetivamente ausente, revogada ou alterada continua exigindo verificação segura.

## 2026-12-16 — Cuidador e painel profissional simplificado (revisão 56)
- Marca profissional padronizada com ícone oficial, cinco áreas de navegação e gestão de vínculos recolhida.
- Busca pública de atendimento com SAMU, UPA e UBS nesta ordem; cartão e link interno removidos.
- Convite de cuidador pelo paciente, aceitação com e-mail verificado, revogação e acompanhamento apenas do estado diário.
- Web Push com horários configuráveis, Cron a cada dez minutos, verificação do registro do dia e revalidação do vínculo antes dos envios. Som padrão do celular; entrega real a validar.
- Orientação de seleção das regiões anatômicas presentes na inspeção; não há ocultação automática por amputação.

## 2026-12-16 — Histórico de amputação e acompanhamento clínico (revisão 55)
- Relato editável no perfil do paciente, com confirmação de dados antigos e compartilhamento restrito.
- Avaliações de atendimento separadas e datadas, com lateralidade, nível, detalhes, observações e retorno opcional.
- Controle de acesso por profissional validado, vínculo ativo e histórico compartilhado; sem nova autorização.
- Migração e teste sintético de acesso; nenhum cálculo automático de risco.

## 2026-12-16 — Localizador, lembretes e preparação institucional (revisão 54)
- Adicionada página pública Encontrar atendimento, acessível sem login e a partir do painel do paciente, com pesquisa externa de UBS/UPA, busca manual por região, CNES e telefone SAMU 192. Sem coleta de GPS no app.
- Lembrete diário da Sandrinha com horário configurável: aviso durante o uso e evento ICS recorrente para a agenda, cuja importação/alerta depende do celular.
- Verificação pública de revisão, atualização manual e notificações opcionais durante o uso; não há envio remoto com o aplicativo fechado.
- Atualizada a seção Sobre e a documentação de manutenção, prontidão para SUS, memorial técnico e registro do programa de computador.
- Preservada a exclusão de fotos da revisão 53.

## 2026-12-16 — Fotografias no acompanhamento (revisão 53)
- Galeria privada no perfil do paciente com exclusão confirmada do arquivo e metadado, mantendo a inspeção.
- Visualização por inspeção no painel profissional, com acesso autenticado para profissional validado, vínculo ativo e histórico autorizado.
- Sem uma segunda autorização para novos envios; fotografias antigas continuam privadas até atualização do compartilhamento existente, pois o texto anterior excluía imagens.
- Revalidação de acesso e limpeza de imagens ao trocar de paciente; impressão do paciente não reutiliza fotos excluídas.
- Migrações e teste SQL com dados fictícios revertidos em docs/sql; testes automatizados de exclusão e acesso.

## 2026-12-16 — Identidade visual do aplicativo (revisão 52)
- Renovado o ícone do PASSO SEGURO: pé, escudo e sinal de confirmação com alto contraste.
- Novos arquivos PNG em 180, 192 e 512 px, incluindo uma versão maskable, com referências atualizadas no manifesto e nas páginas de instalação.
- Mantidos os ícones anteriores para compatibilidade; nenhuma mudança no acesso ou no armazenamento de dados.

## Acesso administrativo discreto
- Reduzido o destaque visual do acesso à administração na página inicial e no login, mantendo o destino, a área de toque e as permissões existentes.

## Instalação mobile — PWA (revisão 51)
- Manifesto, ícones próprios, modo standalone e configuração para Android e iOS.
- Botão de instalação e instruções adaptadas ao navegador; oculto em modo aplicativo.
- Service worker restrito a uma página genérica de ausência de conexão, sem cache de conteúdo clínico.
- Nenhuma alteração nas regras de autenticação, nos áudios ou nas funcionalidades existentes.

## 2026-12-16 — Revisão 50: ritmo natural e imagens móveis da Sandrinha
- Restabelecida a reprodução dos MP3 Helena à velocidade original (1×), preservando a cadência da gravação e evitando o processamento temporal que podia produzir som artificial.
- Voz alternativa do dispositivo em 0,95×; mesma configuração para os áudios complementares quando integrados.
- Ampliadas as imagens da jornada educativa no celular: limite responsivo de 175–210 px, em vez de 132 px, mantendo proporções, controles compactos e redução de movimento.
- Os 79 MP3 existentes permanecem inalterados.

## 2026-12-16 — Revisão 49: ritmo da voz da Sandrinha
- Reprodução dos MP3 a 0,88× da velocidade original, com preservação de timbre nos navegadores que suportam esse recurso.
- Ritmo aplicado à jornada e aos players da inspeção e do material educativo; voz alternativa do dispositivo ajustada para 0,88.
- Os 79 MP3 existentes permanecem intactos. As gravações complementares usarão o mesmo ritmo no aplicativo, sem necessidade de novos controles.

## 2026-12-16 — Revisão 48: narração integrada e inspeção guiada
- Removida a repetição do aviso de voz indisponível no texto da inspeção e adotado um aviso separado.
- Inspeção guiada sincronizada com as quatro etapas reais do formulário e player compacto com leitura automática configurável.
- Material educativo completo reorganizado em cartões expansíveis, com narração ao abrir uma orientação quando ativada.
- Preferência de narração compartilhada entre jornada, inspeção e material completo; interrupção de reprodução concorrente e ao navegar.
- Mantidas as 79 gravações Helena da jornada; catálogo de dez falas complementares preparado para síntese local e futura integração. Voz do dispositivo como alternativa enquanto os MP3 complementares não estão disponíveis.

## 2026-12-16 — Narração unificada da Sandrinha
- Substituição das 49 gravações anteriores e inclusão das 30 falas restantes pelo pacote Helena fornecido pelo desenvolvedor; 79 MP3 para 79 falas distintas.
- Manifesto e mapa de reprodução sincronizados para todos os seis módulos, perguntas, respostas e encerramentos.
- Versão de cache atualizada para evitar a leitura dos áudios anteriores. A voz do dispositivo permanece como alternativa em caso de falha de reprodução.
- Controles compactos, leitura automática e preferências de acessibilidade preservados.

## 2026-12-16 — Player compacto da Sandrinha
- Controles de reprodução unificados: ouvir, pausar e retomar em um botão, além de repetir e uma chave de narração automática com preferência local.
- Cartões educativos adaptados a telas pequenas, com ações principais em destaque, texto legível, alto contraste e modo de texto ampliado.
- Seleção de alternativas sem recriar o cartão ou interromper a narração; foco acompanhado nas trocas de etapa.
- Mantidas as gravações existentes, a voz alternativa do dispositivo e a leitura automática conforme a preferência escolhida.

## 2026-12-16 — Narração gravada da Sandrinha
- Inclusão de 49 gravações MP3 do conteúdo educativo, com índice em `assets/audio/sandrinha/manifesto.json`.
- Reprodução automática das gravações disponíveis; voz do dispositivo como alternativa para as 30 falas restantes ou em caso de falha de reprodução.
- Pausa, retomada e interrupção ao navegar entre páginas, sem chamadas de síntese remota durante o uso do aplicativo.
- Ao adicionar novas gravações, manter o manifesto JSON e o mapa `recordings` em `js/sandrinha.js` sincronizados para preservar a reprodução iniciada por toque.

## 2026-12-15 — Revisão 40 (documentação e suporte)
- Documentação de manutenção, planejamento e preparação para registro.
- Página Sobre e contato técnico.

## Revisões 37–39
- Jornada educativa com seis módulos, doze perguntas, poses individuais, narração e progresso local.
- Variação de poses e reorganização das boas-vindas.

## Revisões 35–36
- Relatório institucional A4, identificação profissional, horários e seleção de inspeções.

## Revisões 26–34
- Catálogos consentidos, vínculos bidirecionais, compartilhamento autorizado, consulta profissional e orientações.
- Ajustes de interface, filtros e autorização.

## Base anterior
- Cadastro, autenticação, perfil, inspeção, histórico, fotografias e orientações.

Histórico resumido retrospectivo; não é uma auditoria exaustiva dos commits. Revisões de interface não equivalem a versões clínicas validadas.
