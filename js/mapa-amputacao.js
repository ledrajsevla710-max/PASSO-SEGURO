/* Referência visual original, não individualizada. As marcas externas são aproximadas;
 * não identificam articulações por fotografia nem determinam a classificação clínica. */
(function(root){
"use strict";
const ZONAS={dedos:"dedos",raio:"metatarsos",transmetatarsiana:"metatarsos",lisfranc:"lisfranc",chopart:"chopart",syme:"tornozelo",boyd:"retrope",pirogoff:"retrope"};
const ZONA_NOME={dedos:"Pododáctilos (dedos)",metatarsos:"Antepé / metatarsos",lisfranc:"Articulação tarsometatarsal",chopart:"Articulação mediotársica",retrope:"Retropé e tornozelo",tornozelo:"Tornozelo"};
const SIDE={direito:"Pé direito",esquerdo:"Pé esquerdo",bilateral:"Ambos os lados",nao_sei:"Lado não definido"};
const LEVELS=[["dedos","Pododáctilos"],["transmetatarsiana","Transmetatarsiana"],["lisfranc","Lisfranc"],["chopart","Chopart"],["syme","Syme"]];
// Áreas de toque aproximadas entre os marcadores da ilustração, não limites cirúrgicos.
const TRANSVERSE_REGIONS=[
 ["dedos","M323 802 Q347 866 352 931 Q320 923 290 933 Q220 956 157 920 Q111 892 139 839 Q153 815 214 820 Q264 828 323 802 Z"],
 ["transmetatarsiana","M323 802 Q420 788 502 739 Q546 816 567 927 Q460 951 352 931 Q347 866 323 802 Z"],
 ["lisfranc","M502 739 Q590 690 675 642 Q724 744 736 892 Q640 919 567 927 Q546 816 502 739 Z"],
 ["chopart","M675 642 Q760 584 835 548 Q890 687 900 871 Q819 863 736 892 Q724 744 675 642 Z"],
 ["syme","M950 400 Q1160 445 1363 420 L1374 520 Q1160 530 907 507 Q934 464 950 400 Z"]
];
const hitAreas=TRANSVERSE_REGIONS.map(([value,d])=>'<path class="ps-transversal-regiao" data-level="'+value+'" role="button" tabindex="0" aria-pressed="false" aria-label="Selecionar '+LEVELS.find(([v])=>v===value)[1]+'" d="'+d+'"/>').join("");
const LATERAL='<svg viewBox="60 220 1420 780" class="ps-mapa-amputacao-svg ps-mapa-lateral" role="group" aria-label="Vista lateral ilustrativa de pé íntegro com níveis transversais aproximados" xmlns="http://www.w3.org/2000/svg">'+
'<image href="assets/imagens/pe-lateral-anatomico.webp?rev=66" x="0" y="0" width="1536" height="1024"/>'+
'<g class="ps-transversal-regioes">'+hitAreas+'</g>'+
'<g class="ps-amputacao-linhas" fill="none"><path data-zona="dedos" d="M323 802 Q347 866 352 931"/><path data-zona="metatarsos" d="M502 739 Q546 816 567 927"/><path data-zona="lisfranc" d="M675 642 Q724 744 736 892"/><path data-zona="chopart" d="M835 548 Q890 687 900 871"/><path data-zona="tornozelo" d="M950 441 Q1160 481 1363 465"/><path data-zona="retrope" d="M995 825 Q1120 915 1330 857"/></g>'+
'<g class="ps-amputacao-lideres"><path d="M254 746 L323 802 M402 665 L502 739 M568 564 L675 642 M725 459 L835 548 M851 375 L950 441"/></g>'+
'<g class="ps-amputacao-labels"><text data-level="dedos" x="95" y="735">Pododáctilos</text><text data-level="transmetatarsiana" x="105" y="650">Transmetatarsiana</text><text data-level="lisfranc" x="378" y="552">Lisfranc</text><text data-level="chopart" x="540" y="447">Chopart</text><text data-level="syme" x="730" y="363">Syme</text></g></svg>';
const RAYS=[
 [1,"M1245 80 Q1240 225 1210 420 Q1195 505 1180 600"],
 [2,"M1142 76 Q1135 235 1143 410 Q1140 510 1130 606"],
 [3,"M1077 108 Q1080 260 1093 424 Q1102 515 1098 615"],
 [4,"M1020 158 Q1019 302 1042 472 Q1057 552 1063 629"],
 [5,"M975 228 Q972 350 994 472 Q1022 565 1035 640"]
];
function dorsal(side,mode){
 const mirror=side==="direito"?' transform="translate(2250 0) scale(-1 1)"':"";
 const TOES=["M1245 80 Q1243 140 1230 200","M1142 76 Q1138 140 1140 205","M1077 108 Q1080 160 1087 221","M1020 158 Q1018 205 1027 256","M975 228 Q975 265 985 302"];
 const centers=[[1245,80],[1142,76],[1077,108],[1020,158],[975,228]];
 const numbers=centers.map(([x,y],i)=>{const cx=side==="direito"?2250-x:x;return '<g data-ray="'+(i+1)+'" class="ps-raio-numero"><circle cx="'+cx+'" cy="'+y+'" r="24"/><text x="'+cx+'" y="'+(y+10)+'">'+(i+1)+'</text></g>';}).join("");
 const paths=RAYS.map(([i,d])=>'<path data-ray="'+i+'" class="ps-raio-linha" d="'+(mode==="dedos"?TOES[i-1]:d)+'"/>').join("");
 return '<svg viewBox="910 0 435 900" class="ps-mapa-amputacao-svg ps-mapa-dorsal" role="img" aria-label="Vista dorsal ilustrativa dos cinco raios longitudinais" xmlns="http://www.w3.org/2000/svg"><g'+mirror+'><image href="assets/imagens/pe-vistas-anatomicas.webp?rev=65" width="1536" height="1024" x="0" y="0"/><g fill="none">'+paths+'</g></g>'+numbers+'</svg>';
}
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n;};
function mount(parent,nivel,lado,localizacao){
 const fig=el("figure");fig.className="ps-mapa-amputacao";
 const title=el("h4","Mapa anatômico");const graphic=el("div");graphic.className="ps-mapa-amputacao-grafico";
 const result=el("p");result.className="ps-mapa-amputacao-resultado";result.setAttribute("role","status");
 const note=el("figcaption","Referência ilustrativa de pé íntegro. Linhas aproximadas; confirme a localização e o nível pelo atendimento e documentação clínica.");
 const modes=el("div");modes.className="ps-mapa-modos";const transverse=el("button","Transversal"),longitudinal=el("button","Longitudinal (vertical)");
 const levels=el("div");levels.className="ps-mapa-niveis";const longTypes=el("div");longTypes.className="ps-mapa-niveis ps-mapa-tipos-longitudinais";const rays=el("div");rays.className="ps-mapa-raios";
 const help=el("p");help.className="ps-mapa-aux";
 const apply=el("button","Inserir localização no registro");apply.type="button";apply.className="ps-vinculo-secundario";apply.hidden=true;
 const msg=el("p");msg.setAttribute("role","status");msg.className="ps-mapa-aux";
 const levelButtons=[],longButtons=[],rayButtons=[];const selection=new Set();let mode="transversal",previousLevel=null,previousSide=null,rendered="";
 for(const modeButton of [transverse,longitudinal]){modeButton.type="button";modes.append(modeButton);}
 for(const [value,label] of LEVELS){const b=el("button",label);b.type="button";b.onclick=()=>{if(nivel.disabled)return;nivel.value=value;selection.clear();sync();nivel.dispatchEvent?.(new Event("change",{bubbles:true}));};levelButtons.push([b,value]);levels.append(b);}
 for(const [value,label] of [["dedos","Pododáctilos"],["raio","Raios"]]){const b=el("button",label);b.type="button";b.onclick=()=>{if(nivel.disabled)return;nivel.value=value;sync();nivel.dispatchEvent?.(new Event("change",{bubbles:true}));};longButtons.push([b,value]);longTypes.append(b);}
 function selectGraphic(target){
  if(nivel.disabled)return;
  if(mode==="transversal"){
   const value=target?.closest?.("[data-level]")?.dataset.level;
   levelButtons.find(([,v])=>v===value)?.[0].onclick();
  }else{
   const n=Number(target?.closest?.("[data-ray]")?.dataset.ray);
   if(n)rayButtons.find(([,i])=>i===n)?.[0].onclick();
  }
 }
 graphic.addEventListener("click",e=>selectGraphic(e.target));
 graphic.addEventListener("keydown",e=>{if(mode==="transversal"&&e.target?.closest?.("[data-level]")&&["Enter"," "].includes(e.key)){e.preventDefault();selectGraphic(e.target);}});
 for(let i=1;i<=5;i++){const b=el("button",i+"º");b.type="button";b.setAttribute("aria-label",i+"º pododáctilo ou raio");b.onclick=()=>{if(nivel.disabled)return;if(selection.has(i))selection.delete(i);else selection.add(i);msg.textContent="";sync();};rayButtons.push([b,i]);rays.append(b);}
 fig.append(title,modes,graphic,levels,longTypes,rays,help,apply,msg,result,note);parent.append(fig);
 function show(next){mode=next;selection.clear();msg.textContent="";sync();}
 transverse.onclick=()=>show("transversal");longitudinal.onclick=()=>show("longitudinal");
 function sync(){
  const value=nivel.value,side=lado.value,zona=ZONAS[value];
  if(previousLevel!==value||previousSide!==side){
   selection.clear();msg.textContent="";
   if(previousLevel===null){mode=value==="raio"?"longitudinal":"transversal";}
   previousLevel=value;previousSide=side;
  }
  const key=mode==="transversal"?mode:mode+":"+side+":"+value;
  if(key!==rendered){graphic.innerHTML=mode==="transversal"?LATERAL:dorsal(side,value);rendered=key;}
  for(const node of graphic.querySelectorAll("[data-zona]"))node.classList.toggle("ps-zona-ativa",node.dataset.zona===zona||(zona==="retrope"&&node.dataset.zona==="tornozelo"));
  for(const node of graphic.querySelectorAll(".ps-transversal-regiao")){node.setAttribute("aria-pressed",String(node.dataset.level===value));node.setAttribute("aria-disabled",String(nivel.disabled));node.setAttribute("tabindex",nivel.disabled?"-1":"0");}
  for(const node of graphic.querySelectorAll("[data-ray]"))node.classList.toggle("ps-raio-ativo",selection.has(Number(node.dataset.ray)));
  transverse.setAttribute("aria-pressed",String(mode==="transversal"));longitudinal.setAttribute("aria-pressed",String(mode==="longitudinal"));
  levels.hidden=mode!=="transversal";longTypes.hidden=mode!=="longitudinal";rays.hidden=mode!=="longitudinal";apply.hidden=mode!=="longitudinal"||!localizacao;
  for(const [button,v] of [...levelButtons,...longButtons])button.setAttribute("aria-pressed",String(value===v));
  for(const [button,i] of rayButtons)button.setAttribute("aria-pressed",String(selection.has(i)));
  const canInsert=(value==="raio"||value==="dedos")&&["direito","esquerdo"].includes(side)&&selection.size>0;
  apply.disabled=!canInsert||nivel.disabled;
  help.textContent=mode==="longitudinal"?"Escolha os números de 1 (hálux) a 5 (quinto). Selecione o tipo e o lado nos campos; a marcação não é uma classificação automática.":"Toque na região, no nome ou escolha um nível transversal. A vista lateral é uma referência, não uma simulação cirúrgica.";
  result.textContent=(SIDE[side]||SIDE.nao_sei)+" · "+(zona?ZONA_NOME[zona]:value==="nao_sei"?"Nível não definido.":"Nível não destacado neste mapa do pé.")+(mode==="longitudinal"&&selection.size?" · Seleção: "+[...selection].sort().map(i=>i+"º").join(", "):"");
 }
 apply.onclick=()=>{
  if(apply.disabled||!localizacao)return;
  const side=lado.value,value=nivel.value;if(!["direito","esquerdo"].includes(side)||!["raio","dedos"].includes(value))return;
  const marked=[...selection].sort().map(i=>i+"º").join(", ");
  const part=(value==="raio"?"Raios selecionados: ":"Pododáctilos selecionados: ")+marked+" — pé "+side+".";
  const text=localizacao.value.trim(),next=text?text+"\n"+part:part;
  if(text.includes(part)){msg.textContent="A localização já consta no registro.";return;}
  if(localizacao.maxLength>0&&next.length>localizacao.maxLength){msg.textContent="Limite de texto atingido. Edite o detalhamento manualmente.";return;}
  localizacao.value=next;localizacao.dispatchEvent?.(new Event("input",{bubbles:true}));msg.textContent="Localização inserida no rascunho. Confira antes de registrar.";
 };
 nivel.addEventListener("change",sync);lado.addEventListener("change",sync);sync();
 return {sync,reset(){selection.clear();msg.textContent="";previousLevel=null;previousSide=null;sync();}};
}
root.PassoSeguroMapaAmputacao={mount,ZONAS,ZONA_NOME};
})(typeof window!=="undefined"?window:globalThis);
