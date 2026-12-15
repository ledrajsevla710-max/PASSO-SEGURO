-- Substitui a proposta de convites. Não executar a migração de convites.
begin;
create table ps_privado.catalogo_pacientes (
 id uuid primary key references public.perfis_usuarios(id) on delete cascade,
 autorizado_em timestamptz not null default now()
);
alter table ps_privado.catalogo_pacientes enable row level security;
revoke all on ps_privado.catalogo_pacientes from public,anon,authenticated;
create function ps_privado.publicar_paciente(p_publicar boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Acesso não autorizado'; end if;
 if p_publicar is false then delete from ps_privado.catalogo_pacientes where id=auth.uid(); return; end if;
 if p_publicar is distinct from true or not exists(select 1 from public.perfis_usuarios where id=auth.uid() and tipo='paciente') then raise exception 'Acesso não autorizado'; end if;
 insert into ps_privado.catalogo_pacientes(id) values(auth.uid()) on conflict(id) do nothing;
end $$;
create function ps_privado.buscar_pacientes(p_termo text) returns table(id uuid,nome text,cidade text,uf text)
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.profissionais p where p.id=auth.uid() and p.status='ativo') then raise exception 'Acesso não autorizado'; end if;
 if length(trim(coalesce(p_termo,'')))<3 then return; end if;
 return query select p.id,p.nome_completo,p.cidade,p.uf::text from public.perfis_usuarios p join ps_privado.catalogo_pacientes c on c.id=p.id where p.tipo='paciente' and position(lower(trim(p_termo)) in lower(concat_ws(' ',p.nome_completo,p.cidade,p.uf)))>0 order by p.nome_completo limit 50;
end $$;
create function ps_privado.visibilidade_paciente() returns boolean language sql security definer set search_path='' as $$ select auth.uid() is not null and exists(select 1 from ps_privado.catalogo_pacientes where id=auth.uid()) $$;
revoke all on function ps_privado.publicar_paciente(boolean),ps_privado.buscar_pacientes(text),ps_privado.visibilidade_paciente() from public,anon;
grant execute on function ps_privado.publicar_paciente(boolean),ps_privado.buscar_pacientes(text),ps_privado.visibilidade_paciente() to authenticated;
create function public.publicar_paciente(p_publicar boolean) returns void language sql security invoker set search_path='' as $$ select ps_privado.publicar_paciente(p_publicar) $$;
create function public.buscar_pacientes(p_termo text) returns table(id uuid,nome text,cidade text,uf text) language sql security invoker set search_path='' as $$ select * from ps_privado.buscar_pacientes(p_termo) $$;
create function public.visibilidade_paciente() returns boolean language sql security invoker set search_path='' as $$ select ps_privado.visibilidade_paciente() $$;
revoke all on function public.publicar_paciente(boolean),public.buscar_pacientes(text),public.visibilidade_paciente() from public,anon;
grant execute on function public.publicar_paciente(boolean),public.buscar_pacientes(text),public.visibilidade_paciente() to authenticated;
commit;
