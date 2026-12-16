-- Executar somente após publicar a função ps-cuidado-push.
create extension if not exists pg_cron;
create extension if not exists pg_net;
-- Execução a cada 10 min, sem custo contratado adicional; sujeita a limites do plano.
select cron.schedule('ps-cuidado-push-10min','*/10 * * * *',$job$
 select net.http_post(
 url:='https://mzswyxklinbgkfqiatnc.supabase.co/functions/v1/ps-cuidado-push',
 headers:=jsonb_build_object('Content-Type','application/json','x-ps-cron-token',(select decrypted_secret from vault.decrypted_secrets where name='ps_cuidado_cron_token')),
 body:='{}'::jsonb,timeout_milliseconds:=30000
 );
 delete from ps_privado.push_cuidado_envios where criado_em<now()-interval '7 days';
$job$);
-- Uma execução inicial para gerar as chaves VAPID dentro do servidor, sem expor segredos.
select net.http_post(url:='https://mzswyxklinbgkfqiatnc.supabase.co/functions/v1/ps-cuidado-push',
 headers:=jsonb_build_object('Content-Type','application/json','x-ps-cron-token',(select decrypted_secret from vault.decrypted_secrets where name='ps_cuidado_cron_token')),
 body:='{}'::jsonb,timeout_milliseconds:=30000);
