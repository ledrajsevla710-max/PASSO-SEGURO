-- Executar como mantenedor no SQL Editor. Somente dados fictícios.
-- O subbloco reverte TODAS as inserções ao terminar. Não cria arquivos Storage.
do $$
declare
  paciente uuid:=gen_random_uuid(); prof uuid:=gen_random_uuid(); terceiro uuid:=gen_random_uuid();
  insp uuid:=gen_random_uuid(); vinculo uuid:=gen_random_uuid(); velha uuid:=gen_random_uuid(); nova uuid:=gen_random_uuid();
  caminho_velha text:=paciente::text||'/'||insp::text||'/ficticia-antiga.png';
  caminho_nova text:=paciente::text||'/'||insp::text||'/ficticia-nova.png';
  n integer;
begin
  begin
    insert into auth.users(id) values (paciente),(prof),(terceiro);
    insert into public.perfis_usuarios(id,nome_completo,tipo) values (paciente,'TESTE SINTÉTICO','paciente');
    insert into public.profissionais(id,nome_completo,status) values(prof,'TESTE SINTÉTICO','ativo'),(terceiro,'TESTE SINTÉTICO','ativo');
    insert into public.vinculos_profissionais(id,paciente_id,profissional_id,iniciador_id,status)
      values(vinculo,paciente,prof,paciente,'pendente');
    perform set_config('request.jwt.claim.sub',prof::text,true);
    update public.vinculos_profissionais set status='ativo' where id=vinculo;
    insert into public.inspecoes(id,paciente_id) values(insp,paciente);
    insert into public.fotos_inspecao(id,inspecao_id,nome_arquivo,caminho_arquivo,tipo_mime,tamanho_bytes,local_pe,compartilhavel_equipe)
      values(velha,insp,'ficticia-antiga.png',caminho_velha,'image/png',1,'planta_direita',false),
            (nova,insp,'ficticia-nova.png',caminho_nova,'image/png',1,'planta_direita',true);

    execute 'set local role authenticated';
    -- Profissional validado e vinculado, mas sem histórico: não vê fotos.
    select count(*) into n from public.fotos_inspecao_autorizadas(insp);
    if n<>0 or ps_privado.profissional_pode_baixar_foto(caminho_nova) then raise exception 'histórico não autorizado'; end if;

    perform set_config('request.jwt.claim.sub',paciente::text,true);
    perform public.autorizar_inspecoes(vinculo,true); -- autorização antiga sem fotos
    perform set_config('request.jwt.claim.sub',prof::text,true);
    select count(*) into n from public.fotos_inspecao_autorizadas(insp);
    if n<>1 or ps_privado.profissional_pode_baixar_foto(caminho_velha) or not ps_privado.profissional_pode_baixar_foto(caminho_nova) then raise exception 'proteção de foto antiga / envio novo'; end if;

    perform set_config('request.jwt.claim.sub',paciente::text,true);
    perform public.autorizar_historico_e_fotos(vinculo,true);
    perform set_config('request.jwt.claim.sub',prof::text,true);
    select count(*) into n from public.fotos_inspecao_autorizadas(insp);
    if n<>2 or not ps_privado.profissional_pode_baixar_foto(caminho_velha) then raise exception 'compartilhamento unificado'; end if;
    -- Não concede leitura direta da tabela de fotos ou modificação do paciente.
    select count(*) into n from public.fotos_inspecao where id in (velha,nova);
    if n<>0 then raise exception 'acesso direto indevido'; end if;

    perform set_config('request.jwt.claim.sub',terceiro::text,true);
    select count(*) into n from public.fotos_inspecao_autorizadas(insp);
    if n<>0 or ps_privado.profissional_pode_baixar_foto(caminho_nova) then raise exception 'profissional sem vínculo'; end if;

    perform set_config('request.jwt.claim.sub',paciente::text,true);
    perform public.autorizar_historico_e_fotos(vinculo,false);
    perform set_config('request.jwt.claim.sub',prof::text,true);
    select count(*) into n from public.fotos_inspecao_autorizadas(insp);
    if n<>0 or ps_privado.profissional_pode_baixar_foto(caminho_nova) then raise exception 'revogação'; end if;

    perform set_config('request.jwt.claim.sub',paciente::text,true);
    perform public.autorizar_historico_e_fotos(vinculo,true);
    delete from public.fotos_inspecao where id=nova;
    if not exists(select 1 from public.inspecoes where id=insp) then raise exception 'inspeção foi removida'; end if;
    perform set_config('request.jwt.claim.sub',prof::text,true);
    select count(*) into n from public.fotos_inspecao_autorizadas(insp);
    if n<>1 or ps_privado.profissional_pode_baixar_foto(caminho_nova) then raise exception 'foto excluída ainda acessível'; end if;
    execute 'reset role';
    raise exception 'rollback fixtures' using errcode='PZ001';
  exception when sqlstate 'PZ001' then
    null;
  end;
end $$;
select 'PASS: vínculo, envio informado, privacidade de fotos antigas, autorização unificada, terceiro, revogação e exclusão de metadados (fixtures revertidas)' as resultado;
