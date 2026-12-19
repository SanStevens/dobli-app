import { loadCatalog, updateCatalog } from "./distribution";
import { startSync, syncPanel } from "./sync";
import { monitor, report } from "./diagnostics";
import { canSpeak, stopSpeech, readScreen } from "./access";
import { studio } from "./studio";
import { cleanFormat, printBytes, formattedSite, inspectPDF } from "./format";
import { SlidersHorizontal, Sparkles, FileCheck2 } from "lucide";
import { paperCheck } from "./paper-check";
import { createEditor, editorSteps } from "./editor";
import {
  center,
  pages,
  resetCenter,
  editPerson,
  archiveFile,
  reviewProfile,
} from "./center";
import { extract, suggest, review } from "./text.mjs";
import * as identity from "./account";
import { finishPopup } from "./oauth";
import * as lib from "./library";
import * as cloud from "./cloud";
import {
  catalog,
  design,
  models,
  cards,
  themes,
  browse,
  website,
  still,
} from "./catalog";
import { Undo2, Redo2, Cloud, Heart, FolderOpen } from "lucide";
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
import { openPDF, raster, read, jpeg, compress } from "./read";
import { site, esc, url } from "./site";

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
let revision = 0,
  miniatureObserver,
  cache = new Map(),
  thumbQueue = Promise.resolve(),
  timer;
const {
  editor,
  selected,
  checkpoint,
  activate,
  visibleData,
  travel,
  canTravel,
} = createEditor(
  () => ordered(),
  () => cache.clear(),
);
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
  })[editor.data.area] || "Profissional";
const categories = [...new Set(models.map((m) => m.category))];
function score(m) {
  const preferred =
    editor.data.role === "Auxiliar administrativo" &&
    editor.data.area === "Serviços"
      ? "Simples e Seguro"
      : category();
  return (
    Number(m.category === preferred) * 100 +
    Number(Boolean(m.detail)) * 10 +
    Number(Boolean(editor.data.photo) && m.photo === "circle") * 2 +
    Number(!editor.data.photo && m.photo === "none")
  );
}
function available() {
  return cards.filter((m) => !editor.filter || m.category === editor.filter);
}
const ordered = () =>
  available()
    .filter((m) => !editor.subfilter || m.subcategory === editor.subfilter)
    .sort((a, b) => {
      const rank = (x) =>
        Number(lib.shelf.getState().favorites.includes("cv-" + x.id)) * 100 +
        score(x);
      return rank(b) - rank(a);
    });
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
  (multi
    ? ">" + esc(editor.data[k]) + "</textarea>"
    : 'value="' + esc(editor.data[k]) + '">') +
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
  document.querySelector("#toast")?.remove();
  editor.history.push(editor.step);
  editor.step = s;
  render();
}
function home() {
  document.querySelector("#toast")?.remove();
  editor.history = [];
  editor.step = "home";
  render();
}
window.goBack = () => {
  if (switching) return;
  document.querySelector("#toast")?.remove();
  const modal = [...document.querySelectorAll("dialog[open]")].at(-1);
  if (modal) {
    if (modal.dispatchEvent(new Event("cancel", { cancelable: true })))
      modal.close();
    return;
  }
  if (editor.step === "cloud" && !account && identity.back()) return render();
  if (editor.step === "hub") {
    resetCenter();
    return home();
  }
  if (editor.step === "desk") return home();
  if (editor.step === "home" && native) {
    if (lib.shelf.getState().status === "saving")
      return notice("Terminando de salvar. Tente sair em instantes.");
    return send("exit");
  }
  editor.step = editor.history.pop() || "home";
  render();
};
const top = (n) =>
  "<header>" +
  btn("back", svg(ArrowLeft) + '<span style="font-size:14px">Voltar</span>') +
  '<div class="progress"><div style="width:' +
  n * 25 +
  '%"></div></div><b>' +
  (editor.portfolio ? "Portfólio" : "Currículo") +
  "</b></header>";
const title = (t) => "<h1>" + t + "</h1>";
const speech = (t) =>
  '<div class="row">' +
  art(editor.portfolio ? 2 : 1, 86) +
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
let archiveId,
  account = "",
  remote = [],
  remoteError = false;
const statusText = {
  ready: "Salvamento local ativo",
  saving: "Salvando…",
  saved: "Salvo neste aparelho",
  error:
    "Não foi possível salvar. Mantenha o app aberto e exporte seu trabalho.",
  conflict:
    "Outra aba alterou o documento. Exporte esta versão antes de fechar.",
};
const localStatus = () => {
  const el = document.querySelector("#saveStatus");
  const { status } = lib.shelf.getState();
  const bar = root.querySelector("header .progress");
  if (bar)
    bar.dataset.saved =
      {
        saved: "Salvo",
        saving: "Salvando…",
        error: "Falhou",
        conflict: "Conflito",
      }[status] || "";
  if (el) {
    const enabled =
      editorSteps.includes(editor.step) &&
      lib.state().sync[editor.current]?.enabled;
    el.textContent =
      (statusText[status] || "") + (enabled ? " · Envio automático ativo" : "");
    el.classList.toggle("warning", ["error", "conflict"].includes(status));
  }
};
lib.shelf.subscribe(localStatus);
let pendingTransfer = null,
  switching = false;
