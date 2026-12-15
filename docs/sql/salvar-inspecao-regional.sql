-- Rascunho dependente de inspecoes_regioes. Não aplicar isoladamente.
begin;
create function public.ps_salvar_inspecao_regional(regioes jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare uid uuid := auth.uid(); iid uuid; r jsonb; a text; n integer;
begin
 if uid is null then raise exception 'Autenticação necessária'; end if;
 if regioes is null or jsonb_typeof(regioes) <> 'array' then raise exception 'Regiões inválidas'; end if;
 n := jsonb_array_length(regioes);
 if n < 1 or n > 10 then raise exception 'Selecione de uma a dez regiões'; end if;
 insert into public.inspecoes(paciente_id,data_inspecao,pe_direito_inspecionado,pe_esquerdo_inspecionado,identificou_alteracao,observacoes)
 values(uid,now(),false,false,exists(select 1 from jsonb_array_elements(regioes) x where (x->>'identificou_alteracao')::boolean is true),'Registro regional: consultar cobertura individual; ausência de alteração registrada não confirma ausência de problemas.')
 returning id into iid;
 for r in select value from jsonb_array_elements(regioes) loop
  if jsonb_typeof(r->'alteracoes') is distinct from 'array' then raise exception 'Alterações inválidas'; end if;
  if (r->>'identificou_alteracao')::boolean is distinct from (case when jsonb_array_length(r->'alteracoes')>0 then true when r->>'cobertura'='observada' then false else null end) then raise exception 'Informações inconsistentes'; end if;
  insert into public.inspecoes_regioes(inspecao_id,local_pe,cobertura,identificou_alteracao,observacoes)
  values(iid,r->>'local_pe',r->>'cobertura',(r->>'identificou_alteracao')::boolean,r->>'observacoes');
  for a in select distinct value from jsonb_array_elements_text(r->'alteracoes') loop
   insert into public.alteracoes(inspecao_id,tipo_alteracao,local_pe) values(iid,a,r->>'local_pe');
  end loop;
 end loop;
 return iid;
end;
$$;
revoke all on function public.ps_salvar_inspecao_regional(jsonb) from public, anon;
grant execute on function public.ps_salvar_inspecao_regional(jsonb) to authenticated;
-- Testar permissões, rollback, compatibilidade com histórico e duplicação por reenvio.
-- Fotos são operação separada e exigem tratamento de falhas.
rollback;
