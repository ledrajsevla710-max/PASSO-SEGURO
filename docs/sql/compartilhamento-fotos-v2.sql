-- PASSO SEGURO: autorização adicional e revogável por vínculo.
-- Nenhum consentimento existente é convertido automaticamente.
begin;

create table if not exists ps_privado.autorizacoes_fotos (
  vinculo_id uuid primary key references public.ps_autorizacoes_inspecao(vinculo_id) on delete cascade,
  autorizado_em timestamptz not null default now()
);
alter table ps_privado.autorizacoes_fotos enable row level security;
revoke all on table ps_privado.autorizacoes_fotos from public, anon, authenticated;

-- O histórico continua separado. A FK revoga fotos quando o histórico é revogado.
create or replace function ps_privado.estado_fotos_vinculo(p_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'nome', f.nome_completo,
    'autorizado', exists(select 1 from ps_privado.autorizacoes_fotos af where af.vinculo_id=v.id),
    'disponivel', f.status='ativo' and exists(select 1 from public.ps_autorizacoes_inspecao a where a.vinculo_id=v.id)
  )
  from public.vinculos_profissionais v
  join public.profissionais f on f.id=v.profissional_id
  where auth.uid() is not null and v.paciente_id=auth.uid()
    and v.id=p_id and v.status='ativo'
$$;

create or replace function ps_privado.autorizar_fotos_vinculo(p_id uuid,p_autorizar boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or p_autorizar is null or not exists(
    select 1 from public.vinculos_profissionais v where v.id=p_id
      and v.paciente_id=auth.uid() and v.status='ativo'
  ) then raise exception 'Vínculo indisponível'; end if;
  if not p_autorizar then
    delete from ps_privado.autorizacoes_fotos where vinculo_id=p_id;
    return;
  end if;
  if not exists(
    select 1 from public.vinculos_profissionais v
      join public.profissionais f on f.id=v.profissional_id
      join public.ps_autorizacoes_inspecao a on a.vinculo_id=v.id
    where v.id=p_id and v.paciente_id=auth.uid() and v.status='ativo' and f.status='ativo'
  ) then raise exception 'Compartilhe o histórico com um profissional ativo primeiro'; end if;
  insert into ps_privado.autorizacoes_fotos(vinculo_id) values(p_id) on conflict do nothing;
end $$;

create or replace function ps_privado.profissional_pode_ver_fotos(p_inspecao uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists(
    select 1 from public.inspecoes i
    join public.vinculos_profissionais v on v.paciente_id=i.paciente_id
    join public.profissionais f on f.id=v.profissional_id
    join public.ps_autorizacoes_inspecao a on a.vinculo_id=v.id
    join ps_privado.autorizacoes_fotos af on af.vinculo_id=v.id
    where i.id=p_inspecao and v.profissional_id=auth.uid()
      and v.status='ativo' and f.status='ativo'
  )
$$;

-- Só retorna metadados de uma inspeção EXPRESSAMENTE compartilhada.
create or replace function ps_privado.fotos_inspecao_autorizadas(p_inspecao uuid)
returns table(id uuid, local_pe text, created_at timestamptz, caminho_arquivo text)
language sql stable security definer set search_path = ''
as $$
  select f.id,f.local_pe,f.created_at,f.caminho_arquivo
  from public.fotos_inspecao f
  join public.inspecoes i on i.id=f.inspecao_id
  where f.inspecao_id=p_inspecao and ps_privado.profissional_pode_ver_fotos(p_inspecao)
    and split_part(f.caminho_arquivo,'/',1)=i.paciente_id::text
    and split_part(f.caminho_arquivo,'/',2)=i.id::text
  order by f.created_at desc, f.id
$$;

-- RLS do Storage consulta o caminho exato, sem abrir acesso à pasta inteira.
create or replace function ps_privado.profissional_pode_baixar_foto(p_caminho text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and exists(
    select 1 from public.fotos_inspecao f
    join public.inspecoes i on i.id=f.inspecao_id
    where f.caminho_arquivo=p_caminho
      and split_part(p_caminho,'/',1)=i.paciente_id::text
      and split_part(p_caminho,'/',2)=i.id::text
      and ps_privado.profissional_pode_ver_fotos(i.id)
  )
$$;

-- Wrappers públicos não privilegiam o chamador; checagens ficam no esquema privado.
create or replace function public.estado_fotos_vinculo(p_id uuid)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select ps_privado.estado_fotos_vinculo(p_id) $$;
create or replace function public.autorizar_fotos_vinculo(p_id uuid,p_autorizar boolean)
returns void language sql security invoker set search_path = ''
as $$ select ps_privado.autorizar_fotos_vinculo(p_id,p_autorizar) $$;
create or replace function public.fotos_inspecao_autorizadas(p_inspecao uuid)
returns table(id uuid, local_pe text, created_at timestamptz, caminho_arquivo text)
language sql stable security invoker set search_path = ''
as $$ select * from ps_privado.fotos_inspecao_autorizadas(p_inspecao) $$;

revoke all on function ps_privado.estado_fotos_vinculo(uuid), ps_privado.autorizar_fotos_vinculo(uuid,boolean),
  ps_privado.profissional_pode_ver_fotos(uuid), ps_privado.fotos_inspecao_autorizadas(uuid),
  ps_privado.profissional_pode_baixar_foto(text),
  public.estado_fotos_vinculo(uuid), public.autorizar_fotos_vinculo(uuid,boolean),
  public.fotos_inspecao_autorizadas(uuid) from public, anon, authenticated;
grant execute on function ps_privado.estado_fotos_vinculo(uuid), ps_privado.autorizar_fotos_vinculo(uuid,boolean),
  ps_privado.fotos_inspecao_autorizadas(uuid), ps_privado.profissional_pode_baixar_foto(text),
  public.estado_fotos_vinculo(uuid), public.autorizar_fotos_vinculo(uuid,boolean),
  public.fotos_inspecao_autorizadas(uuid) to authenticated;

-- A nova permissão é exclusivamente de leitura autenticada. Não permite
-- URLs assinadas, listagem, atualização ou exclusão pelo profissional.
create policy storage_fotos_profissional_autorizado on storage.objects
for select to authenticated using (
  bucket_id = 'fotos-inspecao'
  and storage.allow_any_operation(array['object.get_authenticated','object.get_authenticated_info'])
  and ps_privado.profissional_pode_baixar_foto(name)
);

commit;
