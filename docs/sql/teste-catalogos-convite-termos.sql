-- Dados fictícios e revertidos. Não envia mensagens nem altera cadastros reais.
do $$
declare pa uuid:=gen_random_uuid(); pb uuid:=gen_random_uuid(); pc uuid:=gen_random_uuid();
 pr uuid:=gen_random_uuid(); pend uuid:=gen_random_uuid(); ad uuid:=gen_random_uuid();
 c1 uuid:=gen_random_uuid(); c2 uuid:=gen_random_uuid(); v1 uuid; v2 uuid; cid uuid; bloqueado boolean;
 e1 text:='teste-'||c1::text||'@example.test'; e2 text:='teste-'||c2::text||'@example.test';
begin
 begin
  insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
   (pa,'teste-'||pa::text||'@example.test',now(),'{"catalogo_paciente":true,"termos_versao":"2026-12-16-r59"}'),
   (pb,'teste-'||pb::text||'@example.test',now(),'{"catalogo_paciente":false,"termos_versao":"2026-12-16-r59"}'),
   (pc,'teste-'||pc::text||'@example.test',now(),'{}'),
   (pr,'teste-'||pr::text||'@example.test',now(),'{"termos_versao":"2026-12-16-r59"}'),
   (pend,'teste-'||pend::text||'@example.test',now(),'{}'),
   (ad,'teste-'||ad::text||'@example.test',now(),'{}'),
   (c1,e1,now(),'{}'),(c2,e2,now(),'{}');
  if (select count(*) from ps_privado.aceites_termos where usuario_id in(pa,pb,pc,pr))<>3 then raise exception 'registro versionado de aceite';end if;
  insert into public.perfis_usuarios(id,tipo,nome_completo) values
   (pa,'paciente','ZZ Teste catálogo único A'),(pb,'paciente','ZZ Teste catálogo único B'),(pc,'paciente','ZZ Teste catálogo único C');
  if not exists(select 1 from ps_privado.catalogo_pacientes where id=pa) or exists(select 1 from ps_privado.catalogo_pacientes where id in(pb,pc)) then raise exception 'preferência paciente';end if;
  insert into public.ps_administradores(id) values(ad);
  insert into public.profissionais(id,nome_completo,status) values(pr,'ZZ Profissional Teste','pendente'),(pend,'ZZ Profissional Pendente','pendente');
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',pa::text,true);
  if exists(select 1 from public.catalogo_profissionais where id in(pr,pend)) then raise exception 'pendente exposto';end if;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub',ad::text,true);
  update public.profissionais set status='ativo' where id=pr;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',pa::text,true);
  if not exists(select 1 from public.catalogo_profissionais where id=pr and publicado) then raise exception 'aprovado não publicado';end if;
  if exists(select 1 from public.catalogo_profissionais where id=pend) then raise exception 'pendente publicado';end if;
  v1:=public.solicitar_vinculo(pr,null);
  perform set_config('request.jwt.claim.sub',pr::text,true);
  if not exists(select 1 from public.buscar_pacientes('ZZ Teste catálogo único') where id=pa) then raise exception 'paciente não localizado';end if;
  if exists(select 1 from public.buscar_pacientes('ZZ Teste catálogo único') where id in(pb,pc)) then raise exception 'privacidade paciente';end if;
  perform public.responder_vinculo(v1,'aceitar');
  perform set_config('request.jwt.claim.sub',pb::text,true);
  perform public.publicar_paciente(true);
  perform set_config('request.jwt.claim.sub',pr::text,true);
  v2:=public.solicitar_vinculo(null,pb);
  perform set_config('request.jwt.claim.sub',pb::text,true);
  perform public.responder_vinculo(v2,'aceitar');
  perform public.publicar_paciente(false);
  perform set_config('request.jwt.claim.sub',pend::text,true);
  bloqueado:=false;begin perform public.buscar_pacientes('ZZ Teste catálogo único');exception when others then bloqueado:=true;end;
  if not bloqueado then raise exception 'profissional pendente pesquisou paciente';end if;
  perform set_config('request.jwt.claim.sub',pa::text,true);
  cid:=public.ps_convidar_cuidador(e1);
  perform set_config('request.jwt.claim.sub',pb::text,true);
  bloqueado:=false;begin perform public.ps_corrigir_convite_cuidador(cid,e2);exception when insufficient_privilege then bloqueado:=true;end;
  if not bloqueado then raise exception 'terceiro corrigiu convite';end if;
  perform set_config('request.jwt.claim.sub',pa::text,true);
  perform public.ps_corrigir_convite_cuidador(cid,e2);
  if public.ps_meu_cuidador()#>>'{convite,email}'<>e2 then raise exception 'correção de e-mail';end if;
  perform set_config('request.jwt.claim.sub',c1::text,true);
  if jsonb_array_length(public.ps_painel_cuidador())<>0 then raise exception 'e-mail antigo ainda vê convite';end if;
  perform set_config('request.jwt.claim.sub',c2::text,true);
  perform public.ps_aceitar_cuidador(cid);
  perform set_config('request.jwt.claim.sub',pa::text,true);
  bloqueado:=false;begin perform public.ps_corrigir_convite_cuidador(cid,e1);exception when insufficient_privilege then bloqueado:=true;end;
  if not bloqueado then raise exception 'convite aceito alterado';end if;
  execute 'reset role';
  perform set_config('request.jwt.claim.sub',ad::text,true);
  update public.profissionais set status='suspenso' where id=pr;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',pa::text,true);
  if exists(select 1 from public.catalogo_profissionais where id=pr) then raise exception 'suspenso ainda visível';end if;
  perform set_config('request.jwt.claim.sub',pr::text,true);
  bloqueado:=false;begin perform public.buscar_pacientes('ZZ Teste catálogo único');exception when others then bloqueado:=true;end;
  if not bloqueado then raise exception 'suspenso pesquisou paciente';end if;
  execute 'reset role';
  if has_table_privilege('anon','public.catalogo_profissionais','SELECT') or has_table_privilege('authenticated','ps_privado.aceites_termos','SELECT') or has_function_privilege('anon','public.ps_corrigir_convite_cuidador(uuid,text)','EXECUTE') then raise exception 'acesso indevido';end if;
  raise exception 'rollback fixtures' using errcode='PZ001';
 exception when sqlstate 'PZ001' then null;
 end;
end $$;
select 'PASS: aprovação/suspensão, descoberta bidirecional, aceite, privacidade, correção de convite e registro de termos; fixtures revertidas' as resultado;
