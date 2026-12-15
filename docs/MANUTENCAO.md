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
