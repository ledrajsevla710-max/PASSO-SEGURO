-- Exclusão de conta: preserva referências clínicas e bloqueia acesso imediatamente.
-- Nenhum usuário real é alterado pela instalação desta migração.
create table if not exists ps_privado.exclusoes_conta(
 usuario_id uuid primary key,
 email text not null,
 solicitado_em timestamptz not null default now(),
 estado text not null default 'solicitada' check(estado in ('solicitada','auth_excluida','auth_bloqueada','bloqueio_api')),
 atualizado_em timestamptz not null default now()
);
alter table ps_privado.exclusoes_conta enable row level security;
revoke all on ps_privado.exclusoes_conta from public,anon,authenticated;
grant usage on schema ps_privado to authenticated,service_role;
create or replace function ps_privado.conta_ativa()
returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is null or not exists(select 1 from ps_privado.exclusoes_conta where usuario_id=auth.uid());
$$;
revoke all on function ps_privado.conta_ativa() from public;
grant execute on function ps_privado.conta_ativa() to authenticated,service_role;
-- A política restritiva cobre Realtime, Storage e acesso direto de tabela.
drop policy if exists conta_encerrada_bloqueio on public.alteracoes;
create policy conta_encerrada_bloqueio on public.alteracoes as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.catalogo_profissionais;
create policy conta_encerrada_bloqueio on public.catalogo_profissionais as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.fotos_inspecao;
create policy conta_encerrada_bloqueio on public.fotos_inspecao as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.inspecoes;
create policy conta_encerrada_bloqueio on public.inspecoes as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.inspecoes_regioes;
create policy conta_encerrada_bloqueio on public.inspecoes_regioes as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.perfis_usuarios;
create policy conta_encerrada_bloqueio on public.perfis_usuarios as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.profissionais;
create policy conta_encerrada_bloqueio on public.profissionais as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.ps_administradores;
create policy conta_encerrada_bloqueio on public.ps_administradores as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.ps_auditoria_profissional;
create policy conta_encerrada_bloqueio on public.ps_auditoria_profissional as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.ps_autorizacoes_inspecao;
create policy conta_encerrada_bloqueio on public.ps_autorizacoes_inspecao as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.ps_orientacoes_profissionais;
create policy conta_encerrada_bloqueio on public.ps_orientacoes_profissionais as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on public.vinculos_profissionais;
create policy conta_encerrada_bloqueio on public.vinculos_profissionais as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
drop policy if exists conta_encerrada_bloqueio on storage.objects;
create policy conta_encerrada_bloqueio on storage.objects as restrictive for all to authenticated using ((select ps_privado.conta_ativa())) with check ((select ps_privado.conta_ativa()));
-- O hook cobre todas as RPCs da Data API, inclusive as que usam SECURITY DEFINER.
create or replace function public.ps_verificar_conta()
returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is not null then
  if not ps_privado.conta_ativa() then raise insufficient_privilege using message='Conta encerrada. Acesso indisponível.'; end if;
 end if;
end $$;
revoke all on function public.ps_verificar_conta() from public;
grant execute on function public.ps_verificar_conta() to anon,authenticated,service_role;

-- Somente o pedido confirmado pelo serviço permite a suspensão da própria conta;
-- mantém a regra administrativa original nas demais mudanças de estado.
create or replace function ps_privado.auditar_status_profissional()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status is distinct from old.status then
   if exists(select 1 from ps_privado.exclusoes_conta where usuario_id=old.id) then
    if new.status='suspenso' then return new; else raise exception 'Conta encerrada'; end if;
   end if;
   if auth.uid() is null or auth.uid()=old.id or not exists(select 1 from public.ps_administradores a where a.id=auth.uid()) then raise exception 'Decisão administrativa não autorizada'; end if;
   insert into public.ps_auditoria_profissional(administrador_id,profissional_id,status_anterior,status_novo) values(auth.uid(),old.id,old.status,new.status);
 end if;
 return new;
