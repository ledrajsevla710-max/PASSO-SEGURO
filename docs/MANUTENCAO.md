# Manual de manutenção e recuperação

Responsável: Jardel Alves Vieira. Suporte: jardelalves@id.uff.br.

## Alterações
1. Registrar problema sem dados pessoais ou clínicos.
2. Criar branch de trabalho a partir de main.
3. Testar com contas fictícias de paciente e profissional, inclusive acesso negado e revogação.
4. Revisar alterações e migrações antes de publicar.
5. Atualizar CHANGELOG e revisão de cache; verificar GitHub Pages.

## Cópias e recuperação
- Código: manter clone local do repositório e histórico Git.
- Banco: verificar opções de exportação disponíveis no plano vigente; realizar backup autorizado e protegido, fora do repositório. Incluir esquema, dados, políticas e funções; avaliar separadamente Auth e arquivos do Storage.
- Nunca publicar dumps, tokens, senhas ou fotografias clínicas no GitHub.
- Testar restauração em ambiente isolado antes de considerar o backup confiável.
- Em falha de interface, identificar último commit estável e preparar revert revisado; não usar reset destrutivo.
- Em falha de banco, interromper escritas afetadas, preservar evidências e revisar migração corretiva. Não restaurar sobre produção sem autorização e plano de recuperação.
- Em incidente de segurança, restringir acesso afetado, revogar credenciais comprometidas e acionar responsável institucional.

## Rotina sugerida
Revisar erros, dependências, permissões, backups e limites do plano. Não há rotina automática de backup ou monitoramento comprovada neste documento. Não realizar alterações pagas sem autorização.


## Revisões e lembretes
- Para cada publicação alterar a revisão em `versao-app.json`, o atributo `data-ps-update` e o texto da versão no painel, o número na página Sobre e os sufixos de cache dos scripts/estilos modificados. Manter todos no mesmo commit; nunca publicar a revisão antes do código.
- O service worker não deve armazenar páginas autenticadas; testar o fallback offline e a notificação genérica. Não implementar push remoto sem análise de infraestrutura, custos e dados.
- Verificar em dispositivos reais: permissão para notificações, atualização voluntária, abertura de lembrete, geração e importação do ICS, confirmação de alerta diário e cancelamento na agenda. O app não consegue remover um evento externo já importado.
- Conferir periodicamente a busca externa de UBS/UPA e a consulta CNES. O mapa é um serviço externo e não garante cadastro, horário, rota ou disponibilidade. Em futura integração direta, registrar origem, competência, filtro SUS, validação de coordenadas e periodicidade.
- Preservar a documentação técnica e o pacote do registro fora do GitHub, sem informações de pacientes ou segredos.

### Acompanhamento de amputação (revisão 55)

- Aplicar `docs/sql/acompanhamento-amputacao.sql` e executar `docs/sql/teste-acompanhamento-amputacao.sql` em ambiente de teste. O teste insere somente dados fictícios e os reverte.
- Os dados estão em `ps_privado.relatos_amputacao` e `ps_privado.avaliacoes_amputacao`, com RLS em bloqueio por padrão e sem permissões diretas de leitura/escrita aos clientes. Não conceder acesso direto nem desabilitar RLS para solucionar falhas.
- O relato confirmado no perfil é a fonte usada pelo módulo; campos antigos do cadastro são recuperados apenas para confirmação individual. Avaliações são registros datados, não substituídos pelo autorrelato.
- Validar com duas contas de teste que a troca de paciente não mantém observações de outro paciente, e que a revogação do compartilhamento impede novas consultas e gravações.


### Modo cuidador e lembretes inteligentes (revisão 56)
- Migrações `docs/sql/cuidador-e-lembretes.sql`, `docs/sql/push-cuidado.sql`, publicação de `supabase/functions/ps-cuidado-push/index.ts` e agendamento `docs/sql/push-cuidado-agenda.sql` na ordem indicada.
- Executar `docs/sql/teste-cuidador-push.sql` com fixtures revertidas. Verificar Cron ativo e código HTTP da função sem imprimir o token, chaves VAPID, endpoints nem payload de autenticação.
- A função usa token aleatório do Vault e apenas o papel de serviço pode acessar as chaves privadas/gerenciar a fila. O endpoint retorna somente contadores. Nunca colocar chaves privadas no cliente ou em commits.
- Suspender a programação via painel Cron (job `ps-cuidado-push-10min`) se houver problema ou aproximação de quota. Não apagar dados nem desativar RLS. Revisar limites do plano, saúde do projeto e entrega real em Android/iOS.
- Para testar: usar contas fictícias, confirmar e-mail do cuidador, aceitar convite e ativar avisos em dois aparelhos; alterar horários para janela próxima, registrar inspeção e conferir que próximos envios não são gerados. Revogar e confirmar o bloqueio. Não usar dados de pacientes reais no teste. O Cron pode atrasar até a próxima janela, o sistema pode silenciar notificações e envios em trânsito não são revogáveis.


