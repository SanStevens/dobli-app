import { ask, celebrate } from "./feedback";
import sheet from "../assets/mascote.png";
import jakarta from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2";
import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";
import css from "./ui.css";
import {
  createElement,
  ArrowRight,
  ArrowLeft,
  Store,
  FileText,
  UserRound,
  ChevronRight,
  Link,
  PenLine,
  ImagePlus,
  MessageCircle,
  Check,
  Download,
  Globe,
  Share2,
  Camera,
  BriefcaseBusiness,
  Copy,
  Trash2,
  QrCode,
} from "lucide";
import { generate, colors } from "./pdf";
import { openPDF, raster, read, jpeg } from "./read";
import { site, esc, url, themes } from "./site";
import models from "./models.json";
import QR from "qrcode";
const root = document.querySelector("main");
const style = document.createElement("style");
style.textContent =
  "@font-face{font-family:Jakarta;src:url(" +
  jakarta +
  ")}@font-face{font-family:Inter;src:url(" +
  inter +
  ")}" +
  css;
document.head.append(style);
const svg = (i) => createElement(i).outerHTML;
const art = (n, w) => {
  const [x, y, a, h] = [
      [0, 75, 119, 132],
      [128, 76, 96, 131],
      [230, 76, 122, 131],
      [119, 225, 116, 152],
      [4, 231, 111, 148],
      [237, 249, 111, 128],
    ][n],
    s = w / a;
  return (
    '<div aria-hidden="true" class="art ' +
    (n === 0 ? "wave" : "") +
    '" style="width:' +
    w +
    "px;height:" +
    s * h +
    "px;background-image:url(" +
    sheet +
    ");background-size:" +
    352 * s +
    "px auto;background-position:-" +
    x * s +
    "px -" +
    y * s +
    'px"></div>'
  );
};
const logo = '<div class="logo">dobli</div>';
const btn = (k, t, c = "") =>
  '<button type="button" data-action="' +
  esc(k) +
  '" class="' +
  c +
  '">' +
  t +
  "</button>";
const next = (k, t = "Continuar") => btn(k, t, "primary end");
const opt = (k, i, t, h) =>
  btn(
    k,
    "<i>" +
      svg(i) +
      "</i><span>" +
      t +
      "<small>" +
      h +
      "</small></span>" +
      svg(ChevronRight),
    "option",
  );
let pdfView = false,
  published = "",
  miniatureObserver,
  cache = new Map(),
  thumbQueue = Promise.resolve();
let d = { gallery: [] },
  portfolio = false,
  step = "start",
  history = [],
  revision = 0,
  raw = "",
  proposal = "",
  imported = "",
  picked = [],
  model = 0,
  theme = 0,
  filter = "",
  subfilter = "",
  fileBytes,
  link = "",
  deleteToken = "",
  social = "",
  timer;
const native = window.ReactNativeWebView;
const send = (action, data) =>
  native.postMessage(JSON.stringify({ action, data }));
const profs = [
  "Atendente de loja",
  "Manicure",
  "Barbeiro",
  "Eletricista",
  "Vendedor",
  "Auxiliar administrativo",
  "Estudante",
  "Desenvolvedor",
  "Designer",
  "Enfermeiro",
];
const areas = [
  "Tecnologia",
  "Beleza",
  "Saúde",
  "Comércio e Vendas",
  "Criativo e Design",
  "Serviços",
  "Estudante",
  "Outro",
];
const category = () =>
  ({
    Tecnologia: "Moderno e Limpo",
    Beleza: "Portfólio Visual",
    Saúde: "Simples e Seguro",
    "Comércio e Vendas": "Profissional",
    "Criativo e Design": "Criativo",
    Serviços: "Profissional",
    Estudante: "Primeiro Emprego",
    Outro: "Elegante",
  })[d.area] || "Profissional";
const categories = [...new Set(models.map((m) => m.category))];
function score(m) {
  const preferred =
    d.role === "Auxiliar administrativo" && d.area === "Serviços"
      ? "Simples e Seguro"
      : category();
  return (
    Number(m.category === preferred) * 100 +
    Number(Boolean(m.detail)) * 10 +
    Number(Boolean(d.photo) && m.photo === "circle") * 2 +
    Number(!d.photo && m.photo === "none")
  );
}
function available() {
  return models.filter((m) => !filter || m.category === filter);
}
const ordered = () =>
  available()
    .filter((m) => !subfilter || m.subcategory === subfilter)
    .sort((a, b) => score(b) - score(a));
function options(values, selected, all) {
  return (
    '<option value="">' +
    all +
    "</option>" +
    values
      .map(
        (v) =>
          "<option " +
          (v === selected ? "selected" : "") +
          ">" +
          esc(v) +
          "</option>",
      )
      .join("")
  );
}
const field = (k, t, h = "", multi = false) =>
  "<label>" +
  t +
  (multi ? '<textarea rows="4"' : '<input type="text"') +
  ' data-field="' +
  k +
  '" placeholder="' +
  esc(h) +
  '" ' +
  (multi ? ">" + esc(d[k]) + "</textarea>" : 'value="' + esc(d[k]) + '">') +
  "</label>";
const chips = (list, key, selected) =>
  '<div class="chips">' +
  list
    .map((t) =>
      btn(
        key + ":" + t,
        (selected.includes(t) ? "✓ " : "") + t,
        selected.includes(t) ? "chosen" : "",
      ),
    )
    .join("") +
  "</div>";
