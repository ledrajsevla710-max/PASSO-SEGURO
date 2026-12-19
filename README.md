# PASSO SEGURO

**Tecnologia digital de apoio ao autocuidado na fase de remissão de úlceras nos pés em pessoas com diabetes.**

[Acessar o aplicativo](https://ledrajsevla710-max.github.io/PASSO-SEGURO/)

## Versão atual — revisão 79 · 18/12/2026

- **Página inicial:** orientações de vínculo profissional e de cuidador independentes, destacadas apenas enquanto não houver vínculo ativo correspondente. Solicitações pendentes orientam o paciente a acompanhá-las; gerenciamento e compartilhamento permanecem nas áreas existentes.
- **Solicitação de vínculo:** painel profissional destaca solicitações recebidas; profissionais aprovados podem ativar notificações Web Push. O servidor envia aviso genérico sem dados pessoais, com revalidação, deduplicação por dispositivo e tentativas limitadas. A entrega depende das permissões, navegador e conexão.

## Revisão 78 · 18/12/2026 (histórico)

- **Tutorial em vídeo da Sandrinha:** disponível exclusivamente na página inicial pública, antes do login. O painel do paciente permanece sem o vídeo, preservando a jornada educativa, a inspeção narrada e as demais funcionalidades. [Assistir ao vídeo na apresentação](https://ledrajsevla710-max.github.io/PASSO-SEGURO/#video-sandrinha).

## Revisão 77 · 18/12/2026 (histórico)

- **Tutorial em vídeo da Sandrinha:** vídeo educativo original de 1 minuto e 9 segundos, disponível na página pública e na área inicial do paciente. Formato MP4 vertical, controles de reprodução, sem reprodução automática, ilustrado pela própria Sandrinha. Complementa os tutoriais escritos e as telas demonstrativas existentes, sem substituí-los. [Assistir ao vídeo](https://ledrajsevla710-max.github.io/PASSO-SEGURO/assets/videos/sandrinha-tutorial.mp4).
- **Acessibilidade:** layout adaptado a celulares, controles nativos, compatibilidade com texto ampliado e alto contraste no painel. A reprodução é pausada ao mudar de módulo, evitando interferência com a inspeção narrada.
- **Infraestrutura:** vídeo hospedado no próprio GitHub Pages, sem serviço pago, sem mudanças no banco de dados nem nos registros existentes.

## Revisão 76 · 18/12/2026

- **Página inicial:** aviso de vínculo e autorizações ocultado quando todos os vínculos ativos têm histórico e fotos autorizados, sem solicitações pendentes; gerenciamento permanece na área da equipe de saúde. Visibilidade do catálogo continua opcional.
- **Inspeção:** ilustração oficial da Sandrinha ao lado das instruções narradas, em layout responsivo sem sobreposição.

## Revisão 75 · 18/12/2026

- **Sandrinha:** 89 gravações MP3 fornecidas pelo projeto (79 da jornada, 4 da inspeção guiada, 6 do material educativo). Narração automática conforme preferência já existente, com voz do dispositivo apenas como alternativa em caso de indisponibilidade.

## Revisão 74 · 17/12/2026

- **Página inicial do paciente:** cartão Conecte-se à sua equipe de saúde, com visibilidade do catálogo, solicitações recebidas, situação de vínculos e compartilhamento individual do histórico e das fotos. Nome, cidade e UF podem ser pesquisados somente por profissionais aprovados quando o paciente permite; registros clínicos não são públicos. Não há autorização automática; o paciente pode gerenciar/revogar na equipe de saúde.
- **Apresentação e tutorial:** galeria ilustrativa, instalação, cadastro, inspeção, histórico, orientações e tutorial de cadastro/vínculo do cuidador; Sandrinha ampliada sem cobrir o texto.
- **Painel profissional:** classificação anatômica com referência visual, seleção por região, lateralidade, níveis transversais e longitudinais por pododáctilos/raios; reaproveitamento da última classificação para conferência, sem copiar observações. Impressão de acompanhamentos e histórico.
- **Sandrinha no acompanhamento:** assistente documental local baseada em regras, com rascunho conciso e pontos de acompanhamento para o profissional validar ou editar. Não é um modelo generativo externo, não analisa fotografias, não diagnostica e não prescreve. O texto só integra o atendimento quando o profissional o registra.
- **Ortografia:** correção local limitada ao concluir palavras inequívocas, com opção de desfazer; a revisão do profissional continua necessária. 
- **Atualizações:** verificação da revisão enquanto o app está aberto; banner de atualização quando detectada nova versão, aviso de sistema se permitido e suportado. Não há envio remoto de notificações de nova versão com o app fechado.
- Esta revisão não altera tabelas, políticas de acesso, registros existentes ou permissões. Os testes automatizados são complementares à validação em celulares e contas reais.

Documentação detalhada das revisões: [CHANGELOG.md](CHANGELOG.md). As seções abaixo preservam o histórico técnico de versões anteriores, não descrevem necessariamente a interface atual.

## Painel profissional — mapa anatômico, revisão ortográfica e edição da área (revisão 64)

- **Acompanhamento clínico (somente profissionais aprovados e vinculados):** o nível selecionado destaca a região correspondente em um desenho esquemático do pé. Níveis de pododáctilos, raio, transmetatarsiana, Lisfranc, Chopart, Syme, Boyd e Pirogoff, além dos níveis de membro inferior já existentes, ficam na classificação profissional. A lateralidade permanece explícita no formulário. O mapa é uma referência de regiões, não uma imagem de um paciente, diagnóstico ou orientação de procedimento; requer revisão clínica antes do uso institucional. Referências: [Guia de órteses e próteses do Ministério da Saúde](https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-pessoa-com-deficiencia/publicacoes/guia-para-prescricao-concessao-adaptacao-e-manutencao-de-orteses-proteses-e-meios-auxiliares-de-locomocao.pdf) e [procedimento de referência INTS](https://ints.org.br/wp-content/uploads/2024/07/PO.ENF_.028-02-AMPUTACAO.pdf).
- **Paciente:** mantém somente o relato em linguagem comum (situação, lado e localização livre), sem lista técnica nem mapa de classificação.
- **Revisar ortografia (fluxo histórico da revisão 64):** dicionário local limitado, sem transmissão de texto a IA ou serviço externo, disponível nos campos de detalhamento, observações de atendimento e orientações. O profissional confere as sugestões e escolhe aplicar ou manter o texto; nenhuma correção ou decisão clínica é automática. Não é um corretor de gramática completo.
- **Meu perfil:** profissional ativo pode corrigir a própria descrição de especialidade/área. O catálogo é sincronizado pelo gatilho existente; nome, documento profissional, status de validação e permissões não podem ser alterados por essa função. A descrição não equivale à validação de título de especialista.
- Migração restrita: `docs/sql/perfil-profissional-mapa-amputacao.sql`; testes: `node --test tests/amputacao.test.cjs tests/profissional-revisao64.test.cjs` e `docs/sql/teste-perfil-profissional-mapa-amputacao.sql`. Sem alterações de acesso clínico ou serviço pago adicional.

## Visibilidade simplificada e instalação do cuidador (revisão 63)
- Paciente cujo perfil está oculto pode permitir a localização por profissionais aprovados com um toque no cartão **Equipe de saúde**, na página inicial. Exibe somente o nome, cidade e UF na busca; prontuários e fotos continuam exigindo autorização de vínculo. A opção de ocultar permanece em Minha equipe de saúde. Nenhuma preferência existente foi alterada automaticamente.
- O cuidador pode instalar o mesmo PASSO SEGURO na tela inicial do Android/iOS diretamente pela sua área autenticada. O aplicativo instalado retoma a conta existente pelo fluxo de sessão; os lembretes e o status diário de inspeção continuam privados aos cuidadores vinculados. Não amplia acesso ao histórico clínico nem exige loja paga.

## Mapa e fotografia na inspeção (revisão 62)
- Na terceira etapa da inspeção, **Tirar foto** solicita a câmera traseira do celular pelo seletor nativo (`capture="environment"`); **Escolher da galeria** abre o seletor de imagens sem essa solicitação. A interface de câmera depende do aparelho/navegador, inclusive no PWA; não há acesso contínuo à câmera.
- Toque nas regiões dos desenhos dos pés (planta e dorso). A seleção dos dois pés é independente e a lista textual acessível permanece recolhida. Na fotografia, selecione a região e anexe a imagem ou abra **Adicionar outra região**, que apresenta o mesmo mapa sem duplicar os botões. Uma foto por região (até dez), com prévia e remoção individual. Uma nova foto da mesma região substitui apenas a anterior daquela região. Se uma região for desmarcada, a foto continua no rascunho até a reinclusão ou remoção.
- JPEG, PNG e WebP até 5 MB permanecem sem transformação. Se a imagem ultrapassar o limite ou vier em HEIC/HEIF decodificável, o navegador tenta adaptar para JPEG, preservando proporção, sem recorte ou filtros. O paciente é avisado e pode conferir a nitidez; não se modifica o original. Se não for possível, a inspeção continua disponível sem fotografia.
- Cada imagem permanece local até **Registrar inspeção**, quando segue o fluxo autenticado de armazenamento privado e vínculo com a inspeção. Nenhuma nova API, permissão de banco ou serviço pago foi adicionado. Teste em câmera real Android/iOS necessário.
 
## Avaliação clínica e equipe de cuidadores (revisão 60)
- O relato confirmado do paciente aparece em destaque no atendimento, separado da avaliação clínica. Novos cadastros com relato afirmativo e lado informado registram a informação uma vez; relatos antigos não confirmados continuam exigindo conferência pelo paciente.
- A avaliação profissional pode registrar nível anatômico específico, incluindo pododáctilos, amputação de raio, transmetatarsiana, desarticulações de Lisfranc e Chopart, Syme, transtibial, desarticulação de joelho, transfemoral, desarticulação de quadril, múltiplos níveis e níveis não especificados. A última classificação pode ser reutilizada após revisão manual, sem copiar observações ou criar novo registro automaticamente.
- Em Meus cuidadores, o paciente pode cadastrar até três cuidadores ou convites vigentes. Cada pessoa aceita com a sua própria conta e o seu e-mail convidado. A revogação de um vínculo não afeta os demais.
- A tela de cuidador separa “Já tenho conta” e “Primeiro acesso”; o aceite dos termos fica visível somente no cadastro. A senha é escolhida pelo cuidador e nunca é enviada ao paciente.
- Os avisos Web Push são direcionados individualmente aos cuidadores vinculados que ativaram notificações e deixam de ser elegíveis após a inspeção. O envio pelo WhatsApp permanece manual para convites. Avisos automáticos por WhatsApp exigem serviço oficial, autorização do destinatário e avaliação de custos; não foram habilitados.
- Migração: `docs/sql/amputacao-equipe-cuidadores.sql`; testes: `docs/sql/teste-amputacao-equipe-cuidadores.sql`.

## Catálogos, convite do cuidador e privacidade (revisão 59)

- **Profissionais:** aprovação administrativa publica automaticamente nome, especialidade, cidade e UF na pesquisa autenticada dos pacientes. Suspensão/rejeição retira a publicação. A solicitação de vínculo segue para aceitação pela outra parte.
- **Pacientes:** o cadastro permite escolher aparecer na pesquisa exclusiva de profissionais aprovados, exibindo somente nome, cidade e UF. Opt-ins anteriores continuam válidos; perfis existentes não publicados permanecem assim. A opção em Minha equipe de saúde permite ativar ou ocultar o perfil sem impedir o uso. Registros clínicos e fotos continuam exigindo vínculo e compartilhamento autorizado.
- **Meu cuidador:** o paciente confere o e-mail, compartilha por WhatsApp, e-mail (abre o aplicativo de e-mail) ou cópia de link; pode corrigir o endereço ou renovar o convite pendente. Não há disparo automático de e-mail; depende de serviço transacional configurado. O cuidador aceita com o e-mail verificado.
- **Novos cadastros:** Termos de uso e Aviso de privacidade em [termos-privacidade.html](termos-privacidade.html), acessíveis também em Sobre. O formulário exige ciência/aceite para criação de conta; a versão informada no cadastro é armazenada com hora do servidor na tabela privada de aceites. Contas antigas não precisam aceitar novamente. A documentação é preparatória, exige revisão institucional da base legal, controlador, retenção e exercício de direitos antes do uso em produção.

Migração: `docs/sql/catalogos-convite-cuidador.sql`. Testes sintéticos: `docs/sql/teste-catalogos-convite-termos.sql`.

## Acompanhamento de pacientes com histórico de amputação

No **Meu perfil**, o paciente confirma se possui histórico de amputação, informa o lado e a localização em palavras simples, se souber. Relatos antigos do cadastro podem ser recuperados para confirmação, mas não são automaticamente expostos. O relato salvo é consultável pelo profissional validado, com vínculo ativo e compartilhamento de histórico vigente. Sem autorização, não há leitura nem registro clínico. Não há nova etapa de consentimento.
No painel profissional, **Pacientes > Acompanhar paciente** permite consultar o relato separadamente e registrar a avaliação de cada atendimento: condição, lado, nível, detalhes, observações/plano e data sugerida de retorno. O histórico mantém avaliações com data e autoria; selecionar outro paciente limpa os campos. O aplicativo não calcula risco, não diagnostica e não substitui o exame profissional. O registro é limitado aos 50 atendimentos mais recentes na tela.
A migração e o teste SQL de segurança estão em `docs/sql/acompanhamento-amputacao.sql` e `docs/sql/teste-acompanhamento-amputacao.sql`.

## Fotografias e acompanhamento profissional

- **Paciente:** em Meu perfil → Minhas fotografias (ou Galeria de fotografias), use **Excluir foto**. A ação confirma a remoção do arquivo privado e de seu metadado, sem apagar a inspeção. Se a exclusão falhar, atualize a galeria e tente de novo.
- **Profissional:** em Registros, selecione o paciente e use **Ver fotografias** na inspeção correspondente. A leitura exige profissional ativo e vínculo com histórico compartilhado. O arquivo fica no bucket privado; a visualização usa download autenticado, sem links públicos.
- **Compartilhamento:** um único controle na área Minha equipe de saúde. Novos envios informam a possibilidade de compartilhamento; a autorização antiga que dizia “sem fotografias” não é ampliada retroativamente. Para fotos antigas, o botão transitório **Incluir fotos antigas no histórico** atualiza a autorização existente. Parar de compartilhar o histórico retira também o acesso às fotos.
- Imagens excluídas deixam de estar disponíveis para novas consultas. Uma visualização profissional aberta revalida a lista a cada 30 segundos e limpa as imagens ao navegar. Cópias externas, relatórios já impressos, screenshots e backups não são revogados pela aplicação. O fluxo ainda requer teste integrado com contas e uma imagem fictícia.

## Encontrar atendimento — UBS e UPA

O acesso **Encontrar atendimento** está disponível somente na página pública inicial, sem login. A busca abre o Google Maps por categoria perto da localização usada pelo mapa; também permite informar uma cidade/bairro. É possível consultar o cadastro oficial CNES para confirmar atendimento pelo SUS. O PASSO SEGURO não coleta nem armazena GPS ou envia registros clínicos ao mapa. O resultado externo não é uma lista oficial validada de unidades, não garante proximidade, disponibilidade, horário ou atendimento pelo SUS. A página coloca SAMU 192 em destaque, UPA como primeira busca no mapa e UBS por último.

## Lembretes e avisos de atualização

- **Lembretes inteligentes:** ativação em Meu perfil > Avisos da Sandrinha. Horários padrão 08h e 12h para o paciente, 15h e 18h para o cuidador, personalizáveis. A função Edge é acionada pelo Cron a cada dez minutos, consulta a inspeção gravada no dia no fuso escolhido e revalida vínculo e condição antes de enviar Web Push. Sem registro não significa ausência de cuidado. Notificações já entregues ou em trânsito não podem ser retiradas retroativamente. A alternativa de agenda local não é sincronizada e deve ser removida se houver aviso inteligente.
- **Meu cuidador:** convite iniciado no perfil pelo e-mail, válido por sete dias, aceito com conta própria e e-mail confirmado na página `cuidador.html`. O paciente pode cancelar ou desvincular. Não há acesso às fotografias, diagnóstico, avaliações ou dados clínicos de outros pacientes. A área exibe apenas nome do paciente convidante e situação do registro diário. O paciente compartilha o link pelo WhatsApp, e-mail ou cópia; a opção de e-mail abre o aplicativo de mensagens, sem disparo automático. A confirmação de conta depende do serviço de e-mail configurado no Supabase Auth.
- **Atualizações do aplicativo:** em Meu perfil, o paciente pode verificar a versão e ativar avisos do sistema, quando suportados pelo dispositivo. Uma consulta periódica enquanto o aplicativo está em uso compara a revisão da página com `versao-app.json`. O novo conteúdo só é carregado quando o usuário escolhe atualizar e confirma; não reinicia inspeções automaticamente. Nenhum dado de saúde aparece nas notificações.
- Notificações de sistema exigem HTTPS, suporte do navegador e permissão explícita. No iOS, instale na Tela de Início e valide a versão do sistema. O som segue as permissões, configurações e modos de silêncio do celular. A assinatura push é privada, associada à conta/dispositivo, sem informação clínica no payload. Não foi contratado serviço pago adicional; respeitar a quota e monitorar o plano gratuito vigente.

## Painel profissional compacto e identidade visual

Carregamento dedicado durante a validação, sem exibir ações de saída antes de concluir a verificação. Identidade visual em verde institucional, indicadores com acentos distintos, contraste e estados de foco. Cinco opções no menu: visão geral, pacientes, inspeções/relatórios, atendimentos/orientações e perfil. O painel de vínculos fica em Pacientes; operações de encerramento exigem abrir Opções do vínculo e confirmar. A lista de inspeções e alterações respeita o paciente selecionado.

## Sessão e navegação no celular

A sessão existente do Supabase permanece armazenada pelo navegador, com renovação automática do token; não há novo armazenamento de senhas nem envio automático de formulário de login. Ao reabrir o aplicativo instalado após a atualização do manifesto, a rota de lançamento tenta retomar uma sessão válida. Na página pública ou login, **Continuar minha conta** retoma a sessão existente mediante ação explícita. O botão Voltar navega entre as seções internas ou fecha a janela pelo sistema, sem encerrar a conta. O botão **Sair da conta** possui confirmação, com **Continuar no aplicativo** como opção inicial. A saída confirmada é local ao aparelho; apagamento de dados do navegador, revogação, expiração sem renovação ou troca de conta podem exigir nova autenticação. Em aparelho compartilhado, saia ao terminar. A página pública de localização permanece acessível sem autenticação.

## Instalação no celular (Android e iOS)

O PASSO SEGURO foi preparado como aplicativo web instalável (PWA). O ícone oficial combina um pé, um escudo e um símbolo de confirmação em tons de verde, com versões para Android, iOS e navegadores. Ícones de instalações anteriores podem levar algum tempo para atualizar. Na página inicial, no login ou no painel, toque em **Instalar aplicativo**.

- **Android:** o Chrome pode apresentar a confirmação de instalação. Se não apresentar, utilize o menu do navegador e a opção Instalar aplicativo ou Adicionar à tela inicial.
- **iPhone/iPad:** abra no Safari, toque em Compartilhar e selecione Adicionar à Tela de Início; ative Abrir como App da Web se disponível.

A instalação usa a hospedagem HTTPS do GitHub Pages, não exige APK/IPA nem publicação nas lojas. O ícone abre o aplicativo em uma janela própria quando o navegador oferece suporte. O login continua sujeito à sessão e às permissões existentes. A consulta e o registro de dados dependem de internet. O service worker guarda somente uma página pública genérica para falta de conexão; não armazena respostas clínicas, fotografias, credenciais ou dados de pacientes em Cache Storage. Este recurso não altera os mecanismos de armazenamento de sessão que já existem.

A instalação real em Android e iOS deve ser confirmada após a publicação.

## Desenvolvimento e suporte

- **Desenvolvedor responsável:** Jardel Alves Vieira.
- **Suporte técnico:** jardelalves@id.uff.br.
- Desenvolvimento com auxílio de ferramentas de inteligência artificial.
- Protótipo de pesquisa acadêmica; o contato de suporte é técnico, não um canal de atendimento clínico ou de emergência. Não envie dados clínicos, fotografias de pacientes ou senhas por e-mail.

## Objetivo e público-alvo

O Passo Seguro apoia pessoas com diabetes e histórico de úlcera nos pés já cicatrizada (fase de remissão), especialmente no contexto do serviço público de estomaterapia. Busca integrar inspeção regular, identificação de alterações, orientação segura, registro da resposta e continuidade do acompanhamento, com linguagem acessível.

A proposta não reivindica ineditismo de funcionalidades isoladas. Seu diferencial pretendido é a integração desse ciclo de cuidado.

> O aplicativo não substitui avaliação, diagnóstico, tratamento ou acompanhamento profissional. A efetividade clínica na prevenção de recidivas ainda precisa ser demonstrada.

## Funcionalidades atuais

| Área | Recursos implementados no código |
|---|---|
| Paciente | Cadastro, autenticação, perfil, boas-vindas com a Sandrinha, inspeção, registros, fotografias opcionais, histórico e calendário. Inspeção regional integrada no código; validação em dispositivos reais necessária |
| Educação | Jornada do Cuidado com a Sandrinha, seis módulos, 44 orientações, 12 perguntas, feedback, poses individuais, 79 gravações MP3 com a voz Helena e progresso local por conta |
| Profissional | Cadastro, validação administrativa, catálogo consentido, busca de pacientes, solicitações de vínculo e acompanhamento |
| Compartilhamento | Vínculos bidirecionais, autorização e revogação do compartilhamento de inspeções |
| Relatórios | Filtros por paciente e período, seleção de inspeções e impressão individual em A4 |
| Comunicação | Orientações profissionais vinculadas ao acompanhamento |
| Administração | Validação e gestão do status profissional |
| Localizador de atendimento | Pesquisa externa por UBS/UPA perto do usuário do mapa, opção manual por cidade, consulta CNES e contato SAMU 192 |
| Lembretes e versão | Lembretes locais e Web Push de inspeção para contas autorizadas, agenda e verificação de versão enquanto o app executa |
| Acessibilidade | Texto ampliado, alto contraste, leitura automática configurável, reprodutor compacto, controles identificados para leitores de tela, áreas de toque ampliadas e redução de movimento |

## Jornada do Cuidado com a Sandrinha

A Sandrinha é a personagem educativa do PASSO SEGURO. Sua imagem de boas-vindas integra o painel inicial do paciente, com acesso à jornada de aprendizagem.

### Conteúdo educativo

| Módulo | Tema |
|---|---|
| 1 | Inspeção diária |
| 2 | Higiene e pele |
| 3 | Calçados e proteção |
| 4 | Unhas e calos |
| 5 | Quando procurar ajuda |
| 6 | Acompanhamento e acessibilidade |

A jornada reúne 44 orientações, 12 perguntas objetivas e feedback educativo. Os módulos podem ser revisados livremente e o progresso é armazenado no navegador por conta de usuário.

### Narração padronizada e acessibilidade

- **79 arquivos MP3** para 79 falas distintas, cobrindo orientações, questões, alternativas, respostas e encerramentos.
- Voz Helena, conforme o pacote fornecido pelo desenvolvedor: as 49 gravações anteriores foram substituídas e as 30 pendências concluídas.
- Narração automática ao iniciar ou avançar nas etapas, quando ativada.
- Reprodução dos MP3 Helena em ritmo natural (1×), respeitando a cadência mais calma da síntese original, sem esticar o áudio. A voz alternativa do dispositivo utiliza ritmo de 0,95×.
- Reprodutor compacto com botão único para ouvir, pausar e retomar, botão de repetição e chave de narração automática com preferência salva no dispositivo.
- Botão principal de continuação destacado, melhor contraste das perguntas, imagens educativas maiores no celular e adaptação dos cartões a telas menores.
- Seleção de alternativas sem interromper a leitura; interrupção de áudio ao sair da jornada ou navegar pelo histórico.
- Voz do dispositivo como alternativa caso haja falha na reprodução de um MP3 e a síntese local esteja disponível.

### Inspeção guiada

A orientação acompanha as quatro etapas reais do formulário (região, observação, fotografia opcional e revisão). A navegação do formulário é a única navegação por etapas; o reprodutor apresenta ouvir/pausar/retomar, repetir e preferência de narração automática. Ao entrar na inspeção por um botão de navegação ou avançar de etapa, a leitura é solicitada automaticamente se estiver ativada. A leitura não deve ser iniciada sem gesto em navegadores que bloqueiam reprodução automática.

O material educativo completo apresenta seis cartões expansíveis. A abertura de uma orientação inicia sua leitura quando a narração automática está ativada; somente um áudio toca por vez. A preferência é compartilhada com a jornada. Quando a voz não está disponível, um aviso separado preserva o texto. As 89 gravações incluem 79 da jornada, quatro da inspeção e seis do material educativo; os mapas de áudio complementares estão integrados. Em caso de falha na reprodução, a voz do dispositivo pode ser usada como alternativa.

Os áudios da jornada educativa são arquivos estáticos distribuídos com a aplicação; não é necessário consultar um serviço externo de síntese de voz nem fornecer chave de API para reproduzi-los. O primeiro carregamento depende da disponibilidade dos arquivos pela hospedagem. Verificar e documentar os termos de licença do modelo de voz para a distribuição e o uso institucional.

## Arquitetura

- Front-end: HTML5, CSS3 e JavaScript sem framework.
- Backend: Supabase (PostgreSQL, Auth, Storage e funções RPC).
- Hospedagem: GitHub Pages.
- Controle de versão: GitHub, branch principal `main`.

### Estrutura principal

```text
PASSO-SEGURO/
  index.html
  login.html
  cadastro.html
  dashboard.html
  profissional.html
  unidades.html
  versao-app.json
  css/
  js/
    sandrinha.js
  assets/
    audio/
      sandrinha/
        manifesto.json
        modulo-01/ ... modulo-06/
  docs/
  tests/
  README.md
  CHANGELOG.md
  ROADMAP.md
```

As imagens individuais da Sandrinha são referenciadas diretamente em `assets/`. A jornada educativa é mantida em `js/sandrinha.js`, com o catálogo de narrações em `assets/audio/sandrinha/manifesto.json`.

O manifesto associa cada fala exata ao respectivo arquivo MP3. Ao atualizar o conteúdo ou a voz, manter o manifesto e o mapa `recordings` de `js/sandrinha.js` sincronizados, preservar os caminhos correspondentes e atualizar a revisão de áudio e do script para evitar arquivos antigos em cache.

## Privacidade e segurança

O projeto utiliza autenticação, políticas de segurança em nível de linha (RLS), funções de acesso restrito, validação profissional e autorização de compartilhamento. A consulta profissional deve respeitar o vínculo ativo e a autorização aplicável. As novas fotografias enviadas pelo fluxo informado integram o histórico compartilhado com profissionais ativos, validados e vinculados; não há uma segunda autorização. Fotografias anteriores à revisão 53, cuja autorização excluía imagens, permanecem privadas até o paciente incluir as fotos antigas no compartilhamento já existente.

Esses mecanismos não equivalem a certificação de segurança ou conformidade integral com a LGPD. Antes do uso institucional, são necessárias revisão de segurança, governança de dados, validação clínica e definição de responsabilidades.

## Estado do desenvolvimento

**Atualização do repositório: 18/12/2026 — revisão técnica 78 (vídeo somente na apresentação pública).** Revisão de áudio `sandrinha75`. As revisões técnicas não equivalem a uma versão clínica validada.

| Verificação recente | Estado |
|---|---|
| 79 narrações MP3 e manifesto correspondente | Completo no repositório; arquivos verificados e decodificados sem erro |
| Lógica do reprodutor, preferência de áudio, perguntas, feedback e voz alternativa | Testes automatizados com simulações aprovados |
| Navegação interna do painel e retorno pelo histórico do navegador | Ajustes no código; validação de sessão e comportamento em dispositivos reais pendente |
| Publicação no GitHub Pages e reprodução no celular | Conferência após atualização pendente |
| Validação clínica, privacidade e uso institucional | Pendentes de revisão e avaliação formal |

O código das funcionalidades descritas está no repositório. Os resultados dos testes técnicos não constituem validação integral dos fluxos, da acessibilidade em dispositivos reais ou da eficácia clínica.

### Teste automatizado da Sandrinha

Com Node.js disponível, na raiz do repositório:

```bash
node tests/sandrinha-player.test.cjs
node tests/narracao-auxiliar.test.cjs
node tests/instalacao-pwa.test.cjs
node tests/localizador-atualizacoes-lembrete.test.cjs
```

Os testes exercitam a lógica da interface e da reprodução com objetos simulados. Devem ser complementados pela verificação manual de áudio, navegação e acessibilidade em celulares e navegadores.

### Próximas etapas

- Testes de regressão de autenticação e sessão no celular, navegação, acessibilidade, impressão e responsividade.
- Conferência da publicação e reprodução dos 79 MP3 em dispositivos reais; documentação da licença da voz.
- Conferência dos arquivos de imagem e das animações.
- Sincronização do progresso educativo com o Supabase.
- Revisão pedagógica e clínica dos conteúdos.
- Validação integrada do modo cuidador existente e fluxos de encaminhamento conforme pactuação local.
- Revisão de segurança, privacidade e documentação das migrações.
- Avaliação de usabilidade e efetividade clínica.

### Fora do escopo atual

Diagnóstico automatizado, análise clínica automática de fotografias, termografia, mensuração automática de lesões, previsão individual de recidiva e integração com sensores.

## Preparação para avaliação pelo SUS e registro no INPI

O projeto pode ser apresentado para avaliação institucional, com foco no apoio ao autocuidado e na continuidade da assistência. **Ainda não é um aplicativo oficial do SUS, não está integrado à RNDS/e-SUS APS, não foi homologado nem teve eficácia clínica demonstrada.** O plano de prontidão detalha governança, privacidade, testes, piloto, interoperabilidade e análise regulatória. A documentação de registro inclui ficha de identificação, memorial técnico e geração de um rascunho de pacote com hash; exige confirmação da titularidade, licenças, versão definitiva e trâmites oficiais. Nenhum pedido foi protocolado.

- [Plano de preparação para o SUS](docs/PRONTIDAO-SUS.md)
- [Preparação para registro INPI](docs/REGISTRO-INPI.md)
- [Memorial técnico](docs/MEMORIAL-TECNICO.md)

## Manutenção

As alterações devem ser registradas em commits, preservar os dados existentes e respeitar as políticas de acesso. Testar mudanças antes do uso com dados reais. Não incluir credenciais privadas, chaves administrativas ou dados de pacientes no repositório.

O responsável pelo projeto mantém a decisão final sobre alterações, publicação e acesso administrativo.

## Documentação complementar

- [Histórico](CHANGELOG.md)
- [Planejamento](ROADMAP.md)
- [Manutenção](docs/MANUTENCAO.md)
- [Preparação INPI](docs/REGISTRO-INPI.md)
- [Sobre e suporte](https://ledrajsevla710-max.github.io/PASSO-SEGURO/sobre.html)

### Acesso administrativo direto
- O acesso discreto Administração está disponível na página inicial e na tela de login, com [entrada administrativa própria](https://ledrajsevla710-max.github.io/PASSO-SEGURO/admin.html).
- A autenticação é verificada pelo Supabase e somente contas autorizadas em `ps_administradores` acessam a validação de profissionais e a auditoria; as políticas RLS existentes permanecem inalteradas. O botão não concede permissões.


## Segurança do acesso — 19/12/2026
- A navegação Voltar mantém a sessão autenticada e não dispara logout; Sair solicita confirmação.
- A tela de login possui Esqueci minha senha; pacientes, profissionais, cuidadores e administradores podem abrir Alterar senha. A troca autenticada confirma a senha atual. A nova senha exige ao menos 6 caracteres e confirmação. Ao salvar, o app solicita o encerramento das sessões pelo Supabase.
- Recuperação por e-mail: configurar em Supabase Authentication > URL Configuration a URL exata `https://ledrajsevla710-max.github.io/PASSO-SEGURO/senha.html?modo=nova` e manter a URL inicial correta. O aplicativo também direciona links de recuperação recebidos na entrada. Verificar SMTP, limites e entrega com conta de teste autorizada. Links vencidos ou inválidos não liberam a alteração de senha.
- Os tokens de recuperação são retirados da URL antes do carregamento do SDK e não há armazenamento de senhas no aplicativo. Revisão 81; nenhuma conta ou registro existente é excluído.

- Para facilitar o uso por idosos, o mínimo de seis caracteres é mantido no cadastro e na definição de novas senhas. Recomenda-se escolher uma senha longa e exclusiva sempre que possível; contas existentes permanecem válidas.

## Encerramento e exclusão de conta — 19/12/2026
- Excluir minha conta fica junto de Alterar senha. A senha atual é confirmada no servidor; o usuário confirma explicitamente o encerramento. A última conta administrativa ativa é protegida.
- O pedido bloqueia acesso à API e às tabelas protegidas, encerra permissões e vínculos aplicáveis, revoga sessões de atualização e tenta o soft-delete da credencial Auth, preservando as referências de atendimento. Se não for possível excluir a credencial, a função tenta bloqueá-la e registra a pendência; os prontuários não são apagados automaticamente. A administração consulta solicitações e analisa os dados remanescentes conforme a política aplicável. Nunca há chave de serviço no cliente.
- As solicitações são restritas à administração e não exibem dados clínicos. A instalação não apaga contas. Antes de processar dados de saúde, validar as regras de conservação e eliminação com o responsável pelo tratamento e testar com uma conta fictícia autorizada.

### Revisão 83 — entrada protegida e atualização
- Sessão Auth restrita à aba ou janela (sessionStorage), não persistida no armazenamento permanente. A migração remove apenas a sessão antiga deste aplicativo, podendo exigir um novo login uma vez. A entrada pública sempre exige e-mail e senha, sem botão para entrar automaticamente. Voltar entre módulos mantém a sessão. Um aplicativo ainda aberto pode retomar sua tela; use Sair ao terminar em aparelho compartilhado.
- O número de revisão nas duas telas de atualização e em versao-app.json é idêntico, evitando avisos repetidos de atualização. A navegação do worker não guarda dados autenticados.

### Revisão 84 — organização do perfil e atualização
- Segurança da conta fica recolhida em Meu perfil; a exclusão exige abrir sua seção e confirmar senha. A tela pública de administração, cadastro e recuperação não exibe ações de exclusão ou alteração de senha. A tela administrativa autorizada e a entrada profissional autenticada para cadastros pendentes continuam oferecendo o controle de conta sob Configurações.
- Avisos de vínculo foram movidos da visão geral profissional para Meu perfil > Notificações. Alertas de novas solicitações e inscrições existentes são preservados. Atualizações e avisos de atualização são recolhidos, com botão local para atualizar apenas quando há nova versão.
- A revisão 84 é igual no manifesto público e nas duas telas de configurações; o texto da versão é preenchido a partir do atributo de revisão, evitando números obsoletos.
