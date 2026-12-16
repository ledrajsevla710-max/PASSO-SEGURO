begin;
create table if not exists ps_privado.cuidadores (
 id uuid primary key default gen_random_uuid(),
 paciente_id uuid not null references public.perfis_usuarios(id) on delete cascade,
 email text not null check(char_length(email)<=254),
 cuidador_id uuid references auth.users(id) on delete cascade,
 status text not null default 'pendente' check(status in ('pendente','ativo','encerrado')),
 criado_em timestamptz not null default now(),
 aceito_em timestamptz,
 encerrado_em timestamptz
);
create unique index if not exists ps_um_cuidador_vigente on ps_privado.cuidadores(paciente_id) where status in ('ativo','pendente');
create index if not exists ps_cuidadores_cuidador on ps_privado.cuidadores(cuidador_id) where status='ativo';
create table if not exists ps_privado.lembretes_config (
 paciente_id uuid primary key references public.perfis_usuarios(id) on delete cascade,
 fuso text not null default 'America/Fortaleza',
 paciente1 time not null default '08:00',paciente2 time not null default '12:00',
 cuidador1 time not null default '15:00',cuidador2 time not null default '18:00',
 check(paciente1>=time '06:00' and paciente1<paciente2 and paciente2<cuidador1 and cuidador1<cuidador2 and cuidador2<=time '21:00')
);
alter table ps_privado.cuidadores enable row level security;
alter table ps_privado.lembretes_config enable row level security;
revoke all on ps_privado.cuidadores,ps_privado.lembretes_config from public,anon,authenticated;
create or replace function ps_privado.email_verificado() returns text language sql stable security definer set search_path='' as $$
 select lower(btrim(email)) from auth.users where id=auth.uid() and email_confirmed_at is not null
$$;
create or replace function ps_privado.inspecao_registrada_no_dia(p_paciente uuid,p_dia date,p_fuso text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.inspecoes i where i.paciente_id=p_paciente and i.data_inspecao>=p_dia::timestamp at time zone p_fuso and i.data_inspecao<(p_dia+1)::timestamp at time zone p_fuso)
$$;
create or replace function ps_privado.meu_cuidador() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'convite',(select jsonb_build_object('id',c.id,'email',c.email,'status',case when c.status='pendente' and c.criado_em<now()-interval '7 days' then 'expirado' else c.status end) from ps_privado.cuidadores c where c.paciente_id=p.id and c.status in ('pendente','ativo')),
 'fuso',coalesce(l.fuso,'America/Fortaleza'),'paciente1',coalesce(l.paciente1,time '08:00'),'paciente2',coalesce(l.paciente2,time '12:00'),'cuidador1',coalesce(l.cuidador1,time '15:00'),'cuidador2',coalesce(l.cuidador2,time '18:00'),
 'registrada',ps_privado.inspecao_registrada_no_dia(p.id,(now() at time zone coalesce(l.fuso,'America/Fortaleza'))::date,coalesce(l.fuso,'America/Fortaleza')))
 from public.perfis_usuarios p left join ps_privado.lembretes_config l on l.paciente_id=p.id where p.id=auth.uid() and p.tipo='paciente'
$$;
create or replace function ps_privado.convidar_cuidador(p_email text) returns uuid language plpgsql security definer set search_path='' as $$
declare e text:=lower(btrim(p_email)); novo uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.perfis_usuarios where id=auth.uid() and tipo='paciente') then raise exception 'Acesso não autorizado' using errcode='42501'; end if;
 if e is null or char_length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or e=ps_privado.email_verificado() then raise exception 'Informe um e-mail válido, diferente do seu.';end if;
 update ps_privado.cuidadores set status='encerrado',encerrado_em=now() where paciente_id=auth.uid() and status='pendente' and criado_em<now()-interval '7 days';
 if exists(select 1 from ps_privado.cuidadores where paciente_id=auth.uid() and status in ('pendente','ativo')) then raise exception 'Já existe cuidador ou convite vigente.'; end if;
 insert into ps_privado.cuidadores(paciente_id,email) values(auth.uid(),e) returning id into novo;return novo;
end $$;
create or replace function ps_privado.encerrar_cuidador(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update ps_privado.cuidadores set status='encerrado',encerrado_em=now() where id=p_id and status in ('pendente','ativo') and auth.uid() is not null and (paciente_id=auth.uid() or cuidador_id=auth.uid());
 if not found then raise exception 'Acesso não autorizado' using errcode='42501';end if;
end $$;
create or replace function ps_privado.painel_cuidador() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'nome',p.nome_completo,'status',c.status,'registrada',case when c.status='ativo' then ps_privado.inspecao_registrada_no_dia(p.id,(now() at time zone coalesce(l.fuso,'America/Fortaleza'))::date,coalesce(l.fuso,'America/Fortaleza')) end) order by c.criado_em desc),'[]'::jsonb)
 from ps_privado.cuidadores c join public.perfis_usuarios p on p.id=c.paciente_id left join ps_privado.lembretes_config l on l.paciente_id=p.id
 where auth.uid() is not null and ((c.status='ativo' and c.cuidador_id=auth.uid()) or (c.status='pendente' and c.criado_em>=now()-interval '7 days' and c.email=ps_privado.email_verificado()));
