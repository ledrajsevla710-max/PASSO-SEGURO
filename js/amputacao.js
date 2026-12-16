(function(){
"use strict";
const SITUACAO=[["nao_sei","Não sei / não informado"],["sim","Sim"],["nao","Não"]];
const LADO=[["nao_sei","Não sei"],["direito","Direito"],["esquerdo","Esquerdo"],["bilateral","Ambos os lados"]];
const NIVEL=[["nao_sei","Não definido"],["dedos","Dedo(s) do pé (pododáctilos)"],["parcial_pe","Parte do pé"],["pe","Pé"],["abaixo_joelho","Abaixo do joelho"],["acima_joelho","Acima do joelho"],["multiplos","Mais de um nível"],["outro","Outro"]];
const label=(op,v)=>op.find(x=>x[0]===v)?.[1]||"Não informado";
const el=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
const field=(parent,name,options,kind="text",max=500)=>{const l=el("label",name),f=el(options?"select":kind==="textarea"?"textarea":"input");if(options){for(const [v,t] of options){const o=el("option",t);o.value=v;f.append(o);}}else{if(kind!=="textarea")f.type=kind;if(kind!=="date")f.maxLength=max;}l.append(f);parent.append(l);return f;};
function campos(parent,prof=false){
 const situacao=field(parent,"Possui histórico de amputação em pé ou membro inferior?",SITUACAO);
 const bloco=el("div");parent.append(bloco);
 const lado=field(bloco,"Qual lado?",LADO);
 const nivel=prof?field(bloco,"Nível da amputação",NIVEL):null;
 const localizacao=field(bloco,prof?"Localização e detalhe (ex.: 2º dedo do pé esquerdo; se múltiplas, descreva cada lado)":"Qual parte? (ex.: dedo do pé esquerdo)",null,"textarea");
 function sync(){bloco.hidden=situacao.value!=="sim";for(const f of [lado,nivel,localizacao].filter(Boolean))f.disabled=bloco.hidden;}
 situacao.addEventListener("change",sync);sync();
 function set(r={}){situacao.value=r.situacao||"nao_sei";lado.value=r.lado||"nao_sei";if(nivel)nivel.value=r.nivel||"nao_sei";localizacao.value=r.localizacao||"";sync();}
 function get(){const sim=situacao.value==="sim";return {p_situacao:situacao.value,p_lado:sim?lado.value:null,p_localizacao:sim?localizacao.value.trim():null,...(prof?{p_nivel:sim?nivel.value:null}:{})};}
 return {set,get};
}
function resumo(r){if(!r)return "Não informado pelo paciente.";return [label(SITUACAO,r.situacao),...(r.situacao==="sim"?[label(LADO,r.lado),r.nivel?label(NIVEL,r.nivel):"",r.localizacao||""]:[])].filter(Boolean).join(" — ");}
function paciente(db,root){
 const form=el("form"),status=el("p"),f=campos(form),save=el("button","Salvar informações sobre amputação");
 status.setAttribute("role","status");save.type="submit";save.className="btn-primary";save.disabled=true;form.append(save,status);root.append(form);
 let loading=false;
 async function load(){if(loading)return;loading=true;save.disabled=true;try{const {data,error}=await db.rpc("meu_relato_amputacao");if(error||!data)throw Error();f.set(data);status.textContent=data.atualizado_em?"":"Confira e salve estas informações quando desejar.";save.disabled=false;}catch{status.textContent="Não foi possível consultar. Abra o perfil novamente para tentar.";}finally{loading=false;}}
 form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const {error}=await db.rpc("salvar_relato_amputacao",f.get());if(error)throw Error();status.textContent="Informações salvas.";}catch{status.textContent="Não foi possível salvar. Tente novamente.";}finally{save.disabled=false;}};
 document.querySelectorAll('[data-page="perfil"]').forEach(b=>b.addEventListener("click",load));load();
}
function profissional(db,root){
 const selector=field(root,"Paciente vinculado",[["","Selecione um paciente"]]);
 const status=el("p");status.setAttribute("role","status");const relato=el("p"),history=el("div"),form=el("form");form.hidden=true;
 const title=el("h3","Registrar avaliação no atendimento"),f=campos(form,true),obs=field(form,"Observações e plano de acompanhamento (opcional)",null,"textarea",2000),retorno=field(form,"Data sugerida de retorno (opcional)",null,"date");
 const save=el("button","Registrar atendimento");save.type="submit";save.className="botao-profissional";form.prepend(title);form.append(save);root.append(status,relato,form,history);
 let seq=0,listSeq=0,busy=false,active=false;
 function clear(){++seq;form.hidden=true;save.disabled=true;relato.textContent="";history.replaceChildren();f.set();obs.value="";retorno.value="";}
 function close(){active=false;++listSeq;clear();selector.replaceChildren(new Option("Selecione um paciente",""));status.textContent="";}
 async function load(){const id=selector.value;clear();const mine=seq;if(!active||!id){status.textContent="Selecione um paciente.";return;}status.textContent="Consultando acompanhamento…";try{const {data,error}=await db.rpc("acompanhamento_amputacao",{p_paciente:id});if(mine!==seq||id!==selector.value||!active)return;if(error||!data)throw Error();if(!data.autorizado){status.textContent="O paciente ainda não compartilha o histórico ou o vínculo não está ativo.";return;}status.textContent="";relato.textContent="Informação relatada pelo paciente: "+resumo(data.relato);form.hidden=false;save.disabled=busy;
 history.append(el("h3","Histórico de atendimentos"));
 for(const a of data.avaliacoes||[]){const item=el("article");item.className="ps-avaliacao-item";item.append(el("strong",new Date(a.registrado_em).toLocaleString("pt-BR")+" · "+a.profissional),el("p",resumo(a)));if(a.observacoes)item.append(el("p",a.observacoes));if(a.retorno)item.append(el("p","Retorno sugerido: "+a.retorno.split("-").reverse().join("/")));history.append(item);}if(!data.avaliacoes?.length)history.append(el("p","Nenhuma avaliação registrada."));
 }catch{if(mine===seq)status.textContent="Não foi possível consultar o acompanhamento.";}
 }
 async function links(prefer=""){active=true;clear();const mine=++listSeq;selector.replaceChildren(new Option("Selecione um paciente",""));status.textContent="Carregando pacientes…";try{const {data,error}=await db.rpc("pacientes_vinculados");if(mine!==listSeq||!active)return;if(error)throw Error();for(const [id,nome] of new Map((data||[]).map(x=>[x.id,x.nome])))selector.add(new Option(nome,id));selector.value=prefer;if(selector.selectedIndex<0)selector.selectedIndex=0;await load();}catch{if(mine===listSeq)status.textContent="Não foi possível carregar pacientes.";} }
 selector.onchange=load;
 form.onsubmit=async e=>{e.preventDefault();if(form.hidden||busy||!active||!selector.value)return;const id=selector.value,mine=seq;busy=true;save.disabled=true;selector.disabled=true;try{const {error}=await db.rpc("registrar_avaliacao_amputacao",{p_paciente:id,...f.get(),p_observacoes:obs.value.trim(),p_retorno:retorno.value||null});if(error)throw Error();if(mine===seq&&id===selector.value&&active){await load();if(active&&selector.value===id)status.textContent="Atendimento registrado.";}}catch{if(mine===seq)status.textContent="Não foi possível registrar. Confira a conexão e o vínculo antes de tentar novamente.";}finally{busy=false;selector.disabled=false;if(!form.hidden)save.disabled=false;}};
 document.querySelectorAll("[data-secao]").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.secao==="pacientes")links();else close();}));
 document.addEventListener("ps-acompanhar-paciente",e=>{links(e.detail.id);root.scrollIntoView({block:"start"});});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)close();else if(document.getElementById("secao-pacientes")?.classList.contains("ativa"))links();});
 db.auth.onAuthStateChange?.((event)=>{if(event==="SIGNED_OUT")close();});
}
document.addEventListener("DOMContentLoaded",()=>{
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;if(!db)return;
 const p=document.getElementById("ps-amputacao-paciente"),f=document.getElementById("ps-amputacao-profissional");if(p)paciente(db,p);if(f)profissional(db,f);
});
})();
