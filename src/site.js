export const themes = [
  "Vitrine Social",
  "Minimal Premium",
  "Editorial",
  "Galeria Visual",
  "Cartão Digital",
  "Desktop OS",
  "Navegação fixa",
  "Estúdio",
  "Caderno",
  "Tela cheia",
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
    " ↗</a>";
  const links = [d.linkedin, ...(d.networks || "").split("\n")]
    .filter((x) => x && url(x))
    .map((x) => link(url(x), new URL(url(x)).hostname.replace(/^www\./, "")));
  if (d.email)
    links.unshift(link("mailto:" + encodeURIComponent(d.email), "E-mail"));
  const nav = "<nav>" + links.join("") + "</nav>";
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
          '<img alt="Trabalho ' + (i + 1) + '" src="' + esc(src) + '">',
      )
      .join("") +
    "</div>";
  const contact =
    block("Contato", [d.contact, d.city].filter(Boolean).join(" · ")) + nav;
  const identity = photo + name + role;
  const work = projects + gallery,
    rest = about + skills + exp;
  const box = (s, t = "section") => "<" + t + ">" + s + "</" + t + ">";
  const desktop = [
    ["Perfil", rest],
    ["Trabalhos", work],
    ["Contato", contact],
  ]
    .map(
      ([t, s], i) =>
        "<details " +
        (!i ? "open" : "") +
        "><summary>" +
        t +
        "</summary>" +
        s +
        "</details>",
    )
    .join("");
  const layouts = [
    box(identity + nav, "header") + work + rest + contact,
    name + box(role + photo, "header") + about + work + skills + exp + contact,
    box(role + name, "header") +
      box(photo + about, "article") +
      work +
      skills +
      exp +
      contact,
    gallery + box(identity, "header") + projects + rest + contact,
    box(identity + contact, "header") + work + rest,
    box(identity, "header") + desktop,
    box(identity + '<a href="#trabalhos">Ver trabalhos ↓</a>' + nav, "header") +
      box(rest + '<div id="trabalhos">' + work + "</div>" + contact, "article"),
    box(photo + name + nav, "header") +
      box(role + about + work + skills + exp + contact, "article"),
    box(name + role + about + projects + exp + skills + contact, "article") +
      box(photo + gallery, "aside"),
    box(identity + nav + '<a href="#mais">Ver mais ↓</a>', "header") +
      '<article id="mais">' +
      work +
      rest +
      contact +
      "</article>",
  ];
  const theme = [
    "header{text-align:center;background:#ffe9e2;border-radius:30px;padding:40px 12px}h1{font-family:Georgia}a{background:#0b7a4e;color:white;border-radius:50px}",
    "main{max-width:800px}header{display:flex;justify-content:space-between;align-items:center;border-block:2px solid;padding:20px 0}.portrait{order:2;width:85px}h1{letter-spacing:-.08em}",
    "body{background:#f7eee7;color:#582835;font-family:Georgia}header{border-bottom:5px double;padding-bottom:24px}article{display:flex;flex-wrap:wrap;gap:32px;align-items:center}article section{flex:1;min-width:180px}.portrait{border-radius:0;width:38%}h1{font-weight:400;font-style:italic}",
    "body{background:#182824;color:white}.gallery{columns:2;display:block}.gallery img{margin-bottom:10px}.gallery img:first-child{column-span:all;display:block}header{border-bottom:1px solid;padding:24px 0}",
    "body{background:#e3f5ec}main{max-width:560px;text-align:center}header{background:white;padding:36px 20px;border-radius:28px;box-shadow:0 20px 60px #12211b14}a{display:block;background:#12211b;color:white;border-radius:12px}",
    'body{background:linear-gradient(145deg,#badbd9,#ced5f7);min-height:100vh}main{max-width:800px}details{background:white;border:2px solid;border-radius:14px;margin:22px 0;padding:16px;box-shadow:6px 6px #12211b}summary{cursor:pointer;font-weight:bold;background:#e3f5ec;padding:12px;border-radius:8px}summary:after{content:"−   □   ×";float:right}header{font-family:monospace}',
    "body{background:#0f1930;color:#c6d6ec}h2,strong,a,span{color:#74e4c8}header>a{display:block;margin:24px 0}@media(min-width:760px){main{display:grid;grid-template-columns:42% 1fr;gap:6vw}header{position:sticky;top:8vh;align-self:start}h1{font-size:4vw}}",
    "body{background:#171615;color:white}header{background:white;color:#171615;text-align:center;padding:24px;border-radius:22px}h1{font-size:32px}.portrait{border-radius:18px;width:100%}strong{display:block;font-size:clamp(36px,7vw,100px);line-height:1;text-transform:uppercase;color:#ff7857}span{background:#ff6b4a;color:#121212;font-weight:bold}@media(min-width:760px){main{display:grid;grid-template-columns:32% 1fr;gap:5vw}header{align-self:start}}",
    "body{font-family:Georgia;background:#fcfcf7}h1{font-size:42px}h2{text-transform:none;font-size:24px;letter-spacing:0}aside img.portrait{border-radius:0;width:100%}aside .gallery{display:block}@media(min-width:760px){main{display:grid;grid-template-columns:1fr 38%;gap:6vw}}",
    "body{background:#121516;color:white}header{min-height:96vh;display:grid;justify-items:center;align-content:center;text-align:center;gap:20px}header>a{border:0}a{border-radius:50px;border-color:#ff805e}article{max-width:820px;margin:auto}",
  ][id];
  return (
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    esc(d.name) +
    "</title><style>*{box-sizing:border-box;overflow-wrap:anywhere}html{scroll-behavior:smooth}body{margin:0;color:#12211b;font:17px/1.6 system-ui}main{max-width:1280px;margin:auto;padding:5vw}h1{font-size:clamp(34px,7vw,88px);line-height:1.05;letter-spacing:-.045em;margin:18px 0}h2{font-size:14px;text-transform:uppercase;letter-spacing:.12em}section{margin:36px 0}p{white-space:pre-line;max-width:68ch}img{max-width:100%}.portrait{width:142px;aspect-ratio:1;object-fit:cover;border-radius:50%}a,span{display:inline-block;max-width:100%;padding:9px 15px;border:1px solid;border-radius:10px;color:inherit;text-decoration:none;margin:6px 5px 0 0}nav{margin:18px 0}.gallery{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))}.gallery img{width:100%;border-radius:16px}" +
    theme +
    "@media(prefers-reduced-motion:no-preference){section,header{animation:rise .5s ease-out}a{transition:transform .2s}a:hover{transform:translateY(-3px)}@keyframes rise{from{opacity:0;transform:translateY(12px)}}}@media print{*{animation:none!important}}</style><main>" +
    layouts[id] +
    "</main></html>"
  );
}
