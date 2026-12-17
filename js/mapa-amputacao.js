/* Referência anatômica esquemática, não representa um paciente nem indica tratamento. */
(function(root){
"use strict";
const ZONAS={
 dedos:"dedos",raio:"metatarsos",transmetatarsiana:"metatarsos",
 lisfranc:"lisfranc",chopart:"chopart",syme:"tornozelo",
 boyd:"retrope",pirogoff:"retrope"
};
const ZONA_NOME={
 dedos:"Pododáctilos (dedos)",metatarsos:"Antepé / metatarsos",
 lisfranc:"Articulação tarsometatarsal",chopart:"Articulação mediotársica",
 retrope:"Retropé e tornozelo",tornozelo:"Tornozelo"
};
const SIDE={direito:"Pé direito",esquerdo:"Pé esquerdo",bilateral:"Ambos os lados",nao_sei:"Lado não definido"};
const SVG='<svg viewBox="0 0 350 360" class="ps-mapa-amputacao-svg" role="img" aria-label="Desenho esquemático dorsal do pé, com pododáctilos, metatarsos, articulações tarsometatarsal e mediotársica, retropé e tornozelo" xmlns="http://www.w3.org/2000/svg">'+
'<defs><clipPath id="ps-contorno-pe"><path d="M149 321 C137 287 142 257 137 225 C132 202 113 176 107 151 C100 132 94 111 95 95 C83 94 77 81 81 67 C84 56 96 56 104 64 C99 44 106 33 118 33 C130 33 137 47 138 59 C131 39 135 20 148 18 C161 16 169 29 170 49 C165 25 171 9 186 11 C202 13 207 32 205 55 C204 29 212 9 228 13 C251 17 253 43 246 71 C238 102 245 131 238 157 C226 190 212 212 209 240 C207 272 216 298 208 321 Z"/></clipPath></defs>'+
'<g clip-path="url(#ps-contorno-pe)" stroke="none"><rect class="ps-zona" data-zona="dedos" x="65" y="0" width="200" height="100" fill="#edf6f1"/><rect class="ps-zona" data-zona="metatarsos" x="65" y="100" width="200" height="84" fill="#d4ebdf"/><rect class="ps-zona" data-zona="lisfranc" x="65" y="184" width="200" height="28" fill="#b9e0d3"/><rect class="ps-zona" data-zona="chopart" x="65" y="212" width="200" height="35" fill="#dcebef"/><rect class="ps-zona" data-zona="retrope" x="65" y="247" width="200" height="44" fill="#b9dae3"/><rect class="ps-zona" data-zona="tornozelo" x="65" y="291" width="200" height="40" fill="#e8ecee"/>'+
'<g fill="none" stroke="#66958b" stroke-width="1.5" opacity=".8"><path d="M104 65 Q115 94 121 103 M138 60 Q144 85 145 99 M170 49 Q173 82 173 100 M205 55 Q202 81 198 102"/><path d="M123 110 Q136 148 148 178 M147 111 Q154 145 161 178 M175 110 L175 178 M201 111 Q196 147 188 178 M224 110 Q219 145 199 178 M145 228 Q171 218 209 228 M151 268 Q177 279 204 267"/></g>'+
'<g stroke="#468577" stroke-width="1.6" stroke-dasharray="5 5" opacity=".9"><path d="M88 100H257 M88 184H257 M88 212H257 M88 247H257 M88 291H257"/></g></g>'+
'<path d="M149 321 C137 287 142 257 137 225 C132 202 113 176 107 151 C100 132 94 111 95 95 C83 94 77 81 81 67 C84 56 96 56 104 64 C99 44 106 33 118 33 C130 33 137 47 138 59 C131 39 135 20 148 18 C161 16 169 29 170 49 C165 25 171 9 186 11 C202 13 207 32 205 55 C204 29 212 9 228 13 C251 17 253 43 246 71 C238 102 245 131 238 157 C226 190 212 212 209 240 C207 272 216 298 208 321 Z" fill="none" stroke="#28584d" stroke-width="3" stroke-linejoin="round"/>'+
'<g font-family="system-ui,sans-serif" font-weight="700" font-size="12" fill="#174b40" stroke="none"><text x="12" y="74">Dedos</text><text x="247" y="132">Metatarsos</text><text x="10" y="193">Lisfranc</text><text x="248" y="225">Chopart</text><text x="10" y="269">Retropé</text><text x="242" y="310">Tornozelo</text></g>'+
'<g stroke="#468577" stroke-width="1.5" fill="none"><path d="M59 70H89 M242 128H230 M66 189H132 M243 221H208 M61 265H142 M238 306H211"/></g></svg>';
function mount(parent,nivel,lado){
 const fig=document.createElement("figure");fig.className="ps-mapa-amputacao";
 const title=document.createElement("h4");title.textContent="Referência anatômica do pé";
 const graphic=document.createElement("div");graphic.className="ps-mapa-amputacao-grafico";graphic.innerHTML=SVG;
 const result=document.createElement("p");result.className="ps-mapa-amputacao-resultado";result.setAttribute("role","status");
 const note=document.createElement("figcaption");note.textContent="Esquema de referência sem lateralidade. Não representa o paciente nem define o nível clínico. Confirme o nível e o lado nos campos do registro.";
 fig.append(title,graphic,result,note);parent.append(fig);
 function sync(){
  const value=nivel.value, zona=ZONAS[value];
  for(const el of graphic.querySelectorAll("[data-zona]"))el.classList.toggle("ps-zona-ativa",el.dataset.zona===zona||(zona==="retrope"&&el.dataset.zona==="tornozelo"));
  result.textContent=(SIDE[lado.value]||SIDE.nao_sei)+" · "+(zona?ZONA_NOME[zona]:(value==="nao_sei"?"Selecione o nível anatômico acima.":"Nível não destacado neste mapa do pé; confira o campo selecionado."));
 }
 nivel.addEventListener("change",sync);lado.addEventListener("change",sync);sync();
 return {sync};
}
root.PassoSeguroMapaAmputacao={mount,ZONAS,ZONA_NOME};
})(typeof window!=="undefined"?window:globalThis);
