-- Fixtures sintéticas revertidas; nenhuma mensagem é disparada.
do $$
declare p uuid:=gen_random_uuid(); prof uuid:=gen_random_uuid(); ad uuid:=gen_random_uuid();
 c1 uuid:=gen_random_uuid(); c2 uuid:=gen_random_uuid(); c3 uuid:=gen_random_uuid(); c4 uuid:=gen_random_uuid();
 i1 uuid; i2 uuid; i3 uuid; d1 uuid; d2 uuid; v uuid; bloqueado boolean; r jsonb;
 e1 text:='teste-'||c1::text||'@example.test'; e2 text:='teste-'||c2::text||'@example.test'; e3 text:='teste-'||c3::text||'@example.test'; e4 text:='teste-'||c4::text||'@example.test';
 ep1 text:='https://fcm.googleapis.com/fcm/send/fixture-'||gen_random_uuid()::text;
 ep2 text:='https://fcm.googleapis.com/fcm/send/fixture-'||gen_random_uuid()::text;
 hoje date:=(now() at time zone 'America/Fortaleza')::date;
begin
 begin
  insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
   (p,'teste-'||p::text||'@example.test',now(),'{"relato_amputacao_cadastro":true,"lado_amputacao_cadastro":"direito"}'),
   (prof,'teste-'||prof::text||'@example.test',now(),'{}'),(ad,'teste-'||ad::text||'@example.test',now(),'{}'),
   (c1,e1,now(),'{}'),(c2,e2,now(),'{}'),(c3,e3,now(),'{}'),(c4,e4,now(),'{}');
  insert into public.perfis_usuarios(id,nome_completo,tipo,historico_amputacao,local_amputacao) values(p,'TESTE SINTETICO','paciente',true,'Pé direito parcial');
  insert into public.profissionais(id,nome_completo,status) values(prof,'TESTE SINTETICO','ativo');
  insert into public.ps_administradores(id) values(ad);
  insert into public.vinculos_profissionais(paciente_id,profissional_id,iniciador_id,status) values(p,prof,p,'pendente') returning id into v;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',p::text,true);
  r:=public.meu_relato_amputacao();
  if r->>'lado'<>'direito' or r->>'localizacao'<>'Pé direito parcial' or r->>'atualizado_em' is null then raise exception 'cadastro não criou relato confirmado';end if;
  i1:=public.ps_convidar_cuidador(e1);i2:=public.ps_convidar_cuidador(e2);i3:=public.ps_convidar_cuidador(e3);
  if jsonb_array_length(public.ps_meu_cuidador()->'convites')<>3 then raise exception 'lista incompleta';end if;
  bloqueado:=false;begin perform public.ps_convidar_cuidador(e4);exception when others then bloqueado:=true;end;
  if not bloqueado then raise exception 'quarto convite permitido';end if;
  bloqueado:=false;begin perform public.ps_corrigir_convite_cuidador(i3,e2);exception when others then bloqueado:=true;end;
  if not bloqueado then raise exception 'e-mail duplicado permitido';end if;
  perform public.ps_corrigir_convite_cuidador(i3,e4);
  perform set_config('request.jwt.claim.sub',c3::text,true);
  if jsonb_array_length(public.ps_painel_cuidador())<>0 then raise exception 'e-mail anterior viu convite';end if;
  perform set_config('request.jwt.claim.sub',c1::text,true);
  perform public.ps_aceitar_cuidador(i1);
  perform public.ps_registrar_push_cuidado('cuidador',ep1,repeat('A',87),repeat('B',22));
  perform set_config('request.jwt.claim.sub',c2::text,true);
  perform public.ps_aceitar_cuidador(i2);
  perform public.ps_registrar_push_cuidado('cuidador',ep2,repeat('A',87),repeat('B',22));
  perform set_config('request.jwt.claim.sub',prof::text,true);
  perform public.responder_vinculo(v,'aceitar');
  if (public.acompanhamento_amputacao(p)->>'autorizado')::boolean then raise exception 'relato exposto sem compartilhamento';end if;
  perform set_config('request.jwt.claim.sub',p::text,true);
  perform public.autorizar_inspecoes(v,true);
  perform set_config('request.jwt.claim.sub',prof::text,true);
  r:=public.acompanhamento_amputacao(p);
  if r#>>'{relato,lado}'<>'direito' or r#>>'{relato,localizacao}'<>'Pé direito parcial' then raise exception 'relato não disponível';end if;
  perform public.registrar_avaliacao_amputacao(p,'sim','direito','transmetatarsiana','Classificação de teste',null,null);
  perform public.registrar_avaliacao_amputacao(p,'sim','direito','raio','Classificação de teste',null,null);
  if jsonb_array_length(public.acompanhamento_amputacao(p)->'avaliacoes')<>2 then raise exception 'classificação técnica não registrada';end if;
  execute 'reset role';
  select id into d1 from ps_privado.push_cuidado_dispositivos where endpoint=ep1;
  select id into d2 from ps_privado.push_cuidado_dispositivos where endpoint=ep2;
  if not public.ps_push_cuidado_revalidar(d1,p,hoje) or not public.ps_push_cuidado_revalidar(d2,p,hoje) then raise exception 'dois cuidadores não elegíveis';end if;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',p::text,true);
  perform public.ps_encerrar_cuidador(i1);
  perform set_config('request.jwt.claim.sub',c1::text,true);
  if jsonb_array_length(public.ps_painel_cuidador())<>0 then raise exception 'revogação individual falhou';end if;
  perform set_config('request.jwt.claim.sub',c2::text,true);
  if public.ps_painel_cuidador()->0->>'status'<>'ativo' then raise exception 'revogação afetou outro vínculo';end if;
  execute 'reset role';
  if public.ps_push_cuidado_revalidar(d1,p,hoje) or not public.ps_push_cuidado_revalidar(d2,p,hoje) then raise exception 'revogação push individual';end if;
  insert into public.inspecoes(paciente_id,data_inspecao) values(p,now());
  if public.ps_push_cuidado_revalidar(d2,p,hoje) then raise exception 'inspeção não cancelou avisos';end if;
  raise exception 'rollback fixtures' using errcode='PZ001';
 exception when sqlstate 'PZ001' then null;
 end;
end $$;
select 'PASS: relato novo, classificação técnica, três cuidadores, limite, duplicidade, revogação individual e revalidação do push; fixtures revertidas' as resultado;