$$;
create or replace function ps_privado.aceitar_cuidador(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 update ps_privado.cuidadores set status='ativo',cuidador_id=auth.uid(),aceito_em=now() where id=p_id and status='pendente' and criado_em>=now()-interval '7 days' and email=ps_privado.email_verificado() and paciente_id<>auth.uid();
 if not found then raise exception 'Convite indisponível para esta conta.' using errcode='42501';end if;
end $$;
create or replace function ps_privado.salvar_horarios_cuidado(p_fuso text,p_paciente1 time,p_paciente2 time,p_cuidador1 time,p_cuidador2 time) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.perfis_usuarios where id=auth.uid() and tipo='paciente') then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 if not exists(select 1 from pg_catalog.pg_timezone_names where name=p_fuso) then raise exception 'Fuso inválido';end if;
 insert into ps_privado.lembretes_config values(auth.uid(),p_fuso,p_paciente1,p_paciente2,p_cuidador1,p_cuidador2)
 on conflict(paciente_id) do update set fuso=excluded.fuso,paciente1=excluded.paciente1,paciente2=excluded.paciente2,cuidador1=excluded.cuidador1,cuidador2=excluded.cuidador2;
end $$;
create or replace function ps_privado.destino_cuidador() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and not exists(select 1 from public.perfis_usuarios where id=auth.uid()) and exists(select 1 from ps_privado.cuidadores c where (c.status='ativo' and c.cuidador_id=auth.uid()) or (c.status='pendente' and c.criado_em>=now()-interval '7 days' and c.email=ps_privado.email_verificado()))
$$;
create or replace function public.ps_meu_cuidador() returns jsonb language sql set search_path='' as $$select ps_privado.meu_cuidador()$$;
create or replace function public.ps_convidar_cuidador(p_email text) returns uuid language sql set search_path='' as $$select ps_privado.convidar_cuidador(p_email)$$;
create or replace function public.ps_encerrar_cuidador(p_id uuid) returns void language sql set search_path='' as $$select ps_privado.encerrar_cuidador(p_id)$$;
create or replace function public.ps_painel_cuidador() returns jsonb language sql set search_path='' as $$select ps_privado.painel_cuidador()$$;
create or replace function public.ps_aceitar_cuidador(p_id uuid) returns void language sql set search_path='' as $$select ps_privado.aceitar_cuidador(p_id)$$;
create or replace function public.ps_salvar_horarios_cuidado(p_fuso text,p_paciente1 time,p_paciente2 time,p_cuidador1 time,p_cuidador2 time) returns void language sql set search_path='' as $$select ps_privado.salvar_horarios_cuidado(p_fuso,p_paciente1,p_paciente2,p_cuidador1,p_cuidador2)$$;
create or replace function public.ps_destino_cuidador() returns boolean language sql set search_path='' as $$select ps_privado.destino_cuidador()$$;
revoke all on function ps_privado.email_verificado(),ps_privado.inspecao_registrada_no_dia(uuid,date,text) from public,anon,authenticated;
revoke all on function ps_privado.meu_cuidador(),ps_privado.convidar_cuidador(text),ps_privado.encerrar_cuidador(uuid),ps_privado.painel_cuidador(),ps_privado.aceitar_cuidador(uuid),ps_privado.salvar_horarios_cuidado(text,time,time,time,time),ps_privado.destino_cuidador(),public.ps_meu_cuidador(),public.ps_convidar_cuidador(text),public.ps_encerrar_cuidador(uuid),public.ps_painel_cuidador(),public.ps_aceitar_cuidador(uuid),public.ps_salvar_horarios_cuidado(text,time,time,time,time),public.ps_destino_cuidador() from public,anon,authenticated;
grant execute on function ps_privado.meu_cuidador(),ps_privado.convidar_cuidador(text),ps_privado.encerrar_cuidador(uuid),ps_privado.painel_cuidador(),ps_privado.aceitar_cuidador(uuid),ps_privado.salvar_horarios_cuidado(text,time,time,time,time),ps_privado.destino_cuidador(),public.ps_meu_cuidador(),public.ps_convidar_cuidador(text),public.ps_encerrar_cuidador(uuid),public.ps_painel_cuidador(),public.ps_aceitar_cuidador(uuid),public.ps_salvar_horarios_cuidado(text,time,time,time,time),public.ps_destino_cuidador() to authenticated;
commit;
