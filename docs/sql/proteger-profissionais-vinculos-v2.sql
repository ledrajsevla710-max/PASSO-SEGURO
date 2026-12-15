revoke all on public.profissionais, public.vinculos_profissionais from public, anon, authenticated;
grant select, insert on public.profissionais to authenticated;
grant select on public.vinculos_profissionais to authenticated;
grant insert (paciente_id, profissional_id, status, observacoes), update (status) on public.vinculos_profissionais to authenticated;
create schema if not exists ps_privado;
revoke all on schema ps_privado from public, anon;
grant usage on schema ps_privado to authenticated;
create function ps_privado.profissional_validado(alvo uuid) returns boolean language sql stable security definer set search_path='' as $fn$ select auth.uid() is not null and exists(select 1 from public.profissionais where id=alvo and status='ativo') $fn$;
revoke all on function ps_privado.profissional_validado(uuid) from public, anon;
grant execute on function ps_privado.profissional_validado(uuid) to authenticated;
alter policy vinculo_solicitar_paciente on public.vinculos_profissionais with check (paciente_id=auth.uid() and status='pendente' and ps_privado.profissional_validado(profissional_id));
create policy vinculo_encerrar_participante on public.vinculos_profissionais for update to authenticated using ((paciente_id=auth.uid() or profissional_id=auth.uid()) and status in ('pendente','ativo')) with check ((paciente_id=auth.uid() or profissional_id=auth.uid()) and status='encerrado');
create or replace function public.validar_alteracao_vinculo() returns trigger language plpgsql set search_path='' as $fn$
begin
if TG_OP='INSERT' then
new.status:='pendente'; new.consentimento_em:=now(); new.resposta_em:=null; new.encerrado_em:=null; return new;
end if;
if new.paciente_id is distinct from old.paciente_id or new.profissional_id is distinct from old.profissional_id or new.id is distinct from old.id then raise exception 'Participantes imutáveis'; end if;
new.consentimento_em:=old.consentimento_em; new.created_at:=old.created_at; new.observacoes:=old.observacoes;
if old.status in ('pendente','ativo') and new.status='encerrado' and auth.uid() in (old.paciente_id,old.profissional_id) then
new.resposta_em:=old.resposta_em; new.encerrado_em:=now(); return new;
end if;
if old.status='pendente' and new.status in ('ativo','rejeitado') and auth.uid()=old.profissional_id and exists(select 1 from public.profissionais p where p.id=auth.uid() and p.status='ativo') then
new.resposta_em:=now(); new.encerrado_em:=null; return new;
end if;
raise exception 'Transição não permitida';
end; $fn$;