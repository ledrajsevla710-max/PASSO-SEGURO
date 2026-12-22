do $teste$
declare a uuid:=gen_random_uuid(); p uuid:=gen_random_uuid(); v timestamptz; x jsonb;
begin
 begin
 insert into auth.users(id) values(a),(p);
 insert into public.ps_administradores(id) values(a);
 insert into public.profissionais(id,nome_completo,status) values(p,'Teste temporário','pendente') returning updated_at into v;
 perform set_config('request.jwt.claim.sub',p::text,true);
 begin perform public.ps_painel_profissionais(); raise exception 'acesso indevido'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.ps_painel_profissionais();
 perform public.ps_decidir_profissional(p,'pendente',v,'ativo','Teste de conferência');
 if not exists(select from public.ps_auditoria_profissional where profissional_id=p and parecer='Teste de conferência') then raise exception 'auditoria'; end if;
 perform set_config('request.jwt.claim.sub',p::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',p,'amr',jsonb_build_array(jsonb_build_object('method','password','timestamp',floor(extract(epoch from now())))))::text,true);
 x:=public.ps_conta_profissional();
 if x#>>'{aviso,status}' is distinct from 'ativo' then raise exception 'aviso'; end if;
 x:=public.ps_conta_profissional('solicitar');
 if x->>'pedido' is null or x->>'status'<>'suspenso' then raise exception 'pedido'; end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 select updated_at into v from public.profissionais where id=p;
 begin perform public.ps_decidir_profissional(p,'suspenso',v,'ativo','Teste'); raise exception 'aprovação indevida'; exception when others then if sqlerrm<>'ENCERRADO' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',p::text,true);
 x:=public.ps_conta_profissional('cancelar');
 if x->>'status'<>'pendente' or x->>'pedido' is not null then raise exception 'cancelamento'; end if;
 raise exception sqlstate 'Z9901';
 exception when sqlstate 'Z9901' then null;
 end;
 if exists(select from auth.users where id in (a,p)) then raise exception 'rollback'; end if;
end $teste$;