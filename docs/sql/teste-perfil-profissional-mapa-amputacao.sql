-- Exercita somente dados sintéticos; subtransação revertida ao fim.
do $$
declare p uuid:=gen_random_uuid(); prof uuid:=gen_random_uuid(); terceiro uuid:=gen_random_uuid(); pend uuid:=gen_random_uuid(); v uuid; bloqueado boolean; r jsonb;
begin
 begin
  insert into auth.users(id) values(p),(prof),(terceiro),(pend);
  insert into public.perfis_usuarios(id,nome_completo,tipo) values(p,'PACIENTE FICTICIO','paciente');
  insert into public.profissionais(id,nome_completo,status,especialidade,registro_profissional,conselho)
   values(prof,'PROF FICTICIO','ativo','Estomaterpia','TESTE','COREN'),(terceiro,'TERCEIRO FICTICIO','ativo','Outra área','TESTE2','COREN'),(pend,'PENDENTE FICTICIO','pendente','Área pendente','TESTE3','COREN');
  insert into public.vinculos_profissionais(paciente_id,profissional_id,iniciador_id,status) values(p,prof,p,'pendente') returning id into v;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',prof::text,true);
  if public.atualizar_area_profissional('  Estomaterapia  ')<>'Estomaterapia' then raise exception 'Área não atualizada';end if;
  if not exists(select 1 from public.profissionais where id=prof and especialidade='Estomaterapia' and nome_completo='PROF FICTICIO' and conselho='COREN' and registro_profissional='TESTE' and status='ativo') then raise exception 'Dados validados modificados';end if;
  if has_column_privilege('authenticated','public.profissionais','especialidade','UPDATE') or has_column_privilege('authenticated','public.profissionais','registro_profissional','UPDATE') then raise exception 'UPDATE de campos profissionais liberado';end if;
  -- Status já possui privilégio de coluna para o fluxo administrativo, protegido por política RLS.
  update public.profissionais set status='suspenso' where id=prof;
  if found then raise exception 'Profissional alterou seu próprio status';end if;
  if has_function_privilege('anon','public.atualizar_area_profissional(text)','EXECUTE') or has_function_privilege('anon','ps_privado.atualizar_area_profissional(text)','EXECUTE') then raise exception 'Acesso anon liberado';end if;
  bloqueado:=false;begin perform public.atualizar_area_profissional(repeat('a',121));exception when invalid_parameter_value then bloqueado:=true;end;
  if not bloqueado then raise exception 'Limite de área ignorado';end if;
  perform public.responder_vinculo(v,'aceitar');
  perform set_config('request.jwt.claim.sub',p::text,true);
  perform public.autorizar_inspecoes(v,true);
  bloqueado:=false;begin perform public.atualizar_area_profissional('Outra área');exception when insufficient_privilege then bloqueado:=true;end;
  if not bloqueado then raise exception 'Paciente editou área profissional';end if;
  perform set_config('request.jwt.claim.sub',pend::text,true);
  bloqueado:=false;begin perform public.atualizar_area_profissional('Outra área');exception when insufficient_privilege then bloqueado:=true;end;
  if not bloqueado then raise exception 'Pendente editou área profissional';end if;
  perform set_config('request.jwt.claim.sub',prof::text,true);
  perform public.registrar_avaliacao_amputacao(p,'sim','direito','boyd','Registro fictício',null,null);
  perform public.registrar_avaliacao_amputacao(p,'sim','esquerdo','pirogoff','Registro fictício',null,null);
  r:=public.acompanhamento_amputacao(p);
  if jsonb_array_length(r->'avaliacoes')<>2 or not exists(select 1 from jsonb_array_elements(r->'avaliacoes') a where a->>'nivel'='boyd') or not exists(select 1 from jsonb_array_elements(r->'avaliacoes') a where a->>'nivel'='pirogoff') then raise exception 'Níveis não preservados';end if;
  perform set_config('request.jwt.claim.sub',terceiro::text,true);
  bloqueado:=false;begin perform public.registrar_avaliacao_amputacao(p,'sim','direito','boyd',null,null,null);exception when insufficient_privilege then bloqueado:=true;end;
  if not bloqueado then raise exception 'Terceiro sem vínculo registrou avaliação';end if;
  execute 'reset role';
  if not exists(select 1 from public.catalogo_profissionais where id=prof and especialidade='Estomaterapia' and publicado) then raise exception 'Catálogo não sincronizou';end if;
  if not exists(select 1 from public.profissionais where id=terceiro and especialidade='Outra área') then raise exception 'Outro perfil alterado';end if;
  raise exception 'rollback fixtures' using errcode='PZ001';
 exception when sqlstate 'PZ001' then null;
 end;
end $$;
select 'PASS: área própria e catálogo, permissões preservadas, níveis Boyd/Pirogoff e vínculo autorizado; fixtures revertidas' as resultado;
