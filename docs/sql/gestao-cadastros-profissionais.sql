-- Gestão de cadastros profissionais. O encerramento definitivo continua no serviço existente.
alter table public.ps_auditoria_profissional add column parecer text;
create table ps_privado.pedidos_profissionais(
 id uuid primary key references public.profissionais(id) on delete cascade,
 solicitado_em timestamptz not null default now()
);
revoke all on ps_privado.pedidos_profissionais from public,anon,authenticated;
alter table ps_privado.pedidos_profissionais enable row level security;

create function public.ps_painel_profissionais() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not ps_privado.conta_ativa() or not exists(select from public.ps_administradores where id=auth.uid()) then raise insufficient_privilege; end if;
 return jsonb_build_object(
 'lista',(select coalesce(jsonb_agg(jsonb_build_object(
 'id',p.id,'nome_completo',p.nome_completo,'conselho',p.conselho,'registro_profissional',p.registro_profissional,
 'especialidade',p.especialidade,'cidade',p.cidade,'uf',p.uf,'created_at',p.created_at,'updated_at',p.updated_at,
 'status',case when u.deleted_at is not null or e.estado='auth_excluida' then 'encerrado'
 when e.usuario_id is not null or r.id is not null then 'exclusao' else p.status end,
 'pedido',coalesce(e.solicitado_em,r.solicitado_em),
 'fase',case when u.deleted_at is not null or e.estado='auth_excluida' then 'Login excluído'
 when e.usuario_id is not null then 'Encerramento definitivo solicitado'
 when r.id is not null then 'Aguardando confirmação do titular' end
 ) order by p.created_at desc),'[]') from public.profissionais p join auth.users u on u.id=p.id
 left join ps_privado.exclusoes_conta e on e.usuario_id=p.id left join ps_privado.pedidos_profissionais r on r.id=p.id),
 'historico',(select coalesce(jsonb_agg(a order by a.registrado_em desc),'[]') from
 (select * from public.ps_auditoria_profissional order by registrado_em desc limit 200) a));
end $$;

create function public.ps_decidir_profissional(p_id uuid,p_anterior text,p_versao timestamptz,p_novo text,p_parecer text)
returns void language plpgsql security definer set search_path='' as $$
declare ficha public.profissionais;
begin
 if auth.uid() is null or auth.uid()=p_id or not ps_privado.conta_ativa() or not exists(select from public.ps_administradores where id=auth.uid()) then raise insufficient_privilege; end if;
 if coalesce(length(btrim(p_parecer)),0) not between 3 and 500 then raise exception 'PARECER'; end if;
 select * into ficha from public.profissionais where id=p_id for update;
 if not found or ficha.status is distinct from p_anterior or ficha.updated_at is distinct from p_versao then raise exception 'DESATUALIZADO'; end if;
 if (p_anterior,p_novo) not in (('pendente','ativo'),('pendente','rejeitado'),('ativo','suspenso'),('suspenso','ativo'),('rejeitado','pendente')) then raise exception 'TRANSICAO'; end if;
 perform set_config('ps.parecer',btrim(p_parecer),true);
 update public.profissionais set status=p_novo where id=p_id;
end $$;

create or replace function ps_privado.auditar_status_profissional() returns trigger
language plpgsql security definer set search_path='' as $$
declare motivo text:=current_setting('ps.parecer',true);
begin
 if new.status is not distinct from old.status then return new; end if;
 if exists(select from ps_privado.exclusoes_conta where usuario_id=old.id) then
   if new.status='suspenso' then return new; end if;
   raise exception 'ENCERRADO';
 end if;
 if exists(select from auth.users where id=old.id and deleted_at is not null) then raise exception 'ENCERRADO'; end if;
 if auth.uid()=old.id and current_setting('ps.pedido',true) in ('solicitar','cancelar') then
   if new.status not in ('pendente','suspenso') then raise insufficient_privilege; end if;
   return new;
 end if;
 if exists(select from ps_privado.pedidos_profissionais where id=old.id) then raise exception 'ENCERRADO'; end if;
 if auth.uid() is null or auth.uid()=old.id or not exists(select from public.ps_administradores where id=auth.uid()) then raise insufficient_privilege; end if;
 if coalesce(length(motivo),0) not between 3 and 500 then raise exception 'PARECER'; end if;
 insert into public.ps_auditoria_profissional(administrador_id,profissional_id,status_anterior,status_novo,parecer)
 values(auth.uid(),old.id,old.status,new.status,motivo);
 return new;
end $$;

create function public.ps_conta_profissional(p_acao text default 'consultar') returns jsonb
language plpgsql security definer set search_path='' as $$
declare titular uuid:=auth.uid(); situacao text; pedido timestamptz; aviso jsonb;
begin
 if titular is null or not ps_privado.conta_ativa() or not exists(select from auth.users where id=titular and deleted_at is null and (banned_until is null or banned_until<now())) then raise insufficient_privilege; end if;
 if p_acao in ('solicitar','cancelar') then
   if not exists(select from jsonb_array_elements(auth.jwt()->'amr') m where m->>'method'='password' and (m->>'timestamp')::bigint >= extract(epoch from now())-120) then raise exception 'REAUTENTICAR'; end if;
   select status into strict situacao from public.profissionais where id=titular for update;
   perform set_config('ps.pedido',p_acao,true);
   if p_acao='solicitar' then
     insert into ps_privado.pedidos_profissionais(id) values(titular) on conflict do nothing;
     update public.profissionais set status='suspenso' where id=titular and status<>'suspenso';
   else
     delete from ps_privado.pedidos_profissionais where id=titular;
     if not found or situacao<>'suspenso' then raise exception 'DESATUALIZADO'; end if;
     update public.profissionais set status='pendente' where id=titular;
   end if;
 end if;
 select status into strict situacao from public.profissionais where id=titular;
 select solicitado_em into pedido from ps_privado.pedidos_profissionais where id=titular;
 select jsonb_build_object('status',status_novo,'data',registrado_em) into aviso
 from public.ps_auditoria_profissional where profissional_id=titular order by registrado_em desc limit 1;
 return jsonb_build_object('status',situacao,'pedido',pedido,'aviso',aviso);
end $$;
revoke execute on function public.ps_painel_profissionais(),public.ps_decidir_profissional(uuid,text,timestamptz,text,text),public.ps_conta_profissional(text) from public,anon;
grant execute on function public.ps_painel_profissionais(),public.ps_decidir_profissional(uuid,text,timestamptz,text,text),public.ps_conta_profissional(text) to authenticated;
notify pgrst,'reload schema';