-- Proposta de migração: validar em ambiente de teste antes de aplicar.
begin;
create table public.catalogo_profissionais (
 id uuid primary key references public.profissionais(id) on delete cascade,
 nome_exibicao text not null,
 especialidade text,
 cidade text,
 uf text,
 publicado boolean not null default false
);
alter table public.catalogo_profissionais enable row level security;
revoke all on public.catalogo_profissionais from public, anon, authenticated;
grant select on public.catalogo_profissionais to authenticated;
create policy catalogo_leitura on public.catalogo_profissionais for select to authenticated
 using (publicado or id = (select auth.uid()));
-- Publicação exclusivamente por função controlada; nenhum acesso a telefone ou registro.
create or replace function ps_privado.catalogo_publicar(p_publicado boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
 if auth.uid() is null then raise exception 'Autenticação necessária'; end if;
 if not p_publicado then
  update public.catalogo_profissionais set publicado=false where id=auth.uid();
  return;
 end if;
 insert into public.catalogo_profissionais(id,nome_exibicao,especialidade,cidade,uf,publicado)
 select id,nome_completo,especialidade,cidade,uf,true from public.profissionais
 where id=auth.uid() and status='ativo'
 on conflict(id) do update set nome_exibicao=excluded.nome_exibicao,especialidade=excluded.especialidade,cidade=excluded.cidade,uf=excluded.uf,publicado=true;
 if not found then raise exception 'Profissional não aprovado'; end if;
end $$;
revoke all on function ps_privado.catalogo_publicar(boolean) from public, anon;
grant usage on schema ps_privado to authenticated;
grant execute on function ps_privado.catalogo_publicar(boolean) to authenticated;
create function public.catalogo_publicar(p_publicado boolean) returns void
language sql security invoker set search_path='' as $$ select ps_privado.catalogo_publicar(p_publicado) $$;
revoke all on function public.catalogo_publicar(boolean) from public, anon;
grant execute on function public.catalogo_publicar(boolean) to authenticated;
create function ps_privado.catalogo_sincronizar() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.catalogo_profissionais set nome_exibicao=new.nome_completo, especialidade=new.especialidade, cidade=new.cidade, uf=new.uf, publicado=publicado and coalesce(new.status='ativo',false) where id=new.id;
 return new;
end $$;
revoke all on function ps_privado.catalogo_sincronizar() from public, anon, authenticated;
create trigger catalogo_sincronizar after update on public.profissionais for each row execute function ps_privado.catalogo_sincronizar();
commit;
