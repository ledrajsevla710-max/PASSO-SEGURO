-- Revisão 59: descoberta profissional automática + preferência do paciente
-- e correção de convite pendente. Não altera vínculos nem autorizações clínicas.
create or replace function ps_privado.catalogo_sincronizar() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status='ativo' then
  insert into public.catalogo_profissionais(id,nome_exibicao,especialidade,cidade,uf,publicado)
  values(new.id,new.nome_completo,new.especialidade,new.cidade,new.uf,true)
  on conflict(id) do update set nome_exibicao=excluded.nome_exibicao,especialidade=excluded.especialidade,cidade=excluded.cidade,uf=excluded.uf,publicado=true;
 else
  update public.catalogo_profissionais set publicado=false where id=new.id;
 end if;
 return new;
end $$;
drop trigger if exists catalogo_sincronizar on public.profissionais;
create trigger catalogo_sincronizar after insert or update of status,nome_completo,especialidade,cidade,uf
 on public.profissionais for each row execute function ps_privado.catalogo_sincronizar();
insert into public.catalogo_profissionais(id,nome_exibicao,especialidade,cidade,uf,publicado)
 select id,nome_completo,especialidade,cidade,uf,true from public.profissionais where status='ativo'
 on conflict(id) do update set nome_exibicao=excluded.nome_exibicao,especialidade=excluded.especialidade,cidade=excluded.cidade,uf=excluded.uf,publicado=true;
update public.catalogo_profissionais c set publicado=false where not exists(select 1 from public.profissionais p where p.id=c.id and p.status='ativo');

-- Compatibilidade com clientes antigos. A aprovação administrativa governa a visibilidade.
create or replace function ps_privado.catalogo_publicar(p_publicado boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_publicado is distinct from true then raise exception 'Visibilidade definida pela administração.' using errcode='42501';end if;
 insert into public.catalogo_profissionais(id,nome_exibicao,especialidade,cidade,uf,publicado)
  select id,nome_completo,especialidade,cidade,uf,true from public.profissionais where id=auth.uid() and status='ativo'
  on conflict(id) do update set nome_exibicao=excluded.nome_exibicao,especialidade=excluded.especialidade,cidade=excluded.cidade,uf=excluded.uf,publicado=true;
 if not found then raise exception 'Profissional não aprovado' using errcode='42501';end if;
end $$;
drop policy if exists catalogo_leitura on public.catalogo_profissionais;
create policy catalogo_leitura on public.catalogo_profissionais for select to authenticated
 using ((id=(select auth.uid())) or (publicado and exists(select 1 from public.perfis_usuarios p where p.id=(select auth.uid()) and p.tipo='paciente')));
alter table public.catalogo_profissionais enable row level security;
revoke all on public.catalogo_profissionais from anon;
grant select on public.catalogo_profissionais to authenticated;

-- A preferência não é um papel/permissão de acesso. Só se aplica no primeiro INSERT
-- de um perfil paciente que escolheu a opção no cadastro; não republica perfis existentes.
create or replace function ps_privado.catalogo_paciente_novo() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.tipo='paciente' and exists(select 1 from auth.users u where u.id=new.id and u.raw_user_meta_data->'catalogo_paciente'='true'::jsonb) then
  insert into ps_privado.catalogo_pacientes(id) values(new.id) on conflict(id) do nothing;
 end if;
 return new;
end $$;
drop trigger if exists ps_catalogo_paciente_novo on public.perfis_usuarios;
create trigger ps_catalogo_paciente_novo after insert on public.perfis_usuarios
 for each row execute function ps_privado.catalogo_paciente_novo();
revoke all on function ps_privado.catalogo_paciente_novo() from public,anon,authenticated;

-- Corrigir ou renovar convite (somente o paciente dono, ainda pendente).
create or replace function ps_privado.corrigir_convite_cuidador(p_id uuid,p_email text) returns void
language plpgsql security definer set search_path='' as $$
declare e text:=lower(btrim(p_email));
begin
 if auth.uid() is null or e is null or char_length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or e=ps_privado.email_verificado() then
  raise exception 'E-mail inválido.';
 end if;
 update ps_privado.cuidadores set email=e,criado_em=now() where id=p_id and paciente_id=auth.uid() and status='pendente';
 if not found then raise exception 'Convite pendente indisponível.' using errcode='42501';end if;
end $$;
create or replace function public.ps_corrigir_convite_cuidador(p_id uuid,p_email text) returns void
language sql set search_path='' as $$select ps_privado.corrigir_convite_cuidador(p_id,p_email)$$;
revoke all on function ps_privado.corrigir_convite_cuidador(uuid,text),public.ps_corrigir_convite_cuidador(uuid,text) from public,anon,authenticated;
grant execute on function ps_privado.corrigir_convite_cuidador(uuid,text),public.ps_corrigir_convite_cuidador(uuid,text) to authenticated;

-- Registro privado, versionado e com horário do servidor do aceite informado
-- no cadastro. Não utiliza metadados para autorização de acesso.
create table if not exists ps_privado.aceites_termos (
 usuario_id uuid not null references auth.users(id) on delete cascade,
 versao text not null,
 aceito_em timestamptz not null default now(),
 primary key(usuario_id,versao)
);
alter table ps_privado.aceites_termos enable row level security;
revoke all on ps_privado.aceites_termos from public,anon,authenticated;
create or replace function ps_privado.registrar_aceite_cadastro() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.raw_user_meta_data->>'termos_versao'='2026-12-16-r59' then
  insert into ps_privado.aceites_termos(usuario_id,versao) values(new.id,'2026-12-16-r59') on conflict do nothing;
 end if;
 return new;
end $$;
drop trigger if exists ps_registrar_aceite_cadastro on auth.users;
create trigger ps_registrar_aceite_cadastro after insert on auth.users
 for each row execute function ps_privado.registrar_aceite_cadastro();
revoke all on function ps_privado.registrar_aceite_cadastro() from public,anon,authenticated;
