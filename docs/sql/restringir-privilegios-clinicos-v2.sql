-- Migração ps_restringir_privilegios_clinicos_v2 aplicada no Supabase.
revoke all on public.inspecoes, public.alteracoes, public.fotos_inspecao from public, anon;
revoke truncate, references, trigger, delete on public.inspecoes, public.alteracoes from authenticated;
revoke truncate, references, trigger, update on public.fotos_inspecao from authenticated;
