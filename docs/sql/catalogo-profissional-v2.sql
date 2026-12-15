-- Rascunho para revisão e testes. Não aplicar em produção.
begin;
create table public.catalogo_profissionais (
 profissional_id uuid primary key references public.profissionais(id) on delete cascade,
 nome_exibicao text not null check (length(trim(nome_exibicao)) between 2 and 160),
 especialidade text not null,
 cidade text not null,
 uf text not null check (uf ~ '^[A-Z]{2}$'),
 publicado boolean not null default false
);
alter table public.catalogo_profissionais enable row level security;
revoke all on public.catalogo_profissionais from public, anon, authenticated;
grant select on public.catalogo_profissionais to authenticated;
create policy ps_catalogo_paciente on public.catalogo_profissionais for select to authenticated
using (publicado and exists (
 select 1 from public.perfis_usuarios p where p.id=(select auth.uid())
));
-- Publicação exclusivamente por operador institucional autorizado.
-- Antes da implantação, implementar sincronização transacional de suspensão
-- e despublicação, validar identidade e autorização do operador,
-- e testar políticas com contas fictícias.
-- Nenhum telefone, email, registro clínico ou fotografia é publicado.
rollback;
