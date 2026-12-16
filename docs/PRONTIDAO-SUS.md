# PASSO SEGURO — plano de preparação para o SUS
**Revisão técnica 54 · 16/12/2026 · documento de planejamento**

O PASSO SEGURO é um protótipo independente de apoio ao autocuidado na remissão de úlceras nos pés em pessoas com diabetes. Esta documentação prepara a avaliação institucional; não representa parceria, adoção, credenciamento, homologação ou certificação pelo SUS, RNDS ou Anvisa.

## 1. Finalidade e escopo do piloto
- Apoiar a inspeção regular dos pés, educação acessível, registro voluntário e continuidade do acompanhamento autorizado.
- Facilitar a localização de uma UBS ou UPA; o recurso não encaminha, agenda, classifica risco ou garante atendimento na unidade.
- Manter avaliação, diagnóstico, prescrição, decisões assistenciais e encaminhamentos sob responsabilidade da equipe de saúde.
- Proposta inicial: uma unidade/serviço aderente, profissionais validados, facilitador de acessibilidade e responsável institucional formalmente nomeado. Expandir somente após avaliação.

## 2. Recursos entregues no protótipo e evidências necessárias

| Componente | Estado | Condição para uso institucional |
|---|---|---|
| Plataforma PWA | Instalável tecnicamente em Android/iOS, testes simulados | Testar dispositivos reais, navegadores, permissões e retorno sem perda de sessão |
| Educação com Sandrinha | Seis módulos, 79 narrações da jornada, texto, contraste e controles | Revisão clínica/pedagógica, licença dos recursos, testes com idosos e leitores de tela |
| Inspeções, histórico e fotos | Funcionalidades existentes, bucket privado, exclusão e compartilhamento vinculado | Testes ponta a ponta com dados fictícios, limites assistenciais e regras de retenção |
| Perfil e validação profissional | Cadastro e autorização administrativa existentes | Verificação institucional de registros, identidade, vínculo com serviço e revogação |
| Localizador | Pesquisa externa no Google Maps por proximidade ou cidade; consulta oficial CNES | Verificar endereços, horários e cobertura do município; não tratar resultados do mapa como cadastro SUS validado |
| Lembretes | Horário local escolhido, aviso durante uso, opção de evento recorrente na agenda | Validar Android/iOS, privacidade de tela bloqueada, importação e preferências; push remoto ainda não implementado |
| Atualizações | Consulta de revisão e aviso opcional durante o uso | Validar permissões, comportamento após reabertura e preservação dos registros |
| RNDS/e-SUS APS | Não integrados | Análise institucional, modelagem, credenciamento e homologação quando aplicável |
| Eficácia clínica | Não demonstrada | Protocolo de avaliação, aprovação ética quando aplicável e acompanhamento de resultados |

## 3. Governança, privacidade e segurança
Dados de saúde são sensíveis segundo a Lei 13.709/2018. Antes de usar dados reais em uma instituição:
1. Definir finalidade, controlador e operadores, base legal aplicável, responsabilidades e coordenação institucional; avaliar juridicamente a eventual atuação da universidade e do serviço assistencial. Não presumir que uma autorização de tela resolve todas as obrigações de tratamento.
2. Fazer inventário de dados, fluxos e destinatários; revisar necessidade de CNS, identificação, fotos e registros. Documentar transparência, acesso, direitos dos titulares, retenção, exclusão e descarte, inclusive de backups.
3. Avaliar relatório de impacto à proteção de dados com responsável institucional/encarregado; confirmar termos contratuais, transferência internacional, residência dos dados, disponibilidade, continuidade e requisitos da instituição com a hospedagem existente.
4. Revisar e testar RLS, privilégios, funções, armazenamento privado, segregação por paciente e por instituição antes de expansão para múltiplos serviços; retirar acessos quando vínculos ou profissionais forem inativados.
5. Implantar gestão de incidentes, trilhas de auditoria proporcionais, MFA/controles administrativos, gestão de segredos e dependências, backups autorizados e testes de restauração. Não misturar o ambiente de teste com dados reais.
6. O localizador não solicita GPS nem grava coordenadas do paciente. O usuário decide abrir o mapa externo, cuja disponibilidade, localização e privacidade são governadas pelo provedor. Dados clínicos e identificadores não são incluídos nos links.
7. Distinguir a exclusão de foto pelo paciente no aplicativo de obrigações de guarda de um prontuário institucional, se o projeto vier a integrar assistência formal; definir procedimento jurídico/assistencial antes do piloto.

