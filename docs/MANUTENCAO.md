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
