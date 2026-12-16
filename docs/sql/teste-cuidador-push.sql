-- Fixtures sintéticas inteiramente revertidas. Não envia push a dispositivos reais.
do $$
declare p uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); t uuid:=gen_random_uuid(); convidado uuid; d uuid; dados jsonb; bloqueado boolean;
 email_c text:='teste-'||c::text||'@example.test'; email_t text:='teste-'||t::text||'@example.test';
 ep text:='https://fcm.googleapis.com/fcm/send/fixture-'||gen_random_uuid()::text;
 hoje date:=(now() at time zone 'America/Fortaleza')::date;
begin
 begin
  insert into auth.users(id,email,email_confirmed_at) values(p,'teste-'||p::text||'@example.test',now()),(c,email_c,now()),(t,email_t,now());
  insert into public.perfis_usuarios(id,nome_completo,tipo) values(p,'TESTE SINTETICO','paciente');
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',p::text,true);
  convidado:=public.ps_convidar_cuidador(email_c);
  dados:=public.ps_meu_cuidador();if dados#>>'{convite,status}'<>'pendente' then raise exception 'convite';end if;
  perform set_config('request.jwt.claim.sub',t::text,true);
  if jsonb_array_length(public.ps_painel_cuidador())<>0 then raise exception 'terceiro viu convite';end if;
  bloqueado:=false;begin perform public.ps_aceitar_cuidador(convidado);exception when insufficient_privilege then bloqueado:=true;end;
  if not bloqueado then raise exception 'terceiro aceitou convite';end if;
  perform set_config('request.jwt.claim.sub',c::text,true);
  if (public.ps_painel_cuidador()->0->>'status')<>'pendente' or not public.ps_destino_cuidador() then raise exception 'convite não aparece';end if;
  perform public.ps_aceitar_cuidador(convidado);
  dados:=public.ps_painel_cuidador();if dados->0->>'status'<>'ativo' or (dados->0->>'registrada')::boolean then raise exception 'estado inicial';end if;
  perform public.ps_registrar_push_cuidado('cuidador',ep,repeat('A',87),repeat('B',22));
  if not public.ps_estado_push_cuidado(ep) then raise exception 'dispositivo não registrado';end if;
  -- Credencial do cron/chave privada nunca acessíveis ao autenticado.
  bloqueado:=false;begin perform public.ps_push_config_servidor();exception when insufficient_privilege then bloqueado:=true;end;
  if not bloqueado then raise exception 'chave indevidamente acessível';end if;
  execute 'reset role';
  select id into d from ps_privado.push_cuidado_dispositivos where endpoint=ep;
  if not public.ps_push_cuidado_revalidar(d,p,hoje) then raise exception 'pendência deveria ser elegível';end if;
  insert into public.inspecoes(paciente_id,data_inspecao) values(p,now());
  if public.ps_push_cuidado_revalidar(d,p,hoje) then raise exception 'lembrete não cancelado após inspeção';end if;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub',c::text,true);
  if not (public.ps_painel_cuidador()->0->>'registrada')::boolean then raise exception 'registro não sincronizou';end if;
  perform set_config('request.jwt.claim.sub',t::text,true);
  if public.ps_estado_push_cuidado(ep) then raise exception 'dispositivo de terceiro';end if;
  perform set_config('request.jwt.claim.sub',p::text,true);
  perform public.ps_encerrar_cuidador(convidado);
  perform set_config('request.jwt.claim.sub',c::text,true);
  if jsonb_array_length(public.ps_painel_cuidador())<>0 then raise exception 'revogação';end if;
  execute 'reset role';
  if public.ps_push_cuidado_revalidar(d,p,hoje+1) then raise exception 'revogação não cancela push';end if;
  raise exception 'rollback fixtures' using errcode='PZ001';
 exception when sqlstate 'PZ001' then null;
 end;
end $$;
select 'PASS: convite por e-mail confirmado, acesso restrito, push privado, registro diário e revogação; fixtures revertidas' as resultado;
