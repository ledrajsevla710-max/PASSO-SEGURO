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
rollback;
