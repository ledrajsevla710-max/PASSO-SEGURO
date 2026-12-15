document.addEventListener("DOMContentLoaded",async()=>{
 const area=document.getElementById("area-profissional");if(!area)return;
 const db=window.supabaseClient||window.PASSO_SEGURO?.supabaseClient;
 const gate=document.getElementById("verificacao-acesso"),msg=document.getElementById("mensagem-acesso");
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
 const sair=async()=>{const {error}=await db.auth.signOut();if(error){msg.textContent="Não foi possível sair. Tente novamente.";gate.hidden=false;return;}location.replace("login.html");};
 document.getElementById("btn-sair-profissional")?.addEventListener("click",sair);
 const exit=document.createElement("button");exit.type="button";exit.textContent="Sair da conta";exit.addEventListener("click",sair);gate.querySelector(".verificacao-card").append(exit);
 try{
 if(!db)throw Error("Conexão indisponível");
 const {data:{user},error:ue}=await db.auth.getUser();if(ue||!user){msg.textContent="Entre com sua conta profissional.";const a=document.createElement("a");a.href="login.html";a.textContent=" Entrar";msg.append(a);return;}
 const {data:p,error}=await db.from("profissionais").select("id,nome_completo,registro_profissional,conselho,especialidade,status,cidade,uf").eq("id",user.id).maybeSingle();if(error)throw error;
 if(!p){msg.textContent="Cadastro profissional não localizado.";return;}
 if(p.status!=="ativo"){msg.textContent=({pendente:"Seu cadastro aguarda validação institucional.",rejeitado:"Cadastro não aprovado. Procure a administração.",suspenso:"Acesso suspenso. Procure a administração."})[p.status]||"Acesso não autorizado.";return;}
 set("nome-profissional",p.nome_completo);set("tipo-profissional",p.especialidade||p.conselho||"Profissional");
 for(const [id,value] of Object.entries({"prof-nome":p.nome_completo,"prof-email":user.email,"prof-registro":[p.conselho,p.registro_profissional].filter(Boolean).join(" "),"prof-instituicao":"Ainda não informado"})){const el=document.getElementById(id);if(el)el.value=value||"";}
 for(const id of ["lista-pacientes","lista-registros","lista-alertas"])set(id,"Consulta ainda não liberada. Aguarde a validação das permissões de vínculo.");
 for(const id of ["form-buscar-paciente","btn-filtrar-registros"]){const el=document.getElementById(id);if(el){el.addEventListener("submit",e=>e.preventDefault());if(el.tagName==="BUTTON")el.disabled=true;else el.querySelectorAll("input,button").forEach(x=>x.disabled=true);}}
 document.querySelectorAll("[data-secao]").forEach(btn=>btn.addEventListener("click",()=>{const section=document.getElementById("secao-"+btn.dataset.secao);if(!section)return;document.querySelectorAll(".secao-profissional").forEach(s=>{s.classList.toggle("ativa",s===section);s.hidden=s!==section;});document.querySelectorAll(".item-menu-profissional").forEach(b=>{b.classList.toggle("ativo",b.dataset.secao===btn.dataset.secao);if(b.dataset.secao===btn.dataset.secao)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});set("titulo-secao-profissional",section.querySelector("h1")?.textContent||"Painel");}));
 document.querySelectorAll(".secao-profissional").forEach(s=>s.hidden=!s.classList.contains("ativa"));
 const menu=document.getElementById("abrir-menu-profissional");menu?.addEventListener("click",()=>{const side=document.getElementById("sidebar-profissional");const open=side.classList.toggle("aberto");menu.setAttribute("aria-expanded",String(open));});
 gate.hidden=true;gate.style.display="none";area.hidden=false;
 }catch{msg.textContent="Não foi possível verificar sua autorização. Nenhum registro foi carregado.";}
});