function notice(msg) {
  let el =
    document.querySelector("#toast") ||
    document.body.appendChild(document.createElement("div"));
  el.id = "toast";
  el.role = "status";
  el.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => el.remove(), 3800);
}
function go(s) {
  history.push(step);
  step = s;
  render();
}
function home() {
  history = [];
  step = "home";
  render();
}
window.goBack = () => {
  const modal = document.querySelector("dialog[open]");
  if (modal) return modal.close();
  if (step === "home" && native) return send("exit");
  step = history.pop() || "home";
  render();
};
const top = (n) =>
  "<header>" +
  btn("back", svg(ArrowLeft) + '<span style="font-size:14px">Voltar</span>') +
  '<div class="progress"><div style="width:' +
  n * 25 +
  '%"></div></div><b>' +
  (portfolio ? "Portfólio" : "Currículo") +
  "</b></header>";
const title = (t) => "<h1>" + t + "</h1>";
const speech = (t) =>
  '<div class="row">' +
  art(portfolio ? 2 : 1, 86) +
  '<div class="panel">' +
  t +
  "</div></div>";
const examples = [
  [
    "Oi! Eu sou o Dobli.",
    "Eu transformo sua folha em branco em portfólio e currículo bonitos, sem complicação.",
  ],
  [
    "Escreve do seu jeito.",
    "Você conta onde trabalhou e o que fazia. Eu organizo e deixo profissional, com sua aprovação.",
  ],
  [
    "Mostra pra todo mundo.",
    "Site pra colar na bio, PDF pra enviar no WhatsApp e QR code pra compartilhar.",
  ],
];
function inputText(k, value, h) {
  return (
    '<textarea rows="6" id="' +
    k +
    '" placeholder="' +
    esc(h) +
    '">' +
    esc(value) +
    "</textarea>"
  );
}
const example =
  "trabalhei numa loja atendendo cliente e mexendo no caixa por 2 anos";
