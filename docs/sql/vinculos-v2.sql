-- RASCUNHO: não executar em produção antes de testes com identidades fictícias.
-- Não concede acesso a registros clínicos.
begin;
create or replace function public.ps_validar_transicao_vinculo()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if new.paciente_id is distinct from old.paciente_id or new.profissional_id is distinct from old.profissional_id or new.id is distinct from old.id then
   raise exception 'Participantes do vínculo são imutáveis';
 end if;
 if old.status = 'pendente' and new.status in ('ativo','rejeitado') and (select auth.uid()) = old.profissional_id and exists(select 1 from public.profissionais p where p.id=old.profissional_id and p.status='ativo') then
   new.resposta_em := now();
 elsif old.status in ('pendente','ativo') and new.status='encerrado' and (select auth.uid())=old.paciente_id then
   new.encerrado_em := now();
 elsif old.status='ativo' and new.status='encerrado' and (select auth.uid())=old.profissional_id then
   new.encerrado_em := now();
 else
   raise exception 'Transição não autorizada';
 end if;
 new.consentimento_em := old.consentimento_em;
 new.created_at := old.created_at;
 return new;
end;
$$;
drop trigger if exists ps_validar_transicao on public.vinculos_profissionais;
create trigger ps_validar_transicao before update on public.vinculos_profissionais for each row execute function public.ps_validar_transicao_vinculo();
-- Política adicional para revogação pelo paciente; trigger restringe transições.
create policy ps_paciente_revoga on public.vinculos_profissionais for update to authenticated
using ((select auth.uid())=paciente_id and status in ('pendente','ativo'))
with check ((select auth.uid())=paciente_id and status='encerrado');
-- Revisar todas as políticas existentes, privilégios de coluna, inserção,
-- consentimento versionado, catálogo e duplicidade antes de aplicar.
rollback;
-- rollback deliberado: este arquivo é um rascunho de revisão, não uma migração.
