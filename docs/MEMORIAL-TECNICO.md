# Memorial técnico — PASSO SEGURO
**Revisão 74 · 17/12/2026 · versão preparatória**

## 1. Identificação e objetivo
Nome: PASSO SEGURO. Desenvolvedor responsável informado: Jardel Alves Vieira. Suporte técnico: jardelalves@id.uff.br. Aplicativo web progressivo para apoiar pessoas com diabetes e histórico de úlcera cicatrizada nos pés na fase de remissão. Não constitui ferramenta diagnóstica, prontuário institucional homologado ou mecanismo de triagem.

## 2. Descrição funcional
- Perfil, autenticação, inspeção guiada e observações do paciente; registros históricos e impressão.
- Jornada educativa da Sandrinha, módulos, perguntas, feedback e narração em português.
- Fotografias opcionais em armazenamento privado, exclusão pelo paciente e acesso profissional limitado ao vínculo e compartilhamento autorizados.
- Validação administrativa de profissionais, solicitações bidirecionais de vínculo e painel de acompanhamento.
- PWA com instalação em dispositivos compatíveis, lembretes locais/agenda, Web Push de cuidado e verificação de atualizações.
- Localizador de UBS e UPA por pesquisa de mapa externo, sem coleta de coordenadas no PASSO SEGURO.

## 3. Arquitetura e componentes
Front-end: HTML5, CSS e JavaScript; implantação estática pelo GitHub Pages. Backend: Supabase (Auth, tabelas PostgreSQL, RLS, funções RPC e Storage). O cliente usa a API com as permissões do usuário; não deve incorporar credenciais administrativas. As migrações existentes estão documentadas em `docs/sql/`. O service worker guarda somente a página pública de falta de conexão; não armazena registros ou fotos clínicas. O arquivo `versao-app.json` publica a revisão técnica sem dados pessoais. Testes JavaScript usam Node.js e simulações.

## 4. Fluxos essenciais
Paciente registra inspeção → armazenamento autorizado → histórico individual → eventual consulta pelo profissional validado/vinculado → orientação profissional. O paciente pode excluir uma fotografia preservando a inspeção. O acesso depende da autorização vigente de vínculo/histórico. A publicação de uma foto não constitui confirmação de avaliação clínica. Georreferenciamento via mapa externo: escolha UBS/UPA → pesquisa na área atual ou cidade informada → consulta externa; sem envio de dados clínicos pelo app.

## 5. Limitações e uso previsto
Protótipo de pesquisa acadêmica. Acesso ao backend, navegação, reprodução de arquivos e pesquisa no mapa dependem de internet. Não realiza análise de imagens, diagnóstico, prescrição, agendamento, encaminhamento automático ou integração homologada com sistemas SUS. Os lembretes de inspeção incluem Web Push de cuidado para dispositivos compatíveis e autorizados, além de agenda local; a verificação de nova versão ocorre enquanto a aplicação executa. Notificações remotas de atualização de versão com aplicativo fechado não foram implementadas. Testes técnicos não demonstram segurança integral, desempenho clínico ou eficácia terapêutica.

## 6. Propriedade intelectual e evidências
- Identificar a contribuição humana na concepção do fluxo, conteúdo, código, decisões de interface e revisão, incluindo auxílio de IA.
- Catalogar licenças das tecnologias, bibliotecas, fontes, imagens, voz e gravações distribuídas. Não presumir que a autoria do código implica direitos irrestritos sobre todos os ativos.
- Registrar a versão definitiva por commit, o conjunto técnico selecionado, o resultado dos testes e o hash do arquivo final revisado. Não usar dados de pessoas atendidas como evidência do registro.
- Verificar titularidade e eventuais direitos da instituição/equipe antes de qualquer declaração formal.

## 7. Documentos vinculados
[Registro INPI](REGISTRO-INPI.md) · [Prontidão SUS](PRONTIDAO-SUS.md) · [Manutenção](MANUTENCAO.md) · [Histórico de atualizações](../CHANGELOG.md).

A revisão 55 inclui registro autorrelatado de amputação e avaliações profissionais datadas, com tabelas em esquema privado e RPCs autorizadas por vínculo ativo, validação profissional e compartilhamento de histórico.

Revisão 56: convite de cuidador com e-mail confirmado e status diário mínimo, Web Push autenticado por segredo de agendamento no Vault, assinaturas privadas e revalidação imediatamente antes do envio.

Revisão 57: continuidade de sessão válida, navegação interna e confirmação de encerramento local da conta, sem autenticação automática por formulário.

Revisão 58: atualização visual do painel profissional e carregamento de autorização sem ações prematuras; permissões e dados preservados.

Revisão 59: publicação automática de profissionais aprovados, descoberta opcional de pacientes, correção de convite pendente, compartilhamento por canais externos e registro versionado de aceite nos novos cadastros.

Revisão 60: cadastro de até três cuidadores, login e primeiro acesso separados, classificação anatômica ampliada e destaque do relato confirmado, com preservação do histórico clínico.

Revisão 61: captura de fotografia por seletor nativo da câmera traseira ou galeria, múltiplas regiões com prévias e adaptação local ao limite de tamanho quando necessária; sem alteração das permissões de armazenamento.

Revisão 62: restauração do mapa visual de ambos os pés, sincronização da seleção independente por região com a captura de fotos e simplificação dos controles. Não altera a estrutura do banco.

Revisão 63: atalho de escolha de visibilidade na página inicial do paciente e instalação do PWA na área do cuidador, reutilizando as autorizações existentes.

Revisões 64–68: mapa anatômico ilustrativo para classificação profissional; níveis transversais e longitudinais, seleção por pododáctilos/raios, lateralidade e ajustes de planta e dorso; correção ortográfica local limitada durante digitação, com opção de desfazer; edição de perfil profissional e impressão de acompanhamentos.

Revisões 69–71: Sandrinha assistente documental local por regras; reúne histórico autorizado e campos atuais, propõe rascunho conciso e pontos para conferência humana; não analisa imagens, não diagnostica, não prescreve. Última classificação recuperada para confirmação, sem criar atendimento automático.

Revisões 72–73: galeria ilustrativa e tutorial do paciente e cuidador, apresentação responsiva e destaque da personagem Sandrinha.

Revisão 74: cartão de visibilidade e compartilhamento na página inicial; autorização individual do histórico e fotografias para vínculos ativos, via funções existentes. Registros clínicos não são públicos; nenhuma alteração de políticas ou cadastros. Validação integrada com contas fictícias e aparelhos reais permanece necessária.
