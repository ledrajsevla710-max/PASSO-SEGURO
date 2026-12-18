-- Solicitações de vínculo: push privado, reutilizando dispositivos e chaves existentes.
-- A migração não altera registros de paciente, permissões de vínculo ou autorizações clínicas.
alter table ps_privado.push_cuidado_dispositivos drop constraint push_cuidado_dispositivos_papel_check;
alter table ps_privado.push_cuidado_dispositivos add constraint push_cuidado_dispositivos_papel_check check (papel in ('paciente','cuidador','profissional'));
create or replace function ps_privado.push_papel_valido(p_usuario uuid,p_papel text) returns boolean language sql stable security definer set search_path='' as $$
 select case
 when p_papel='paciente' then exists(select 1 from public.perfis_usuarios p where p.id=p_usuario and p.tipo='paciente')
 when p_papel='cuidador' then exists(select 1 from ps_privado.cuidadores c where c.cuidador_id=p_usuario and c.status='ativo')
 when p_papel='profissional' then exists(select 1 from public.profissionais p where p.id=p_usuario and p.status='ativo')
 else false end
$$;
revoke all on function ps_privado.push_papel_valido(uuid,text) from public,anon,authenticated;
create table if not exists ps_privado.push_vinculo_envios(
 dispositivo_id uuid not null references ps_privado.push_cuidado_dispositivos(id) on delete cascade,
 vinculo_id uuid not null references public.vinculos_profissionais(id) on delete cascade,
 tentativas int not null default 1 check(tentativas between 1 and 3),
 proxima_tentativa timestamptz not null default now(),
 enviado_em timestamptz,
 primary key(dispositivo_id,vinculo_id)
);
alter table ps_privado.push_vinculo_envios enable row level security;
revoke all on ps_privado.push_vinculo_envios from public,anon,authenticated,service_role;

-- Reserva atômica por dispositivo/vínculo, sem envio duplicado em execuções concorrentes.
create or replace function public.ps_push_vinculos_pendentes() returns table(dispositivo_id uuid,vinculo_id uuid,endpoint text,p256dh text,segredo_auth text,tentativa int)
language sql security definer set search_path='' as $$
 with due as (
  select d.id as dispositivo_id,v.id as vinculo_id,d.endpoint,d.p256dh,d.segredo_auth
  from public.vinculos_profissionais v
  join public.profissionais p on p.id=v.profissional_id and p.status='ativo'
  join ps_privado.push_cuidado_dispositivos d on d.usuario_id=p.id and d.papel='profissional'
  left join ps_privado.push_vinculo_envios e on e.dispositivo_id=d.id and e.vinculo_id=v.id
  where v.status='pendente' and v.iniciador_id=v.paciente_id
  and (e.dispositivo_id is null or (e.enviado_em is null and e.tentativas<3 and e.proxima_tentativa<=now()))
  order by v.created_at,d.id limit 25
 ), claims as (
  insert into ps_privado.push_vinculo_envios as e(dispositivo_id,vinculo_id,proxima_tentativa)
  select d.dispositivo_id,d.vinculo_id,now()+interval '5 minutes' from due d
  on conflict (dispositivo_id,vinculo_id) do update
    set tentativas=e.tentativas+1,proxima_tentativa=now()+interval '5 minutes'
    where e.enviado_em is null and e.tentativas<3 and e.proxima_tentativa<=now()
  returning e.dispositivo_id,e.vinculo_id,e.tentativas
 )
 select d.dispositivo_id,d.vinculo_id,d.endpoint,d.p256dh,d.segredo_auth,c.tentativas
 from due d join claims c using(dispositivo_id,vinculo_id)
$$;

create or replace function public.ps_push_vinculo_revalidar(p_dispositivo uuid,p_vinculo uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.vinculos_profissionais v
 join public.profissionais p on p.id=v.profissional_id and p.status='ativo'
 join ps_privado.push_cuidado_dispositivos d on d.usuario_id=p.id and d.papel='profissional'
 where v.id=p_vinculo and d.id=p_dispositivo and v.status='pendente' and v.iniciador_id=v.paciente_id)
$$;

create or replace function public.ps_push_vinculo_resultado(p_dispositivo uuid,p_vinculo uuid,p_tentativa int,p_sucesso boolean) returns void
language sql security definer set search_path='' as $$
 update ps_privado.push_vinculo_envios
 set enviado_em=case when p_sucesso then now() else null end,
 proxima_tentativa=now()+interval '2 minutes'
 where dispositivo_id=p_dispositivo and vinculo_id=p_vinculo and tentativas=p_tentativa and enviado_em is null
$$;

revoke all on function public.ps_push_vinculos_pendentes(),public.ps_push_vinculo_revalidar(uuid,uuid),public.ps_push_vinculo_resultado(uuid,uuid,int,boolean) from public,anon,authenticated;
grant execute on function public.ps_push_vinculos_pendentes(),public.ps_push_vinculo_revalidar(uuid,uuid),public.ps_push_vinculo_resultado(uuid,uuid,int,boolean) to service_role;

-- O POST é enfileirado após o commit; sem dados de paciente no corpo. Cron existente é fallback.
create or replace function ps_privado.disparar_push_vinculo() returns trigger language plpgsql security definer set search_path='' as $$
declare token text;
begin
 if new.status='pendente' and new.iniciador_id=new.paciente_id
 and exists(select 1 from public.profissionais p join ps_privado.push_cuidado_dispositivos d on d.usuario_id=p.id and d.papel='profissional' where p.id=new.profissional_id and p.status='ativo') then
  begin
   select decrypted_secret into token from vault.decrypted_secrets where name='ps_cuidado_cron_token';
   if token is not null then
    perform net.http_post(url:='https://mzswyxklinbgkfqiatnc.supabase.co/functions/v1/ps-cuidado-push',
      body:=jsonb_build_object('tipo','vinculo'),headers:=jsonb_build_object('Content-Type','application/json','x-ps-cron-token',token),timeout_milliseconds:=15000);
   end if;
  exception when others then null; -- a solicitação continua registrada mesmo se o push falhar
  end;
 end if;
 return new;
end $$;
revoke all on function ps_privado.disparar_push_vinculo() from public,anon,authenticated;
drop trigger if exists ps_disparar_push_vinculo on public.vinculos_profissionais;
create trigger ps_disparar_push_vinculo after insert on public.vinculos_profissionais for each row execute function ps_privado.disparar_push_vinculo();
