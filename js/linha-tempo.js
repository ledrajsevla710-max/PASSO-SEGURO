document.addEventListener("DOMContentLoaded",()=>{
 const root=document.getElementById("ps-linha-tempo");if(!root)return;
 const db=window.PASSO_SEGURO?.supabaseClient||window.supabaseClient;
 const list=root.querySelector("ol"),status=root.querySelector("[role=status]");let version=0,limit=10;
 async function load(){
 const token=++version;imprimir.disabled=true;list.replaceChildren();status.textContent="Consultando seu acompanhamento...";
 try{
 const {data:auth,error:ae}=await db.auth.getUser();if(ae||!auth?.user)throw Error();
 const {data,error}=await db.from("inspecoes").select("id,data_inspecao,identificou_alteracao,observacoes,alteracoes(tipo_alteracao,local_pe),fotos_inspecao(id)").eq("paciente_id",auth.user.id).order("data_inspecao",{ascending:false}).order("id").limit(limit+1);
 if(token!==version)return;if(error)throw error;
 const rows=data||[]; let regioes=[]; if(rows.length){const resposta=await db.from("inspecoes_regioes").select("inspecao_id,local_pe,cobertura,identificou_alteracao,observacoes").in("inspecao_id",rows.map(r=>r.id));if(!resposta.error)regioes=resposta.data||[];} if(token!==version)return;root.querySelector("#ps-tempo-mais").hidden=rows.length<=limit;
 for(const row of rows.slice(0,limit)){
 const li=document.createElement("li"),heading=document.createElement("h3"),date=document.createElement("time"),summary=document.createElement("p");
 heading.textContent="Registro de inspeção";date.dateTime=row.data_inspecao;date.textContent=new Date(row.data_inspecao).toLocaleString("pt-BR");
 summary.textContent=row.identificou_alteracao?"Alteração relatada pelo paciente.":"Nenhuma alteração registrada. Isso não confirma ausência de problemas.";
 li.append(date,heading,summary);
 if(row.observacoes){const p=document.createElement("p");p.textContent=row.observacoes;li.append(p);}
 if(row.alteracoes?.length){const ul=document.createElement("ul");for(const alt of row.alteracoes){const item=document.createElement("li");item.textContent=alt.tipo_alteracao.replaceAll("_"," ")+" — "+(window.PassoSeguroFotos?.traduzirLocal(alt.local_pe)||alt.local_pe);ul.append(item);}li.append(ul);}
 const detalhes=regioes.filter(r=>r.inspecao_id===row.id);if(detalhes.length){const ul=document.createElement("ul");for(const r of detalhes){const item=document.createElement("li");item.textContent=(window.PassoSeguroFotos?.traduzirLocal(r.local_pe)||r.local_pe)+" — "+({observada:"Observada",parcial:"Parcialmente observada",nao_observada:"Não observada"}[r.cobertura]||"Cobertura desconhecida")+(r.observacoes?" — "+r.observacoes:"");ul.append(item);}li.append(ul);}const p=document.createElement("p");p.textContent=(row.fotos_inspecao?.length||0)+" fotografia(s) vinculada(s).";li.append(p);list.append(li);
 }
 imprimir.disabled=!list.children.length;status.textContent=rows.length?"Registros mais recentes primeiro.":"Ainda não há registros. Você pode iniciar uma inspeção.";
 }catch{if(token===version)status.textContent="Não foi possível carregar seu acompanhamento. Tente atualizar.";}
 }
 const imprimir=document.createElement("button");imprimir.type="button";imprimir.disabled=true;imprimir.textContent="Imprimir acompanhamento exibido";imprimir.onclick=()=>{if(imprimir.disabled||!list.children.length)return;const janela=window.open("","_blank");if(!janela){status.textContent="Permita a abertura da janela de impressão.";return;}janela.opener=null;const doc=janela.document;doc.title="Passo Seguro — acompanhamento";const titulo=doc.createElement("h1");titulo.textContent="Passo Seguro — registros de autocuidado";const aviso=doc.createElement("p");aviso.textContent="Relatos do paciente, não constituem diagnóstico. Documento confidencial. Inclui somente os registros exibidos.";doc.body.append(titulo,aviso,doc.importNode(list,true));janela.focus();janela.print();};root.append(imprimir);
 root.querySelector("#ps-tempo-atualizar").onclick=()=>{limit=10;load();};root.querySelector("#ps-tempo-mais").onclick=()=>{limit+=10;load();};
 document.querySelectorAll('[data-page="historico"]').forEach(b=>b.addEventListener("click",()=>{limit=10;load();}));load();
});