function toolsPanel() {
  return center({ btn, opt, svg, title, go, render, account, notice, docName });
}
function replaceCenter(page) {
  editor.history = page === "hub" ? ["home"] : ["home", "hub"];
  editor.step = page;
  render();
}
async function changeSpace(owner, email) {
  if (!owner && email) throw Error("Conta sem identificador");
  switching = true;
  revision++;
  root.innerHTML = '<p role="status">Abrindo seus documentos…</p>';
  document.querySelectorAll("dialog").forEach((x) => x.close());
  try {
    remote = [];
    source = null;
    account = email;
    resetCenter();
    activate();
    editor.portfolio = false;
    await lib.init(owner);
    if (lib.state().status === "error") {
      await cloud.logout().catch(() => {});
      identity.reset();
      account = "";
      await lib.init("");
      pendingTransfer = null;
      notice(
        "Não foi possível abrir este espaço. Confira o armazenamento antes de tentar de novo.",
      );
    }
    editor.history = ["home", "hub"];
    editor.step = "cloud";
    if (email && pendingTransfer) {
      const { record, media } = pendingTransfer;
      pendingTransfer = null;
      if (
        await ask(
          "Trazer o documento?",
          "<p>Copiar " +
            caption(record) +
            " do visitante para o espaço de " +
            esc(email) +
            " neste aparelho? A cópia na nuvem será uma escolha separada.</p>",
          "Copiar para minha conta",
        )
      ) {
        const copy = { ...record, id: lib.uid(), versions: [] };
        if (await lib.keep(copy, media)) {
          editor.portfolio = copy.portfolio;
          editor.history = ["home", "desk", "library"];
        }
      }
    }
    pendingTransfer = null;
  } finally {
    switching = false;
    render();
  }
}
async function saveOriginal(file) {
  if (native) {
    const reader = new FileReader();
    reader.onload = () =>
      send("original", {
        extension: file.name.split(".").pop().toLowerCase(),
        content: reader.result.split(",")[1],
      });
    reader.readAsDataURL(file);
  } else {
    const a = document.createElement("a");
    a.download = file.name;
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
}
const centerActions = new Set([
  ...pages,
  ..."allMatches applyUpdates skipUpdates fromDoc saveProfile profilePhoto profileWork archiveDoc archiveCert dropWork dropPhoto deleteLocal readSaved getFile quiet clearRecent wipe collectionTab".split(
    " ",
  ),
]);
const visibleKeys = {
  photo: "Foto",
  email: "E-mail",
  contact: "Telefone",
  city: "Cidade",
  linkedin: "LinkedIn",
  networks: "Redes e sites",
  bio: "Resumo",
  experience: "Experiência",
  education: "Formação e cursos",
  skills: "Habilidades",
  languages: "Idiomas",
  projects: "Projetos",
  gallery: "Fotos dos trabalhos",
};
function previewPage(html) {
  return lib.state().quiet ? still(html) : html;
}
function currentSite() {
  return formattedSite(
    visibleData(),
    editor.pinned?.key === selected().key ? editor.pinned : selected(),
    editor.custom,
  );
}
function around(items, active) {
  if (items.length <= 48) return items;
  const start = Math.max(
    0,
    Math.min(items.length - 33, items.findIndex((x) => x.id === active) - 16),
  );
  return items.slice(start, start + 33);
}
const docName = (x) =>
  x.label ||
  x.fields.name?.trim() ||
  x.fields.role ||
  x.raw?.trim().slice(0, 38) ||
  (x.portfolio ? "Meu portfólio" : "Meu currículo");
const date = (t) =>
  new Date(t).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const caption = (x) => esc(docName(x));
const subtitle = (x) =>
  esc(
    (x.chosen ? x.pinned.name : x.fields.role || "Em edição") +
      " · " +
      date(x.updated),
  );
const groups = [
  ["Nome e profissão", ["name", "role", "area"]],
  ["Contato e cidade", ["email", "contact", "city"]],
  ["Resumo e experiência", ["bio", "experience"]],
  [
    "Formação e habilidades",
    ["education", "courses", "certificates", "skills", "languages"],
  ],
  ["Projetos e redes", ["projects", "networks", "linkedin"]],
  ["Foto de perfil", ["photo"]],
  ["Fotos dos trabalhos", ["gallery"]],
];
let source;
function desk() {
  const items = lib.sorted(editor.portfolio),
    latest = items[0];
  if (editor.step === "desk")
    return (
      title(editor.portfolio ? "Seus portfólios" : "Seus currículos") +
      (latest
        ? '<section class="draft"><small>Último rascunho</small><h2>' +
          caption(latest) +
          "</h2><p>" +
          subtitle(latest) +
          "</p>" +
          btn(
            "open:" + latest.id,
            svg(ArrowRight) + "Continuar de onde parei",
            "primary",
          ) +
          "</section>"
        : "") +
      opt("new", PenLine, "Criar do zero", "Começar com uma folha em branco.") +
      (lib.state().profile
        ? '<section class="draft"><h2>Vamos aproveitar seus dados?</h2><p>' +
          esc(lib.state().profile.fields.name) +
          " · Perfil Dobli</p>" +
          btn("useProfile", "Usar meus dados", "primary") +
          btn("source:profile", "Escolher informações") +
          "</section>"
        : "") +
      (lib.all().length
        ? opt(
            "reuse",
            UserRound,
            "Usar outro documento",
            "Escolher dados de outro documento.",
          )
        : "") +
      (items.length
        ? opt(
            "library",
            FileText,
            "Abrir meus documentos",
            items.length === 1
              ? "1 documento neste aparelho"
              : items.length + " documentos neste aparelho",
          )
        : "") +
      opt(
        "cloud",
        Cloud,
        "Ver cópias na nuvem",
        "Entrar para recuperar uma cópia salva.",
      )
    );
  if (editor.step === "archive") {
    const x = lib.find(archiveId);
    return (
      title("Versões anteriores") +
      "<p>Restaure uma das três últimas versões em outro documento. Versões antigas sem fotos guardadas usam as imagens atuais.</p>" +
      x.versions
        .map((entry, i) =>
          opt(
            "version:" + i,
            Copy,
            "Restaurar " + date(entry.updated),
            esc(
              (entry.fields.name || entry.raw || "Rascunho").slice(0, 50) +
                " · " +
                entry.pinned.name +
                (entry.mediaId ? " · Fotos da época" : " · Fotos atuais"),
            ),
          ),
        )
        .join("")
    );
  }
  if (editor.step === "library")
    return (
      title("Meus documentos") +
      "<p>Estes rascunhos ficam neste aparelho.</p>" +
      items
        .map(
          (x) =>
            '<section class="draft"><h2>' +
            caption(x) +
            "</h2><p>" +
            subtitle(x) +
            "</p>" +
            btn("open:" + x.id, "Continuar", "primary") +
            (x.versions?.length
              ? btn("archive:" + x.id, "Ver versões anteriores")
              : "") +
            '<div class="tools">' +
            btn("rename:" + x.id, svg(PenLine) + "Renomear") +
            btn("clone:" + x.id, svg(Copy) + "Duplicar") +
            btn("backup:" + x.id, svg(Cloud) + "Fazer cópia") +
            btn("forget:" + x.id, svg(Trash2) + "Excluir") +
            "</div></section>",
        )
        .join("") +
      btn("new", "Criar novo")
    );
  if (editor.step === "reuse")
    return (
      title("De onde vêm seus dados?") +
      "<p>Escolha um documento. Você decide o que aproveitar.</p>" +
      lib
        .all()
        .map((x) =>
          opt(
            "source:" + x.id,
            x.portfolio ? Store : FileText,
            caption(x),
            subtitle(x),
          ),
        )
        .join("")
    );
  if (editor.step === "parts")
    return (
      title("O que quer aproveitar?") +
      "<p>Marque os dados de " +
      caption(source.record) +
      ". O original será mantido.</p>" +
      groups
        .map(([title, keys], i) => {
          const values = keys
            .map((k) => source.data[k])
            .filter((x) => x?.length);
          if (!values.length) return "";
          const detail =
            i >= 5
              ? i === 5
                ? "Uma imagem"
                : values[0].length + " imagens"
              : values.join(" · ");
          return (
            '<label class="part"><input type="checkbox" value="' +
            i +
            '"><span>' +
            title +
            "<small>" +
            esc(detail) +
            "</small></span></label>"
          );
        })
        .join("") +
      next("applyParts", "Usar dados selecionados")
    );
  if (editor.step === "cloud") {
    if (!account) return identity.panel();
    return (
      title("Cópias na nuvem") +
      "<p>" +
      esc(account) +
      "</p>" +
      identity.links() +
      btn("sync", svg(Cloud) + "Sincronizar aparelhos") +
      btn(
        "rememberLogin",
        cloud.remembering()
          ? "Pedir login ao reabrir"
          : "Manter minha conta conectada",
      ) +
      (lib.state().profile
        ? btn("profileBackup", svg(Cloud) + "Fazer cópia do meu perfil")
        : "") +
      btn("refresh", "Atualizar lista") +
      (remoteError
        ? "<p>Não consegui buscar suas cópias. Confira a conexão.</p>"
        : remote.length
          ? remote
              .map(
                (x) =>
                  '<section class="draft"><h2>' +
                  esc(x.title) +
                  "</h2><p>" +
                  date(x.created_at) +
                  "</p>" +
                  btn(
                    "recover:" + esc(x.id),
                    "Restaurar como novo",
                    "primary",
                  ) +
                  btn("erase:" + esc(x.id), "Excluir da nuvem") +
                  "</section>",
              )
              .join("")
          : "<p>Você ainda não tem cópias. Abra um documento e toque em Fazer cópia.</p>") +
      btn("logout", "Sair da conta") +
      btn("removeAccount", "Excluir minha conta")
    );
  }
}
async function refresh() {
  remoteError = false;
  try {
    const token = lib.generation(),
      rows = await cloud.backups();
    if (token === lib.generation()) remote = rows;
  } catch {
    remoteError = true;
    remote = [];
  }
}
function decodeRemote(payload) {
  const { fields, images } = payload;
  if (
    payload.schema !== 1 ||
    !Array.isArray(images?.gallery) ||
    images.gallery.length > 12 ||
    (payload.kind !== "profile" && typeof payload.portfolio !== "boolean")
  )
    throw Error("schema");
  for (const img of [images.photo, ...images.gallery])
    if (
      img !== undefined &&
      (typeof img !== "string" ||
        !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img))
    )
      throw Error("media");
  const clean = {};
  for (const key of groups
    .slice(0, 5)
    .flatMap((g) => g[1])
    .concat(["place", "duration"]))
    if (typeof fields[key] === "string") clean[key] = fields[key];
  const media = { photo: images.photo, gallery: images.gallery };
  if (payload.kind === "profile")
    return { snapshot: { kind: "profile", fields: clean }, images: media };
  const portfolio = payload.portfolio;
  const latest = catalog.find(
    (x) => x.key === payload.key && x.portfolio === portfolio,
  );
  const style =
    latest && design(portfolio, latest.id, payload.designVersion || 1);
  if (payload.key && !style) throw Error("Versão indisponível");
  const raw = typeof payload.raw === "string" ? payload.raw : "";
  return {
    images: media,
    snapshot: {
      fields: clean,
      portfolio,
      custom: cleanFormat(payload.custom),
      pinned: style || design(portfolio, 0),
      raw,
      chosen: !!style,
      hidden: Array.isArray(payload.hidden)
        ? payload.hidden.filter((k) => Object.hasOwn(visibleKeys, k))
        : [],
      step: raw ? "write" : "profile",
      model: portfolio ? 0 : style?.id || 0,
      theme: portfolio ? style?.id || 0 : 0,
    },
  };
}
function restore(payload) {
  const { snapshot, images } = decodeRemote(payload);
  if (snapshot.kind === "profile") {
    reviewProfile({ ...snapshot.fields, ...images });
    go("personal");
    return notice("Confira os dados. O perfil atual só muda ao confirmar.");
  }
  editor.portfolio = snapshot.portfolio;
  activate(snapshot, images);
  editor.lastImages = [];
  render();
}
let busy = false;
async function manage(a, v) {
  if (busy) return;
  busy = true;
  const rev = revision;
  try {
    if (a === "archive") {
      archiveId = v;
      return go("archive");
    }
    if (a === "version") {
      const record = lib.find(archiveId),
        entry = record.versions[+v];
      const bundle = await lib.bundle(archiveId);
      const media = entry.mediaId ? bundle.archives?.[entry.mediaId] : bundle;
      if (!media) throw Error("media");
      if (rev !== revision) return;
      activate(
        {
          ...entry,
          label: "Versão de " + date(entry.updated),
          step:
            entry.proposal && entry.step === "edit"
              ? "edit"
              : entry.raw
                ? "write"
                : "profile",
        },
        media,
      );
      editor.lastImages = [];
      return render();
    }
    if (a === "new") {
      activate();
      return render();
    }
    if (["library", "reuse"].includes(a)) return go(a);
    if (a === "favorite") {
      await lib.favorite(selected().key);
      return render();
    }
    if (a === "source" || a === "open" || a === "clone") {
      const record = lib.find(v),
        media = await (a === "open" ? lib.bundle(v) : lib.pictures(v));
      if (revision !== rev) return;
      if (a === "source") {
        source = { record, data: { ...record.fields, ...media } };
        return go("parts");
      }
      if (a === "clone") {
        const id = lib.uid();
        if (
          await lib.keep(
            {
              ...record,
              id,
              versions: [],
              label: ("Cópia de " + docName(record)).slice(0, 100),
            },
            media,
          )
        )
          render();
        return;
      }
      if (
        record.chosen &&
        record.pinned &&
        !design(record.portfolio, record.pinned.id, record.pinned.version)
      )
        return notice(
          "Atualize os modelos em Privacidade e preferências para abrir esta versão.",
        );
      editor.portfolio = record.portfolio;
      activate(record, media);
      render();
      return;
    }
    if (a === "applyParts") {
      const checks = [...root.querySelectorAll(".part input:checked")];
      if (!checks.length) return notice("Escolha pelo menos um item.");
      const data = { gallery: [] };
      for (const c of checks)
        for (const k of groups[+c.value][1])
          if (source.data[k]) data[k] = source.data[k];
      activate();
      editor.data = data;
      source = null;
      editor.step = "profile";
      editor.history.push("choose");
      return render();
    }
    if (a === "rename") {
      const record = lib.find(v);
      const answer = await ask(
        "Nome do documento",
        '<textarea name="name" maxlength="100">' +
          caption(record) +
          "</textarea>",
        "Salvar nome",
      );
      if (answer?.name.trim()) {
        await lib.keep({ ...record, label: answer.name.trim() });
        render();
      }
      return;
    }
    if (a === "forget") {
      if (
        await ask(
          "Excluir deste aparelho?",
          "<p>" +
            caption(lib.find(v)) +
            " e suas imagens serão removidos. Cópias na nuvem e sites publicados continuam disponíveis.</p>",
          "Excluir documento",
        )
      ) {
        if (await lib.forget(v)) {
          if (editor.current === v) activate();
          source = null;
          editor.step = "desk";
          editor.history = ["home"];
          render();
        }
      }
      return;
    }
    if (a === "cloud" || (a === "backup" && !account)) {
      pendingTransfer =
        a === "backup"
          ? { record: lib.find(v), media: await lib.pictures(v) }
          : null;
      if (rev !== revision) return;
      if (account) await refresh();
      else identity.reset();
      if (revision === rev) go("cloud");
      return;
    }
    if (a === "rememberLogin") {
      const enable = !cloud.remembering();
      if (
        enable &&
        !(await ask(
          "Manter a conta conectada?",
          "<p>Quem usar este aparelho poderá abrir seus dados. Use só em um aparelho pessoal. Ao reabrir, precisamos de internet para confirmar o acesso. Sair da conta cancela esta opção.</p>",
          "Manter conectada",
        ))
      )
        return;
      await cloud.persist(enable);
      return render();
    }
    if (a === "removeAccount") {
      if (
        !(await ask(
          "Excluir sua conta?",
          "<p>" +
            esc(account) +
            "</p><p>Você perderá a conta, todas as cópias na nuvem e os dados desta conta neste aparelho. Outros aparelhos, downloads e sites independentes precisam ser limpos separadamente.</p><p>Entre novamente se o último login foi há mais de 5 minutos.</p>",
          "Continuar",
        ))
      )
        return;
      const response = await ask(
        "Confirmar exclusão",
        '<label>Digite EXCLUIR para confirmar. Esta ação é definitiva.<textarea name="confirm" rows="1" autocomplete="off"></textarea></label>',
        "Excluir definitivamente",
      );
      if (!response) return;
      if (response.confirm.trim() !== "EXCLUIR")
        return notice("A conta foi mantida.");
      try {
        await cloud.removeAccount();
      } catch (e) {
        return notice(
          e.message === "recent_login"
            ? "Saia e entre de novo para confirmar sua identidade."
            : "Exclusão não confirmada pelo servidor. Verifique sua conta.",
        );
      }
      let cleared = true;
      try {
        await lib.clear();
      } catch {
        cleared = false;
      }
      identity.reset();
      await cloud.logout().catch(() => {});
      await changeSpace("", "");
      return notice(
        cleared
          ? "Conta excluída."
          : "Conta excluída. Não consegui limpar os dados deste aparelho.",
      );
    }
    if (a === "profileBackup") {
      const profile = lib.state().profile;
      if (
        !profile ||
        !(await ask(
          "Guardar meu perfil na nuvem?",
          "<p>Enviar todos os campos do perfil de " +
            esc(profile.fields.name) +
            ", a foto e a galeria para " +
            esc(account) +
            "? Os documentos, originais e textos da biblioteca ficam no aparelho.</p>",
          "Enviar cópia do perfil",
        ))
      )
        return;
      const payload = {
        schema: 1,
        kind: "profile",
        fields: profile.fields,
        images: await lib.pictures("profile"),
      };
      if (rev !== revision) return;
      if (new Blob([JSON.stringify(payload)]).size > 8000000)
        return notice("O perfil excede 8 MB. Reduza a galeria para continuar.");
      await cloud.upload(
        ("Perfil Dobli · " + profile.fields.name).slice(0, 160),
        payload,
      );
      await refresh();
      render();
      return notice("Perfil salvo na nuvem.");
    }
    if (a === "logout") {
      identity.reset();
      const logout = cloud.logout().catch(() => false);
      await changeSpace("", "");
      await logout;
      return;
    } else if (a === "refresh") await refresh();
    else if (a === "backup") {
      const x = lib.find(v);
      if (
        !(await ask(
          "Fazer uma cópia privada?",
          "<p>Enviar para " +
            esc(account) +
            " o perfil preenchido, texto livre, modelo e imagens de " +
            caption(x) +
            "? O arquivo original, a sugestão pendente e o texto importado ainda não aprovado ficam de fora. Cada envio cria uma nova cópia.</p>",
          "Enviar para a nuvem",
        ))
      )
        return;
      const payload = {
        schema: 1,
        fields: x.fields,
        custom: x.custom,
        images: await lib.pictures(v),
        raw: x.raw,
        portfolio: x.portfolio,
        hidden: x.hidden || [],
        designVersion: x.pinned?.version || 1,
        key: x.chosen ? x.pinned.key : null,
      };
      if (new Blob([JSON.stringify(payload)]).size > 8000000)
        return notice(
          "Cópia maior que 8 MB. Duplique e reduza as fotos para enviar.",
        );
      await cloud.upload(docName(x).slice(0, 160), payload);
      return notice("Cópia salva na sua conta.");
    } else if (a === "recover") {
      const data = await cloud.download(v);
      if (revision === rev) restore(data);
      return;
    } else if (a === "erase") {
      if (
        !(await ask(
          "Excluir da nuvem?",
          "<p>Os rascunhos neste aparelho serão mantidos.</p>",
          "Excluir cópia",
        ))
      )
        return;
      await cloud.erase(v);
      await refresh();
    }
    if (revision === rev) render();
  } catch (err) {
    notice(
      ["login", "signup"].includes(a)
        ? "Confira sua conexão, e-mail e senha. Confirme a conta antes de entrar."
        : "Não consegui concluir. Confira a conexão e o armazenamento.",
    );
  } finally {
    busy = false;
  }
}

