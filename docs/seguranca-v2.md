# Segurança V2 — revisão de políticas
Revisão de metadados das políticas públicas em 15/12/2026. Nenhum registro de paciente consultado ou modificado.
## Bloqueadores
- A política de seleção de profissionais permite somente o próprio registro. O predicado de inserção de vínculo consulta profissionais ativos e pode falhar para pacientes por causa dessa restrição.
- A política de resposta profissional não garante imutabilidade de paciente_id. Não liberar o fluxo antes de restringir colunas e transições.
- Não existe política de encerramento pelo paciente.
- Inspeções, alterações e fotos são atualmente restritas ao proprietário; manter assim até validar autorização compartilhada.
- Metadados editáveis do Auth não são fonte de autorização. Aprovação institucional deve ser controlada pelo servidor.
## Plano de teste em ambiente isolado
Usar somente contas e dados fictícios: paciente A, paciente B, profissional pendente, profissional ativo, cuidador e administrador.
1. A não consulta registros de B.
2. Profissional pendente não acessa pacientes nem aprova a própria conta.
3. Profissional ativo sem vínculo não acessa dados clínicos.
4. Vínculo pendente não libera acesso.
5. Aceitação não permite alterar identificadores ou consentimento.
6. Revogação impede novas consultas e emissão de URLs de fotos; avaliar janela de validade das URLs já emitidas.
7. Cadastro e inspeção não geram duplicações nem registros parciais silenciosos.
8. Validar leitor de tela, teclado e contraste.
## Liberação
Criar ambiente separado, preparar alterações versionadas, testar RLS com papéis reais, revisar privacidade e obter validação institucional antes de aplicar ao banco de produção. Não publicar dados reais em ambiente de demonstração.
