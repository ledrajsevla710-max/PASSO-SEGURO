-- Revisão 64: área profissional editável exclusivamente pelo titular aprovado.
-- Nenhum acesso UPDATE geral à tabela é concedido; o gatilho existente atualiza o catálogo.
-- Ampliação do vocabulário clínico sem alterar valores históricos.
begin;
alter table ps_privado.avaliacoes_amputacao drop constraint avaliacoes_amputacao_nivel_check;
alter table ps_privado.avaliacoes_amputacao add constraint avaliacoes_amputacao_nivel_check
 check(nivel in ('dedos','raio','transmetatarsiana','lisfranc','chopart','syme','boyd','pirogoff','transtibial','desarticulacao_joelho','transfemoral','desarticulacao_quadril','parcial_pe','pe','abaixo_joelho','acima_joelho','multiplos','outro','nao_sei'));

create or replace function ps_privado.atualizar_area_profissional(p_area text)
returns text language plpgsql security definer set search_path='' as $$
declare area_limpa text:=btrim(p_area); resultado text;
begin
 if auth.uid() is null then
  raise exception 'Acesso não autorizado' using errcode='42501';
 end if;
 if area_limpa is null or char_length(area_limpa) not between 2 and 120 or area_limpa ~ '[[:cntrl:]]' then
  raise exception 'Área inválida' using errcode='22023';
 end if;
 update public.profissionais set especialidade=area_limpa
 where id=auth.uid() and status='ativo'
 returning especialidade into resultado;
 if not found then raise exception 'Acesso não autorizado' using errcode='42501'; end if;
 return resultado;
end $$;
create or replace function public.atualizar_area_profissional(p_area text)
returns text language sql security invoker set search_path='' as $$
 select ps_privado.atualizar_area_profissional(p_area);
$$;
revoke all on function ps_privado.atualizar_area_profissional(text),public.atualizar_area_profissional(text) from public,anon,authenticated;
grant execute on function ps_privado.atualizar_area_profissional(text),public.atualizar_area_profissional(text) to authenticated;
commit;
