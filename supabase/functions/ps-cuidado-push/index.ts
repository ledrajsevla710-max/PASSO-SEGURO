import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import webpush from "npm:web-push@3.6.7";
const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const res=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const safeEqual=(a:string,b:string)=>{if(a.length!==b.length)return false;let x=0;for(let i=0;i<a.length;i++)x|=a.charCodeAt(i)^b.charCodeAt(i);return x===0;};
Deno.serve(async(req)=>{
 if(req.method!=="POST")return res({error:"method"},405);
 const token=req.headers.get("x-ps-cron-token")||"";
 if(!/^[a-f0-9]{64}$/.test(token))return res({error:"unauthorized"},401);
 try{
 let {data:cfg,error}=await admin.rpc("ps_push_config_servidor");
 if(error||!cfg?.token||!safeEqual(token,cfg.token))return res({error:"unauthorized"},401);
 if(!cfg.publicKey||!cfg.privateKey){
 const k=webpush.generateVAPIDKeys();
 const {error:e}=await admin.rpc("ps_push_iniciar_chaves",{p_public:k.publicKey,p_private:k.privateKey});if(e)throw Error("keys");
 const next=await admin.rpc("ps_push_config_servidor");if(next.error)throw Error("config");cfg=next.data;
 }
 let somenteVinculo=false;try{somenteVinculo=(await req.json())?.tipo==="vinculo";}catch{}
 let sent=0,failed=0,skipped=0;
 // Solicitações de vínculo: processamento independente dos lembretes.
 const vinculos=await admin.rpc("ps_push_vinculos_pendentes");
 if(vinculos.error){if(somenteVinculo)throw Error("queue-vinculo");failed++;}
 else{
 const rowsV=vinculos.data||[];
 for(let i=0;i<rowsV.length;i+=5)await Promise.all(rowsV.slice(i,i+5).map(async(row)=>{
  const resultado=async(sucesso:boolean)=>{
   const result=await admin.rpc("ps_push_vinculo_resultado",{p_dispositivo:row.dispositivo_id,p_vinculo:row.vinculo_id,p_tentativa:row.tentativa,p_sucesso:sucesso});
   if(result.error)throw Error("result");
  };
  try{
   const v=await admin.rpc("ps_push_vinculo_revalidar",{p_dispositivo:row.dispositivo_id,p_vinculo:row.vinculo_id});
   if(v.error)throw Error("revalidate");
   if(v.data!==true){await resultado(true);skipped++;return;}
   await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.segredo_auth}},JSON.stringify({kind:"profissional"}),{vapidDetails:{subject:"mailto:jardelalves@id.uff.br",publicKey:cfg.publicKey,privateKey:cfg.privateKey},TTL:3600,urgency:"high",timeout:5000});
   sent++;await resultado(true);
  }catch(err){
   failed++;
   if([404,410].includes((err as {statusCode?:number})?.statusCode||0))await admin.rpc("ps_push_cuidado_expirar",{p_dispositivo:row.dispositivo_id});
   else try{await resultado(false);}catch{}
  }
 }));
 }
 if(somenteVinculo)return res({ok:true,sent,failed,skipped});
 const {data:rows,error:e}=await admin.rpc("ps_push_cuidado_pendentes");if(e)throw Error("queue");
 for(const row of rows||[]){
 try{
 const v=await admin.rpc("ps_push_cuidado_revalidar",{p_dispositivo:row.dispositivo_id,p_paciente:row.paciente_id,p_dia:row.dia});if(v.error||v.data!==true){skipped++;continue;}
 // Generic content, even on locked/shared devices. No patient identity, clinical data or access tokens.
 const payload=JSON.stringify({kind:row.papel==="cuidador"?"cuidador":"paciente"});
 await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.segredo_auth}},payload,{vapidDetails:{subject:"mailto:jardelalves@id.uff.br",publicKey:cfg.publicKey,privateKey:cfg.privateKey},TTL:120,urgency:"normal",timeout:5000});
 sent++;
 }catch(err){failed++;if([404,410].includes((err as {statusCode?:number})?.statusCode||0))await admin.rpc("ps_push_cuidado_expirar",{p_dispositivo:row.dispositivo_id});}
 }
 return res({ok:true,sent,failed,skipped});
 }catch{return res({error:"unavailable"},503);}
});