end $$;
create or replace function ps_privado.solicitar_exclusao_conta(p_usuario uuid)
returns text language plpgsql security definer set search_path='' as $$
declare v_email text; v_estado text; old_sub text;
begin
 if p_usuario is null then raise insufficient_privilege; end if;
 -- Serializa encerramentos para preservar pelo menos uma administração ativa.
 lock table public.ps_administradores in share row exclusive mode;
 select estado into v_estado from ps_privado.exclusoes_conta where usuario_id=p_usuario;
 if found then return v_estado; end if;
 select email into v_email from auth.users where id=p_usuario and deleted_at is null and email_confirmed_at is not null and (banned_until is null or banned_until<now());
 if v_email is null then raise insufficient_privilege using message='Conta não disponível.'; end if;
 if exists(select 1 from public.ps_administradores a where a.id=p_usuario and true) and not exists(
    select 1 from public.ps_administradores a join auth.users u on u.id=a.id where a.id<>p_usuario and true and u.deleted_at is null and u.email_confirmed_at is not null and (u.banned_until is null or u.banned_until<now()) and not exists(select 1 from ps_privado.exclusoes_conta e where e.usuario_id=a.id)
 ) then raise exception using errcode='P0001',message='ULTIMO_ADMIN'; end if;
 insert into ps_privado.exclusoes_conta(usuario_id,email) values(p_usuario,v_email);
 
 -- A revisão de retenção preserva registros clínicos; revoga compartilhamento e acesso.
 update public.profissionais set status='suspenso' where id=p_usuario and status<>'suspenso';
 update public.catalogo_profissionais set publicado=false where id=p_usuario;
 delete from ps_privado.catalogo_pacientes where id=p_usuario;
 -- O trigger de vínculos exige a identidade do participante. A função é exclusiva do serviço.
 old_sub:=current_setting('request.jwt.claim.sub',true);
 perform set_config('request.jwt.claim.sub',p_usuario::text,true);
 update public.vinculos_profissionais set status='encerrado' where (paciente_id=p_usuario or profissional_id=p_usuario) and status in ('pendente','ativo');
 perform set_config('request.jwt.claim.sub',coalesce(old_sub,''),true);
 update ps_privado.cuidadores set status='encerrado',encerrado_em=now() where status in ('pendente','ativo') and (paciente_id=p_usuario or cuidador_id=p_usuario or (status='pendente' and lower(btrim(email))=lower(btrim(v_email))));
 delete from ps_privado.push_cuidado_dispositivos where usuario_id=p_usuario;
 delete from public.ps_administradores where id=p_usuario;
 return 'solicitada';
end $$;
revoke all on function ps_privado.solicitar_exclusao_conta(uuid) from public,anon,authenticated;
grant execute on function ps_privado.solicitar_exclusao_conta(uuid) to service_role;
create or replace function public.ps_solicitar_exclusao_conta(p_usuario uuid)
returns text language sql security invoker set search_path='' as $$
 select ps_privado.solicitar_exclusao_conta(p_usuario);
$$;
revoke all on function public.ps_solicitar_exclusao_conta(uuid) from public,anon,authenticated;
grant execute on function public.ps_solicitar_exclusao_conta(uuid) to service_role;
create or replace function ps_privado.atualizar_exclusao_conta(p_usuario uuid,p_estado text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_estado not in ('auth_excluida','auth_bloqueada','bloqueio_api') then raise exception 'Estado inválido'; end if;
 update ps_privado.exclusoes_conta set estado=p_estado,atualizado_em=now() where usuario_id=p_usuario and estado<>'auth_excluida';
end $$;
revoke all on function ps_privado.atualizar_exclusao_conta(uuid,text) from public,anon,authenticated;
grant execute on function ps_privado.atualizar_exclusao_conta(uuid,text) to service_role;
create or replace function public.ps_atualizar_exclusao_conta(p_usuario uuid,p_estado text)
returns void language sql security invoker set search_path='' as $$
 select ps_privado.atualizar_exclusao_conta(p_usuario,p_estado);
$$;
revoke all on function public.ps_atualizar_exclusao_conta(uuid,text) from public,anon,authenticated;
grant execute on function public.ps_atualizar_exclusao_conta(uuid,text) to service_role;
create or replace function ps_privado.listar_exclusoes_conta()
returns table(usuario_id uuid,email text,solicitado_em timestamptz,estado text)
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not ps_privado.conta_ativa() or not exists(select 1 from public.ps_administradores a where a.id=auth.uid() and true) then raise insufficient_privilege; end if;
 return query select e.usuario_id,e.email,e.solicitado_em,e.estado from ps_privado.exclusoes_conta e order by e.solicitado_em desc limit 100;
end $$;
revoke all on function ps_privado.listar_exclusoes_conta() from public,anon;
grant execute on function ps_privado.listar_exclusoes_conta() to authenticated;
create or replace function public.ps_listar_exclusoes_conta()
returns table(usuario_id uuid,email text,solicitado_em timestamptz,estado text)
language sql security invoker set search_path='' as $$
 select * from ps_privado.listar_exclusoes_conta();
$$;
revoke all on function public.ps_listar_exclusoes_conta() from public,anon;
grant execute on function public.ps_listar_exclusoes_conta() to authenticated;
-- Não há hook anterior nos projetos no momento da instalação.
alter role authenticator set pgrst.db_pre_request = 'public.ps_verificar_conta';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
