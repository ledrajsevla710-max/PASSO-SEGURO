-- Simplificação: uma única autorização de histórico para novos vínculos.
-- As autorizações antigas diziam "sem fotografias". O envio informado de novas
-- fotos é suficiente; imagens anteriores seguem privadas até a atualização
-- do compartilhamento existente, na mesma tela de vínculos.
begin;

alter table public.fotos_inspecao add column if not exists compartilhavel_equipe boolean not null default false;

create or replace function ps_privado.estado_fotos_vinculo(p_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'nome', f.nome_completo,
    'historico', exists(select 1 from public.ps_autorizacoes_inspecao a where a.vinculo_id=v.id),
    'autorizado', exists(select 1 from ps_privado.autorizacoes_fotos af where af.vinculo_id=v.id),
    'disponivel', f.status='ativo'
  )
  from public.vinculos_profissionais v
  join public.profissionais f on f.id=v.profissional_id
  where auth.uid() is not null and v.paciente_id=auth.uid()
    and v.id=p_id and v.status='ativo'
$$;

create or replace function ps_privado.autorizar_historico_e_fotos(p_id uuid,p_autorizar boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  -- As duas alterações fazem parte da mesma transação.
  if p_autorizar is null then raise exception 'Valor inválido'; end if;
  perform ps_privado.autorizar_inspecoes(p_id,p_autorizar);
  if p_autorizar then perform ps_privado.autorizar_fotos_vinculo(p_id,true); end if;
end $$;
create or replace function public.autorizar_historico_e_fotos(p_id uuid,p_autorizar boolean)
returns void language sql security invoker set search_path = ''
as $$ select ps_privado.autorizar_historico_e_fotos(p_id,p_autorizar) $$;
revoke all on function ps_privado.autorizar_historico_e_fotos(uuid,boolean),
  public.autorizar_historico_e_fotos(uuid,boolean) from public, anon, authenticated;
grant execute on function ps_privado.autorizar_historico_e_fotos(uuid,boolean),
  public.autorizar_historico_e_fotos(uuid,boolean) to authenticated;
-- Não disponibilizar um controle de consentimento isolado no cliente.
revoke execute on function public.autorizar_fotos_vinculo(uuid,boolean),
  ps_privado.autorizar_fotos_vinculo(uuid,boolean) from authenticated;

create or replace function ps_privado.profissional_pode_ver_foto(p_inspecao uuid,p_envio_informado boolean)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists(
    select 1 from public.inspecoes i
    join public.vinculos_profissionais v on v.paciente_id=i.paciente_id
    join public.profissionais f on f.id=v.profissional_id
    join public.ps_autorizacoes_inspecao a on a.vinculo_id=v.id
    left join ps_privado.autorizacoes_fotos af on af.vinculo_id=v.id
    where i.id=p_inspecao and v.profissional_id=auth.uid()
      and v.status='ativo' and f.status='ativo'
      and (p_envio_informado is true or af.vinculo_id is not null)
  )
$$;
revoke all on function ps_privado.profissional_pode_ver_foto(uuid,boolean) from public, anon, authenticated;

create or replace function ps_privado.fotos_inspecao_autorizadas(p_inspecao uuid)
returns table(id uuid, local_pe text, created_at timestamptz, caminho_arquivo text)
language sql stable security definer set search_path = ''
as $$
  select f.id,f.local_pe,f.created_at,f.caminho_arquivo
  from public.fotos_inspecao f
  join public.inspecoes i on i.id=f.inspecao_id
  where f.inspecao_id=p_inspecao
    and ps_privado.profissional_pode_ver_foto(p_inspecao,f.compartilhavel_equipe)
    and split_part(f.caminho_arquivo,'/',1)=i.paciente_id::text
    and split_part(f.caminho_arquivo,'/',2)=i.id::text
  order by f.created_at desc,f.id
$$;

create or replace function ps_privado.profissional_pode_baixar_foto(p_caminho text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists(
    select 1 from public.fotos_inspecao f
    join public.inspecoes i on i.id=f.inspecao_id
    where f.caminho_arquivo=p_caminho
      and split_part(p_caminho,'/',1)=i.paciente_id::text
      and split_part(p_caminho,'/',2)=i.id::text
      and ps_privado.profissional_pode_ver_foto(i.id,f.compartilhavel_equipe)
  )
$$;
commit;
