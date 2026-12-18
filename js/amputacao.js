(function(){
"use strict";
const SITUACAO=[["nao_sei","Não sei / não informado"],["sim","Sim"],["nao","Não"]];
const LADO=[["nao_sei","Não sei"],["direito","Direito"],["esquerdo","Esquerdo"],["bilateral","Ambos os lados"]];
const NIVEL=[
 ["nao_sei","Nível não definido"],
 ["dedos","Amputação de pododáctilo(s) (artelho)"],
 ["raio","Amputação de raio (pododáctilo e metatarso)"],
 ["transmetatarsiana","Amputação transmetatarsiana"],
 ["lisfranc","Desarticulação de Lisfranc (tarsometatarsal)"],
 ["chopart","Desarticulação de Chopart (mediotársica)"],
 ["syme","Amputação de Syme (nível do tornozelo)"],
 ["boyd","Amputação de Boyd (retropé / tornozelo)"],
 ["pirogoff","Amputação de Pirogoff (retropé / tornozelo)"],
 ["transtibial","Amputação transtibial"],
 ["desarticulacao_joelho","Desarticulação do joelho"],
 ["transfemoral","Amputação transfemoral"],
 ["desarticulacao_quadril","Desarticulação do quadril"],
 ["parcial_pe","Amputação parcial do pé (nível não especificado)"],
 ["pe","Amputação do pé (nível não especificado)"],
 ["abaixo_joelho","Abaixo do joelho (nível não especificado)"],
 ["acima_joelho","Acima do joelho (nível não especificado)"],
 ["multiplos","Múltiplos níveis / bilateral com níveis distintos"],
 ["outro","Outro nível"]
];
const label=(op,v)=>op.find(x=>x[0]===v)?.[1]||"Não informado";
const el=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
const field=(parent,name,options,kind="text",max=500)=>{const l=el("label",name),f=el(options?"select":kind==="textarea"?"textarea":"input");if(options){for(const [v,t] of options){const o=el("option",t);o.value=v;f.append(o);}}else{if(kind!=="textarea")f.type=kind;if(kind!=="date")f.maxLength=max;}l.append(f);parent.append(l);return f;};
function campos(parent,prof=false){
 const situacao=field(parent,"Possui histórico de amputação em pé ou membro inferior?",SITUACAO);
 const bloco=el("div");parent.append(bloco);
 const lado=field(bloco,"Qual lado?",LADO);
 const nivel=prof?field(bloco,"Tipo e nível anatômico da amputação",NIVEL):null;
 const mapaHost=prof?el("div"):null;if(mapaHost)bloco.append(mapaHost);
 const localizacao=field(bloco,prof?"Detalhamento anatômico (lado, pododáctilos ou raios e nível)":"Qual parte? (ex.: dedo do pé esquerdo)",null,"textarea");
 const mapa=prof?window.PassoSeguroMapaAmputacao?.mount(mapaHost,nivel,lado,localizacao):null;
 const revisaoLocal=prof?window.PassoSeguroRevisorClinico?.mount(localizacao,bloco):null;
 function sync(){bloco.hidden=situacao.value!=="sim";for(const f of [lado,nivel,localizacao].filter(Boolean))f.disabled=bloco.hidden;mapa?.sync();if(bloco.hidden)revisaoLocal?.reset();}
 situacao.addEventListener("change",sync);sync();
 function set(r={}){situacao.value=r.situacao||"nao_sei";lado.value=r.lado||"nao_sei";if(nivel)nivel.value=r.nivel||"nao_sei";localizacao.value=r.localizacao||"";revisaoLocal?.reset();mapa?.reset();sync();}
 function get(){const sim=situacao.value==="sim";return {p_situacao:situacao.value,p_lado:sim?lado.value:null,p_localizacao:sim?localizacao.value.trim():null,...(prof?{p_nivel:sim?nivel.value:null}:{})};}
 return {set,get};
}
function resumo(r){if(!r)return "Não informado pelo paciente.";return [label(SITUACAO,r.situacao),...(r.situacao==="sim"?[label(LADO,r.lado),r.nivel?label(NIVEL,r.nivel):"",r.localizacao||""]:[])].filter(Boolean).join(" — ");}
function paciente(db,root){
 const form=el("form"),status=el("p"),f=campos(form),save=el("button","Salvar informações sobre amputação");
 status.setAttribute("role","status");save.type="submit";save.className="btn-primary";save.disabled=true;form.append(save,status);root.append(form);
 let loading=false;
 async function load(){if(loading)return;loading=true;save.disabled=true;try{const {data,error}=await db.rpc("meu_relato_amputacao");if(error||!data)throw Error();f.set(data);status.textContent=data.atualizado_em?"":"Confira as informações do cadastro e salve para disponibilizar ao profissional autorizado.";save.disabled=false;}catch{status.textContent="Não foi possível consultar. Abra o perfil novamente para tentar.";}finally{loading=false;}}
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const {error}=await db.rpc("salvar_relato_amputacao",f.get());if(error)throw Error();status.textContent="Informações salvas.";}catch{status.textContent="Não foi possível salvar. Tente novamente.";}finally{save.disabled=false;}};
 document.querySelectorAll('[data-page="perfil"]').forEach(b=>b.addEventListener("click",load));load();
}
function profissional(db,root){
 const selector=field(root,"Paciente vinculado",[["","Selecione um paciente"]]);
 const status=el("p");status.setAttribute("role","status");const relato=el("p"),history=el("div"),form=el("form");form.hidden=true;
 const title=el("h3","Registrar atendimento"),f=campos(form,true),obs=field(form,"Observações e plano de acompanhamento (opcional)",null,"textarea",2000);
 form.className="ps-form-acompanhamento";history.className="ps-historico-acompanhamento";
 const revisaoObs=window.PassoSeguroRevisorClinico?.mount(obs,form);
 const assistente=window.PassoSeguroSandrinhaProfissional?.mount(form,obs,()=>{
  if(!active||!report||report.id!==selector.value||form.hidden)return null;
  const current=f.get(),atual=current.p_situacao==="nao_sei"?"":resumo({situacao:current.p_situacao,lado:current.p_lado,nivel:current.p_nivel,localizacao:current.p_localizacao});
  const prev=report.anterior, classificacaoAlterada=!!prev&&(current.p_situacao!==prev.situacao||(current.p_situacao==="sim"&&(current.p_lado!==prev.lado||current.p_nivel!==prev.nivel)));
  const classificacaoAtual=current.p_situacao==="nao_sei"?"":resumo({situacao:current.p_situacao,lado:current.p_lado,nivel:current.p_nivel});
  return {id:report.id,relato:report.relato?resumo(report.relato):"",anterior:prev?new Date(prev.registrado_em).toLocaleDateString("pt-BR")+" — "+resumo(prev):"",atual,classificacaoAtual,classificacaoAlterada,observacoes:obs.value.trim(),retorno:retorno.value?retorno.value.split("-").reverse().join("/"):"",campos:{situacao:current.p_situacao,lado:current.p_lado,nivel:current.p_nivel,localizacao:current.p_localizacao},historico:report.historico,inspecoes:report.inspecoes};
 });
 const retorno=field(form,"Data sugerida de retorno (opcional)",null,"date");
 form.addEventListener("input",()=>assistente?.refresh());
 form.addEventListener("change",()=>assistente?.refresh());
 const save=el("button","Registrar atendimento");save.type="submit";save.className="botao-profissional";
 const relBox=el("section"),relTitle=el("h3","Histórico informado pelo paciente");relBox.className="ps-relato-clinico";relBox.append(relTitle,relato);relBox.hidden=true;
 const prefillNotice=el("p");prefillNotice.className="ps-relato-confirmar";prefillNotice.hidden=true;
 const printBtn=el("button","Imprimir acompanhamento");printBtn.type="button";printBtn.className="botao-profissional";printBtn.hidden=true;printBtn.disabled=true;
 const last=el("p"),reuse=el("button","Restaurar última classificação");reuse.type="button";reuse.className="ps-vinculo-secundario";reuse.hidden=true;last.hidden=true;
 form.prepend(title,prefillNotice,last,reuse);form.append(save);root.append(status,relBox,printBtn,form,history);
 let seq=0,listSeq=0,busy=false,active=false,report=null,names=new Map();
 function cleanPrint(){const sheet=document.getElementById("ps-acompanhamento-impressao");if(sheet)sheet.remove();document.body?.classList.remove("ps-imprimir-acompanhamento");}
 printBtn.onclick=async()=>{
  if(printBtn.disabled||!active||!report||report.id!==selector.value)return;
  const id=selector.value,mine=seq;printBtn.disabled=true;
  try{
   // Revalida autorização no servidor e não imprime o formulário ainda não salvo.
   const {data,error}=await db.rpc("acompanhamento_amputacao",{p_paciente:id});
   if(mine!==seq||!active||selector.value!==id)return;
   if(error||!data||!data.autorizado){clear();status.textContent="Não foi possível confirmar a autorização para imprimir.";return;}
   cleanPrint();
   const sheet=el("section");sheet.id="ps-acompanhamento-impressao";
   sheet.append(el("h1","PASSO SEGURO"),el("h2","Relatório de acompanhamento clínico"),el("p","Paciente: "+(names.get(id)||"Paciente vinculado")),el("p","Emitido em "+new Date().toLocaleString("pt-BR")));
   const patient=el("article");
   patient.append(el("h3","Relato informado pelo paciente"),el("p",data.relato?resumo(data.relato):"Não confirmado no perfil do paciente."));
   if(data.relato?.atualizado_em)patient.append(el("p","Atualizado em "+new Date(data.relato.atualizado_em).toLocaleString("pt-BR")));
   sheet.append(patient,el("h3","Avaliações profissionais registradas"));
   for(const a of data.avaliacoes||[]){
    const article=el("article");article.className="ps-impressao-avaliacao";
    article.append(el("strong",new Date(a.registrado_em).toLocaleString("pt-BR")+" · "+a.profissional),el("p",resumo(a)));
    if(a.observacoes)article.append(el("p","Observações: "+a.observacoes));
    if(a.retorno)article.append(el("p","Retorno sugerido: "+a.retorno.split("-").reverse().join("/")));
    sheet.append(article);
   }
   if(!data.avaliacoes?.length)sheet.append(el("p","Nenhuma avaliação registrada."));
   if(data.avaliacoes?.length===50)sheet.append(el("p","Exibindo as 50 avaliações mais recentes."));
   sheet.append(el("p","Documento de acompanhamento · uso restrito à equipe autorizada e ao paciente."));
   document.body.append(sheet);document.body.classList.add("ps-imprimir-acompanhamento");
   window.addEventListener("afterprint",cleanPrint,{once:true});window.print();
  }catch{cleanPrint();if(mine===seq)status.textContent="Não foi possível imprimir o acompanhamento.";}
  finally{if(mine===seq&&active&&report?.id===id)printBtn.disabled=false;}
 };
 function clear(){++seq;report=null;printBtn.hidden=true;printBtn.disabled=true;prefillNotice.hidden=true;prefillNotice.textContent="";form.hidden=true;save.disabled=true;relato.textContent="";relBox.hidden=true;last.textContent="";last.hidden=true;reuse.hidden=true;reuse.onclick=null;history.replaceChildren();f.set();obs.value="";revisaoObs?.reset();assistente?.reset();retorno.value="";}
 function close(){active=false;++listSeq;clear();names.clear();selector.replaceChildren(new Option("Selecione um paciente",""));status.textContent="";}
 // A mesma consulta autorizada usada pelo painel de registros, filtrada pelo paciente selecionado.
 async function consultarInspecoes(id){
  try{
   const consulta=db.rpc("inspecoes_autorizadas");
   let {data,error}=await (typeof consulta.eq==="function"?consulta.eq("paciente_id",id):consulta);
   if(error&&typeof consulta.eq==="function")({data,error}=await db.rpc("inspecoes_autorizadas"));
   if(error||!Array.isArray(data))return {estado:"indisponivel"};
   const rows=data.filter(r=>r.paciente_id===id).sort((a,b)=>String(b.data_inspecao).localeCompare(String(a.data_inspecao)));
   const humanizar=t=>String(t||"").trim().replace(/\b(entre_dedos|planta|dorso|calcanhar|lateral|medial|dedos)_(direita|direito|esquerda|esquerdo)\b/gi,(_,regiao,lado)=>regiao.replaceAll("_"," ")+" do pé "+(lado.startsWith("direit")?"direito":"esquerdo"));
   return {estado:"disponivel",total:rows.length,limitado:data.length>=500,alteracoes:rows.filter(r=>r.identificou_alteracao===true).length,registros:rows.slice(0,3).map(r=>{
    const obs=humanizar(r.observacoes),date=new Date(r.data_inspecao);
    return {data:Number.isNaN(date.getTime())?"Data não disponível":date.toLocaleDateString("pt-BR"),alteracao:r.identificou_alteracao===true?true:r.identificou_alteracao===false?false:null,trecho:obs.length>220?obs.slice(0,220)+"…":obs};
   })};
  }catch{return {estado:"indisponivel"};}
 }
 async function load(){const id=selector.value;clear();const mine=seq;if(!active||!id){status.textContent="Selecione um paciente.";return;}status.textContent="Consultando acompanhamento…";try{const {data,error}=await db.rpc("acompanhamento_amputacao",{p_paciente:id});if(mine!==seq||id!==selector.value||!active)return;if(error||!data)throw Error();if(!data.autorizado){status.textContent="O paciente ainda não compartilha o histórico ou o vínculo não está ativo.";return;}const inspecoes=await consultarInspecoes(id);if(mine!==seq||id!==selector.value||!active)return;
 status.textContent="";relBox.hidden=false;relato.textContent=data.relato?resumo(data.relato):"O paciente ainda não confirmou o relato no perfil. Registre a avaliação profissional conforme o atendimento.";form.hidden=false;save.disabled=busy;report={id,relato:data.relato,anterior:data.avaliacoes?.[0],historico:(data.avaliacoes||[]).map(a=>({data:new Date(a.registrado_em).toLocaleDateString("pt-BR"),resumo:resumo(a)})),inspecoes};printBtn.hidden=false;printBtn.disabled=false;
 // Relato pré-carregado apenas para facilitar a revisão, sem inferir nível técnico.
 if(!data.avaliacoes?.length&&data.relato?.situacao==="sim"){
  f.set({situacao:"sim",lado:data.relato.lado||"nao_sei",localizacao:data.relato.localizacao||"",nivel:"nao_sei"});
  prefillNotice.hidden=false;prefillNotice.textContent="Relato pré-carregado. Confirme o lado, o tipo e o nível anatômico no atendimento.";
 }
 const anterior=data.avaliacoes?.[0];if(anterior){
  // Recupera apenas classificação e localização, nunca copia observações ou data de retorno.
  f.set(anterior);last.hidden=false;last.textContent="Classificação da última avaliação ("+new Date(anterior.registrado_em).toLocaleDateString("pt-BR")+") recuperada. Confirme ou corrija para este atendimento.";
  if(data.relato&&(data.relato.situacao!==anterior.situacao||(data.relato.situacao==="sim"&&data.relato.lado!==anterior.lado))){
   prefillNotice.hidden=false;prefillNotice.textContent="O relato atual do paciente e a classificação anterior diferem. Confira ambos antes de registrar.";
  }
  reuse.hidden=false;reuse.onclick=()=>{if(!active||mine!==seq)return;f.set(anterior);assistente?.refresh();};
 }
 history.append(el("h3","Histórico de atendimentos"));
 for(const a of data.avaliacoes||[]){const item=el("article");item.className="ps-avaliacao-item";item.append(el("strong",new Date(a.registrado_em).toLocaleString("pt-BR")+" · "+a.profissional),el("p",resumo(a)));if(a.observacoes)item.append(el("p",a.observacoes));if(a.retorno)item.append(el("p","Retorno sugerido: "+a.retorno.split("-").reverse().join("/")));history.append(item);}if(!data.avaliacoes?.length)history.append(el("p","Nenhuma avaliação registrada."));assistente?.refresh();
 }catch{if(mine===seq)status.textContent="Não foi possível consultar o acompanhamento.";}
 }
 async function links(prefer=""){active=true;clear();const mine=++listSeq;selector.replaceChildren(new Option("Selecione um paciente",""));status.textContent="Carregando pacientes…";try{const {data,error}=await db.rpc("pacientes_vinculados");if(mine!==listSeq||!active)return;if(error)throw Error();names=new Map((data||[]).map(x=>[x.id,x.nome]));for(const [id,nome] of names)selector.add(new Option(nome,id));selector.value=prefer;if(selector.selectedIndex<0)selector.selectedIndex=0;await load();}catch{if(mine===listSeq)status.textContent="Não foi possível carregar pacientes.";} }
 selector.onchange=load;
 form.onsubmit=async e=>{e.preventDefault();if(form.hidden||busy||!active||!selector.value)return;const id=selector.value,mine=seq;busy=true;save.disabled=true;selector.disabled=true;try{const {error}=await db.rpc("registrar_avaliacao_amputacao",{p_paciente:id,...f.get(),p_observacoes:obs.value.trim(),p_retorno:retorno.value||null});if(error)throw Error();if(mine===seq&&id===selector.value&&active){await load();if(active&&selector.value===id)status.textContent="Atendimento registrado.";}}catch{if(mine===seq)status.textContent="Não foi possível registrar. Confira a conexão e o vínculo antes de tentar novamente.";}finally{busy=false;selector.disabled=false;if(!form.hidden)save.disabled=false;}};
 document.querySelectorAll("[data-secao]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.secao==="pacientes")links();else close();}));
 document.addEventListener("ps-acompanhar-paciente",e=>{links(e.detail.id);root.scrollIntoView({block:"start"});});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)close();else if(document.getElementById("secao-pacientes")?.classList.contains("ativa"))links();});
 db.auth.onAuthStateChange?.((event)=>{if(event==="SIGNED_OUT"){close();if(document.body)cleanPrint();}});
}
document.addEventListener("DOMContentLoaded",()=>{
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;if(!db)return;
 const p=document.getElementById("ps-amputacao-paciente"),f=document.getElementById("ps-amputacao-profissional");if(p)paciente(db,p);if(f)profissional(db,f);
});
})();
