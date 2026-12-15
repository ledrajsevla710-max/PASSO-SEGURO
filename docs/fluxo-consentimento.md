# Fluxo de consentimento profissional V2

## Transições permitidas
| Origem | Destino | Autor |
|---|---|---|
| inexistente | pendente | paciente autenticado, profissional validado |
| pendente | ativo | profissional destinatário ativo |
| pendente | rejeitado | profissional destinatário ativo |
| pendente | encerrado | paciente titular |
| ativo | encerrado | paciente titular ou profissional destinatário |

Estados rejeitado e encerrado são terminais. Nova solicitação exige novo consentimento. Identificadores dos participantes são imutáveis. Datas de consentimento, resposta e encerramento são geradas pelo servidor.

## Escopo
Antes de solicitar, explicar finalidade, dados compartilhados, destinatário, possibilidade de revogação e ausência de atendimento imediato. Registrar versão do texto aceito. Não presumir consentimento a partir de vínculos antigos. Fotografias ficam fora do compartilhamento inicial.

## Implementação
Restringir escrita direta de vínculos; operações transacionais autorizadas no servidor. Catálogo deve expor somente dados profissionais públicos necessários, sem telefone privado ou dados de pacientes. Não utilizar user_metadata como autorização. Manter leitura clínica bloqueada até validar as políticas. Evitar duplicidade de vínculos ativos ou pendentes.

## Critérios de aceitação
Testar com identidades fictícias: tentativa de trocar participantes, aceitar vínculo alheio, aprovar a própria credencial, consultar sem vínculo, consultar após revogação, solicitações simultâneas e profissional suspenso. Nenhuma mudança no banco de produção faz parte deste documento.
