-- Relato do paciente e avaliações de acompanhamento. Dados privados,
-- acesso somente por RPC com validação do vínculo e compartilhamento existentes.
begin;
create table if not exists ps_privado.relatos_amputacao (
 paciente_id uuid primary key references public.perfis_usuarios(id) on delete cascade,
 situacao text not null check(situacao in ('sim','nao','nao_sei')),
 lado text check(lado in ('direito','esquerdo','bilateral','nao_sei')),
 localizacao text check(char_length(localizacao)<=500),
 atualizado_em timestamptz not null default now(),
 check((situacao='sim' and lado is not null) or (situacao<>'sim' and lado is null and localizacao is null))
);
create table if not exists ps_privado.avaliacoes_amputacao (
 id uuid primary key default gen_random_uuid(),
 paciente_id uuid not null references public.perfis_usuarios(id) on delete cascade,
 profissional_id uuid not null references public.profissionais(id),
 registrado_em timestamptz not null default now(),
 situacao text not null check(situacao in ('sim','nao','nao_sei')),
 lado text check(lado in ('direito','esquerdo','bilateral','nao_sei')),
 nivel text check(nivel in ('dedos','parcial_pe','pe','abaixo_joelho','acima_joelho','multiplos','outro','nao_sei')),
 localizacao text check(char_length(localizacao)<=500),
 observacoes text check(char_length(observacoes)<=2000),
 retorno date,
 check((situacao='sim' and lado is not null and nivel is not null) or (situacao<>'sim' and lado is null and nivel is null and localizacao is null))
);
create index if not exists ps_avaliacoes_amputacao_paciente_data on ps_privado.avaliacoes_amputacao(paciente_id,registrado_em desc);
alter table ps_privado.relatos_amputacao enable row level security;
alter table ps_privado.avaliacoes_amputacao enable row level security;
revoke all on ps_privado.relatos_amputacao,ps_privado.avaliacoes_amputacao from public,anon,authenticated;
create or replace function ps_privado.pode_acompanhar_amputacao(p_paciente uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(
 select 1 from public.vinculos_profissionais v
 join public.profissionais f on f.id=v.profissional_id
 join public.ps_autorizacoes_inspecao a on a.vinculo_id=v.id
 where v.paciente_id=p_paciente and f.id=auth.uid() and f.status='ativo' and v.status='ativo')
$$;
create or replace function ps_privado.meu_relato_amputacao() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('situacao',r.situacao,'lado',r.lado,'localizacao',r.localizacao,'atualizado_em',r.atualizado_em)
 from ps_privado.relatos_amputacao r where r.paciente_id=auth.uid()),
 (select jsonb_build_object('situacao',case when p.historico_amputacao is true then 'sim' else 'nao_sei' end,
 'lado','nao_sei','localizacao',case when p.historico_amputacao is true then p.local_amputacao else null end,'atualizado_em',null)
 from public.perfis_usuarios p where p.id=auth.uid()))
$$;
create or replace function ps_privado.salvar_relato_amputacao(p_situacao text,p_lado text,p_localizacao text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.perfis_usuarios where id=auth.uid()) then raise exception 'Acesso não autorizado' using errcode='42501'; end if;
 insert into ps_privado.relatos_amputacao(paciente_id,situacao,lado,localizacao)
 values(auth.uid(),p_situacao,case when p_situacao='sim' then p_lado end,case when p_situacao='sim' then nullif(btrim(p_localizacao),'') end)
 on conflict(paciente_id) do update set situacao=excluded.situacao,lado=excluded.lado,localizacao=excluded.localizacao,atualizado_em=now();
end $$;
create or replace function ps_privado.acompanhamento_amputacao(p_paciente uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not ps_privado.pode_acompanhar_amputacao(p_paciente) then return jsonb_build_object('autorizado',false); end if;
 return jsonb_build_object('autorizado',true,
 'relato',(select jsonb_build_object('situacao',r.situacao,'lado',r.lado,'localizacao',r.localizacao,'atualizado_em',r.atualizado_em)
 from ps_privado.relatos_amputacao r where r.paciente_id=p_paciente),
 'avaliacoes',coalesce((select jsonb_agg(to_jsonb(x) order by x.registrado_em desc) from
 (select a.id,a.registrado_em,a.situacao,a.lado,a.nivel,a.localizacao,a.observacoes,a.retorno,f.nome_completo as profissional
 from ps_privado.avaliacoes_amputacao a join public.profissionais f on f.id=a.profissional_id where a.paciente_id=p_paciente order by a.registrado_em desc limit 50)x),'[]'::jsonb));
end $$;
create or replace function ps_privado.registrar_avaliacao_amputacao(p_paciente uuid,p_situacao text,p_lado text,p_nivel text,p_localizacao text,p_observacoes text,p_retorno date) returns uuid
language plpgsql security definer set search_path='' as $$
declare novo uuid;
begin
 if not ps_privado.pode_acompanhar_amputacao(p_paciente) then raise exception 'Acesso não autorizado' using errcode='42501'; end if;
 insert into ps_privado.avaliacoes_amputacao(paciente_id,profissional_id,situacao,lado,nivel,localizacao,observacoes,retorno)
 values(p_paciente,auth.uid(),p_situacao,case when p_situacao='sim' then p_lado end,case when p_situacao='sim' then p_nivel end,case when p_situacao='sim' then nullif(btrim(p_localizacao),'') end,nullif(btrim(p_observacoes),''),p_retorno) returning id into novo;
 return novo;
end $$;
create or replace function public.meu_relato_amputacao() returns jsonb language sql set search_path='' as $$ select ps_privado.meu_relato_amputacao() $$;
create or replace function public.salvar_relato_amputacao(p_situacao text,p_lado text,p_localizacao text) returns void language sql set search_path='' as $$ select ps_privado.salvar_relato_amputacao(p_situacao,p_lado,p_localizacao) $$;
create or replace function public.acompanhamento_amputacao(p_paciente uuid) returns jsonb language sql set search_path='' as $$ select ps_privado.acompanhamento_amputacao(p_paciente) $$;
create or replace function public.registrar_avaliacao_amputacao(p_paciente uuid,p_situacao text,p_lado text,p_nivel text,p_localizacao text,p_observacoes text,p_retorno date) returns uuid language sql set search_path='' as $$ select ps_privado.registrar_avaliacao_amputacao(p_paciente,p_situacao,p_lado,p_nivel,p_localizacao,p_observacoes,p_retorno) $$;
revoke all on function ps_privado.pode_acompanhar_amputacao(uuid) from public,anon,authenticated;
revoke all on function ps_privado.meu_relato_amputacao(),ps_privado.salvar_relato_amputacao(text,text,text),ps_privado.acompanhamento_amputacao(uuid),ps_privado.registrar_avaliacao_amputacao(uuid,text,text,text,text,text,date),public.meu_relato_amputacao(),public.salvar_relato_amputacao(text,text,text),public.acompanhamento_amputacao(uuid),public.registrar_avaliacao_amputacao(uuid,text,text,text,text,text,date) from public,anon,authenticated;
grant execute on function ps_privado.meu_relato_amputacao(),ps_privado.salvar_relato_amputacao(text,text,text),ps_privado.acompanhamento_amputacao(uuid),ps_privado.registrar_avaliacao_amputacao(uuid,text,text,text,text,text,date),public.meu_relato_amputacao(),public.salvar_relato_amputacao(text,text,text),public.acompanhamento_amputacao(uuid),public.registrar_avaliacao_amputacao(uuid,text,text,text,text,text,date) to authenticated;
commit;
