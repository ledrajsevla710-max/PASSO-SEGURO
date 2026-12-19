begin;
insert into auth.users(id,email,email_confirmed_at) values('ee100000-0000-4000-8000-000000000001','exclusao-paciente-teste@example.invalid',now()),('ee100000-0000-4000-8000-000000000002','exclusao-prof-teste@example.invalid',now());
insert into public.perfis_usuarios(id,nome_completo,tipo) values('ee100000-0000-4000-8000-000000000001','PACIENTE FICTÍCIO','paciente');
insert into public.profissionais(id,nome_completo,status) values('ee100000-0000-4000-8000-000000000002','PROFISSIONAL FICTÍCIO','ativo');
insert into public.inspecoes(paciente_id) values('ee100000-0000-4000-8000-000000000001');
insert into public.vinculos_profissionais(paciente_id,profissional_id,iniciador_id) values('ee100000-0000-4000-8000-000000000001','ee100000-0000-4000-8000-000000000002','ee100000-0000-4000-8000-000000000001');
set local role authenticated;
select set_config('request.jwt.claim.sub','ee100000-0000-4000-8000-000000000001',true);
do $$begin
 begin perform public.ps_solicitar_exclusao_conta(auth.uid());raise exception 'FAIL função reservada ao servidor';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role service_role;select public.ps_solicitar_exclusao_conta('ee100000-0000-4000-8000-000000000001');reset role;
do $$begin
 if not exists(select 1 from public.inspecoes where paciente_id='ee100000-0000-4000-8000-000000000001') then raise exception 'FAIL histórico';end if;
 if exists(select 1 from ps_privado.catalogo_pacientes where id='ee100000-0000-4000-8000-000000000001') then raise exception 'FAIL catálogo';end if;
 if exists(select 1 from public.vinculos_profissionais where paciente_id='ee100000-0000-4000-8000-000000000001' and status in ('ativo','pendente')) then raise exception 'FAIL vínculos';end if;
end$$;
set local role authenticated;
do $$begin
 begin perform public.ps_verificar_conta();raise exception 'FAIL acesso API';exception when insufficient_privilege then null;end;
 if exists(select 1 from public.inspecoes where paciente_id='ee100000-0000-4000-8000-000000000001') then raise exception 'FAIL RLS';end if;
 begin perform public.ps_listar_exclusoes_conta();raise exception 'FAIL lista privada';exception when insufficient_privilege then null;end;
end$$;
reset role;
set local role service_role;select public.ps_solicitar_exclusao_conta('ee100000-0000-4000-8000-000000000002');reset role;
do $$begin
 if not exists(select 1 from public.profissionais where id='ee100000-0000-4000-8000-000000000002' and status='suspenso') then raise exception 'FAIL suspender profissional';end if;
end$$;
rollback;
select 'PASS: acesso bloqueado, históricos preservados e solicitação privada; dados fictícios revertidos' as resultado;