### Continuidade de sessão (revisão 57)

- O helper `js/sessao.js` centraliza confirmação de saída, retomada e histórico de navegação. Não implementar armazenamento adicional de tokens/senhas nem bloqueio do botão Voltar do sistema.
- O manifesto usa `index.html?app=1` para distinguir lançamento instalado de navegação pública. Instalações antigas podem continuar abrindo a página pública até atualizar o manifesto; a opção Continuar minha conta permanece disponível.
- A saída requer confirmação e usa `signOut({scope:"local"})`, preservando sessões de outros aparelhos; uma sessão revogada/inválida ou dados locais removidos não podem ser restaurados. Verificar em aparelho real: Voltar em inspeção/perfil, Voltar na página inicial, reabrir ícone, cancelar saída, confirmar saída e entrar novamente. Validar também perda temporária de conexão, troca de conta e iOS/Android.

## Catálogos, convite e termos (revisão 59)
- Aplicar `docs/sql/catalogos-convite-cuidador.sql` antes da publicação; executar `teste-catalogos-convite-termos.sql` com fixtures revertidas.
- O catálogo profissional acompanha a situação de aprovação por gatilho. Não conceder leitura das tabelas clínicas ao catálogo.
- A preferência do paciente é opcional, preservada em tabela privada. Não publicar cadastros antigos sem manifestação do titular.
- O convite compartilhado abre a área do cuidador, sem segredo ou dados clínicos na URL. O e-mail deve corresponder à conta verificada; correções e renovações são exclusivas do paciente enquanto pendente.
- E-mail automático depende de provedor transacional; a opção atual abre o cliente de e-mail para envio pelo usuário. Não desativar verificação de e-mail para contornar problemas de entrega.
- A tabela privada de aceites armazena o identificador da conta, versão e horário do servidor quando a versão é informada no cadastro. Não liberar acesso direto pelo cliente. Se atualizar os termos, arquivar a versão anterior, criar identificador novo e atualizar o cadastro e o gatilho. Cadastros externos que não informem versão exigem revisão.

## Equipe de cuidadores e classificação anatômica (revisão 60)
- Aplicar `docs/sql/amputacao-equipe-cuidadores.sql` antes de publicar a revisão. O índice único de paciente foi substituído por índices por e-mail vigente e conta ativa. Convites e renovações são serializados por paciente e limitados a três.
- Validar com `teste-amputacao-equipe-cuidadores.sql`, além dos testes de revogação anteriores. Os lembretes do Cron já selecionam os vínculos ativos independentemente e revalidam o registro do dia. Monitorar tamanho de lote e quotas antes de ampliar escala.
- A restrição de nível de amputação foi ampliada sem migrar o significado de avaliações anteriores. Não inferir diagnóstico ou nível técnico a partir de texto livre do paciente.
- Não contratar ou ligar WhatsApp automático sem aprovação, avaliação de custos e opt-in específico. Não enviar dados sensíveis no texto da mensagem.

## Captura de fotografia (revisão 61)
- Testar com fotos fictícias em Android e iOS, instalados e no navegador: câmera traseira, cancelamento, galeria, várias regiões, inclusão durante a etapa de fotografia, substituição individual, alteração de região, preparação local de imagem de mais de 5 MB e inspeção sem foto.
- A captura usa seletor nativo de arquivo; não abre vídeo em segundo plano. O navegador pode oferecer uma interface de escolha em vez de abrir diretamente a câmera.
- A preparação de imagens ocorre no dispositivo; os arquivos suportados de até 5 MB permanecem originais. A prévia de JPEG adaptado deve ser conferida pelo paciente. Cada foto permanece vinculada à região capturada; uma nova foto da mesma região substitui apenas a anterior no rascunho.
- O upload continua usando as políticas e o bucket privado existentes. Não há migração de banco nesta revisão.

## Mapa interativo dos pés (revisão 62)
- Conferir marcação de regiões independentes, inclusão de outra região durante a fotografia, seleção pela lista acessível, navegação e limpeza de seleção após registro.
- A mesma seleção origina os dois mapas; a seleção não representa diagnóstico. As imagens mantêm seu vínculo por região.

## Catálogo e instalação do cuidador (revisão 63)
- Confirmar que apenas o próprio paciente altera sua visibilidade via RPC, que o catálogo continua limitado aos profissionais aprovados e que registros privados exigem o vínculo autorizado. Não publicar contas ocultas em lote.
- Validar instalação Android/iOS, retomada de conta do cuidador e ausência de cache de informações clínicas.