## 4. Interoperabilidade — proposta, sem integração ativa
- Identificar o CNES e os responsáveis técnicos do serviço parceiro; definir mapeamento de paciente, profissional, estabelecimento e episódio de acompanhamento com os modelos oficiais aplicáveis. CNS e CNES são identificadores; não substituem uma autenticação ou autorização validada.
- Levantar, com gestor e equipe de TI, se o fluxo precisa de integração com o e-SUS APS/PEC ou RNDS e quais modelos oficiais efetivamente se aplicam. Evitar duplicidade de prontuários.
- Projetar um conector institucional em ambiente separado do front-end, usando os perfis FHIR R4 e requisitos atuais da RNDS. Certificados, tokens e credenciais devem permanecer no servidor autorizado.
- Acesso a ambientes de homologação/produção e envio de dados dependem do credenciamento da instituição e da aprovação das etapas técnicas aplicáveis. Nunca enviar dados reais a serviços de homologação sem autorização.
- Para uma versão futura do localizador interno, avaliar ingestão oficial do CNES por competência e serviço, filtrar unidades ativas com atendimento SUS e coordenadas válidas, calcular distância aproximada no dispositivo e verificar as unidades com a gestão municipal. Manter data da atualização e a opção de consulta externa; não coletar deslocamentos nem coordenadas de pacientes.

## 5. Validação assistencial e de acessibilidade
- Revisar finalidade, conteúdo, mensagens de alertas e riscos com estomaterapia, APS, segurança da informação e responsáveis institucionais.
- Avaliar formalmente a classificação regulatória do software de acordo com finalidade e funcionalidades reais; não alegar isenção, registro ou aprovação sanitária sem análise. Funções diagnósticas, terapêuticas ou de decisão clínica podem demandar nova avaliação perante a Anvisa.
- Testar fluxo de ponta a ponta com idosos: iniciar sessão, inspeção, narração, adicionar e excluir imagem fictícia, vínculo, impressão, localizar atendimento, lembrete diário e atualização sem perda de preenchimento.
- Indicadores propostos: taxa de conclusão de tarefas sem ajuda, erros de navegação, compreensão das mensagens, tempo de tarefa, satisfação e aderência voluntária. Não atribuir redução de úlceras, amputações ou melhora clínica ao app sem evidência apropriada.
- Analisar a necessidade de submissão ao sistema CEP/CONEP antes de pesquisa com participantes e cumprir as exigências de ética, termos e proteção dos dados.

## 6. Marcos de decisão
| Marco | Evidências mínimas | Situação |
|---|---|---|
| A. Estabilização | Regressão automatizada, testes mobile, correções de acessibilidade | Em andamento |
| B. Governança | Documento institucional, inventário, análise de riscos, política de privacidade e recuperação | Pendente |
| C. Piloto | Aceite formal da instituição, avaliação ética quando aplicável, protocolo e suporte | Pendente |
| D. Interoperabilidade | Requisitos oficiais, conector, evidências de homologação e autorização | Pendente |
| E. Expansão | Resultado do piloto, capacidade operacional, análise jurídica/regulatória e plano de manutenção | Pendente |

## 7. Referências oficiais consultadas em 16/12/2026
- [Programa SUS Digital — Portaria GM/MS nº 3.232/2024](https://bvsms.saude.gov.br/bvs/saudelegis/gm/2024/prt3232_04_03_2024.html).
- [Guia de Implementação da RNDS](https://fhir.saude.gov.br/pt-BR/index.html) e [credenciamento](https://fhir.saude.gov.br/pt-BR/credenciamento.html).
- [Cadastro Nacional de Estabelecimentos de Saúde](https://cnes.datasus.gov.br/) e [dados abertos CNES](https://dadosabertos.saude.gov.br/dataset/cnes_estabelecimentos_cadastrados).
- [SAMU 192 — Ministério da Saúde](https://www.gov.br/saude/pt-br/composicao/saes/samu-192/samu-192/).
- [Lei Geral de Proteção de Dados Pessoais](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm).
- [Anvisa — perguntas e respostas sobre software como dispositivo médico](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2022/software-como-dispositivo-medico-perguntas-e-respostas).
- [Google Maps URLs — pesquisa por categoria](https://developers.google.com/maps/architecture/maps-url).

A referência a políticas públicas e padrões oficiais orienta o planejamento; não significa adesão, certificação ou aprovação do projeto.

O acompanhamento de amputação mantém o autorrelato separado da avaliação profissional datada, com compartilhamento restrito. Terminologia, periodicidade, eventual estratificação e adaptação de inspeções devem ser validadas pela equipe assistencial antes da adoção institucional.

O cuidador possui conta própria por convite, com acesso mínimo ao status diário, sem fotografias ou histórico clínico. A governança institucional deverá definir retenção, responsabilidades e validação de notificações, incluindo limites de infraestrutura.
