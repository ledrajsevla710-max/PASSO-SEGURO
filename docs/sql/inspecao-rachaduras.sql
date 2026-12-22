-- Aceita rachaduras como sinal independente sem reclassificar inspeções antigas.
do $migration$
declare
  definition text := pg_get_functiondef('public.ps_salvar_inspecao_regional(jsonb)'::regprocedure);
  rule text;
begin
  select pg_get_constraintdef(oid) into strict rule from pg_constraint
    where conrelid='public.alteracoes'::regclass and conname='tipo_alteracao_valido';
  if position('''rachadura''' in rule)=0 then
    if position('''bolha''::text' in rule)=0 then raise exception 'Verifique a lista de sinais'; end if;
    execute 'alter table public.alteracoes add constraint tipo_alteracao_com_rachadura '||
      replace(rule,'''bolha''::text','''bolha''::text, ''rachadura''::text');
    alter table public.alteracoes drop constraint tipo_alteracao_valido;
    alter table public.alteracoes rename constraint tipo_alteracao_com_rachadura to tipo_alteracao_valido;
  end if;
  if position('''rachadura''' in definition)=0 then
    if position('''bolha'',''calo''' in definition)=0 then raise exception 'Verifique a validação regional'; end if;
    execute replace(definition,'''bolha'',''calo''','''bolha'',''rachadura'',''calo''');
  end if;
end $migration$;