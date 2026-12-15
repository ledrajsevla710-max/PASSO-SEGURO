-- Proposta para ambiente de teste; depende do catálogo validado.
begin;
create table ps_privado.convites_pacientes (
 codigo uuid primary key default gen_random_uuid(),
 paciente_id uuid not null references public.perfis_usuarios(id) on delete cascade,
 profissional_id uuid not null references public.profissionais(id) on delete cascade,
 criado_em timestamptz not null default now(),
 expira_em timestamptz not null default (now()+interval '24 hours'),
 utilizado_em timestamptz,
 revogado_em timestamptz,
 check (paciente_id <> profissional_id)
);
alter table ps_privado.convites_pacientes enable row level security;
revoke all on ps_privado.convites_pacientes from public, anon, authenticated;
create function ps_privado.gerar_convite(p_profissional uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare novo uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.perfis_usuarios where id=auth.uid() and tipo='paciente') then raise exception 'Acesso não autorizado'; end if;
 if p_profissional=auth.uid() or not exists(select 1 from public.catalogo_profissionais c join public.profissionais p on p.id=c.id where c.id=p_profissional and c.publicado and p.status='ativo') then raise exception 'Profissional indisponível'; end if;
 insert into ps_privado.convites_pacientes(paciente_id,profissional_id) values(auth.uid(),p_profissional) returning codigo into novo;
 return novo;
end $$;
create function ps_privado.revogar_convite(p_codigo uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Acesso não autorizado'; end if;
 update ps_privado.convites_pacientes set revogado_em=now() where codigo=p_codigo and paciente_id=auth.uid() and utilizado_em is null and revogado_em is null;
 if not found then raise exception 'Convite indisponível'; end if;
end $$;
revoke all on function ps_privado.gerar_convite(uuid),ps_privado.revogar_convite(uuid) from public,anon;
grant execute on function ps_privado.gerar_convite(uuid),ps_privado.revogar_convite(uuid) to authenticated;
create function public.gerar_convite(p_profissional uuid) returns uuid language sql security invoker set search_path='' as $$ select ps_privado.gerar_convite(p_profissional) $$;
create function public.revogar_convite(p_codigo uuid) returns void language sql security invoker set search_path='' as $$ select ps_privado.revogar_convite(p_codigo) $$;
revoke all on function public.gerar_convite(uuid),public.revogar_convite(uuid) from public,anon;
grant execute on function public.gerar_convite(uuid),public.revogar_convite(uuid) to authenticated;
commit;
