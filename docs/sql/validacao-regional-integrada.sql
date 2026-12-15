-- Proposta para revisão; não é migração aplicada.
begin;
create table public.inspecoes_regioes (
 id uuid primary key default gen_random_uuid(),
 inspecao_id uuid not null references public.inspecoes(id) on delete cascade,
 local_pe text not null check(local_pe in ('planta_direita','planta_esquerda','calcanhar_direito','calcanhar_esquerdo','dedos_direito','dedos_esquerdo','dorso_direito','dorso_esquerdo','entre_dedos_direito','entre_dedos_esquerdo')),
 cobertura text not null check(cobertura in ('observada','parcial','nao_observada')),
 identificou_alteracao boolean,
 observacoes text check(char_length(observacoes)<=4000),
 unique(inspecao_id,local_pe),
 check(cobertura <> 'nao_observada' or identificou_alteracao is null),
 check(cobertura <> 'parcial' or identificou_alteracao is distinct from false)
);
alter table public.inspecoes_regioes enable row level security;
revoke all on public.inspecoes_regioes from public, anon, authenticated;
grant select,insert on public.inspecoes_regioes to authenticated;
create policy ps_regioes_leitura on public.inspecoes_regioes for select to authenticated using (exists(select 1 from public.inspecoes i where i.id=inspecao_id and i.paciente_id=(select auth.uid())));
create policy ps_regioes_insercao on public.inspecoes_regioes for insert to authenticated with check (exists(select 1 from public.inspecoes i where i.id=inspecao_id and i.paciente_id=(select auth.uid())));
-- Alterações e fotos existentes usam inspecao_id e local_pe.
-- Próxima revisão: validar correspondência desses campos com a região,
-- implementar operação transacional para inspeção/regiões/alterações,
-- tratar upload de arquivos separadamente e testar com identidades fictícias.
-- Não inferir cobertura de registros históricos.
create function public.ps_salvar_inspecao_regional(regioes jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); iid uuid; r jsonb; a text; n integer;
begin
 if uid is null then raise exception 'Autenticação necessária'; end if;
 if regioes is null or jsonb_typeof(regioes) <> 'array' then raise exception 'Regiões inválidas'; end if;
 n := jsonb_array_length(regioes);
 if n < 1 or n > 10 then raise exception 'Selecione de uma a dez regiões'; end if;
 insert into public.inspecoes(paciente_id,data_inspecao,pe_direito_inspecionado,pe_esquerdo_inspecionado,identificou_alteracao,observacoes)
 values(uid,now(),false,false,exists(select 1 from jsonb_array_elements(regioes) x where (x->>'identificou_alteracao')::boolean is true),'Registro regional: consultar cobertura individual; ausência de alteração registrada não confirma ausência de problemas.')
 returning id into iid;
 for r in select value from jsonb_array_elements(regioes) loop
  if jsonb_typeof(r->'alteracoes') is distinct from 'array' then raise exception 'Alterações inválidas'; end if;
  if (r->>'identificou_alteracao')::boolean is distinct from (case when jsonb_array_length(r->'alteracoes')>0 then true when r->>'cobertura'='observada' then false else null end) then raise exception 'Informações inconsistentes'; end if;
  insert into public.inspecoes_regioes(inspecao_id,local_pe,cobertura,identificou_alteracao,observacoes)
  values(iid,r->>'local_pe',r->>'cobertura',(r->>'identificou_alteracao')::boolean,r->>'observacoes');
  for a in select distinct value from jsonb_array_elements_text(r->'alteracoes') loop
   insert into public.alteracoes(inspecao_id,tipo_alteracao,local_pe) values(iid,a,r->>'local_pe');
  end loop;
 end loop;
 return iid;
end;
$$;
revoke all on function public.ps_salvar_inspecao_regional(jsonb) from public, anon;
grant execute on function public.ps_salvar_inspecao_regional(jsonb) to authenticated;
-- Testar permissões, rollback, compatibilidade com histórico e duplicação por reenvio.
-- Fotos são operação separada e exigem tratamento de falhas.

-- Verificação estrutural dentro da transação, sem registros clínicos.
select to_regclass('public.inspecoes_regioes') is not null as tabela_criada,
 to_regprocedure('public.ps_salvar_inspecao_regional(jsonb)') is not null as funcao_criada;
select relrowsecurity as rls_ativa from pg_class where oid='public.inspecoes_regioes'::regclass;
select has_function_privilege('anon','public.ps_salvar_inspecao_regional(jsonb)','EXECUTE') as anon_pode_executar;
rollback;
