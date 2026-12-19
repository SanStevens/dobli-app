import motion from "./movimento.css";
import { lote, portfolio } from "./lote";
import jakarta from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2";
import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";
import { behavior } from "./interactive.mjs";
export const themes = [
  "Vitrine Social",
  "Essencial",
  "Editorial",
  "Galeria Visual",
  "Cartão Digital",
  "Mesa Dobli",
  "Navegação fixa",
  "Estúdio",
  "Caderno",
  "Tela cheia",
  "Estudo de caso",
  "Terminal",
  "Ensaio",
  "Mosaico",
  "Perspectiva",
  "Página única",
  ...lote,
];
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function url(value) {
  try {
    const u = new URL(/^https?:\/\//i.test(value) ? value : "https://" + value);
    return ["https:", "http:"].includes(u.protocol) &&
      u.hostname.includes(".") &&
      !u.username &&
      !u.password
      ? u.href
      : "";
  } catch {
    return "";
  }
}
export function site(d, id) {
  const photo = d.photo
    ? '<img class="portrait" alt="" src="' + esc(d.photo) + '">'
    : "";
  const name = "<h1>" + esc(d.name) + "</h1>",
    role = "<strong>" + esc(d.role) + "</strong>";
  const link = (s, t) =>
    '<a rel="noopener noreferrer" target="_blank" href="' +
    esc(s) +
    '">' +
    esc(t) +
    " ↗︎</a>";
  const links = [d.linkedin, ...(d.networks || "").split("\n")]
    .filter((x) => x && url(x))
    .map((x) => link(url(x), new URL(url(x)).hostname.replace(/^www\./, "")));
  if (d.email)
    links.unshift(link("mailto:" + encodeURIComponent(d.email), "E-mail"));
  const nav = "<nav>" + links.join("") + "</nav>";
  if (id >= 16)
    return portfolio(id - 16, d, esc, nav, [jakarta, inter], behavior);
  const block = (t, v) =>
    v ? "<section><h2>" + t + "</h2><p>" + esc(v) + "</p></section>" : "";
  const about = block("Sobre mim", d.bio),
    exp = block("Experiência", d.experience) + block("Formação", d.education);
  const projects = block("Projetos", d.projects);
  const skills = (d.skills || "")
    .split(/[,\n]/)
    .filter(Boolean)
    .map((x) => "<span>" + esc(x) + "</span>")
    .join("");
  const gallery =
    '<div class="gallery">' +
    (d.gallery || [])
      .map(
        (src, i) =>
          '<img data-label="' +
          esc((d.projects || "").split("\n").filter(Boolean)[i]) +
          '" alt="Trabalho ' +
          (i + 1) +
          '" src="' +
          esc(src) +
          '">',
      )
      .join("") +
    "</div>";
  const contact =
    block("Contato", [d.contact, d.city].filter(Boolean).join(" · ")) + nav;
  const identity = photo + name + role;
  const work = projects + gallery,
    rest = about + skills + exp;
  const box = (s, t = "section") => "<" + t + ">" + s + "</" + t + ">";
  const panels = [
    ["sobre", "Sobre mim", identity + rest],
    [
      "projetos",
      "Projetos",
      projects || "<p>Veja meu perfil e entre em contato.</p>",
    ],
    ["fotos", "Fotos", gallery],
    ["contato", "Contato", contact],
  ].filter(([id]) => id !== "fotos" || d.gallery?.length);
  const desktop =
    '<div class="wall"><strong>' +
    esc(d.name) +
    "</strong><p>" +
    esc(d.role) +
    '</p><input type="search" placeholder="Buscar na mesa" aria-label="Buscar na mesa"><div class="desk">' +
    panels
      .map(
        ([id, t]) => '<button data-open="' + id + '"><i></i>' + t + "</button>",
      )
      .join("") +
    "</div></div>" +
    panels
      .map(
        ([id, t, s], i) =>
          '<article hidden class="window" id="' +
          id +
          '" style="left:' +
          (10 + i * 5) +
          "%;top:" +
          (10 + i * 6) +
          '%"><header><b>' +
          t +
          '</b><button aria-label="Minimizar" data-control="min">–</button><button aria-label="Ampliar" data-control="max">□</button><button aria-label="Fechar" data-control="close">×</button></header><div>' +
          s +
          "</div></article>",
      )
      .join("") +
    '<footer><button data-open="sobre">Início</button>' +
    panels
      .map(
        ([id, t]) =>
          '<button hidden data-task="' +
          id +
          '" data-open="' +
          id +
          '">' +
          t +
          "</button>",
      )
      .join("") +
    "<time></time></footer>";
  const panelTabs =
    "<nav>" +
    panels
      .map(
        ([id, t], i) =>
          '<button aria-pressed="' +
          !i +
          '" data-panel="' +
          id +
          '">&gt; ' +
          t +
          "</button>",
      )
      .join("") +
    "</nav>" +
    panels
      .map(
        ([id, t, s], i) =>
          '<article class="pane" id="' +
          id +
          '" ' +
          (i ? "hidden" : "") +
          ">" +
          s +
          "</article>",
      )
      .join("");
  const cases = (d.projects || "")
    .split("\n")
    .filter(Boolean)
    .map(
      (p, i) =>
        "<details " +
        (i === 0 ? "open" : "") +
        "><summary>Projeto " +
        String(i + 1).padStart(2, "0") +
        "</summary><p>" +
        esc(p) +
        "</p></details>",
    )
    .join("");
  const layouts = [
    () => box(identity + nav, "header") + work + rest + contact,
    () =>
      name +
      box(role + photo, "header") +
      about +
      work +
      skills +
      exp +
      contact,
    () =>
      box(role + name, "header") +
      box(photo + about, "article") +
      work +
      skills +
      exp +
      contact,
    () => gallery + box(identity, "header") + projects + rest + contact,
    () => box(identity + contact, "header") + work + rest,
    () => desktop,
    () =>
      box(
        identity + '<a href="#trabalhos">Ver trabalhos ↓</a>' + nav,
        "header",
      ) +
      box(rest + '<div id="trabalhos">' + work + "</div>" + contact, "article"),
    () =>
      box(photo + name + nav, "header") +
      box(role + about + work + skills + exp + contact, "article"),
    () =>
      box(name + role + about + projects + exp + skills + contact, "article") +
      box(photo + gallery, "aside"),
    () =>
      box(identity + nav + '<a href="#mais">Ver mais ↓</a>', "header") +
      '<article id="mais">' +
      work +
      rest +
      contact +
      "</article>",
    () =>
      box(identity, "header") +
      about +
      cases +
      gallery +
      skills +
      exp +
      contact,
    () => panelTabs,
    () =>
      box(photo + box(name + role, "div"), "header") +
      gallery +
      projects +
      rest +
      contact,
    () => box(identity, "header") + rest + work + contact,
    () => box(identity, "header") + gallery + projects + rest + contact,
    () => box(identity + nav, "header") + about + work + skills + exp + contact,
  ];
  const theme = [
    "header{text-align:center;background:#ffe9e2;border-radius:30px;padding:40px 12px}h1{font-family:Georgia}a{background:#0b7a4e;color:white;border-radius:50px}",
    "main{max-width:800px}header{display:flex;justify-content:space-between;align-items:center;border-block:2px solid;padding:20px 0}.portrait{order:2;width:85px}h1{letter-spacing:-.08em}",
    "body{background:#f7eee7;color:#582835;font-family:Georgia}header{border-bottom:5px double;padding-bottom:24px}article{display:flex;flex-wrap:wrap;gap:32px;align-items:center}article section{flex:1;min-width:180px}.portrait{border-radius:0;width:38%}h1{font-weight:400;font-style:italic}",
    "body{background:#fff8ec;color:#12211b}.gallery{columns:2;display:block}.gallery img{margin-bottom:10px}.gallery img:first-child{column-span:all;display:block}header{border-bottom:1px solid;padding:24px 0}",
    "body{background:#e3f5ec}main{max-width:560px;text-align:center}header{background:white;padding:36px 20px;border-radius:28px;box-shadow:0 20px 60px #12211b14}a{display:block;background:#12211b;color:white;border-radius:12px}",
    `body{background:#e3f5ec}main{max-width:none;padding:0}.wall{padding:6vw 6vw 100px;min-height:100vh;background:#e3f5ec;isolation:isolate}.wall:before{content:"";position:fixed;inset:0;clip-path:polygon(100% 0,100% 100%,0 100%);background:#0fa36b35;z-index:-1}.wall strong{font-size:32px}.desk{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:12px;margin-top:24px}button,input{color:#12211b;border:0;border-radius:16px;padding:12px;min-height:56px;background:#fff8ec;max-width:100%;font:inherit;cursor:pointer}.desk button{background:transparent;font-size:14px}.desk button:hover{background:#fff8ec}.desk i{display:block;margin:auto auto 8px;background:#0b7a4e;width:46px;height:56px;clip-path:polygon(0 0,65% 0,100% 32%,100% 100%,0 100%)}.desk i:before{content:"";display:block;background:#ff6b4a;width:100%;height:100%;clip-path:polygon(65% 0,100% 32%,65% 32%)}footer{display:flex;align-items:center;gap:6px;overflow:auto;padding:6px;position:fixed;bottom:0;left:0;right:0;background:#fff8ec;z-index:99999}footer button{flex:none;background:#e3f5ec}time{margin-left:auto}.window{position:fixed;background:white;border-radius:24px;box-shadow:0 16px 72px #12211b38;width:min(65vw,680px);height:60vh;overflow:auto}.window header{position:sticky;top:0;display:flex;align-items:center;background:#fff8ec;touch-action:none;cursor:move;padding:4px 10px}.window b{margin-right:auto}.window button{font-size:22px;width:52px}.window button:last-child{background:#ffe9e2}.window>div{padding:24px}.window h1{font-size:36px}.window.max{inset:0 0 70px!important;width:auto;height:auto}@media(max-width:719px){.window{inset:0 0 70px!important;width:auto;height:auto}.window button[data-control=max]{display:none}}`,
    "body{background:#fff8ec;color:#12211b}h2,strong,a,span{color:#0b7a4e}header>a{display:block;margin:24px 0;padding:14px 18px}@media(min-width:760px){main{display:grid;grid-template-columns:42% 1fr;gap:6vw}header{position:sticky;top:8vh;align-self:start}h1{font-size:4vw}}",
    "body{background:#fff8ec;color:#12211b}header{background:white;color:#171615;text-align:center;padding:24px;border-radius:22px}h1{font-size:32px}.portrait{border-radius:18px;width:100%}strong{display:block;font-size:clamp(36px,7vw,100px);line-height:1;text-transform:uppercase;color:#ff7857}span{background:#ff6b4a;color:#121212;font-weight:bold}@media(min-width:760px){main{display:grid;grid-template-columns:32% 1fr;gap:5vw}header{align-self:start}}",
    "body{font-family:Georgia;background:#fcfcf7}h1{font-size:42px}h2{text-transform:none;font-size:24px;letter-spacing:0}aside img.portrait{border-radius:0;width:100%}aside .gallery{display:block}@media(min-width:760px){main{display:grid;grid-template-columns:1fr 38%;gap:6vw}}",
    "body{background:#fff8ec;color:#12211b}header{min-height:96vh;display:grid;justify-items:center;align-content:center;text-align:center;gap:20px}header>a{border:0}a{border-radius:50px;border-color:#ff805e}article{max-width:820px;margin:auto}",
    "main{max-width:890px}details{padding:24px 0;border-block-start:1px solid #0b7a4e}summary{cursor:pointer;font-weight:700;font-size:24px}header{border-left:8px solid #ff6b4a;padding-left:24px}",
    "body{font-family:monospace;background:#e3f5ec}main{max-width:920px}button{cursor:pointer;background:white;border:0;border-radius:16px;padding:16px;min-height:56px;margin:4px}button[aria-pressed=true]{background:#0b7a4e;color:white}.pane{margin-top:24px;padding:24px;background:white;border-radius:24px}h1{font-size:36px}",
    "header{display:grid;align-items:center;gap:28px}header img.portrait{width:100%;height:60vh;border-radius:24px;object-fit:cover}@media(min-width:720px){header:has(img){grid-template-columns:55% 1fr}}.gallery{margin-top:24px}",
    "main{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr))}main>*{background:#e3f5ec;margin:0;padding:24px;border-radius:24px}main>:nth-child(3n){background:#ffe9e2}header{grid-column:1/-1}main>:empty{display:none}",
    "header{text-align:center}.gallery{display:flex;overflow-x:auto;padding:32px 4%;perspective:900px;scroll-snap-type:x mandatory}.gallery img{flex:none;max-width:76%;object-fit:cover;transform:rotateY(-16deg);scroll-snap-align:center;transition:transform .3s}.gallery img:hover{transform:rotateY(0deg)}",
    "main{max-width:880px}header{padding:7vh 5vw;background:#e3f5ec;border-radius:24px}section{padding-top:20px;border-top:1px solid #0fa36b}",
  ][id];
  return (
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    esc(d.name) +
    "</title><style>*{box-sizing:border-box;overflow-wrap:anywhere}html{scroll-behavior:smooth}body{margin:0;color:#12211b;font:17px/1.6 system-ui}main{max-width:1280px;margin:auto;padding:5vw}h1{font-size:clamp(34px,7vw,88px);line-height:1.05;letter-spacing:-.045em;margin:18px 0}h2{font-size:14px;text-transform:uppercase;letter-spacing:.12em}section{margin:36px 0}p{white-space:pre-line;max-width:68ch}img{max-width:100%}.portrait{width:142px;aspect-ratio:1;object-fit:cover;border-radius:50%}a,span{display:inline-block;max-width:100%;padding:9px 15px;border:1px solid;border-radius:10px;color:inherit;text-decoration:none;margin:6px 5px 0 0}nav{margin:18px 0}.gallery{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))}.gallery img{width:100%;border-radius:16px}" +
    "@font-face{font-family:Inter;src:url(" +
    inter +
    ")}@font-face{font-family:Plus Jakarta Sans;src:url(" +
    jakarta +
    ")}" +
    theme +
    "body{color:#12211b;background:#fff8ec;font-family:Inter,system-ui,sans-serif}h1,h2,strong{font-family:Plus Jakarta Sans,system-ui,sans-serif;color:#12211b}a,span,h2{color:#0b7a4e}a{min-height:56px}nav a{padding:14px 18px}span{background:#e3f5ec}a{border-color:#0b7a4e}header a,nav a{background:#0b7a4e;color:white}body strong{color:#0b7a4e}@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;scroll-behavior:auto!important;transform:none!important}}" +
    "@media(prefers-reduced-motion:no-preference){section,header{animation:rise .5s ease-out}a{transition:transform .2s}a:hover{transform:translateY(-3px)}@keyframes rise{from{opacity:0;transform:translateY(12px)}}}@media print{*{animation:none!important}}" +
    motion +
    '</style><body class="design-' +
    id +
    '"><main>' +
    layouts[id]() +
    "</main>" +
    '<script type="text/javascript">' +
    behavior +
    "</script>" +
    "</body></html>"
  );
}
