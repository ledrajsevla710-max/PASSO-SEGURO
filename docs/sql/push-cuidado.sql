-- Push privado. Chaves e credenciais são geradas no servidor; nunca no repositório.
begin;
create table if not exists ps_privado.push_cuidado_dispositivos(
 id uuid primary key default gen_random_uuid(), usuario_id uuid not null references auth.users(id) on delete cascade,
 papel text not null check(papel in ('paciente','cuidador')),
 endpoint text not null unique, p256dh text not null, segredo_auth text not null, atualizado_em timestamptz not null default now()
);
create table if not exists ps_privado.push_cuidado_envios(
 dispositivo_id uuid not null references ps_privado.push_cuidado_dispositivos(id) on delete cascade,
 paciente_id uuid not null references public.perfis_usuarios(id) on delete cascade,
 dia date not null,slot int not null check(slot between 1 and 4), criado_em timestamptz not null default now(),
 primary key(dispositivo_id,paciente_id,dia,slot)
);
alter table ps_privado.push_cuidado_dispositivos enable row level security;
alter table ps_privado.push_cuidado_envios enable row level security;
revoke all on ps_privado.push_cuidado_dispositivos,ps_privado.push_cuidado_envios from public,anon,authenticated;
-- Servidor só envia para provedores conhecidos, HTTPS, sem portas, redirecionamentos ou URLs arbitrárias.
create or replace function ps_privado.push_endpoint_valido(e text) returns boolean language sql immutable set search_path='' as $$
 select char_length(e) between 20 and 2048 and e ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/[^[:space:]#]+$'
$$;
create or replace function ps_privado.push_papel_valido(p_usuario uuid,p_papel text) returns boolean language sql stable security definer set search_path='' as $$
 select case when p_papel='paciente' then exists(select 1 from public.perfis_usuarios p where p.id=p_usuario and p.tipo='paciente')
 when p_papel='cuidador' then exists(select 1 from ps_privado.cuidadores c where c.cuidador_id=p_usuario and c.status='ativo') else false end
$$;
create or replace function ps_privado.registrar_push_cuidado(p_papel text,p_endpoint text,p_p256dh text,p_auth text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not ps_privado.push_papel_valido(auth.uid(),p_papel) then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 if not ps_privado.push_endpoint_valido(p_endpoint) or p_p256dh !~ '^[A-Za-z0-9_-]{87,90}$' or p_auth !~ '^[A-Za-z0-9_-]{22,24}$' then raise exception 'Dispositivo inválido';end if;
 -- Não permite que uma conta sobrescreva outra conta em aparelho compartilhado.
 insert into ps_privado.push_cuidado_dispositivos(usuario_id,papel,endpoint,p256dh,segredo_auth) values(auth.uid(),p_papel,p_endpoint,p_p256dh,p_auth)
 on conflict(endpoint) do update set papel=excluded.papel,p256dh=excluded.p256dh,segredo_auth=excluded.segredo_auth,atualizado_em=now()
 where ps_privado.push_cuidado_dispositivos.usuario_id=auth.uid();
 if not found then raise exception 'Inscrição de outro usuário'; end if;
end $$;
create or replace function ps_privado.remover_push_cuidado(p_endpoint text) returns void language sql security definer set search_path='' as $$
 delete from ps_privado.push_cuidado_dispositivos where usuario_id=auth.uid() and endpoint=p_endpoint
$$;
create or replace function ps_privado.estado_push_cuidado(p_endpoint text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from ps_privado.push_cuidado_dispositivos where usuario_id=auth.uid() and endpoint=p_endpoint)
$$;
-- Token de execução agendada privado, criado sem retornar seu valor.
do $$ begin
 if not exists(select 1 from vault.secrets where name='ps_cuidado_cron_token') then
  perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'ps_cuidado_cron_token');
 end if;
end $$;
create or replace function public.ps_push_config_servidor() returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object('token',(select decrypted_secret from vault.decrypted_secrets where name='ps_cuidado_cron_token'),'publicKey',(select decrypted_secret from vault.decrypted_secrets where name='ps_cuidado_vapid_public'),'privateKey',(select decrypted_secret from vault.decrypted_secrets where name='ps_cuidado_vapid_private'))
$$;
-- Service role only. Uses definer because Vault isn't exposed to API roles.
alter function public.ps_push_config_servidor() security definer;
create or replace function public.ps_push_iniciar_chaves(p_public text,p_private text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(74351026);
 if not exists(select 1 from vault.secrets where name='ps_cuidado_vapid_private') then
  perform vault.create_secret(p_public,'ps_cuidado_vapid_public');
  perform vault.create_secret(p_private,'ps_cuidado_vapid_private');
 end if;
end $$;
create or replace function ps_privado.chave_publica_push() returns text language sql stable security definer set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='ps_cuidado_vapid_public' and auth.uid() is not null
$$;
create or replace function public.ps_push_chave_publica() returns text language sql set search_path='' as $$select ps_privado.chave_publica_push()$$;
create or replace function public.ps_registrar_push_cuidado(p_papel text,p_endpoint text,p_p256dh text,p_auth text) returns void language sql set search_path='' as $$select ps_privado.registrar_push_cuidado(p_papel,p_endpoint,p_p256dh,p_auth)$$;
create or replace function public.ps_remover_push_cuidado(p_endpoint text) returns void language sql set search_path='' as $$select ps_privado.remover_push_cuidado(p_endpoint)$$;
create or replace function public.ps_estado_push_cuidado(p_endpoint text) returns boolean language sql set search_path='' as $$select ps_privado.estado_push_cuidado(p_endpoint)$$;
-- Claims slots only during a 20-minute window, once per device/patient/day;
-- no backlog of old reminders.
create or replace function public.ps_push_cuidado_pendentes() returns table(dispositivo_id uuid,paciente_id uuid,dia date,slot int,papel text,endpoint text,p256dh text,segredo_auth text) language sql security definer set search_path='' as $$
 with destinatarios as (
 select d.id as dispositivo_id,p.id as paciente_id,d.papel,d.endpoint,d.p256dh,d.segredo_auth
 from ps_privado.push_cuidado_dispositivos d join public.perfis_usuarios p on p.id=d.usuario_id and p.tipo='paciente' where d.papel='paciente'
 union all
 select d.id,c.paciente_id,d.papel,d.endpoint,d.p256dh,d.segredo_auth from ps_privado.push_cuidado_dispositivos d join ps_privado.cuidadores c on c.cuidador_id=d.usuario_id and c.status='ativo' where d.papel='cuidador'
 ), horarios as (
 select d.*,coalesce(l.fuso,'America/Fortaleza') as fuso,(now() at time zone coalesce(l.fuso,'America/Fortaleza')) as local_now,s.slot,s.hora
 from destinatarios d left join ps_privado.lembretes_config l on l.paciente_id=d.paciente_id
 cross join lateral (values (1,coalesce(l.paciente1,time '08:00')),(2,coalesce(l.paciente2,time '12:00')),(3,coalesce(l.cuidador1,time '15:00')),(4,coalesce(l.cuidador2,time '18:00'))) s(slot,hora)
 where (d.papel='paciente' and s.slot in(1,2)) or (d.papel='cuidador' and s.slot in(3,4))
 ), due as (
 select h.*,h.local_now::date as dia from horarios h
 where h.local_now>=h.local_now::date+h.hora and h.local_now<h.local_now::date+h.hora+interval '20 minutes'
 and not ps_privado.inspecao_registrada_no_dia(h.paciente_id,h.local_now::date,h.fuso)
 and not exists(select 1 from ps_privado.push_cuidado_envios e where e.dispositivo_id=h.dispositivo_id and e.paciente_id=h.paciente_id and e.dia=h.local_now::date and e.slot=h.slot)
 limit 100
 ), claims as (
 insert into ps_privado.push_cuidado_envios(dispositivo_id,paciente_id,dia,slot)
 select d.dispositivo_id,d.paciente_id,d.dia,d.slot from due d on conflict do nothing
 returning push_cuidado_envios.dispositivo_id,push_cuidado_envios.paciente_id,push_cuidado_envios.dia,push_cuidado_envios.slot
 )
 select d.dispositivo_id,d.paciente_id,d.dia,d.slot,d.papel,d.endpoint,d.p256dh,d.segredo_auth from due d join claims c using(dispositivo_id,paciente_id,dia,slot)
$$;
create or replace function public.ps_push_cuidado_revalidar(p_dispositivo uuid,p_paciente uuid,p_dia date) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from ps_privado.push_cuidado_dispositivos d left join ps_privado.lembretes_config l on l.paciente_id=p_paciente
 where d.id=p_dispositivo and ((d.papel='paciente' and d.usuario_id=p_paciente) or (d.papel='cuidador' and exists(select 1 from ps_privado.cuidadores c where c.paciente_id=p_paciente and c.cuidador_id=d.usuario_id and c.status='ativo')))
 and p_dia=(now() at time zone coalesce(l.fuso,'America/Fortaleza'))::date and not ps_privado.inspecao_registrada_no_dia(p_paciente,p_dia,coalesce(l.fuso,'America/Fortaleza')))
$$;
create or replace function public.ps_push_cuidado_expirar(p_dispositivo uuid) returns void language sql security definer set search_path='' as $$delete from ps_privado.push_cuidado_dispositivos where id=p_dispositivo$$;
revoke all on function ps_privado.push_endpoint_valido(text),ps_privado.push_papel_valido(uuid,text) from public,anon,authenticated;
revoke all on function ps_privado.registrar_push_cuidado(text,text,text,text),ps_privado.remover_push_cuidado(text),ps_privado.estado_push_cuidado(text),ps_privado.chave_publica_push(),public.ps_push_chave_publica(),public.ps_registrar_push_cuidado(text,text,text,text),public.ps_remover_push_cuidado(text),public.ps_estado_push_cuidado(text) from public,anon,authenticated;
grant execute on function ps_privado.registrar_push_cuidado(text,text,text,text),ps_privado.remover_push_cuidado(text),ps_privado.estado_push_cuidado(text),ps_privado.chave_publica_push(),public.ps_push_chave_publica(),public.ps_registrar_push_cuidado(text,text,text,text),public.ps_remover_push_cuidado(text),public.ps_estado_push_cuidado(text) to authenticated;
revoke all on function public.ps_push_config_servidor(),public.ps_push_iniciar_chaves(text,text),public.ps_push_cuidado_pendentes(),public.ps_push_cuidado_revalidar(uuid,uuid,date),public.ps_push_cuidado_expirar(uuid) from public,anon,authenticated;
grant execute on function public.ps_push_config_servidor(),public.ps_push_iniciar_chaves(text,text),public.ps_push_cuidado_pendentes(),public.ps_push_cuidado_revalidar(uuid,uuid,date),public.ps_push_cuidado_expirar(uuid) to service_role;
commit;
