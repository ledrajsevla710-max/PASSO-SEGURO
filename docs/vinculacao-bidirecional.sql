-- Proposta de teste. Não aplicar antes de revisar todas as políticas clínicas.
begin;
alter table public.vinculos_profissionais add column iniciador_id uuid references auth.users(id);
alter table public.vinculos_profissionais add constraint ps_iniciador_participante check(iniciador_id is null or iniciador_id in (paciente_id,profissional_id));
-- Vínculos antigos permanecem intactos; pendências antigas exigem revisão.
create unique index ps_vinculo_aberto_unico on public.vinculos_profissionais(paciente_id,profissional_id) where status in ('pendente','ativo');
revoke insert,update,delete on public.vinculos_profissionais from public,anon,authenticated;
create function ps_privado.solicitar_vinculo(p_profissional uuid,p_convite uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare paciente uuid; profissional uuid; novo uuid;
begin
 if auth.uid() is null then raise exception 'Acesso não autorizado'; end if;
 if p_convite is null then
  paciente:=auth.uid(); profissional:=p_profissional;
  if not exists(select 1 from public.perfis_usuarios where id=paciente and tipo='paciente') or not exists(select 1 from public.catalogo_profissionais where id=profissional and publicado) then raise exception 'Solicitação indisponível'; end if;
 else
  profissional:=auth.uid();
  update ps_privado.convites_pacientes set utilizado_em=now() where codigo=p_convite and profissional_id=profissional and expira_em>now() and utilizado_em is null and revogado_em is null returning paciente_id into paciente;
  if not found then raise exception 'Convite indisponível'; end if;
 end if;
 if not exists(select 1 from public.profissionais where id=profissional and status='ativo') then raise exception 'Profissional indisponível'; end if;
 insert into public.vinculos_profissionais(paciente_id,profissional_id,iniciador_id,status) values(paciente,profissional,auth.uid(),'pendente') returning id into novo;
 return novo;
end $$;
create function ps_privado.responder_vinculo(p_id uuid,p_acao text) returns void
language plpgsql security definer set search_path='' as $$
declare v public.vinculos_profissionais%rowtype;
begin
 if auth.uid() is null then raise exception 'Acesso não autorizado'; end if;
 select * into v from public.vinculos_profissionais where id=p_id and auth.uid() in (paciente_id,profissional_id) for update;
 if not found then raise exception 'Vínculo indisponível'; end if;
 if p_acao in ('aceitar','recusar') and v.status='pendente' and v.iniciador_id is not null and v.iniciador_id<>auth.uid() then
  if p_acao='aceitar' and not exists(select 1 from public.profissionais where id=v.profissional_id and status='ativo') then raise exception 'Profissional indisponível'; end if;
  update public.vinculos_profissionais set status=case when p_acao='aceitar' then 'ativo' else 'rejeitado' end,resposta_em=now() where id=p_id;
 elsif p_acao='encerrar' and v.status in ('pendente','ativo') then
  update public.vinculos_profissionais set status='encerrado',encerrado_em=now() where id=p_id;
 else raise exception 'Transição não autorizada'; end if;
end $$;
revoke all on function ps_privado.solicitar_vinculo(uuid,uuid),ps_privado.responder_vinculo(uuid,text) from public,anon;
grant execute on function ps_privado.solicitar_vinculo(uuid,uuid),ps_privado.responder_vinculo(uuid,text) to authenticated;
create function public.solicitar_vinculo(p_profissional uuid,p_convite uuid) returns uuid language sql security invoker set search_path='' as $$ select ps_privado.solicitar_vinculo(p_profissional,p_convite) $$;
create function public.responder_vinculo(p_id uuid,p_acao text) returns void language sql security invoker set search_path='' as $$ select ps_privado.responder_vinculo(p_id,p_acao) $$;
revoke all on function public.solicitar_vinculo(uuid,uuid),public.responder_vinculo(uuid,text) from public,anon;
grant execute on function public.solicitar_vinculo(uuid,uuid),public.responder_vinculo(uuid,text) to authenticated;
commit;
