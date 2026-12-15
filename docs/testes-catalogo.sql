-- Executar somente após instalar a migração em ambiente de teste.
-- Não cria usuários nem consulta dados clínicos.
begin;
do $$
begin
 if not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='catalogo_profissionais' and c.relrowsecurity) then raise exception 'RLS ausente'; end if;
 if has_table_privilege('anon','public.catalogo_profissionais','SELECT') then raise exception 'Leitura anônima indevida'; end if;
 if not has_table_privilege('authenticated','public.catalogo_profissionais','SELECT') then raise exception 'Leitura autenticada ausente'; end if;
 if has_table_privilege('authenticated','public.catalogo_profissionais','INSERT') or has_table_privilege('authenticated','public.catalogo_profissionais','UPDATE') or has_table_privilege('authenticated','public.catalogo_profissionais','DELETE') then raise exception 'Escrita direta indevida'; end if;
 if has_function_privilege('anon','public.catalogo_publicar(boolean)','EXECUTE') then raise exception 'RPC anônima indevida'; end if;
 if not has_function_privilege('authenticated','public.catalogo_publicar(boolean)','EXECUTE') then raise exception 'RPC autenticada ausente'; end if;
 if exists(select 1 from public.catalogo_profissionais c join public.profissionais p on p.id=c.id where c.publicado and p.status is distinct from 'ativo') then raise exception 'Perfil não aprovado publicado'; end if;
end $$;
rollback;
-- Testes funcionais adicionais com contas fictícias: publicação voluntária,
-- retirada, suspensão, pesquisa autenticada, tentativa de publicação por paciente,
-- tentativa de alteração de outro perfil, acesso anônimo e retorno após reativação.
