-- Revisão 60: classificação profissional ampliada, relato de novos cadastros,
-- até três cuidadores independentes. Não muda permissões de dados clínicos.
alter table ps_privado.avaliacoes_amputacao drop constraint avaliacoes_amputacao_nivel_check;
alter table ps_privado.avaliacoes_amputacao add constraint avaliacoes_amputacao_nivel_check
 check(nivel in ('dedos','raio','transmetatarsiana','lisfranc','chopart','syme','transtibial','desarticulacao_joelho','transfemoral','desarticulacao_quadril','parcial_pe','pe','abaixo_joelho','acima_joelho','multiplos','outro','nao_sei'));

-- Novos pacientes que relatam afirmativamente amputação no cadastro, com aviso
-- de compartilhamento sob vínculo autorizado, não precisam repetir o mesmo relato.
-- Não converte histórico legado nem presume nível anatômico a partir de texto.
create or replace function ps_privado.relato_amputacao_novo_cadastro() returns trigger
language plpgsql security definer set search_path='' as $$
declare m jsonb; lado_informado text;
begin
 if new.tipo='paciente' and new.historico_amputacao is true then
  select raw_user_meta_data into m from auth.users where id=new.id;
  if m->'relato_amputacao_cadastro'='true'::jsonb then
   lado_informado:=m->>'lado_amputacao_cadastro';
   if lado_informado is null or lado_informado not in ('direito','esquerdo','bilateral','nao_sei') then lado_informado:='nao_sei';end if;
   insert into ps_privado.relatos_amputacao(paciente_id,situacao,lado,localizacao)
   values(new.id,'sim',lado_informado,nullif(btrim(new.local_amputacao),'')) on conflict(paciente_id) do nothing;
  end if;
 end if;
 return new;
end $$;
drop trigger if exists ps_relato_amputacao_cadastro on public.perfis_usuarios;
create trigger ps_relato_amputacao_cadastro after insert on public.perfis_usuarios for each row execute function ps_privado.relato_amputacao_novo_cadastro();
revoke all on function ps_privado.relato_amputacao_novo_cadastro() from public,anon,authenticated;

-- Troca o limite de uma pessoa por três e mantém unicidade por e-mail e conta.
drop index if exists ps_privado.ps_um_cuidador_vigente;
create unique index if not exists ps_cuidador_email_vigente on ps_privado.cuidadores(paciente_id,lower(btrim(email))) where status in ('ativo','pendente');
create unique index if not exists ps_cuidador_conta_ativa on ps_privado.cuidadores(paciente_id,cuidador_id) where status='ativo';
create or replace function ps_privado.meu_cuidador() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'convites',cs.lista,'convite',cs.lista->0,'limite',3,
 'fuso',coalesce(l.fuso,'America/Fortaleza'),'paciente1',coalesce(l.paciente1,time '08:00'),'paciente2',coalesce(l.paciente2,time '12:00'),'cuidador1',coalesce(l.cuidador1,time '15:00'),'cuidador2',coalesce(l.cuidador2,time '18:00'),
 'registrada',ps_privado.inspecao_registrada_no_dia(p.id,(now() at time zone coalesce(l.fuso,'America/Fortaleza'))::date,coalesce(l.fuso,'America/Fortaleza')))
 from public.perfis_usuarios p left join ps_privado.lembretes_config l on l.paciente_id=p.id
 cross join lateral (select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'email',c.email,'status',case when c.status='pendente' and c.criado_em<now()-interval '7 days' then 'expirado' else c.status end) order by c.criado_em,c.id),'[]'::jsonb) as lista
 from ps_privado.cuidadores c where c.paciente_id=p.id and c.status in ('ativo','pendente'))cs
 where p.id=auth.uid() and p.tipo='paciente'
$$;
create or replace function ps_privado.convidar_cuidador(p_email text) returns uuid
language plpgsql security definer set search_path='' as $$
declare e text:=lower(btrim(p_email)); novo uuid;
begin
 if auth.uid() is null then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 -- Serializa convites/renovações da mesma conta para aplicar o limite.
 perform 1 from public.perfis_usuarios where id=auth.uid() and tipo='paciente' for update;
 if not found then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 if e is null or char_length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or e=ps_privado.email_verificado() then raise exception 'Informe um e-mail válido, diferente do seu.';end if;
 update ps_privado.cuidadores set status='encerrado',encerrado_em=now() where paciente_id=auth.uid() and status='pendente' and criado_em<now()-interval '7 days';
 if (select count(*) from ps_privado.cuidadores where paciente_id=auth.uid() and status in ('pendente','ativo'))>=3 then raise exception 'Limite de três cuidadores atingido.';end if;
 if exists(select 1 from ps_privado.cuidadores where paciente_id=auth.uid() and lower(btrim(email))=e and status in ('pendente','ativo')) then raise exception 'Já existe convite ou vínculo com este e-mail.';end if;
 insert into ps_privado.cuidadores(paciente_id,email) values(auth.uid(),e) returning id into novo;return novo;
end $$;
create or replace function ps_privado.corrigir_convite_cuidador(p_id uuid,p_email text) returns void
language plpgsql security definer set search_path='' as $$
declare e text:=lower(btrim(p_email));
begin
 if auth.uid() is null then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 perform 1 from public.perfis_usuarios where id=auth.uid() and tipo='paciente' for update;
 if not found then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 if e is null or char_length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or e=ps_privado.email_verificado() then raise exception 'E-mail inválido.';end if;
 if not exists(select 1 from ps_privado.cuidadores where id=p_id and paciente_id=auth.uid() and status='pendente') then raise exception 'Convite pendente indisponível.' using errcode='42501';end if;
 if (select count(*) from ps_privado.cuidadores where paciente_id=auth.uid() and id<>p_id and (status='ativo' or (status='pendente' and criado_em>=now()-interval '7 days')))>=3 then raise exception 'Limite de três cuidadores atingido.';end if;
 if exists(select 1 from ps_privado.cuidadores where paciente_id=auth.uid() and id<>p_id and lower(btrim(email))=e and status in ('ativo','pendente')) then raise exception 'Já existe convite ou vínculo com este e-mail.';end if;
 update ps_privado.cuidadores set email=e,criado_em=now() where id=p_id and paciente_id=auth.uid() and status='pendente';
 if not found then raise exception 'Convite pendente indisponível.' using errcode='42501';end if;
end $$;