function suggest(s) {
  const simple = s.match(/^([^,;\n]{2,65})[,;\n]\s*(.{3,})$/);
  if (simple && !/^trabalhei/i.test(simple[1]))
    return (
      simple[1].trim() +
      " — " +
      simple[2]
        .trim()
        .replace(/^atendia clientes?/i, "Atendimento ao cliente")
        .replace(
          / e ajudava na escolha de produtos/i,
          " e auxílio na escolha de produtos",
        )
        .replace(/ e mexia (no|com o) caixa/i, " e operação de caixa")
        .replace(
          / e arrumava (as )?prateleiras/i,
          " e organização de prateleiras",
        )
        .replace(/^mexia no caixa/i, "Operação de caixa")
        .replace(/^arrumava prateleiras/i, "Organização de prateleiras")
        .replace(/[.]?$/, ".")
    );

  if (
    /^trabalhei numa loja atendendo cliente e mexendo no caixa por 2 anos[.!]?$/i.test(
      s,
    )
  )
    return "Atendimento ao cliente e operação de caixa em loja de varejo (2 anos).";
  let v = s
    .replace(/\s+/g, " ")
    .replace(
      /atend(?:ia|endo) (?:os )?clientes?\b/gi,
      "realizando atendimento ao cliente",
    )
    .replace(/mexendo (?:com o|no) caixa/gi, "operando o caixa")
    .replace(/(?:eu )?trabalhei (?:numa|em uma|na) /i, "Experiência em ")
    .replace(/\bfazia limpeza\b/gi, "realização de serviços de limpeza")
    .replace(/\barrumava (?:as )?prateleiras\b/gi, "organização de prateleiras")
    .replace(/\bvendia\b/gi, "venda de")
    .replace(/\btrabalhei\b/i, "Atuei")
    .replace(/\bvc\b/gi, "você")
    .replace(/\b(?:pra|pro)\b/gi, (x) => (x === "pro" ? "para o" : "para"));
  return v.charAt(0).toUpperCase() + v.slice(1) + (/[.!?]$/.test(v) ? "" : ".");
}
const portfolioModels = [
  2, 11, 14, 24, 5, 15, 7, 20, 16, 18, 7, 10, 24, 46, 4, 14, 7, 4, 1, 11, 14,
  24, 8, 46, 2, 12,
];
function printable() {
  const chosen = models[portfolioModels[theme]];
  return { ...chosen, photo: d.photo ? "circle" : chosen.photo };
}
function miniatures(rail, rev) {
  miniatureObserver?.disconnect();
  if (portfolio) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) {
            target.querySelector(".siteThumb")?.remove();
            continue;
          }
          if (target.querySelector(".siteThumb")) continue;
          const id = +target.dataset.action.split(":")[1];
          const preview = document.createElement("div");
          preview.className = "siteThumb";
          const frame = document.createElement("iframe");
          frame.setAttribute("sandbox", "");
          frame.tabIndex = -1;
          frame.setAttribute("aria-hidden", "true");
          const thumbnail = site(
            { ...d, gallery: (d.gallery || []).slice(0, 2) },
            id,
          );
          frame.srcdoc = thumbnail.replace(
            "</style>",
            "*{animation:none!important;transition:none!important}</style>",
          );
          preview.append(frame);
          target.prepend(preview);
        }
      },
      { root: rail, rootMargin: "0px 100px" },
    );
    miniatureObserver = observer;
    rail.querySelectorAll(".choice").forEach((t) => observer.observe(t));
    return;
  }
  miniatureObserver = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        miniatureObserver.unobserve(target);
        const id = +target.dataset.action.split(":")[1];
        thumbQueue = thumbQueue
          .then(async () => {
            if (rev !== revision) return;
            if (!cache.has(id)) {
              let doc = await openPDF(await generate(d, models[id]));
              try {
                const c = await raster(doc, 1, 0.22);
                cache.set(id, c.toDataURL("image/jpeg", 0.88));
              } finally {
                await doc.destroy();
              }
            }
            if (rev === revision)
              target.querySelector(".thumb").outerHTML =
                '<img alt="" class="sample" src="' + cache.get(id) + '">';
          })
          .catch(console.warn);
      }
    },
    { root: rail },
  );
  rail.querySelectorAll(".choice").forEach((t) => miniatureObserver.observe(t));
}
function render() {
  miniatureObserver?.disconnect();
  const rev = ++revision;
  window.scrollTo(0, 0);
  root.className =
    (portfolio ? "p " : "") + (step === "models" ? "models" : "");
  let s = top(1);
  if (step === "start" || step.startsWith("intro")) {
    root.className = "center";
    if (step === "start") {
      s =
        '<div style="margin:auto">' +
        art(0, 160) +
        '<div style="display:grid;justify-items:center;margin:18px">' +
        logo +
        "</div><p>Dobra, monta e mostra.</p></div>";
      setTimeout(
        () => {
          if (revision === rev) {
            step = "intro0";
            render();
          }
        },
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 760,
      );
    } else {
      const j = +step.at(-1);
      s =
        "<header>" +
        logo +
        btn("home", "Pular") +
        "</header>" +
        art(j, 184) +
        title(examples[j][0]) +
        "<p>" +
        examples[j][1] +
        '</p><div style="display:flex;gap:6px;margin:22px 0">' +
        examples
          .map(
            (_, i) =>
              '<i style="height:9px;border-radius:6px;width:' +
              (j === i ? 28 : 9) +
              "px;background:" +
              (j === i ? "#0fa36b" : "#e8e0cf") +
              '"></i>',
          )
          .join("") +
        "</div>" +
        next(j === 2 ? "home" : "intro" + (j + 1));
    }
  } else if (step === "home") {
    root.className = "";
    s =
      "<header>" +
      logo +
      '</header><div class="row" style="margin:clamp(4px,4vh,40px) 0 16px"><div>' +
      title("O que vamos montar hoje?") +
      '<p style="margin-top:12px">Escolhe um, eu te guio em poucos toques.</p></div>' +
      art(0, 108) +
      "</div>";
    for (let [k, i, t, h] of [
      [
        "portfolio",
        Store,
        "Portfólio",
        "Um site bonito com seus trabalhos pra colar na bio e enviar pra clientes.",
      ],
      [
        "cv",
        FileText,
        "Currículo",
        "Um currículo profissional em PDF, mesmo começando do zero ou de um antigo.",
      ],
    ])
      s += btn(
        k,
        '<div class="row"><i>' +
          svg(i) +
          "</i><i>" +
          svg(ArrowRight) +
          "</i></div><h2>Gerar meu " +
          t +
          "</h2><small>" +
          h +
          "</small>",
        k === "portfolio" ? "hero coral p" : "hero",
      );
  } else if (step === "choose") {
    const li = opt(
      "linkedin",
      Link,
      "Colar meu LinkedIn",
      "Inclua seu perfil ou envie o PDF dele.",
    );
    s +=
      title("Como você quer começar?") +
      speech(
        portfolio
          ? "Me manda o que você já tem, eu monto o resto."
          : "Não precisa escrever bonito. Escreve do seu jeito que eu arrumo com você.",
      ) +
      (portfolio
        ? li +
          opt(
            "import",
            FileText,
            "Enviar meu currículo",
            "PDF ou foto do currículo antigo serve.",
          ) +
          opt(
            "write",
            PenLine,
            "Escrever do meu jeito",
            "Conta com suas palavras, eu organizo.",
          ) +
          opt(
            "pictures",
            ImagePlus,
            "Adicionar fotos dos meus trabalhos",
            "Da galeria ou tirando agora.",
          )
        : opt(
            "import",
            FileText,
            "Tenho um currículo antigo",
            "Envie o arquivo ou uma foto para atualizar.",
          ) +
          li +
          opt(
            "write",
            PenLine,
            "Escrever simples",
            "Ex.: trabalhei numa loja atendendo cliente.",
          ) +
          opt(
            "tap",
            MessageCircle,
            "Responder tocando",
            "Perguntas rápidas com botões, quase sem digitar.",
          ));
    if (d.name) s += btn("profile", "Usar meus dados preenchidos");
  } else if (step === "linkedin") {
    s +=
      title("Seu perfil do LinkedIn") +
      field("linkedin", "Endereço do perfil", "linkedin.com/in/seu-nome") +
      "<p>O endereço aparece no seu documento. Para trazer as experiências, envie também o PDF do perfil.</p>" +
      btn("import", "Ler o PDF do perfil") +
      next("profile");
  } else if (step === "import") {
    s +=
      title("Vamos atualizar seu currículo?") +
      speech("Leio o arquivo aqui no aparelho. Depois, você confere o texto.") +
      opt(
        "read",
        FileText,
        "Escolher arquivo ou foto",
        "PDF, TXT, JPG ou PNG, até 16 MB.",
      ) +
      '<div role="status" id="progress"></div>' +
      (imported
        ? inputText("original", imported, "Texto do currículo") +
          "<p>Corrija os dados antigos. Revise os trechos antes de usar.</p>" +
          next("extract", "Organizar meus dados")
        : "") +
      btn("write", "Prefiro escrever");
  } else if (step === "write") {
    s +=
      title("Escreva do seu jeito") +
      speech("Onde você trabalhou? O que fazia lá?") +
      inputText("raw", raw, example) +
      btn("example", "Testar com o exemplo") +
      next("suggest", "Ver sugestão");
  } else if (step === "tap") {
    s +=
      title("O que você fazia?") +
      chips(
        [
          "Atendimento ao cliente",
          "Operação de caixa",
          "Organização de estoque",
          "Limpeza",
          "Vendas",
          "Entregas",
          "Manutenção",
          "Recepção",
        ],
        "pick",
        picked,
      ) +
      field("place", "Onde trabalhou?", "Ex.: Loja do Centro") +
      field("duration", "Por quanto tempo?", "Ex.: 2 anos") +
      next("suggest", "Ver sugestão");
  } else if (step === "suggest") {
    s +=
      title("Olha como ficou") +
      '<div class="panel"><small>Você escreveu</small>' +
      esc(raw) +
      '</div><div class="panel suggest"><b>Sugestão do Dobli</b>' +
      esc(proposal) +
      '</div><p>Confira se tudo corresponde ao que você fez.</p><div class="row buttons">' +
      next("accept", svg(Check) + "Aceitar") +
      btn("edit", svg(PenLine) + "Editar") +
      "</div>" +
      btn("original", "Usar meu texto original");
  } else if (step === "edit") {
    s +=
      title("Ajuste o texto") +
      inputText("proposal", proposal, "Sua experiência") +
      next("accept", "Aceitar minha versão");
  } else if (step === "profile") {
    s =
      top(2) +
      title("Como te apresentamos?") +
      field("name", "Seu nome", "Nome e sobrenome") +
      field("role", "Profissão ou área", "Escolha abaixo ou escreva") +
      chips(profs, "role", [d.role]) +
      btn(
        "photo",
        d.photo
          ? '<img alt="" style="width:50px;border-radius:14px" src="' +
              d.photo +
              '"> Trocar foto'
          : svg(Camera) + "Adicionar foto",
      ) +
      (d.photo ? btn("removePhoto", "Remover foto") : "") +
      next("details");
  } else if (step === "details") {
    s =
      top(2) +
      title("Confira seus dados") +
      "<p>Campos vazios ficam fora do documento.</p>" +
      field("email", "E-mail") +
      field("contact", "Telefone ou WhatsApp") +
      field("city", "Cidade") +
      field("bio", "Resumo", "Conte um pouco sobre você", true) +
      field(
        "experience",
        "Experiência",
        "Empresa, período e atividades",
        true,
      ) +
      btn("write", "Adicionar outra experiência") +
      field("education", "Formação e cursos", "Curso, escola e ano", true) +
      field("skills", "Habilidades", "Uma por linha. Ex.: Excel: 4/5", true) +
      field("languages", "Idiomas") +
      field(
        "projects",
        "Projetos e trabalhos",
        "Descreva seus projetos",
        true,
      ) +
      next("social", "Conferir redes e área");
  } else if (step === "pictures") {
    s +=
      title("Mostre seus trabalhos") +
      '<p>Adicione até 12 fotos. Toque na lixeira para remover.</p><div class="chips photos">' +
      d.gallery
        .map((x, i) =>
          btn(
            "delete:" + i,
            '<img alt="Trabalho ' +
              (i + 1) +
              '" src="' +
              x +
              '">' +
              svg(Trash2),
          ),
        )
        .join("") +
      "</div>" +
      btn("gallery", svg(ImagePlus) + "Escolher fotos") +
      btn("projectPDF", svg(FileText) + "Adicionar páginas de PDF") +
      '<p id="progress"></p>' +
      next(history.at(-1) === "social" ? "back" : "profile");
  } else if (step === "social") {
    s =
      top(2) +
      title("Qual é a sua área?") +
      chips(areas, "area", [d.area]) +
      field("linkedin", "LinkedIn", "linkedin.com/in/...") +
      "<h2>Onde te encontram?</h2>" +
      chips(["Instagram", "WhatsApp", "TikTok", "Site"], "network", []) +
      field("networks", "Endereços, um por linha", "https://...", true) +
      btn("pictures", svg(ImagePlus) + "Trabalhos (" + d.gallery.length + ")") +
      next("models", "Ver modelos");
  } else if (step === "models") {
    const list = ordered(),
      m = models[model];
    s =
      top(3) +
      title("Escolhe o visual") +
      "<p>Toca num modelo e vê como fica com seus dados, na hora.</p>";
    if (!portfolio) {
      const styles = [...new Set(available().map((x) => x.subcategory))].sort(
        (a, b) => a.localeCompare(b, "pt-BR"),
      );
      s +=
        '<div class="cv-filters"><label>Categoria<select id="filter">' +
        options(categories, filter, "Todas") +
        '</select></label><label>Estilo<select id="subfilter">' +
        options(styles, subfilter, "Todos") +
        "</select></label></div>";
      s +=
        '<div class="cv-meta"><span>' +
        list.length +
        (list.length === 1 ? " modelo" : " modelos") +
        "</span><span>" +
        esc(subfilter || m.category) +
        "</span></div>";
    }
    if (portfolio)
      s +=
        '<select id="chooseSite" aria-label="Escolher modelo de site">' +
        themes
          .map(
            (name, i) =>
              '<option value="' +
              i +
              '" ' +
              (i === theme ? "selected" : "") +
              ">" +
              name +
              "</option>",
          )
          .join("") +
        '</select><div class="row buttons">' +
        btn("webView", "Site", pdfView ? "" : "chosen") +
        btn("pdfView", "PDF", pdfView ? "chosen" : "") +
        "</div>";
    s +=
      '<div class="row"><b>' +
      (portfolio
        ? themes[theme]
        : '<select id="cvName" aria-label="Escolher currículo">' +
          list
            .map(
              (o) =>
                '<option value="' +
                o.id +
                '" ' +
                (o.id === model ? "selected" : "") +
                ">" +
                esc(o.name) +
                "</option>",
            )
            .join("") +
          "</select>") +
      "</b>" +
      btn("zoom", "Ampliar") +
      '</div><div id="preview">Preparando a prévia…</div><div class="rail">' +
      (portfolio
        ? themes.map((name, i) =>
            btn("theme:" + i, name, "choice " + (i === theme ? "active" : "")),
          )
        : list.map((o) =>
            btn(
              "model:" + o.id,
              '<span class="thumb" style="--color:#' +
                colors[o.color] +
                ";background:" +
                (o.side
                  ? "linear-gradient(" +
                    (o.side > 0 ? 90 : 270) +
                    "deg,#" +
                    colors[o.color] +
                    "55 " +
                    Math.abs(o.side) +
                    "%,white 0)"
                  : "white") +
                '"></span>' +
                (o.id === model ? "✓ " : "") +
                o.name,
              "choice " + (o.id === model ? "active" : ""),
            ),
          )
      ).join("") +
      "</div>" +
      btn("details", "Alterar meus dados") +
      '<div class="sticky">' +
      next("export", "Usar este modelo") +
      "</div>";
  } else if (step === "export") {
    s =
      top(4) +
      title("Pronto pra mostrar!") +
      '<div style="margin:auto">' +
      art(3, 124) +
      "</div>" +
      (portfolio
        ? opt(
            "html",
            Globe,
            "Salvar meu site",
            "Arquivo HTML com seus trabalhos.",
          ) +
          opt(
            "publish",
            Link,
            PUBLISH_URL ? "Publicar meu site" : "Compartilhar meu site",
            PUBLISH_URL
              ? "Criar link e QR code"
              : "Gerar QR code de um link existente",
          )
        : "") +
      opt(
        "pdf",
        Download,
        "Baixar PDF",
        portfolio ? "Versão impressa sem animações" : "Currículo em folha A4",
      ) +
      opt(
        "share",
        Share2,
        "Enviar no WhatsApp",
        "Escolha WhatsApp ao compartilhar o PDF.",
      ) +
      btn("home", "Voltar ao início");
  } else if (step === "publish") {
    s =
      top(4) +
      title("Seu site na internet") +
      (link
        ? '<div class="panel">' +
          esc(link) +
          '</div><img id="qr" alt="QR code" style="width:220px;margin:auto">' +
          next("copy", "Copiar link do meu site") +
          btn("wa", "Enviar no WhatsApp") +
          (deleteToken
            ? btn("unpublish", "Retirar do ar")
            : btn("resetLink", "Trocar endereço"))
        : PUBLISH_URL
          ? "<p>Qualquer pessoa com o link poderá ver os dados e imagens da prévia. O link expira em 30 dias. Guarde o endereço para remoção.</p>" +
            next("confirm", "Publicar agora")
          : "<p>O serviço de publicação ainda não foi conectado. Você já pode salvar o site completo para hospedar.</p>" +
            next("html", "Salvar meu site") +
            '<label>Já publicou seu site? Cole o endereço<input type="url" id="address" maxlength="900" placeholder="https://meusite.com"></label>' +
            btn("existing", "Gerar QR code"));
  }
  root.innerHTML = s;
  root.dataset.screen = step;
  if (step === "models") {
    if (portfolio)
      root
        .querySelector("button[data-action=zoom]")
        .previousElementSibling.replaceWith(root.querySelector("#chooseSite"));
    const rail = document.querySelector(".rail"),
      active = rail.querySelector(".active");
    rail.scrollLeft =
      active.offsetLeft - rail.offsetLeft - rail.clientWidth / 2 + 64;
    if (portfolio) active.setAttribute("aria-current", "true");
    preview(rev);
    miniatures(rail, rev);
  }
  if (step === "publish" && link) {
    QR.toDataURL(link).then((x) => {
      if (rev === revision) document.querySelector("#qr").src = x;
    });
    if (!deleteToken) return;
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.value =
      PUBLISH_URL + "/remover#" + link.split("/").at(-1) + "/" + deleteToken;
    field.setAttribute("aria-label", "Endereço privado de remoção");
    root.append(
      "Guarde este endereço privado para remover o site. Não compartilhe.",
      field,
    );
  }
}
async function preview(rev) {
  const el = document.querySelector("#preview");
  try {
    if (portfolio && !pdfView) {
      const f = document.createElement("iframe");
      f.title = "Prévia de " + themes[theme];
      f.setAttribute("sandbox", "allow-scripts");
      f.srcdoc = site(d, theme);
      el.replaceChildren(f);
      return;
    }
    fileBytes = null;
    let bytes = await generate(
      d,
      portfolio ? printable() : models[model],
      portfolio,
    );
    if (rev !== revision) return;
    fileBytes = bytes;
    const doc = await openPDF(bytes.slice());
    try {
      for (let n = 1; n <= doc.numPages && rev === revision; n++) {
        const c = await raster(doc, n, 1.6);
        if (n === 1) el.replaceChildren();
        el.append(c);
      }
    } finally {
      await doc.destroy();
    }
  } catch (e) {
    if (rev !== revision) return;
    console.error(e);
    el.textContent =
      "Não consegui gerar a prévia. Confira os dados ou tente outro modelo.";
  }
}
function extract(text) {
  let key = "experience",
    values = {},
    lines = text
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  const re = {
    bio: /^(perfil|objetivo|resumo|sobre mim)/i,
    experience: /^(experiências?|histórico profissional)/i,
    education: /^(educação|formação|cursos)/i,
    skills: /^(competências|habilidades)/i,
    languages: /^idiomas/i,
    projects: /^projetos/i,
  };
  for (let [i, l] of lines.entries()) {
    const field = Object.keys(re).find((k) => re[k].test(l) && l.length < 45);
    if (field) {
      key = field;
      if (
        !l.includes(":") &&
        /^(perfil|resumo|objetivo|formação|experiências?|histórico profissional|educação|sobre mim|competências|habilidades|idiomas|projetos|cursos)( acadêmica| profissional)?$/i.test(
          l,
        )
      )
        continue;
    } else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l)) {
      values.email = l;
      continue;
    } else if (/^\+?[\d ()-]{9,22}$/.test(l)) {
      values.contact = l;
      continue;
    } else if (!i && l.length < 70 && !/curr[ií]culo/i.test(l)) {
      values.name = l;
      continue;
    }
    values[key] = [values[key], l].filter(Boolean).join("\n");
  }
  return values;
}
async function files(kind) {
  const picker = document.createElement("input");
  picker.type = "file";
  picker.multiple = kind === "gallery";
  picker.accept =
    kind === "read"
      ? "application/pdf,image/*,.txt"
      : kind === "projectPDF"
        ? "application/pdf"
        : "image/*";
  picker.onchange = async () => {
    const pending = [];
    const rev = revision,
      progress = (t) => {
        let p = document.querySelector("#progress");
        if (p) p.innerHTML = t ? art(4, 72) + esc(t) : "";
      };
    try {
      const file = picker.files[0];
      if (!file) return;
      if (kind === "read") {
        progress("Lendo arquivo…");
        const value = await read(file, progress);
        if (revision !== rev) return;
        if (!value.trim())
          throw Error("Não encontrei texto. Tente outra foto.");
        imported = value;
      } else if (kind === "photo") {
        pending.push(await jpeg(file, true));
      } else if (kind === "gallery") {
        for (const f of picker.files) {
          if (d.gallery.length + pending.length >= 12) break;
          pending.push(await jpeg(f));
        }
      } else {
        const doc = await openPDF(new Uint8Array(await file.arrayBuffer()));
        try {
          for (
            let i = 1;
            i <= doc.numPages && d.gallery.length + pending.length < 12;
            i++
          ) {
            progress("Adicionando página " + i);
            let c = await raster(
              doc,
              i,
              Math.min(
                1.4,
                1500 / (await doc.getPage(i)).getViewport({ scale: 1 }).height,
              ),
            );
            pending.push(c.toDataURL("image/jpeg", 0.85));
          }
        } finally {
          await doc.destroy();
        }
      }
      if (rev !== revision) return;
      progress("");
      if (kind !== "read") {
        if (!pending.length) return notice("Você já adicionou 12 imagens.");
        const ok = await ask(
          "Usar estas imagens?",
          '<p>Confira a seleção antes de adicionar ao perfil.</p><div class="photos">' +
            pending
              .map((src) => '<img alt="Prévia" src="' + src + '">')
              .join("") +
            "</div>",
          "Confirmar seleção",
        );
        if (!ok || revision !== rev) return;
        if (kind === "photo") d.photo = pending[0];
        else d.gallery.push(...pending);
      }
      render();
    } catch (e) {
      console.error(e);
      progress("");
      notice("Não consegui ler. Tente outro arquivo ou escreva do seu jeito.");
    }
  };
  picker.click();
}
async function save(type, sharing = false) {
  const isPdf = type === "pdf";
  const content = isPdf
    ? fileBytes
      ? fileBytes
      : await generate(d, portfolio ? printable() : models[model], portfolio)
    : site(d, theme);
  if (native) {
    let value = content;
    if (isPdf) {
      let bin = "";
      for (let i = 0; i < content.length; i += 8192)
        bin += String.fromCharCode(...content.subarray(i, i + 8192));
      value = btoa(bin);
    }
    send(type, value);
  } else {
    const file = new File([content], "Dobli." + type, {
      type: isPdf ? "application/pdf" : "text/html",
    });
    if (sharing && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
}
root.oninput = (e) => {
  if (e.target.dataset.field) {
    d[e.target.dataset.field] = e.target.value;
    fileBytes = null;
  }
};
root.onchange = (e) => {
  if (e.target.id === "chooseSite") return act("theme:" + e.target.value);
  if (e.target.id === "cvName") return act("model:" + e.target.value);
  if (["filter", "subfilter"].includes(e.target.id)) {
    if (e.target.id === "filter") {
      filter = e.target.value;
      subfilter = "";
    } else subfilter = e.target.value;
    model = ordered()[0].id;
    render();
  }
};
async function act(action) {
  const [a, v] = action.split(":");
  if (a === "home") return home();
  if (a === "back") return window.goBack();
  if (a === "portfolio" || a === "cv") {
    fileBytes = null;
    portfolio = a === "portfolio";
    go("choose");
    return;
  }
  if (["photo", "gallery", "read", "projectPDF"].includes(a)) {
    const ok = await ask(
      "Autorizar a leitura?",
      "<p>O Dobli vai ler " +
        (a === "read"
          ? "o currículo para organizar seus dados."
          : "as imagens para montar seu documento.") +
        " O conteúdo fica nesta sessão, no aparelho. Nada será enviado à internet sem sua aprovação.</p><p>Escolha apenas arquivos que você tem permissão para usar.</p>",
      "Autorizar e escolher",
    );
    if (ok) return files(a);
    return;
  }
  if (a === "delete") {
    if (!(await ask("Remover esta imagem?", "", "Remover"))) return;
    d.gallery.splice(+v, 1);
    return render();
  }
  if (a === "removePhoto") {
    if (!(await ask("Remover a foto?", "", "Remover"))) return;
    delete d.photo;
    return render();
  }
  if (a === "extract") {
    imported = document.querySelector("#original").value;
    const proposed = extract(imported);
    const labels = {
      name: "Nome",
      email: "E-mail",
      contact: "Telefone",
      experience: "Experiência",
      bio: "Resumo",
      education: "Formação",
      skills: "Habilidades",
      languages: "Idiomas",
      projects: "Projetos",
    };
    if (!Object.keys(proposed).length)
      return notice("Escreva ou envie um texto.");
    const approved = await ask(
      "Confira antes de usar",
      "<p>Edite os campos abaixo. Só estes dados serão substituídos.</p>" +
        Object.entries(proposed)
          .map(
            ([k, v]) =>
              "<label>" +
              labels[k] +
              '<textarea name="' +
              k +
              '">' +
              esc(v) +
              "</textarea></label>",
          )
          .join(""),
      "Aceitar dados revisados",
    );
    if (!approved) return;
    Object.assign(d, approved);
    imported = "";
    return go("profile");
  }
  if (a === "example") {
    document.querySelector("#raw").value = example;
    return;
  }
  if (a === "pick") {
    picked = picked.includes(v)
      ? picked.filter((x) => x !== v)
      : [...picked, v];
    return render();
  }
  if (a === "suggest") {
    raw =
      step === "tap"
        ? [d.place, picked.join(", "), d.duration].filter(Boolean).join(" — ")
        : document.querySelector("#raw").value.trim();
    if (!raw) return notice("Conte uma atividade para continuar.");
    proposal = suggest(raw);
    return go("suggest");
  }
  if (["accept", "original"].includes(a)) {
    if (step === "edit")
      proposal = document.querySelector("#proposal").value.trim();
    if (!proposal) return notice("Escreva sua experiência.");
    const text = a === "original" ? raw : proposal;
    if (!(d.experience || "").includes(text))
      d.experience = [d.experience, text].filter(Boolean).join("\n");
    celebrate(svg(Check));
    raw = "";
    return go("profile");
  }
  if (a === "role") {
    d.role = v;
    d.area = areas[[3, 1, 1, 5, 3, 5, 6, 0, 4, 2][profs.indexOf(v)]];
    return render();
  }
  if (a === "area") {
    d.area = v;
    return render();
  }
  if (a === "network") {
    const el = root.querySelector('[data-field="networks"]');
    el.value +=
      (el.value ? "\n" : "") +
      {
        Instagram: "https://instagram.com/",
        TikTok: "https://www.tiktok.com/@",
        WhatsApp: "https://wa.me/55",
        Site: "https://",
      }[v];
    d.networks = el.value;
    el.focus();
    return;
  }
  if (
    a === "details" &&
    (!d.name?.trim() || d.name.length > 160 || (d.role || "").length > 160)
  )
    return notice("Informe o nome e use até 160 caracteres por campo.");
  if (a === "models") {
    pdfView = false;
    fileBytes = null;
    cache = new Map();
    if (
      [d.linkedin, ...(d.networks || "").split("\n")].some(
        (x) => x?.trim() && !url(x.trim()),
      )
    )
      return notice("Confira os endereços dos sites.");
    filter = "";
    subfilter = "";
    model = ordered()[0].id;
    theme =
      {
        Tecnologia: 6,
        Beleza: 0,
        "Criativo e Design": 7,
        Serviços: 4,
        Estudante: 8,
        Saúde: 1,
        "Comércio e Vendas": 3,
      }[d.area] ?? 2;
  }
  if (a === "pdfView" || a === "webView") {
    pdfView = a === "pdfView";
    fileBytes = null;
    return render();
  }
  if (a === "theme" && portfolio && step === "models") {
    const target = Number(v);
    if (!themes[target] || target === theme) return;
    const rail = root.querySelector(".rail");
    const previous = rail.querySelector(".active");
    const active = rail.querySelector('[data-action="theme:' + target + '"]');
    previous.classList.remove("active");
    previous.removeAttribute("aria-current");
    active.classList.add("active");
    active.setAttribute("aria-current", "true");
    root.querySelector("#chooseSite").value = v;
    const el = root.querySelector("#preview");
    el.classList.toggle("reverse", target < theme);
    theme = target;
    fileBytes = null;
    if (pdfView) el.textContent = "Preparando a prévia…";
    el.scrollTop = 0;
    preview(++revision);
    const r = rail.getBoundingClientRect(),
      item = active.getBoundingClientRect();
    if (item.left < r.left || item.right > r.right) {
      rail.scrollBy({
        left: item.left - r.left + (item.width - r.width) / 2,
        behavior:
          matchMedia("(prefers-reduced-motion: reduce)").matches ||
          Math.abs(item.left - r.left) > r.width * 1.5
            ? "instant"
            : "smooth",
      });
    }
    return;
  }
  if (a === "model") {
    fileBytes = null;
    const y = 0;
    model = +v;
    render();
    window.scrollTo(
      0,
      Math.min(y, document.querySelector("#preview").offsetTop - 32),
    );
    return;
  }
  if (a === "zoom") {
    if ((!portfolio || pdfView) && !root.querySelector("canvas"))
      return notice("Aguarde a prévia.");
    let el = document.querySelector("#preview");
    const dialog = document.createElement("dialog");
    dialog.style =
      "width:98vw;max-width:1024px;border:0;padding:10px;background:#fff8ec";
    dialog.innerHTML =
      '<button>Fechar</button><div style="overflow:auto"></div>';
    document.body.append(dialog);
    const holder = dialog.lastChild;
    if (portfolio && !pdfView) {
      let f = el.querySelector("iframe").cloneNode();
      f.style.height = "78vh";
      holder.append(f);
    } else
      el.querySelectorAll("canvas").forEach((c) => {
        const img = new Image();
        img.src = c.toDataURL();
        img.style = "width:850px;display:block;margin:10px auto";
        holder.append(img);
      });
    dialog.firstChild.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
    return;
  }
  if (a === "export" && (!portfolio || pdfView) && !fileBytes)
    return notice("Aguarde a prévia do PDF.");
  if (["pdf", "html", "share"].includes(a))
    return save(a === "share" ? "pdf" : a, a === "share");
  if (a === "existing") {
    const address = url(document.querySelector("#address").value.trim());
    if (!address.startsWith("https://") || address.length > 1400)
      return notice("Confira o endereço. Use um link com https.");
    link = address;
    deleteToken = "";
    published = site(d, theme);
    return render();
  }
  if (a === "resetLink") {
    link = "";
    return render();
  }
  if (a === "publish" && link && published !== site(d, theme)) {
    if (deleteToken)
      notice("O link anterior continua ativo. Guarde o endereço de remoção.");
    link = "";
  }
  if (a === "confirm") {
    if (!PUBLISH_URL || link || step !== "publish") return;
    const snapshot = site(d, theme);
    const ok = await ask(
      "Publicar este site?",
      '<p>Confira o que ficará público por 30 dias, incluindo fotos, contatos e experiências. Qualquer pessoa com o link poderá compartilhar o site.</p><iframe sandbox="" title="Site a publicar" srcdoc="' +
        esc(snapshot) +
        '"></iframe>',
      "Confirmar publicação",
    );
    if (!ok || step !== "publish" || snapshot !== site(d, theme)) return;
    const confirm = root.querySelector("[data-action=confirm]");
    if (!confirm || confirm.disabled) return;
    confirm.disabled = true;
    try {
      const res = await fetch(PUBLISH_URL + "/sites", {
        method: "POST",
        body: snapshot,
      });
      if (!res.ok) throw Error("publicação");
      const info = await res.json();
      published = snapshot;
      link = PUBLISH_URL + "/s/" + info.id;
      deleteToken = info.token;
      celebrate(art(5, 96), true);
    } finally {
      confirm.disabled = false;
    }
    render();
    return;
  }
  if (a === "unpublish") {
    if (
      !(await ask(
        "Retirar o site do ar?",
        "<p>O endereço deixará de funcionar.</p>",
        "Retirar do ar",
      ))
    )
      return;
    const res = await fetch(link, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + deleteToken },
    });
    if (!res.ok) throw Error("remoção");
    link = "";
    return home();
  }
  if (a === "copy") {
    if (native) send("copy", link);
    else await navigator.clipboard.writeText(link);
    return notice("Link copiado.");
  }
  if (a === "wa") {
    const u = "https://wa.me/?text=" + encodeURIComponent(link);
    if (native) send("link", u);
    else window.open(u, "_blank", "noopener");
    return;
  }
  go(a);
}
root.onclick = (e) => {
  const a = e.target.closest("button")?.dataset.action;
  if (a)
    act(a).catch((err) => {
      if (err.name !== "AbortError") {
        console.error(err);
        notice("Não foi possível concluir. Tente novamente.");
      }
    });
};
if (TEST_MODE)
  window.dobli = {
    generate,
    models,
    site,
    read,
    openPDF,
    raster,
    set: (data) => {
      d = data;
    },
    render,
    act,
  };
render();
