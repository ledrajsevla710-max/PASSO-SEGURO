document.addEventListener("DOMContentLoaded",()=>{
const form=document.getElementById("form-inspecao");if(!form)return;
const host=document.createElement("section");host.className="card";host.setAttribute("aria-labelledby","ps-regioes-titulo");
host.innerHTML='<h3 id="ps-regioes-titulo">Planejar inspeção de várias regiões</h3><p>Prévia local: estes campos ainda não são enviados ao banco. Use o formulário de registro existente para salvar.</p>';
const list=document.createElement("div");const editor=document.createElement("div");host.append(list,editor);
const records=new Map();
for(const side of ["esquerdo","direito"]){const group=document.createElement("fieldset");const legend=document.createElement("legend");legend.textContent="Pé "+side;group.append(legend);
for(const region of ["Dedos","Entre os dedos","Planta","Calcanhar","Dorso"]){const key=side+":"+region;const label=document.createElement("label");const check=document.createElement("input");check.type="checkbox";label.append(check,document.createTextNode(" "+region));group.append(label,document.createElement("br"));
check.onchange=()=>{if(!check.checked){records.get(key)?.remove();records.delete(key);return;}const card=document.createElement("fieldset");const title=document.createElement("legend");title.textContent=region+" — pé "+side;card.append(title);
const coverage=document.createElement("select");coverage.setAttribute("aria-label","Observação: "+title.textContent);for(const t of ["Selecione","Observei","Observei parcialmente","Não consegui observar"]){const o=document.createElement("option");o.textContent=t;coverage.append(o);}card.append(coverage);
const notes=document.createElement("textarea");notes.placeholder="Observações e alterações percebidas";notes.setAttribute("aria-label","Observações: "+title.textContent);card.append(notes);
const photo=document.createElement("input");photo.type="file";photo.accept="image/jpeg,image/png,image/webp";photo.setAttribute("aria-label","Fotografia local: "+title.textContent);const status=document.createElement("p");status.setAttribute("role","status");photo.onchange=()=>{const f=photo.files[0];if(f&&(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>5242880||!f.size)){photo.value="";status.textContent="Escolha uma imagem válida de até 5 MB.";}else status.textContent=f?"Imagem selecionada apenas para prévia local.":"";};card.append(photo,status);editor.append(card);records.set(key,card);};}list.append(group);}
form.before(host);
});