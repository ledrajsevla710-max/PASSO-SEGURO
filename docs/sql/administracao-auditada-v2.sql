create table public.ps_administradores (id uuid primary key references auth.users(id) on delete cascade, criado_em timestamptz not null default now());
alter table public.ps_administradores enable row level security;
revoke all on public.ps_administradores from public,anon,authenticated;
grant select on public.ps_administradores to authenticated;
create policy ps_admin_proprio on public.ps_administradores for select to authenticated using (id=auth.uid());
create table public.ps_auditoria_profissional (id uuid primary key default gen_random_uuid(), administrador_id uuid not null, profissional_id uuid not null, status_anterior text not null, status_novo text not null, registrado_em timestamptz not null default now());
alter table public.ps_auditoria_profissional enable row level security;
revoke all on public.ps_auditoria_profissional from public,anon,authenticated;
grant select on public.ps_auditoria_profissional to authenticated;
create policy ps_admin_auditoria on public.ps_auditoria_profissional for select to authenticated using (exists(select 1 from public.ps_administradores a where a.id=auth.uid()));
create policy ps_admin_consulta_profissional on public.profissionais for select to authenticated using (exists(select 1 from public.ps_administradores a where a.id=auth.uid()));
grant update(status) on public.profissionais to authenticated;
create policy ps_admin_altera_profissional on public.profissionais for update to authenticated using (exists(select 1 from public.ps_administradores a where a.id=auth.uid()) and id<>auth.uid()) with check (exists(select 1 from public.ps_administradores a where a.id=auth.uid()) and id<>auth.uid());
create function ps_privado.auditar_status_profissional() returns trigger language plpgsql security definer set search_path='' as $fn$
begin
if new.status is distinct from old.status then
if auth.uid() is null or auth.uid()=old.id or not exists(select 1 from public.ps_administradores a where a.id=auth.uid()) then raise exception 'Decisão administrativa não autorizada'; end if;
insert into public.ps_auditoria_profissional(administrador_id,profissional_id,status_anterior,status_novo) values(auth.uid(),old.id,old.status,new.status);
end if;
return new;
end; $fn$;
revoke all on function ps_privado.auditar_status_profissional() from public,anon,authenticated;
create trigger ps_auditar_status after update of status on public.profissionais for each row execute function ps_privado.auditar_status_profissional();