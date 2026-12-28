import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync("build/cv-samples.json", "utf8"));
// Open on four distinct silhouettes. Keep every model available for filtering.
const highlights = [52, 9, 41, 37, 24, 61, 93, 15, 22, 74, 46, 10];
const priority = (id) =>
  highlights.includes(id) ? highlights.indexOf(id) : highlights.length;
rows.sort((a, b) => priority(a.id) - priority(b.id));
const font = (family, name) => {
  const root = "node_modules/@fontsource-variable/" + name;
  const license = fs.readFileSync(root + "/LICENSE", "utf8");
  const bytes = fs
    .readFileSync(root + "/files/" + name + "-latin-wght-normal.woff2")
    .toString("base64");
  return (
    "/* " +
    license +
    " */@font-face{font-family:" +
    family +
    ";src:url(data:font/woff2;base64," +
    bytes +
    ") format('woff2');font-weight:100 800}"
  );
};
const html = `<!DOCTYPE html>
<html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dobli · Galeria de currículos</title>
<style>${font("Inter", "inter")}${font("Jakarta", "plus-jakarta-sans")}
*{box-sizing:border-box}body{margin:0;color:#12211b;background:#fff8ec;font:15px/1.55 Inter,sans-serif}
main{max-width:1320px;margin:auto;padding:24px 20px 50px}
h1,h2,b,button,nav{font-family:Jakarta,sans-serif}h1{font-size:clamp(32px,4.6vw,60px);letter-spacing:-.055em;line-height:1.08;margin:28px 0 12px}
nav,.count,dialog header{display:flex;align-items:center;justify-content:space-between;gap:10px}
nav{padding-bottom:16px;border-bottom:1px solid #12211b20;font-weight:700;font-size:14px;color:#12654a}
nav strong{font-size:32px;letter-spacing:-.055em;font-weight:800;color:#12211b;line-height:1.3}
nav strong:after{content:"";vertical-align:top;display:inline-block;border-radius:7px 0;width:9px;height:9px;background:#0fa36b;margin:5px 0 0 -4px}
p{margin:0;color:#45594f;max-width:720px}
form{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin:26px 0 10px}
input,select,button{min-width:0;min-height:56px;padding:0 14px;border-radius:18px;border:1px solid #12211b29;background:white;color:#12211b;font:600 14px Inter;text-overflow:ellipsis}
select,button{cursor:pointer}button{font:750 14px Jakarta;color:#086348;border:0;background:#e0f4eb}
:focus-visible{outline:3px solid #0fa36b;outline-offset:2px}
.count{margin:12px 0;font-size:16px}.count button{background:transparent}
section{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
section button{border-radius:24px;display:flex;flex-direction:column;gap:6px;align-items:stretch;overflow:hidden;background:white;color:inherit;text-align:left;border:1px solid #12211b16;padding:0 16px 17px;box-shadow:0 6px 15px #12211b06;transition:transform .2s ease}
section button:hover{transform:translateY(-3px);border-color:#0fa36b}
figure{margin:0 -16px 9px;padding:18px 22px;background:var(--wash)}
img{width:100%;display:block;aspect-ratio:702/994;box-shadow:0 3px 12px #12211b1c}
section b{font-size:19px;letter-spacing:-.035em;line-height:1.3;overflow-wrap:anywhere}
small{display:block;font:500 13px/1.4 Inter;color:#485b53}
i{display:inline-block;width:12px;height:12px;border-radius:100%;margin-right:7px;vertical-align:-1px}
dialog{background:#fff8ec;border:0;border-radius:24px;padding:0;width:min(94vw,720px);max-height:95dvh;color:inherit}
dialog::backdrop{background:#12211ba6}dialog header{position:sticky;top:0;background:#fff8ec;padding:12px 18px;z-index:1}
h2{font-size:19px;margin:0}dialog img{width:calc(100% - 36px);margin:0 auto 18px;cursor:zoom-in}
dialog img.zoom{width:1050px;max-width:none;cursor:zoom-out}
dialog header button{min-width:56px;padding:8px}
[hidden]{display:none!important}
@media(max-width:1050px){section{grid-template-columns:repeat(3,minmax(0,1fr))}form{grid-template-columns:repeat(3,minmax(0,1fr))}input{grid-column:span 2}form select:last-child{grid-column:span 2}}
@media(max-width:720px){section,form{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}section button{padding:0 10px 14px;border-radius:19px}figure{margin:0 -10px 6px;padding:10px}section b{font-size:16px}select{padding-left:9px}nav{font-size:12px}dialog header{left:0;width:100%}dialog header small{font-size:12px}}
@media(prefers-reduced-motion:reduce){section button{transition:none}section button:hover{transform:none}}
</style>
<main>
<nav><strong>dobli</strong><span>Galeria offline · 5.12.7</span></nav>
<h1>Habilidades e idiomas</h1>
<p>Veja os níveis em ${rows.length} modelos com o mesmo currículo fictício. Toque na folha para abrir e mais uma vez para ampliar.</p>
<form>
<input type="search" aria-label="Buscar modelo ou cor" placeholder="Buscar modelo ou cor">
<select aria-label="Estilo de nível"><option value="">Estilo de nível</option></select>
<select aria-label="Área"><option value="">Todas as áreas</option></select>
<select aria-label="Categoria"><option value="">Categorias</option></select>
<select aria-label="Estrutura"><option value="">Estruturas</option></select>
<select aria-label="Paleta"><option value="">Paletas</option></select>
</form>
<div class="count"><b role="status"></b><button id="clean">Limpar filtros</button></div>
<section></section><p id="empty" hidden>Essa combinação não tem modelos. Tente retirar um filtro.</p>
</main>
<dialog aria-labelledby="name"><header><div><h2 id="name"></h2><small></small></div><button>Fechar</button></header><img tabindex="0" role="button" aria-label="Alternar ampliação do currículo"></dialog>
<script>
const rows=${JSON.stringify(rows).replaceAll("<", "\\u003c")};
const $=s=>document.querySelector(s),form=$("form"),sheet=$("dialog"),large=$("dialog img");
const keys=["meter","areas","category","layout","group"];
const fold=s=>s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");
keys.forEach((k,i)=>[...new Set(rows.flatMap(r=>r[k]))].sort((a,b)=>a.localeCompare(b,"pt-BR")).forEach(s=>form.elements[i+1].add(new Option(s,s))));
const cards=rows.map(r=>{
 const card=document.createElement("button"),fig=document.createElement("figure"),img=new Image(),name=document.createElement("b"),structure=document.createElement("small"),tone=document.createElement("small"),swatch=document.createElement("i");
 img.alt="";img.loading="lazy";img.src=r.src;fig.style.setProperty("--wash","#"+r.accent+"18");fig.append(img);name.textContent=r.name;structure.textContent=r.meter+" · "+r.layout;swatch.style.background="#"+r.accent;tone.append(swatch,r.tone);card.append(fig,name,structure,tone);
 card.onclick=()=>{ $("#name").textContent=r.name;$("dialog small").textContent=r.meter+" · "+r.tone;large.src=r.src;large.alt="Currículo fictício de Ana Martins no modelo "+r.name;large.className="";sheet.showModal();sheet.scrollTo(0,0)};
 $("section").append(card);return card;
});
function filter(){
 const q=fold(form.elements[0].value.trim());let total=0;
 rows.forEach((r,i)=>{
 const show=keys.every((k,j)=>{const v=form.elements[j+1].value;return !v||(k==="areas"?r.areas.includes(v):r[k]===v)})&&fold([r.name,r.category,r.tone,r.group,r.meter,r.layout,...r.areas].join(" ")).includes(q);
 cards[i].hidden=!show;if(show)total++;
 });
 $("[role=status]").textContent=total===1?"1 modelo":total+" modelos";$("#empty").hidden=!!total;
}
form.oninput=filter;form.onsubmit=e=>e.preventDefault();
$("#clean").onclick=()=>{form.reset();filter()};
$("dialog button").onclick=()=>sheet.close();
large.onclick=()=>large.classList.toggle("zoom");
large.onkeydown=e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();large.click()}};
filter();
</script></html>`;
fs.writeFileSync("build/gallery.html", html);
