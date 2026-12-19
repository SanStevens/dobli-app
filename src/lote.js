import motion from "./movimento.css";
import css from "./lote.css";
export const lote = [
  "Percurso",
  "Órbita",
  "Credencial",
  "Constelação",
  "Refúgio",
  "Panorama",
  "Conversa",
  "Álbum",
  "Recortes",
  "Laboratório",
];
export function portfolio(i, d, esc, links, fonts, script) {
  const full = esc(d.name),
    initials = esc(
      d.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((x) => x[0])
        .join(""),
    );
  const parts = full.split(" "),
    name = "<h1>" + parts.shift() + " <em>" + parts.join(" ") + "</em></h1>";
  const role = "<strong>" + esc(d.role) + "</strong>",
    bio = "<p>" + esc(d.bio) + "</p>";
  const lines = (s) =>
    (s || "")
      .split(/\n/)
      .map((x) => x.trim())
      .filter(Boolean);
  const gallery = d.gallery || [],
    items = lines(d.projects),
    skills = lines((d.skills || "").replaceAll(",", "\n"));
  const image = (src, alt) => '<img src="' + esc(src) + '" alt="' + alt + '">';
  const fold =
    '<div class="fold" aria-hidden="true"><i></i><i></i><i></i></div>';
  const face = d.photo ? image(d.photo, "Foto de perfil") : fold;
  const photo =
    "<figure>" +
    face +
    "<figcaption>" +
    full +
    "<br>" +
    esc(d.city) +
    "</figcaption></figure>";
  const tags =
    '<div class="tags">' +
    skills.map((v) => "<span>" + esc(v) + "</span>").join("") +
    "</div>";
  const anchor = (id, t, c = "") =>
    '<a class="' + c + '" href="#' + id + '">' + t + "</a>";
  const section = (id, title, body) =>
    body
      ? '<section id="' + id + '"><h2>' + title + "</h2>" + body + "</section>"
      : "";
  const intro = section("sobre", "Sobre mim", bio + role);
  const skillSection = skills.length
    ? section("pratica", "O que faço", tags)
    : "";
  const row = (v) => "<article>" + esc(v) + "</article>";
  const experience =
    section("caminho", "Experiência", lines(d.experience).map(row).join("")) +
    section("formacao", "Formação", lines(d.education).map(row).join(""));
  const projects = Array.from(
    { length: Math.max(items.length, gallery.length) },
    (_, j) =>
      "<article>" +
      (gallery[j]
        ? '<button class="zoom" aria-label="Ampliar trabalho ' +
          (j + 1) +
          '">' +
          image(gallery[j], "Trabalho " + (j + 1)) +
          "</button>"
        : "<b>" + String(j + 1).padStart(2, "0") + "</b>") +
      "<h3>" +
      esc(items[j]) +
      "</h3></article>",
  ).join("");
  const work = projects
    ? section(
        "projetos",
        i === 9 ? "Experimentos" : "Trabalhos selecionados",
        '<div class="grid">' + projects + "</div>",
      )
    : "";
  const draft =
    [2, 8].includes(i) && d.email
      ? '<form data-email="' +
        esc(d.email) +
        '"><label>Seu nome<input name="person" required></label><label>Mensagem<textarea rows="4" name="message" required></textarea></label><button class="cta">Abrir no meu e-mail</button></form>'
      : "";
  const contact = section(
    "contato",
    "Vamos conversar?",
    "<p>" +
      [d.city, d.contact].filter(Boolean).map(esc).join(" · ") +
      "</p>" +
      links +
      draft,
  );
  const action = anchor(
    work ? "projetos" : "contato",
    work ? "Ver trabalhos" : "Entrar em contato",
    "cta",
  );
  const resume = '<button class="cta" data-resume>Ver currículo</button>';
  const detail =
    '<dialog><button data-close>Fechar</button><div class="resume">' +
    name +
    role +
    bio +
    tags +
    experience.replaceAll(' id="', ' data-copy="') +
    contact.replace(draft, "").replaceAll(' id="', ' data-copy="') +
    '<button data-print>Imprimir currículo</button></div><div class="large"></div></dialog>';
  const hero = (body) => '<div class="hero">' + body + "</div>";
  const lead = "<div>" + name + role + bio + action + "</div>";
  const strip =
    '<div class="strip">' +
    gallery
      .map(
        (v, j) =>
          '<button class="zoom" aria-label="Ampliar foto ' +
          (j + 1) +
          '">' +
          image(v, "Foto " + (j + 1)) +
          "</button>",
      )
      .join("") +
    "</div>";
  const mark = '<b class="mark">' + initials + "</b>";
  const sky = '<div class="sky">' + fold + "</div>";
  const avatar = d.photo ? face : "";
  const layouts = [
    () =>
      hero("<div>" + role + name + bio + resume + "</div>" + photo) +
      skillSection +
      work +
      experience +
      contact,
    () =>
      hero(lead.replace("<div>", "<div>" + avatar) + sky) +
      intro +
      skillSection +
      experience +
      work +
      contact,
    () =>
      hero(
        "<div>" +
          role +
          name +
          bio +
          action +
          resume +
          "</div><aside>" +
          avatar +
          mark +
          "<h3>" +
          full +
          "</h3>" +
          role +
          "<p>" +
          esc(d.city) +
          "</p>" +
          tags +
          "</aside>",
      ) +
      work +
      skillSection +
      experience +
      contact,
    () =>
      hero(
        "<div>" +
          avatar +
          name +
          role +
          bio +
          "</div>" +
          anchor("sobre", "↓", "down"),
      ) +
      intro +
      skillSection +
      experience +
      work +
      contact,
    () =>
      hero(lead + '<div class="stage">' + (d.photo ? face : sky) + "</div>") +
      work +
      '<div class="pair">' +
      skillSection +
      experience +
      "</div>" +
      contact,
    () =>
      hero(lead + '<div class="portrait">' + face + "</div>" + tags) +
      intro +
      skillSection +
      work +
      experience +
      contact,
    () =>
      hero(lead + photo) +
      tags +
      work +
      experience +
      contact +
      '<div class="signature">' +
      full +
      "</div>",
    () =>
      hero(lead.replace("<div>", "<div>" + avatar)) +
      strip +
      work +
      '<div class="pair">' +
      experience +
      skillSection +
      "</div>" +
      contact,
    () =>
      "<aside>" +
      face +
      role +
      links +
      "</aside>" +
      hero(name) +
      intro +
      skillSection +
      experience +
      contact +
      work,
    () =>
      hero("<div>" + avatar + role + name + bio + "</div>") +
      (work ? anchor("projetos", "Explorar experimentos ↘︎", "band") : "") +
      experience +
      work +
      skillSection +
      contact,
  ];
  const body =
    layouts[i]() +
    (i === 5
      ? '<div class="dock">' +
        anchor("inicio", "Início") +
        (work ? anchor("projetos", "Projetos") : "") +
        anchor("contato", "Contato") +
        "</div>"
      : "");
  const nav = [
    ["inicio", "Início"],
    ["sobre", "Perfil"],
    ["pratica", "Atuação"],
    ["caminho", "Experiência"],
    ["projetos", i === 9 ? "Experimentos" : "Projetos"],
    ["contato", "Contato"],
  ]
    .filter(([id]) => id === "inicio" || body.includes('id="' + id + '"'))
    .map(([id, t]) => anchor(id, t))
    .join("");
  return (
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    full +
    "</title><style>@font-face{font-family:J;src:url(" +
    fonts[0] +
    ")}@font-face{font-family:I;src:url(" +
    fonts[1] +
    ")}" +
    css +
    motion +
    '</style><body class="t' +
    i +
    '"><header>' +
    anchor("inicio", mark) +
    '<button data-menu aria-expanded="false">Menu</button><nav>' +
    nav +
    (i === 0 ? resume : "") +
    '</nav></header><main id="inicio">' +
    body +
    "</main>" +
    detail +
    '<script type="text/javascript">' +
    script +
    "</script></body></html>"
  );
}
