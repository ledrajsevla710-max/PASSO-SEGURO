-- PASSO SEGURO V2 — migration applied on Supabase 2026-12-15.
-- Name: passo_seguro_regioes_integradas_v2. Non-destructive; historical rows unchanged.
-- Existing source of truth: Supabase migration history; this file tracks the verified implementation.
create table public.inspecoes_regioes (
 id uuid primary key default gen_random_uuid(),
 inspecao_id uuid not null references public.inspecoes(id) on delete cascade,
 local_pe text not null check (local_pe in ('planta_direita','planta_esquerda','calcanhar_direito','calcanhar_esquerdo','dedos_direito','dedos_esquerdo','dorso_direito','dorso_esquerdo','entre_dedos_direito','entre_dedos_esquerdo')),
 cobertura text not null check (cobertura in ('observada','parcial','nao_observada')),
 identificou_alteracao boolean,
 observacoes text check (char_length(observacoes)<=4000),
 unique(inspecao_id,local_pe),
 check (cobertura <> 'nao_observada' or identificou_alteracao is null),
 check (cobertura <> 'parcial' or identificou_alteracao is distinct from false),
 check (cobertura <> 'observada' or identificou_alteracao is not null)
);
alter table public.inspecoes_regioes enable row level security;
revoke all on public.inspecoes_regioes from public, anon, authenticated;
grant select,insert on public.inspecoes_regioes to authenticated;
create policy ps_regioes_leitura on public.inspecoes_regioes for select to authenticated using (exists(select 1 from public.inspecoes i where i.id=inspecao_id and i.paciente_id=(select auth.uid())));
create policy ps_regioes_insercao on public.inspecoes_regioes for insert to authenticated with check (exists(select 1 from public.inspecoes i where i.id=inspecao_id and i.paciente_id=(select auth.uid())));
create function public.ps_salvar_inspecao_regional(regioes jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $function$
declare uid uuid := auth.uid(); iid uuid; r jsonb; a text; n integer; local text; cobertura text; alteracoes jsonb; marcador boolean; obs text; locais text[] := array[]::text[];
begin
 if uid is null then raise exception 'Autenticação necessária'; end if;
 if regioes is null or jsonb_typeof(regioes) <> 'array' then raise exception 'Regiões inválidas'; end if;
 n := jsonb_array_length(regioes);
 if n < 1 or n > 10 then raise exception 'Selecione de uma a dez regiões'; end if;
 for r in select value from jsonb_array_elements(regioes) loop
  if jsonb_typeof(r) <> 'object' then raise exception 'Região inválida'; end if;
  local := r->>'local_pe'; cobertura := r->>'cobertura'; alteracoes := r->'alteracoes'; obs := r->>'observacoes';
  if local is null or local not in ('planta_direita','planta_esquerda','calcanhar_direito','calcanhar_esquerdo','dedos_direito','dedos_esquerdo','dorso_direito','dorso_esquerdo','entre_dedos_direito','entre_dedos_esquerdo') then raise exception 'Local inválido'; end if;
  if local = any(locais) then raise exception 'Região repetida'; end if;
  locais := array_append(locais,local);
  if cobertura is null or cobertura not in ('observada','parcial','nao_observada') then raise exception 'Cobertura inválida'; end if;
  if alteracoes is null or jsonb_typeof(alteracoes) <> 'array' then raise exception 'Alterações inválidas'; end if;
  if jsonb_array_length(alteracoes)>9 then raise exception 'Alterações demais'; end if;
  if exists(select 1 from jsonb_array_elements(alteracoes) as x(v) where jsonb_typeof(x.v)<>'string' or x.v #>> '{}' not in ('vermelhidao','inchaco','calor','bolha','calo','ferimento','secrecao','dor','outro')) then raise exception 'Tipo de alteração inválido'; end if;
  if obs is not null and char_length(obs)>4000 then raise exception 'Observações muito longas'; end if;
  if r ? 'identificou_alteracao' and jsonb_typeof(r->'identificou_alteracao') not in ('boolean','null') then raise exception 'Indicador de alteração inválido'; end if;
  marcador := case when jsonb_array_length(alteracoes)>0 then true when cobertura='observada' then false else null end;
  if (r->>'identificou_alteracao')::boolean is distinct from marcador then raise exception 'Informações inconsistentes'; end if;
  if cobertura='nao_observada' and jsonb_array_length(alteracoes)>0 then raise exception 'Região não observada não admite alterações'; end if;
 end loop;
 insert into public.inspecoes(paciente_id,data_inspecao,pe_direito_inspecionado,pe_esquerdo_inspecionado,identificou_alteracao,observacoes)
 values(uid,now(),exists(select 1 from jsonb_array_elements(regioes) x where x->>'local_pe' like '%_direito' or x->>'local_pe'='planta_direita'),
 exists(select 1 from jsonb_array_elements(regioes) x where x->>'local_pe' like '%_esquerdo' or x->>'local_pe'='planta_esquerda'),
 exists(select 1 from jsonb_array_elements(regioes) x where x->>'identificou_alteracao'='true'),
 'Registro regional: consultar cobertura individual; ausência de alteração registrada não confirma ausência de problemas.')
 returning id into iid;
 for r in select value from jsonb_array_elements(regioes) loop
  insert into public.inspecoes_regioes(inspecao_id,local_pe,cobertura,identificou_alteracao,observacoes)
   values(iid,r->>'local_pe',r->>'cobertura',(r->>'identificou_alteracao')::boolean,r->>'observacoes');
  for a in select distinct value from jsonb_array_elements_text(r->'alteracoes') loop
   insert into public.alteracoes(inspecao_id,tipo_alteracao,local_pe) values(iid,a,r->>'local_pe');
  end loop;
 end loop;
 return iid;
end;
$function$;
revoke all on function public.ps_salvar_inspecao_regional(jsonb) from public, anon, authenticated;
grant execute on function public.ps_salvar_inspecao_regional(jsonb) to authenticated;