const printModel = () =>
  editor.pinned?.key === selected().key
    ? editor.pinned.print
    : selected().print;
function printable() {
  const chosen = printModel();
  return { ...chosen, photo: visibleData().photo ? "circle" : chosen.photo };
}
function miniatures(rail, rev) {
  miniatureObserver?.disconnect();
  if (editor.portfolio) {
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
          const thumbnail = formattedSite(
            { ...visibleData(), gallery: visibleData().gallery.slice(0, 2) },
            editor.pinned?.key === "site-" + id
              ? editor.pinned
              : design(true, id),
            editor.custom,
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
              let doc = await openPDF(
                await printBytes(
                  visibleData(),
                  editor.pinned?.key === "cv-" + id
                    ? editor.pinned.print
                    : models[id],
                  false,
                  editor.custom,
                ),
              );
              try {
                const c = await raster(doc, 1, 0.22);
                if (rev === revision)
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
function syncHeart() {
  const heart = root.querySelector(".heart");
  const active = lib.shelf.getState().favorites.includes(selected().key);
  heart.setAttribute(
    "aria-label",
    active ? "Remover dos favoritos" : "Adicionar aos favoritos",
  );
  heart.setAttribute("aria-pressed", active);
  const compare = root.querySelector("[data-action=compare]");
  compare.hidden = !editor.previousDesign;
  if (editor.previousDesign)
    compare.textContent = "Comparar com " + editor.previousDesign.name;
}
const rememberText = paperCheck({
  id: "rememberText",
  title: "Guardar o texto escolhido",
  detail: "na minha biblioteca",
});
function render() {
  stopSpeech();
  for (const key of ["large", "contrast"])
    document.documentElement.classList.toggle(key, lib.state()[key]);
  document.documentElement.classList.toggle("quiet", lib.state().quiet);
  miniatureObserver?.disconnect();
  const rev = ++revision;
  window.scrollTo(0, 0);
  root.className =
    (editor.portfolio ? "p " : "") + (editor.step === "models" ? "models" : "");
  let s = top(1);
  if (pages.includes(editor.step)) {
    root.className = "settings";
    s =
      "<header>" +
      btn("back", svg(ArrowLeft) + "Voltar") +
      logo +
      "</header>" +
      toolsPanel().view(editor.step);
  } else if (editor.step === "start" || editor.step.startsWith("intro")) {
    root.className = "center";
    if (editor.step === "start") {
      s =
        '<div style="margin:auto">' +
        art(0, 160) +
        '<div style="display:grid;justify-items:center;margin:18px">' +
        logo +
        "</div><p>Dobra, monta e mostra.</p></div>";
      setTimeout(
        () => {
          if (revision === rev) {
            editor.step =
              lib.all().length ||
              lib.state().profile ||
              lib.state().files.length ||
              lib.state().texts.length ||
              lib.state().favorites.length
                ? "home"
                : "intro0";
            render();
          }
        },
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 760,
      );
    } else {
      const j = +editor.step.at(-1);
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
  } else if (editor.step === "home") {
    root.className = "";
    s =
      "<header>" +
      logo +
      '<button type="button" data-action="hub" class="accountIcon" aria-label="Meu perfil e preferências">' +
      svg(UserRound) +
      "</button>" +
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
  } else if (
    ["archive", "desk", "library", "reuse", "parts", "cloud"].includes(
      editor.step,
    )
  ) {
    s += desk();
  } else if (editor.step === "choose") {
    const li = opt(
      "linkedin",
      Link,
      "Colar meu LinkedIn",
      "Inclua seu perfil ou envie o PDF dele.",
    );
    s +=
      title("Como você quer começar?") +
      speech(
        editor.portfolio
          ? "Me manda o que você já tem, eu monto o resto."
          : "Não precisa escrever bonito. Escreve do seu jeito que eu arrumo com você.",
      ) +
      (editor.portfolio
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
    s +=
      "<small>O Dobli salva rascunhos neste aparelho. Quem usa este aparelho pode vê-los.</small>" +
      btn("cloud", svg(Cloud) + "Recuperar da nuvem");
    if (editor.data.name) s += btn("profile", "Usar meus dados preenchidos");
  } else if (editor.step === "linkedin") {
    s +=
      title("Seu perfil do LinkedIn") +
      field("linkedin", "Endereço do perfil", "linkedin.com/in/seu-nome") +
      "<p>O endereço aparece no seu documento. Para trazer as experiências, envie também o PDF do perfil.</p>" +
      btn("import", "Ler o PDF do perfil") +
      next("profile");
  } else if (editor.step === "import") {
    s +=
      title("Vamos atualizar seu currículo?") +
      speech("Leio o arquivo aqui no aparelho. Depois, você confere o texto.") +
      paperCheck({
        id: "keepOriginal",
        title: "Guardar também o original",
        detail: "na biblioteca deste aparelho",
      }) +
      (editor.importJob
        ? '<section class="draft"><h2>Leitura interrompida</h2><p>' +
          esc(editor.importJob.name) +
          " · " +
          editor.importJob.pages.length +
          " de " +
          editor.importJob.total +
          " páginas lidas. Escolha o mesmo PDF para continuar.</p>" +
          btn("discardJob", "Descartar leitura parcial") +
          "</section>"
        : "") +
      opt(
        "read",
        FileText,
        editor.importJob
          ? "Retomar com o mesmo PDF"
          : "Escolher arquivo ou foto",
        "PDF, TXT, JPG ou PNG, até 16 MB.",
      ) +
      (lib.state().files.length
        ? btn("pickfile", "Usar arquivo guardado")
        : "") +
      '<div role="status" id="progress"></div>' +
      (editor.imported
        ? inputText("original", editor.imported, "Texto do currículo") +
          "<p>Corrija os dados antigos. Revise os trechos antes de usar.</p>" +
          next("extract", "Organizar meus dados")
        : "") +
      btn("write", "Prefiro escrever");
  } else if (editor.step === "write") {
    s +=
      title("Escreva do seu jeito") +
      speech("Onde você trabalhou? O que fazia lá?") +
      inputText("raw", editor.raw, example) +
      (lib.state().texts.length
        ? btn("picktext", "Escolher texto aprovado")
        : "") +
      btn("example", "Testar com o exemplo") +
      next("suggest", "Ver sugestão");
  } else if (editor.step === "tap") {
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
        editor.picked,
      ) +
      field("place", "Onde trabalhou?", "Ex.: Loja do Centro") +
      field("duration", "Por quanto tempo?", "Ex.: 2 anos") +
      next("suggest", "Ver sugestão");
  } else if (editor.step === "suggest") {
    s +=
      title("Olha como ficou") +
      '<div class="panel"><small>Você escreveu</small>' +
      esc(editor.raw) +
      '</div><div class="panel suggest"><b>Sugestão do Dobli</b>' +
      esc(editor.proposal) +
      "</div><p>Confira se tudo corresponde ao que você fez.</p>" +
      rememberText +
      '<div class="row buttons">' +
      next("accept", svg(Check) + "Aceitar") +
      btn("edit", svg(PenLine) + "Editar") +
      "</div>" +
      btn("original", "Usar meu texto original");
  } else if (editor.step === "edit") {
    s +=
      title("Ajuste o texto") +
      inputText("proposal", editor.proposal, "Sua experiência") +
      rememberText +
      next("accept", "Aceitar minha versão");
  } else if (editor.step === "profile") {
    s =
      top(2) +
      title("Como te apresentamos?") +
      field("name", "Seu nome", "Nome e sobrenome") +
      field("role", "Profissão ou área", "Escolha abaixo ou escreva") +
      chips(profs, "role", [editor.data.role]) +
      btn(
        "photo",
        editor.data.photo
          ? '<img alt="" style="width:50px;border-radius:14px" src="' +
              editor.data.photo +
              '"> Trocar foto'
          : svg(Camera) + "Adicionar foto",
      ) +
      (editor.data.photo ? btn("removePhoto", "Remover foto") : "") +
      next("details");
  } else if (editor.step === "details") {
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
      field("education", "Formação", "Curso, escola e ano", true) +
      field("courses", "Cursos", "Um por linha", true) +
      field("certificates", "Certificados", "Nome e ano", true) +
      field("skills", "Habilidades", "Uma por linha. Ex.: Excel: 4/5", true) +
      field("languages", "Idiomas") +
      field(
        "projects",
        "Projetos e trabalhos",
        "Descreva seus projetos",
        true,
      ) +
      btn("checkData", "Revisar informações") +
      next("social", "Conferir redes e área");
  } else if (editor.step === "pictures") {
    s +=
      title("Mostre seus trabalhos") +
      '<p>Adicione até 12 fotos. Toque na lixeira para remover.</p><div class="chips photos">' +
      editor.data.gallery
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
      next(editor.history.at(-1) === "social" ? "back" : "profile");
  } else if (editor.step === "social") {
    s =
      top(2) +
      title("Qual é a sua área?") +
      chips(areas, "area", [editor.data.area]) +
      field("linkedin", "LinkedIn", "linkedin.com/in/...") +
      "<h2>Onde te encontram?</h2>" +
      chips(["Instagram", "WhatsApp", "TikTok", "Site"], "network", []) +
      field("networks", "Endereços, um por linha", "https://...", true) +
      btn(
        "pictures",
        svg(ImagePlus) + "Trabalhos (" + editor.data.gallery.length + ")",
      ) +
      next("models", "Ver modelos");
  } else if (editor.step === "models") {
    const list = ordered(),
      m = models[editor.model];
    const original = selected();
    const displayName = (id, name) =>
      id === original.id &&
      original.version !== design(editor.portfolio, id).version
        ? original.name + " · v" + original.version
        : name;
    s =
      top(3) +
      title("Escolhe o visual") +
      "<p>Toca num modelo e vê como fica com seus dados, na hora.</p>";
    if (!editor.portfolio) {
      const styles = [...new Set(available().map((x) => x.subcategory))].sort(
        (a, b) => a.localeCompare(b, "pt-BR"),
      );
      s +=
        '<div class="cv-filters"><label>Categoria<select id="filter">' +
        options(categories, editor.filter, "Todas") +
        '</select></label><label>Estilo<select id="subfilter">' +
        options(styles, editor.subfilter, "Todos") +
        "</select></label></div>";
      s +=
        '<div class="cv-meta"><span>' +
        list.length +
        (list.length === 1 ? " modelo" : " modelos") +
        "</span><span>" +
        esc(editor.subfilter || m.category) +
        "</span></div>";
    }
    if (editor.portfolio)
      s +=
        '<select id="chooseSite" aria-label="Escolher modelo de site">' +
        themes
          .map(
            (name, i) =>
              '<option value="' +
              i +
              '" ' +
              (i === editor.theme ? "selected" : "") +
              ">" +
              (lib.shelf.getState().favorites.includes("site-" + i)
                ? "♥ "
                : "") +
              esc(displayName(i, name)) +
              "</option>",
          )
          .join("") +
        '</select><div class="row buttons">' +
        btn("webView", "Site", editor.pdfView ? "" : "chosen") +
        btn("pdfView", "PDF", editor.pdfView ? "chosen" : "") +
        "</div>";
    s +=
      '<div class="row"><b>' +
      (editor.portfolio
        ? esc(displayName(editor.theme, themes[editor.theme]))
        : '<select id="cvName" aria-label="Escolher currículo">' +
          list
            .map(
              (o) =>
                '<option value="' +
                o.id +
                '" ' +
                (o.id === editor.model ? "selected" : "") +
                ">" +
                (lib.shelf.getState().favorites.includes("cv-" + o.id)
                  ? "♥ "
                  : "") +
                esc(displayName(o.id, o.name)) +
                "</option>",
            )
            .join("") +
          "</select>") +
      "</b>" +
      btn("zoom", "Ampliar") +
      btn("favorite", svg(Heart), "heart") +
      '</div><div id="preview">Preparando a prévia…</div><div class="rail">' +
      (editor.portfolio
        ? around(
            catalog.filter((x) => x.portfolio),
            editor.theme,
          ).map(({ name, id: i }) =>
            btn(
              "theme:" + i,
              esc(displayName(i, name)),
              "choice " + (i === editor.theme ? "active" : ""),
            ),
          )
        : around(list, editor.model).map((o) =>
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
                (o.id === editor.model ? "✓ " : "") +
                esc(displayName(o.id, o.name)),
              "choice " + (o.id === editor.model ? "active" : ""),
            ),
          )
      ).join("") +
      "</div>" +
      '<div class="row buttons modelOptions">' +
      btn("customize", svg(SlidersHorizontal) + "Personalizar") +
      btn("recommend", svg(Sparkles) + "Sugestões") +
      "</div>" +
      btn("reviewPrint", svg(FileCheck2) + "Conferir o PDF") +
      btn("browse", "Buscar, filtrar e ver favoritos") +
      (editor.portfolio ? btn("visibility", "Escolher o que mostrar") : "") +
      btn("compare", "Comparar com o anterior") +
      btn("details", "Alterar meus dados") +
      '<div class="sticky">' +
      next("export", "Usar este modelo") +
      "</div>";
  } else if (editor.step === "export") {
    s =
      top(4) +
      title("Pronto pra mostrar!") +
      '<div style="margin:auto">' +
      art(3, 124) +
      "</div>" +
      (editor.portfolio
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
        editor.portfolio
          ? "Versão impressa sem animações"
          : "Currículo em folha A4",
      ) +
      opt(
        "share",
        Share2,
        "Enviar no WhatsApp",
        "Escolha WhatsApp ao compartilhar o PDF.",
      ) +
      btn("home", "Voltar ao início");
  } else if (editor.step === "publish") {
    s =
      top(4) +
      title("Seu site na internet") +
      (editor.link
        ? '<div class="panel">' +
          esc(editor.link) +
          '</div><img id="qr" alt="QR code" style="width:220px;margin:auto">' +
          next("copy", "Copiar link do meu site") +
          btn("wa", "Enviar no WhatsApp") +
          (editor.deleteToken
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
  if (editorSteps.includes(editor.step)) {
    checkpoint();
    if (!["choose", "export", "publish"].includes(editor.step))
      s +=
        '<div class="row buttons travel">' +
        btn("undo", svg(Undo2) + "Desfazer") +
        btn("redo", svg(Redo2) + "Refazer") +
        "</div>";
    if (editor.step === "details" || editor.step === "export")
      s += btn("copyProfile", "Revisar e salvar no meu perfil");
    if (editor.step !== "choose")
      s +=
        '<div class="draftActions">' +
        btn("desk", svg(FolderOpen) + "Meus documentos") +
        "</div>";
  }
  if (
    !["start", "home"].includes(editor.step) &&
    !editor.step.startsWith("intro")
  )
    s += '<small id="saveStatus" role="status"></small>';
  if (canSpeak(editor.step))
    s = s.replace(
      "</header>",
      "</header>" + btn("listen", "Ouvir orientações"),
    );
  if (canSpeak(editor.step) && !s.includes('data-action="listen"'))
    s += btn("listen", "Ouvir orientações");
  root.innerHTML = s;
  updateTravel();
  localStatus();
  root.dataset.screen = editor.step;
  if (editor.step === "cloud") identity.bind();
  if (editor.step === "models") {
    if (editor.portfolio)
      root
        .querySelector("button[data-action=zoom]")
        .previousElementSibling.replaceWith(root.querySelector("#chooseSite"));
    const rail = document.querySelector(".rail"),
      active = rail.querySelector(".active");
    rail.scrollLeft =
      active.offsetLeft - rail.offsetLeft - rail.clientWidth / 2 + 64;
    syncHeart();
    if (editor.portfolio) active.setAttribute("aria-current", "true");
    preview(rev);
    miniatures(rail, rev);
  }
  if (editor.step === "publish" && editor.link) {
    QR.toDataURL(editor.link).then((x) => {
      if (rev === revision) document.querySelector("#qr").src = x;
    });
    if (!editor.deleteToken) return;
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.value =
      PUBLISH_URL +
      "/remover#" +
      editor.link.split("/").at(-1) +
      "/" +
      editor.deleteToken;
    field.setAttribute("aria-label", "Endereço privado de remoção");
    root.append(
      "Guarde este endereço privado para remover o site. Não compartilhe.",
      field,
    );
  }
}
function makePrint() {
  return printBytes(
    visibleData(),
    editor.portfolio ? printable() : printModel(),
    editor.portfolio,
    editor.custom,
  );
}
async function checkPrint(exporting = false) {
  const rev = revision;
  const bytes = editor.fileBytes || (await makePrint());
  if (rev !== revision) return false;
  const doc = await openPDF(bytes.slice());
  let result;
  try {
    result = await inspectPDF(doc);
  } finally {
    await doc.destroy();
  }
  if (rev !== revision) return false;
  editor.fileBytes = bytes;
  if (exporting && !result.warnings.length) return true;
  const hints = exporting ? [] : review(visibleData());
  const body =
    "<p>" +
    result.pages +
    (result.pages === 1 ? " página A4" : " páginas A4") +
    "</p>" +
    (result.warnings.length
      ? result.warnings.map((t) => "<p>" + esc(t) + "</p>").join("")
      : "<p>Nenhuma sobreposição ou quebra de margem detectada no texto.</p>") +
    hints.map((t) => "<p>" + esc(t) + "</p>").join("") +
    "<small>Confira também as imagens e os dados na prévia.</small>";
  return !!(await ask(
    "Revisão do PDF",
    body,
    exporting ? "Continuar assim" : "Voltar à prévia",
  ));
}
function recommend() {
  const data = visibleData(),
    large = (data.experience || "").length > 600;
  const kind = editor.portfolio;
  const target = kind
    ? data.gallery?.length
      ? "Galeria"
      : data.area === "Tecnologia"
        ? "Interativo"
        : data.networks && !data.experience
          ? "Social"
          : "Profissional"
    : category();
  const choices = catalog
    .filter((x) => x.portfolio === kind)
    .map((x) => {
      const reasons = [];
      let rank = 0;
      if (x.category === target) {
        rank += 6;
        reasons.push(
          kind && target === "Galeria" ? "Destaca seus trabalhos" : target,
        );
      }
      if (!kind) {
        const m = cards[x.id];
        if (large && !m.side) {
          rank += 5;
          reasons.push("Mais largura para experiências longas");
        }
        if (data.photo && ["square", "circle"].includes(m.photo)) {
          rank += 4;
          reasons.push("Inclui sua foto");
        }
        if (!data.photo && m.photo === "none") {
          rank += 3;
          reasons.push("Funciona sem foto");
        }
      }
      if (lib.state().favorites.includes(x.key)) {
        rank += 2;
        reasons.push("Entre seus favoritos");
      }
      return { x, rank, reasons };
    })
    .sort((a, b) => b.rank - a.rank)
    .filter((c) => c.x.key !== selected().key)
    .slice(0, 3);
  const dialog = document.createElement("dialog");
  dialog.className = "review suggestions";
  dialog.innerHTML =
    "<h2>Modelos para você</h2><p>Toque para ver com seus dados.</p>" +
    choices
      .map(({ x, reasons }) =>
        opt(
          "try:" + x.id,
          Sparkles,
          esc(x.name),
          esc(reasons.join(" · ") || x.category),
        ),
      )
      .join("") +
    "<button>Fechar</button>";
  dialog.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    dialog.close();
    const id = b.dataset.action?.split(":")[1];
    if (id !== undefined) {
      editor.filter = editor.subfilter = "";
      act((kind ? "theme:" : "model:") + id);
    }
  };
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
async function preview(rev) {
  const el = document.querySelector("#preview");
  try {
    if (editor.portfolio && !editor.pdfView) {
      const f = document.createElement("iframe");
      f.title = "Prévia de " + themes[editor.theme];
      f.setAttribute("sandbox", "allow-scripts");
      f.srcdoc = previewPage(currentSite());
      el.replaceChildren(f);
      return;
    }
    editor.fileBytes = null;
    let bytes = await makePrint();
    if (rev !== revision) return;
    editor.fileBytes = bytes;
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
let reading = null;
async function files(kind) {
  const opened = revision;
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
    if (opened !== revision) return;
    const pending = [];
    const rev = revision,
      progress = (t) => {
        if (rev !== revision) return;
        let p = document.querySelector("#progress");
        if (p)
          p.innerHTML = t
            ? art(4, 72) +
              esc(t) +
              (kind === "read" && reading?.pdf
                ? btn("pauseRead", "Pausar após esta página")
                : "")
            : "";
      };
    try {
      const file = picker.files[0];
      if (!file) return;
      if (kind === "read") {
        const pdf =
          file.type === "application/pdf" || /\.pdf$/i.test(file.name);
        if (editor.importJob && !pdf)
          return notice("Escolha o mesmo PDF ou descarte a leitura parcial.");
        const job = (reading = { rev, pdf, paused: false });
        const keep = root.querySelector("#keepOriginal");
        const retain = !!keep?.checked;
        if (keep) keep.disabled = true;
        progress("Lendo arquivo…");
        const value = await read(file, progress, {
          saved: editor.importJob,
          stop: () => revision !== rev || job.paused,
          page: async (state) => {
            if (rev !== revision) return;
            editor.importJob = state;
            if (!(await checkpoint()))
              throw Error("Não foi possível salvar o progresso.");
          },
        });
        if (revision !== rev) return;
        if (!value.trim())
          throw Error("Não encontrei texto. Tente outra foto.");
        if (retain && !(await archiveFile(file)))
          return notice("Não consegui guardar o arquivo.");
        if (revision !== rev) return;
        editor.importJob = null;
        editor.imported = value;
      } else if (kind === "photo") {
        pending.push(await jpeg(file, true));
      } else if (kind === "gallery") {
        for (const f of picker.files) {
          if (editor.data.gallery.length + pending.length >= 12) break;
          pending.push(await jpeg(f));
        }
      } else {
        const doc = await openPDF(new Uint8Array(await file.arrayBuffer()));
        try {
          for (
            let i = 1;
            i <= doc.numPages &&
            editor.data.gallery.length + pending.length < 12;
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
            pending.push(compress(c));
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
        if (kind === "photo") editor.data.photo = pending[0];
        else editor.data.gallery.push(...pending);
      }
      render();
    } catch (e) {
      if (rev !== revision) return;
      progress("");
      if (editor.importJob) render();
      notice(
        reading?.paused
          ? "Leitura pausada. Você pode retomar com o mesmo PDF."
          : /^(Escolha|Use um arquivo|Não foi possível salvar)/.test(e.message)
            ? e.message
            : "Não consegui ler. Tente outro arquivo ou escreva do seu jeito.",
      );
    } finally {
      if (reading?.rev === rev) reading = null;
      if (rev === revision && root.querySelector("#keepOriginal"))
        root.querySelector("#keepOriginal").disabled = false;
    }
  };
  picker.click();
}
async function save(type, sharing = false) {
  const isPdf = type === "pdf";
  const content = isPdf
    ? editor.fileBytes
      ? editor.fileBytes
      : await makePrint()
    : currentSite();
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
  if (e.target.dataset.person)
    return editPerson(e.target.dataset.person, e.target.value);
  if (e.target.id === "raw") editor.raw = e.target.value;
  else if (e.target.id === "original") editor.imported = e.target.value;
  else if (e.target.id === "proposal") editor.proposal = e.target.value;
  else if (!e.target.dataset.field) return;
  if (e.target.dataset.field) {
    editor.data[e.target.dataset.field] = e.target.value;
    editor.fileBytes = null;
  }
  checkpoint(e.target.dataset.field || e.target.id);
  updateTravel();
};
function updateTravel() {
  for (const [i, key] of ["undo", "redo"].entries()) {
    const el = root.querySelector('[data-action="' + key + '"]');
    if (el) el.disabled = !canTravel()[i];
  }
}
root.onchange = (e) => {
  if (e.target.id === "chooseSite") return act("theme:" + e.target.value);
  if (e.target.id === "cvName") return act("model:" + e.target.value);
  if (["filter", "subfilter"].includes(e.target.id)) {
    if (e.target.id === "filter") {
      editor.filter = e.target.value;
      editor.subfilter = "";
    } else editor.subfilter = e.target.value;
    editor.model = ordered()[0].id;
    editor.fileBytes = null;
    render();
  }
};
async function act(action) {
  const [a, v] = action.split(":");
  if (switching) return;
  if (a === "catalogUpdate") return updateCatalog(notice);
  if (a === "sync" && account)
    return syncPanel(decodeRemote, () => {
      resetCenter();
      activate();
      replaceCenter("cloud");
    });
  if (a === "listen") return readScreen(editor.step, notice);
  if (a === "testError" && lib.state().diagnostics) {
    if (
      await ask(
        "Enviar um erro fictício?",
        "<p>O Sentry vai receber um evento de teste do Dobli.</p>",
        "Enviar teste",
      )
    )
      notice(
        (await report("test"))
          ? "Teste recebido pelo Sentry."
          : "Não consegui confirmar o envio.",
      );
    return;
  }
  if (["large", "contrast", "speak", "diagnostics"].includes(a)) {
    const enable = !lib.state()[a];
    if (
      a === "diagnostics" &&
      enable &&
      !(await ask(
        "Ajudar a corrigir falhas?",
        "<p>O Dobli envia ao Sentry o tipo de erro e a hora. O serviço recebe o IP da conexão. Não incluímos seus textos, fotos, documentos ou dados da conta. Você pode desativar a qualquer momento.</p>",
        "Permitir envio",
      ))
    )
      return;
    if (a === "speak" && enable) window.speechSynthesis?.getVoices();
    const ok = await lib.preference({ [a]: enable });
    if (!ok && a === "diagnostics") lib.shelf.setState({ diagnostics: false });
    render();
    if (!ok) notice("Não consegui guardar a preferência.");
    return;
  }
  if (a === "pauseRead") {
    if (reading) reading.paused = true;
    return;
  }
  if (reading?.rev === revision && a !== "back")
    return notice("Aguarde ou pause a leitura.");
  if (a === "discardJob") {
    if (
      await ask(
        "Descartar leitura parcial?",
        "<p>O PDF original será mantido.</p>",
        "Descartar leitura",
      )
    ) {
      editor.importJob = null;
      render();
    }
    return;
  }
  if (a === "undo" || a === "redo") {
    const prior = editor.step,
      y = scrollY;
    travel(a === "undo");
    render();
    if (editor.step === prior) scrollTo(0, y);
    return;
  }
  if (a === "hub") {
    editor.portfolio = false;
    return go("hub");
  }
  if (a === "listKind") {
    editor.portfolio = !!Number(v);
    return go("library");
  }
  if (a === "copyProfile") {
    const rev = revision;
    return toolsPanel().run("fromDoc", editor.current, {
      back: () => go("personal"),
      active: () => rev === revision,
    });
  }
  if (a === "checkData") {
    const hints = review(editor.data);
    await ask(
      "Confira antes de continuar",
      hints.length
        ? hints.map((t) => "<p>" + esc(t) + "</p>").join("")
        : "<p>Nenhum aviso nos campos conferidos. Revise os dados antes de enviar.</p>",
      "Entendi",
    );
    return;
  }
  if (a === "useText") {
    editor.proposal = editor.raw = lib.find(v).text;
    editor.step = "edit";
    render();
    return;
  }
  if (a === "useProfile") {
    const x = lib.state().profile,
      rev = revision;
    const media = await lib.pictures("profile");
    if (rev !== revision) return;
    activate();
    editor.data = { ...x.fields, ...media };
    editor.step = "profile";
    editor.history.push("choose");
    return render();
  }
  if (a === "startDesign") {
    const style = catalog.find((x) => x.key === v);
    const profile = lib.state().profile;
    const rev = revision;
    let data;
    if (profile) {
      const choice = await ask(
        "Criar com " + style.name + "?",
        paperCheck({
          name: "reuse",
          title: "Usar as informações e fotos",
          detail: "do meu Perfil Dobli",
          coral: style.portfolio,
        }) + "<p>Deixe desmarcado para começar do zero.</p>",
        "Criar documento",
      );
      if (!choice || rev !== revision) return;
      if (choice.reuse)
        data = { ...profile.fields, ...(await lib.pictures(profile.id)) };
      if (rev !== revision) return;
    }
    editor.portfolio = style.portfolio;
    activate();
    if (data) editor.data = data;
    editor.chosen = true;
    if (editor.portfolio) editor.theme = style.id;
    else editor.model = style.id;
    editor.step = "profile";
    editor.history.push("choose");
    render();
    notice("Modelo escolhido · " + style.name);
    return;
  }
  if (centerActions.has(a)) {
    if (busy) return;
    busy = true;
    const rev = revision;
    try {
      return await toolsPanel().run(a, v, {
        active: () => revision === rev,
        back: window.goBack,
        replace: replaceCenter,
        download: saveOriginal,
        clean: () => {
          resetCenter();
          activate();
          source = pendingTransfer = null;
          home();
        },
        importText: (text) => {
          editor.imported = text;
          window.goBack();
        },
      });
    } finally {
      busy = false;
    }
  }
  if (a === "auth" && editor.step === "cloud")
    return identity.handle(
      v,
      render,
      async (email, owner) => {
        if (!account && !cloud.remembering())
          await cloud.persist(false).catch(() => {});
        await changeSpace(owner, email);
        await refresh();
        if (editor.step === "cloud" && account === email) render();
      },
      ask,
    );
  if (a === "desk") {
    editor.history = ["home"];
    editor.step = "desk";
    render();
    return;
  }
  if (
    "rememberLogin profileBackup removeAccount version archive new library reuse source open clone applyParts rename forget cloud refresh backup erase recover logout favorite"
      .split(" ")
      .includes(a)
  )
    return manage(a, v);
  if (a === "home") return home();
  if (a === "back") return window.goBack();
  if (a === "portfolio" || a === "cv") {
    editor.fileBytes = null;
    editor.portfolio = a === "portfolio";
    activate();
    if (lib.all().length || lib.state().profile) editor.step = "desk";
    render();
    return;
  }
  if (["photo", "gallery", "read", "projectPDF"].includes(a)) {
    const ok = await ask(
      "Autorizar a leitura?",
      "<p>O Dobli vai ler " +
        (a === "read"
          ? "o currículo para organizar seus dados."
          : "as imagens para montar seu documento.") +
        (lib.state().sync[editor.current]?.enabled
          ? " O envio automático está ativo. As fotos e os dados que você confirmar vão para sua conta. O arquivo original fica neste aparelho."
          : " O texto lido e as imagens confirmadas ficam no rascunho neste aparelho até você excluir. Nada será enviado à internet sem sua aprovação.") +
        "</p><p>Escolha apenas arquivos que você tem permissão para usar.</p>",
      "Autorizar e escolher",
    );
    if (ok) return files(a);
    return;
  }
  if (a === "delete") {
    if (!(await ask("Remover esta imagem?", "", "Remover"))) return;
    editor.data.gallery.splice(+v, 1);
    return render();
  }
  if (a === "removePhoto") {
    if (!(await ask("Remover a foto?", "", "Remover"))) return;
    delete editor.data.photo;
    return render();
  }
  if (a === "extract") {
    editor.imported = document.querySelector("#original").value;
    const proposed = extract(editor.imported);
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
    Object.assign(editor.data, approved);
    editor.imported = "";
    return go("profile");
  }
  if (a === "example") {
    editor.raw = document.querySelector("#raw").value = example;
    checkpoint();
    return;
  }
  if (a === "pick") {
    editor.picked = editor.picked.includes(v)
      ? editor.picked.filter((x) => x !== v)
      : [...editor.picked, v];
    return render();
  }
  if (a === "suggest") {
    editor.raw =
      editor.step === "tap"
        ? [editor.data.place, editor.picked.join(", "), editor.data.duration]
            .filter(Boolean)
            .join(" — ")
        : document.querySelector("#raw").value.trim();
    if (!editor.raw) return notice("Conte uma atividade para continuar.");
    editor.proposal = suggest(editor.raw);
    return go("suggest");
  }
  if (["accept", "original"].includes(a)) {
    if (editor.step === "edit")
      editor.proposal = document.querySelector("#proposal").value.trim();
    if (!editor.proposal) return notice("Escreva sua experiência.");
    const text = a === "original" ? editor.raw : editor.proposal;
    if (
      root.querySelector("#rememberText")?.checked &&
      !lib.state().texts.some((x) => x.text === text)
    ) {
      const rev = revision;
      if (!(await lib.keep({ id: lib.uid(), kind: "text", text })))
        return notice("Não consegui guardar o texto.");
      if (revision !== rev) return;
    }
    if (!(editor.data.experience || "").includes(text))
      editor.data.experience = [editor.data.experience, text]
        .filter(Boolean)
        .join("\n");
    celebrate(svg(Check));
    editor.raw = "";
    return go("profile");
  }
  if (a === "role") {
    editor.data.role = v;
    editor.data.area = areas[[3, 1, 1, 5, 3, 5, 6, 0, 4, 2][profs.indexOf(v)]];
    return render();
  }
  if (a === "area") {
    editor.data.area = v;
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
    editor.data.networks = el.value;
    el.focus();
    checkpoint();
    return;
  }
  if (
    a === "details" &&
    (!editor.data.name?.trim() ||
      editor.data.name.length > 160 ||
      (editor.data.role || "").length > 160)
  )
    return notice("Informe o nome e use até 160 caracteres por campo.");
  if (a === "customize") {
    const rev = revision;
    const f = await studio({
      data: visibleData(),
      model: editor.portfolio ? printable() : printModel(),
      style: selected(),
      portfolio: editor.portfolio,
      pdf: editor.pdfView,
      format: editor.custom,
      quiet: lib.state().quiet,
    });
    if (!f || revision !== rev) return;
    editor.custom = f.format;
    if (f.photo) editor.data.photo = f.photo;
    editor.fileBytes = null;
    cache.clear();
    render();
    return;
  }
  if (a === "recommend") return recommend();
  if (a === "reviewPrint") return checkPrint();
  if (a === "browse")
    return browse(editor.portfolio, lib.state(), (id) => {
      if (!editor.portfolio) editor.filter = editor.subfilter = "";
      act((editor.portfolio ? "theme:" : "model:") + id);
    });
  if (a === "visibility") {
    const keys = Object.keys(visibleKeys).filter(
      (k) =>
        editor.data[k]?.length ||
        (k === "education" &&
          (editor.data.courses || editor.data.certificates)),
    );
    if (!keys.length)
      return notice("Ainda não há outros campos para escolher.");
    const choice = await ask(
      "O que pode aparecer?",
      "<p>Nome e profissão identificam o portfólio. Marque os demais dados para o site e o PDF.</p>" +
        keys
          .map((k) =>
            paperCheck({
              name: k,
              title: visibleKeys[k],
              checked: !editor.hidden.includes(k),
              coral: true,
            }),
          )
          .join(""),
      "Aplicar à prévia",
    );
    if (choice) {
      editor.hidden = [
        ...editor.hidden.filter((k) => !keys.includes(k)),
        ...keys.filter((k) => !choice[k]),
      ];
      editor.fileBytes = null;
      cache.clear();
      render();
    }
    return;
  }
  if (a === "models") {
    editor.pdfView = false;
    editor.fileBytes = null;
    cache = new Map();
    if (
      [editor.data.linkedin, ...(editor.data.networks || "").split("\n")].some(
        (x) => x?.trim() && !url(x.trim()),
      )
    )
      return notice("Confira os endereços dos sites.");
    if (!editor.chosen) {
      editor.filter = "";
      editor.subfilter = "";
      editor.model = ordered()[0].id;
      editor.theme =
        {
          Tecnologia: 6,
          Beleza: 0,
          "Criativo e Design": 7,
          Serviços: 4,
          Estudante: 8,
          Saúde: 1,
          "Comércio e Vendas": 3,
        }[editor.data.area] ?? 2;
      editor.chosen = true;
    }
  }
  if (a === "pdfView" || a === "webView") {
    editor.pdfView = a === "pdfView";
    editor.fileBytes = null;
    return render();
  }
  if (a === "theme" && editor.portfolio && editor.step === "models") {
    const target = Number(v);
    if (!themes[target] || target === editor.theme) return;
    const rail = root.querySelector(".rail");
    const previous = rail.querySelector(".active");
    const active = rail.querySelector('[data-action="theme:' + target + '"]');
    if (!active) {
      editor.theme = target;
      editor.fileBytes = null;
      lib.remember(selected().key);
      return render();
    }
    previous.classList.remove("active");
    previous.removeAttribute("aria-current");
    active.classList.add("active");
    active.setAttribute("aria-current", "true");
    root.querySelector("#chooseSite").value = v;
    const el = root.querySelector("#preview");
    el.classList.toggle("reverse", target < editor.theme);
    editor.theme = target;
    lib.remember(selected().key);
    checkpoint();
    updateTravel();
    syncHeart();
    editor.fileBytes = null;
    if (editor.pdfView) el.textContent = "Preparando a prévia…";
    el.scrollTop = 0;
    preview(++revision);
    const r = rail.getBoundingClientRect(),
      item = active.getBoundingClientRect();
    if (item.left < r.left || item.right > r.right) {
      rail.scrollBy({
        left: item.left - r.left + (item.width - r.width) / 2,
        behavior:
          lib.state().quiet ||
          matchMedia("(prefers-reduced-motion: reduce)").matches ||
          Math.abs(item.left - r.left) > r.width * 1.5
            ? "instant"
            : "smooth",
      });
    }
    return;
  }
  if (a === "model") {
    editor.fileBytes = null;
    const y = 0;
    editor.model = +v;
    lib.remember(selected().key);
    render();
    window.scrollTo(
      0,
      Math.min(y, document.querySelector("#preview").offsetTop - 32),
    );
    return;
  }
  if (a === "compare" && editor.previousDesign) {
    const dialog = document.createElement("dialog");
    dialog.className = "compare";
    dialog.innerHTML = "<button>Fechar</button><div></div>";
    dialog.firstChild.onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    for (const style of [editor.previousDesign, editor.pinned]) {
      const pane = document.createElement("section");
      pane.innerHTML = "<h2>" + esc(style.name) + "</h2>";
      dialog.lastChild.append(pane);
      if (editor.portfolio && !editor.pdfView) {
        const frame = document.createElement("iframe");
        frame.setAttribute("sandbox", "allow-scripts");
        frame.title = style.name;
        frame.srcdoc = previewPage(
          formattedSite(visibleData(), style, editor.custom),
        );
        pane.append(frame);
      } else {
        const bytes = await printBytes(
          visibleData(),
          editor.portfolio && visibleData().photo
            ? { ...style.print, photo: "circle" }
            : style.print,
          editor.portfolio,
          editor.custom,
        );
        const doc = await openPDF(bytes);
        try {
          pane.append(await raster(doc, 1, 1.5));
        } finally {
          await doc.destroy();
        }
      }
    }
    return;
  }
  if (a === "zoom") {
    if ((!editor.portfolio || editor.pdfView) && !root.querySelector("canvas"))
      return notice("Aguarde a prévia.");
    let el = document.querySelector("#preview");
    const dialog = document.createElement("dialog");
    dialog.style =
      "width:98vw;max-width:1024px;border:0;padding:10px;background:#fff8ec";
    dialog.innerHTML =
      '<button>Fechar</button><div style="overflow:auto"></div>';
    document.body.append(dialog);
    const holder = dialog.lastChild;
    if (editor.portfolio && !editor.pdfView) {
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
  if (
    a === "export" &&
    (!editor.portfolio || editor.pdfView) &&
    !editor.fileBytes
  )
    return notice("Aguarde a prévia do PDF.");
  if (a === "export") lib.remember(selected().key);
  if (["pdf", "share"].includes(a) && !(await checkPrint(true))) return;
  if (["pdf", "html", "share"].includes(a))
    return save(a === "share" ? "pdf" : a, a === "share");
  if (a === "existing") {
    const address = url(document.querySelector("#address").value.trim());
    if (!address.startsWith("https://") || address.length > 1400)
      return notice("Confira o endereço. Use um link com https.");
    editor.link = address;
    editor.deleteToken = "";
    editor.published = currentSite();
    return render();
  }
  if (a === "resetLink") {
    editor.link = "";
    return render();
  }
  if (a === "publish" && editor.link && editor.published !== currentSite()) {
    if (editor.deleteToken)
      notice("O link anterior continua ativo. Guarde o endereço de remoção.");
    editor.link = "";
  }
  if (a === "confirm") {
    if (!PUBLISH_URL || editor.link || editor.step !== "publish") return;
    const snapshot = currentSite();
    const ok = await ask(
      "Publicar este site?",
      '<p>Confira o que ficará público por 30 dias, incluindo fotos, contatos e experiências. Qualquer pessoa com o link poderá compartilhar o site.</p><iframe sandbox="" title="Site a publicar" srcdoc="' +
        esc(snapshot) +
        '"></iframe>',
      "Confirmar publicação",
    );
    if (!ok || editor.step !== "publish" || snapshot !== currentSite()) return;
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
      editor.published = snapshot;
      editor.link = PUBLISH_URL + "/s/" + info.id;
      editor.deleteToken = info.token;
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
    const res = await fetch(editor.link, {
      method: "DELETE",
      headers: { Authorization: "Bearer " + editor.deleteToken },
    });
    if (!res.ok) throw Error("remoção");
    editor.link = "";
    return home();
  }
  if (a === "copy") {
    if (native) send("copy", editor.link);
    else await navigator.clipboard.writeText(editor.link);
    return notice("Link copiado.");
  }
  if (a === "wa") {
    const u = "https://wa.me/?text=" + encodeURIComponent(editor.link);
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
        report("action").catch(() => {});
        console.error(err);
        notice("Não foi possível concluir. Tente novamente.");
      }
    });
};
if (TEST_MODE)
  window.dobli = {
    generate,
    printBytes,
    models,
    site,
    read,
    openPDF,
    raster,
    set: (data) => {
      editor.data = data;
    },
    render,
    act,
  };
async function boot() {
  loadCatalog();
  monitor();
  startSync(notice);
  let problem = false;
  const owner = await cloud.resume().catch(() => {
    problem = true;
  });
  if (owner) {
    identity.resumed(owner);
    account = owner.email;
  }
  await lib.init(owner?.id || "");
  if (lib.state().status === "error") {
    root.innerHTML =
      '<h1>Não consegui abrir os dados locais.</h1><p>Confira o armazenamento e tente de novo. Preserve os dados deste aplicativo.</p><button id="retryOpen">Tentar de novo</button>';
    root.querySelector("button").onclick = () => location.reload();
    return;
  }
  if (owner) editor.step = "home";
  render();
  if (problem) notice("Conta não retomada. Você está no modo visitante.");
}
if (!finishPopup()) boot();
