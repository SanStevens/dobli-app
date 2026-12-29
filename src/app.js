import { affinity, varied } from "./cv-design.mjs";
import { rich } from "./emphasis.mjs";
import { enhance } from "./field-kit";
import fieldStyle from "./field-kit.css";
import { warmPrint, releaseIdlePrint } from "./print-client";
import { warmReader } from "./read";
import { compareDesigns } from "./compare";
import explorerStyle from "./model-explorer.css";
import stageStyle from "./stage.css";
import { goals, guidance, validGoal, designFeature } from "./guidance.mjs";
import { roleArea, foldText } from "./career.mjs";
import { careers, syncRoles, networkField, networks } from "./career-ui";
import { mountPages } from "./preview-pages";
import { portfolioStrip } from "./preview-thumbs";
import { exportLocal, importLocal } from "./local-copy";
import { FileKey, Trash, ArchiveRestore } from "lucide";
import { workManager, workChoices, editWork } from "./work-editor";
import { readWorks, selectWorks, removeWorkPhoto } from "./works.mjs";
import { workStyle } from "./work-view";
import { recordGroup, changeRecord } from "./record-editor";
import {
  recordsFor,
  setRecords,
  restoreRecords,
  backupFields,
  setText,
  kinds,
  displayRecord,
} from "./records.mjs";
import { checkPhoto } from "./scan";
import { reviewImport } from "./import-review";
import { preview as guestPreview } from "../publication/editor-origin.mjs";
import { loadCatalog, updateCatalog } from "./distribution";
import { startSync, syncPanel } from "./sync";
import { monitor, report } from "./diagnostics";
import { canSpeak, stopSpeech, readScreen } from "./access";
import { studio } from "./studio";
import {
  palette,
  cleanFormats,
  formatFor,
  saveFormat,
  printBytes,
  renderSite,
  inspectPDF,
} from "./format";
import { Settings, Sparkles, FileCheck2 } from "lucide";
import { reviewVacancy } from "./vacancy-dialog";
import { findWork } from "./employment/dialog";
import {
  backFromOpportunities,
  closeOpportunities,
} from "./employment/opportunities";
import opportunitiesStyle from "./employment/opportunities.css";
import findStyle from "./employment/styles.css";
import jobStyle from "./vacancy.css";
import { reviewSummary } from "./summary-dialog";
import { paperCheck } from "./paper-check";
import { createEditor, editorSteps } from "./editor";
import {
  center,
  profileDraft,
  pages,
  resetCenter,
  editPerson,
  archiveFile,
  reviewProfile,
} from "./center";
import { extract, suggest } from "./text.mjs";
import { reportFor } from "./document-review.mjs";
import { openReview } from "./review-dialog";
import reviewStyle from "./document-review.css";
import {
  groups as activityGroups,
  guided,
  formats,
  wording,
  reviewNote,
  findActivities,
  groupIndex,
} from "./writing.mjs";
import * as identity from "./account";
import { finishPopup } from "./oauth";
import * as lib from "./library";
import * as cloud from "./cloud";
import {
  catalog,
  design,
  models,
  cardFor,
  allCards,
  browse,
  website,
  still,
} from "./catalog";
import { Undo2, Redo2, Cloud, Heart, FolderOpen } from "lucide";
import { ask, celebrate } from "./feedback";
import { pose, introductions, landing, tabs, help } from "./visual";
import { openPublications } from "./publication";
import { finishScreen, linkScreen } from "./finish";
import { proposal, publicAddress } from "./links";
import { copyText, downloadFile, chooseShare } from "./handoff";
import finishStyle from "./finish.css";
import visualStyle from "./visual.css";
import fold from "../assets/poses/dobra.webp";
import { Maximize2, Send } from "lucide";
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
  ChevronDown,
  X,
  Link,
  PenLine,
  ImagePlus,
  MessageCircle,
  Check,
  Camera,
  BriefcaseBusiness,
  Copy,
  Trash2,
} from "lucide";
import { generate, colors } from "./print-engine";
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
  css +
  workStyle +
  visualStyle +
  finishStyle +
  stageStyle +
  reviewStyle +
  explorerStyle +
  fieldStyle +
  jobStyle +
  findStyle +
  opportunitiesStyle +
  `main[data-screen=start],.previewLoad{--fold:url("${fold}")}`;
document.head.append(style);
const svg = (i) => createElement(i).outerHTML;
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
  disposePreview,
  samples = new Map(),
  cache = new Map(),
  thumbQueue = Promise.resolve(),
  timer;
function clearPreviews() {
  cache.clear();
  samples.clear();
}
const {
  editor,
  selected,
  editionFor,
  checkpoint,
  activate,
  visibleData,
  travel,
  canTravel,
} = createEditor(
  () => ordered(),
  () => clearPreviews(),
);
const native = window.ReactNativeWebView;
const send = (action, data) =>
  native.postMessage(JSON.stringify({ action, data }));
function changeRole(value, fromTap = false) {
  editor.data.role = value;
  if (editor.areaFromRole || (fromTap && !editor.data.area)) {
    editor.data.area = roleArea(value) || "";
    editor.areaFromRole = true;
  }
  editor.fileBytes = null;
  syncRoles(root, value);
}
const categories = [...new Set(allCards().map((m) => m.category))];
function score(m, preferred) {
  // Offer new families alongside existing choices without taking over the default.
  if (m.family) return Number(m.category === preferred) * 100;
  return (
    Number(m.category === preferred) * 100 +
    Number(Boolean(m.detail)) * 10 +
    Number(Boolean(editor.data.photo) && m.photo === "circle") * 2 +
    Number(!editor.data.photo && m.photo === "none")
  );
}
function available() {
  return allCards().filter(
    (m) => !editor.filter || m.category === editor.filter,
  );
}
function ordered() {
  const favorites = new Set(lib.state().favorites);
  const guide = guidance(editor.data, editor.goal);
  const preferred =
    !editor.goal &&
    editor.data.role === "Auxiliar administrativo" &&
    editor.data.area === "Serviços"
      ? "Simples e Seguro"
      : guide.cv;
  const rank = (m) =>
    Number(favorites.has("cv-" + m.id)) * 100 + score(m, preferred);
  const matches = available().filter(
    (m) => !editor.subfilter || m.subcategory === editor.subfilter,
  );
  const ranked = matches
    .map((card) => {
      const style = styleFor(false, card.id);
      const pinned = style.version !== card.version ? style.print : card;
      const color = formatFor(editor.custom, style).color || pinned.color;
      return {
        original: card,
        card: { ...pinned, color },
        rank:
          rank(card) +
          affinity(card, guide.area) +
          (editor.data.experience?.length > 600 &&
          !card.side &&
          card.style !== "grid"
            ? 4
            : 0),
      };
    })
    .sort((a, b) => b.rank - a.rank);
  return [...varied(ranked.slice(0, 48), 48), ...ranked.slice(48)].map(
    (x) => x.original,
  );
}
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
  if (guestPreview && s === "cloud")
    return notice("Teste em modo visitante. Use dados fictícios neste aparelho.");
  if (s === editor.step) return;
  document.querySelector("#toast")?.remove();
  editor.history.push(editor.step);
  editor.step = s;
  render();
}
let prepareForWork = false;
function home() {
  prepareForWork = false;
  document.querySelector("#toast")?.remove();
  editor.history = [];
  editor.step = "home";
  render();
}
async function leaveDraft() {
  const rev = revision,
    id = editor.current;
  if (!id || !editorSteps.includes(editor.step)) return true;
  if (!(await lib.settled()) || revision !== rev) return false;
  if (document.querySelector("dialog[open]")) return false;
  if (!lib.failure(id)) return true;
  const answer = await ask(
    "Sair sem salvar as alterações?",
    "<p>Se fechar o aplicativo, você pode perder o que mudou. Cancele para voltar ao documento e salvar uma cópia de emergência.</p>",
    "Sair mesmo assim",
  );
  return !!answer && revision === rev;
}
window.goBack = async () => {
  if (switching || publishing) return;
  document.querySelector("#toast")?.remove();
  const modal = [...document.querySelectorAll("dialog[open]")].at(-1);
  if (modal) {
    if (modal.dispatchEvent(new Event("cancel", { cancelable: true })))
      modal.close();
    return;
  }
  if (backFromOpportunities()) return;
  if (
    editorSteps.includes(editor.step) &&
    !editorSteps.includes(editor.history.at(-1)) &&
    !(await leaveDraft())
  )
    return;
  if (editor.step === "start" || editor.step === "intro0") {
    if (native) send("exit");
    return;
  }
  if (editor.step === "cloud" && !account && identity.back()) return render();
  if (editor.step === "hub") {
    resetCenter();
    return home();
  }
  if (editor.step === "desk") return home();
  if (editor.step === "home" && native) {
    if (!(await lib.settled()) || editor.step !== "home") return;
    if (
      lib.hasUnsavedDraft() &&
      !(await ask(
        "Fechar o Dobli?",
        "<p>Há alterações sem salvar. Se fechar agora, você pode perdê-las.</p>",
        "Fechar mesmo assim",
      ))
    )
      return;
    return send("exit");
  }
  if (editor.step === "parts") source = null;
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
  '<div class="speechRow">' +
  pose(
    editor.step === "import"
      ? "ler"
      : editor.step === "write"
        ? "guia"
        : "inicio",
  ) +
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
function readingGuide() {
  const info = editor.readingInfo;
  if (!info) return "";
  const order = info.other
    ? `<div class="readOrder"><b>Confira a ordem do texto</b>
    <p>Encontrei duas colunas. Veja qual leitura separa melhor os dados.</p>
    <div role="group" aria-label="Ordem de leitura" class="writingModes">
    <button type="button" data-action="order:columns" aria-pressed="${!info.sourceOrder}">Por colunas</button>
    <button type="button" data-action="order:source" aria-pressed="${info.sourceOrder}">Ordem original</button>
    </div></div>`
    : "";
  const terms = (info.uncertain || []).filter((word) =>
    editor.imported.includes(word),
  );
  return (
    order +
    (info.ocr
      ? `<div class="readCheck"><b>Confira a leitura da imagem</b><p>${terms.length ? "Toque para revisar os trechos que tive dificuldade de ler." : "Confira nomes, datas e contatos antes de continuar."}</p>
  ${terms.length ? '<div class="chips">' + terms.map((word) => btn("locate:" + info.uncertain.indexOf(word), svg(PenLine) + esc(word))).join("") + "</div>" : ""}</div>`
      : "")
  );
}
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
  quota:
    "Faltou espaço. Mantenha o Dobli aberto, libere espaço sem apagar os dados do app e tente salvar de novo.",
  error:
    "Não foi possível salvar. Mantenha o app aberto e exporte seu trabalho.",
  conflict:
    "Outra aba alterou o documento. Exporte esta versão antes de fechar.",
};
const localStatus = () => {
  const el = document.querySelector("#saveStatus");
  const draftError =
    editorSteps.includes(editor.step) && lib.failure(editor.current);
  const status = draftError || lib.state().status;
  const warning = ["error", "quota", "conflict"].includes(status);
  const retry = root.querySelector('[data-action="retrySave"]');
  if (retry) retry.hidden = !lib.canRetry(editor.current);
  const bar = root.querySelector("header .progress");
  if (bar)
    bar.dataset.saved =
      {
        saved: "Salvo",
        saving: "Salvando…",
        error: "Falhou",
        quota: "Sem espaço",
        conflict: "Conflito",
      }[status] || "";
  const rescue = root.querySelector('[data-action="rescue"]');
  if (rescue) rescue.hidden = !draftError || !editor.current;
  if (el) {
    if (
      draftError &&
      el.dataset.failure !== draftError &&
      !reading &&
      !document.querySelector("dialog[open]")
    )
      notice(
        status === "conflict"
          ? "Conflito entre abas. Salve uma cópia no fim da tela."
          : status === "quota"
            ? "Sem espaço. Confira as opções no fim da tela."
            : "Falha ao salvar. Confira as opções no fim da tela.",
      );
    el.dataset.failure = draftError || "";
    const enabled =
      editorSteps.includes(editor.step) &&
      lib.state().sync[editor.current]?.enabled;
    el.textContent =
      (statusText[status] || "") + (enabled ? " · Envio automático ativo" : "");
    el.classList.toggle("warning", warning);
  }
};
lib.shelf.subscribe(localStatus);
let pendingTransfer = null,
  switching = false,
  publishing = false;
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
  closeOpportunities();
  releasePreviews();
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
        const copy = {
          ...record,
          externalAddress: undefined,
          publicPlan: undefined,
          id: lib.uid(),
          versions: [],
        };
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
function activeStyle() {
  return editor.pinned?.key === selected().key ? editor.pinned : selected();
}
function styleFor(portfolio, id) {
  return editor.pinned?.key === (portfolio ? "site-" : "cv-") + id
    ? editor.pinned
    : editionFor(portfolio, id);
}
function currentSite() {
  return renderSite(
    visibleData(),
    activeStyle(),
    formatFor(editor.custom, activeStyle()),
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
const findWorkButton = () =>
  btn("findWork", svg(BriefcaseBusiness) + "Procurar emprego", "jobOpen");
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
      (editor.portfolio ? "" : findWorkButton()) +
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
      (lib.state().trash.length
        ? btn("trash", svg(Trash2) + "Ver lixeira")
        : "") +
      opt(
        "cloud",
        Cloud,
        "Ver cópias na nuvem",
        "Entrar para recuperar uma cópia salva.",
      )
    );
  if (editor.step === "trash") {
    const list = lib.state().trash;
    return (
      title("Lixeira") +
      (list.length
        ? "<p>Os documentos ficam aqui até você apagar de vez ou limpar este espaço. A sincronização fica desligada.</p>" +
          list
            .map(
              (x) =>
                '<section class="draft discarded"><div class="discardInfo"><i>' +
                svg(x.portfolio ? Store : FileText) +
                "</i><div><b>" +
                (x.portfolio ? "Portfólio" : "Currículo") +
                "</b><small>Na lixeira desde " +
                esc(date(x.discardedAt)) +
                "</small></div></div><h2>" +
                caption(x) +
                "</h2>" +
                "<small>" +
                esc(x.chosen ? x.pinned?.name : "Em edição") +
                (x.hasImages ? " · Com fotos" : "") +
                (x.versions?.length ? " · Com histórico" : "") +
                "</small>" +
                btn(
                  "reinstate:" + x.id,
                  svg(ArchiveRestore) + "Restaurar documento",
                  "primary",
                ) +
                btn("purge:" + x.id, svg(Trash) + "Apagar de vez", "danger") +
                "</section>",
            )
            .join("")
        : '<section class="draft emptyTrash"><i>' +
          svg(Trash2) +
          "</i><h2>Sua lixeira está vazia</h2><p>Quando você mover um currículo ou portfólio para cá, poderá recuperá-lo com as fotos e o histórico.</p></section>")
    );
  }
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
            btn("backup:" + x.id, svg(Cloud) + "Copiar na nuvem") +
            btn("exportLocal:" + x.id, svg(FileKey) + "Baixar cópia") +
            "</div>" +
            btn(
              "forget:" + x.id,
              svg(Trash2) + "Mover para a lixeira",
              "discardAction",
            ) +
            "</section>",
        )
        .join("") +
      btn("new", "Criar novo") +
      btn("importLocal", svg(FileKey) + "Abrir uma cópia") +
      (lib.state().trash.length
        ? btn("trash", svg(Trash2) + "Ver lixeira")
        : "")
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
          if (keys.includes("gallery") && source.data.workGroups)
            return source.data.workGroups.length
              ? workChoices(source.data, source.target ?? editor.portfolio)
              : "";
          const separate = keys.filter((k) => recordsFor(source.data, k));
          const items = separate
            .map(
              (k) =>
                '<div class="recordPick"><b>' +
                kinds[k].label +
                "</b>" +
                recordsFor(source.data, k)
                  .map((row, index) =>
                    paperCheck({
                      name: "take-" + k,
                      value: index,
                      title: displayRecord(k, row).split("\n")[0],
                      detail: displayRecord(k, row)
                        .split("\n")
                        .slice(1)
                        .join("\n"),
                      coral: source.target ?? editor.portfolio,
                    }),
                  )
                  .join("") +
                "</div>",
            )
            .join("");
          const values = keys
            .filter((k) => !separate.includes(k))
            .map((k) => source.data[k])
            .filter((x) => x?.length);
          if (!values.length) return items;
          const detail =
            i >= 5
              ? i === 5
                ? "Uma imagem"
                : values[0].length + " imagens"
              : values.join(" · ");
          const groupTitle = separate.length
            ? keys
                .filter((k) => !separate.includes(k) && source.data[k])
                .map((k) => kinds[k]?.label || "Resumo")
                .join(" e ")
            : title;
          return (
            paperCheck({
              value: i,
              title: groupTitle,
              detail,
              coral: source.target ?? editor.portfolio,
            }) + items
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
      (PUBLICATION_ENABLED
        ? btn("myPublications", svg(Cloud) + "Minhas publicações")
        : "") +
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
          : "<p>Você ainda não tem cópias. Abra um documento e toque em Copiar na nuvem.</p>") +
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
  if (payload.kind !== "profile" && fields.typeset === "v1")
    clean.typeset = "v1";
  restoreRecords(clean, fields.records);
  if (fields.workGroups !== undefined)
    clean.workGroups = readWorks(fields.workGroups, images.gallery.length);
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
      custom: cleanFormats(payload.custom),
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
              externalAddress: undefined,
              publicPlan: undefined,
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
      const data = { gallery: [], typeset: "v1" };
      for (const c of checks) {
        if (c.name.startsWith("take-")) continue;
        for (const k of groups[+c.value][1])
          if (source.data[k] && !recordsFor(source.data, k))
            data[k] = source.data[k];
      }
      for (const key of Object.keys(kinds)) {
        const rows = recordsFor(source.data, key);
        if (!rows) continue;
        const chosen = checks
          .filter((c) => c.name === "take-" + key)
          .map((c) => rows[+c.value])
          .filter(Boolean);
        if (chosen.length) setRecords(data, key, chosen);
      }
      const workIds = checks
        .filter((c) => c.name === "take-work")
        .map((c) => Number(c.value));
      if (workIds.length)
        Object.assign(data, selectWorks(source.data, workIds));
      if (source.target !== undefined) editor.portfolio = source.target;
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
    const generation = lib.generation();
    const active = () => revision === rev && generation === lib.generation();
    if (a === "trash") return go("trash");
    if (a === "exportLocal" || a === "rescue") {
      const live = a === "rescue";
      const doc = lib.find(live ? editor.current : v);
      if (!doc || doc.kind) return;
      return await exportLocal({
        doc,
        name: docName(doc),
        icon: svg(FileKey),
        active,
        load: () =>
          live
            ? { photo: editor.data.photo, gallery: editor.data.gallery }
            : lib.pictures(doc.id),
        save: saveOriginal,
      });
    }
    if (a === "importLocal") {
      const copy = await importLocal({
        decodeRemote,
        active,
        icon: svg(FileKey),
        space: account || "Modo visitante",
      });
      if (!copy || !active()) return;
      const { snapshot, images } = copy;
      const record = {
        ...snapshot,
        id: lib.uid(),
        label: ("Recuperado · " + docName(snapshot)).slice(0, 100),
      };
      const ok = await lib.keep(record, images, true);
      if (!active()) return;
      if (!ok)
        return notice(
          "Não consegui salvar. Guarde o arquivo e confira o espaço disponível.",
        );
      editor.portfolio = record.portfolio;
      editor.step = "library";
      editor.history = ["home", "hub", "documents"];
      render();
      return notice("Cópia recuperada como novo documento.");
    }
    if (["forget", "reinstate", "purge"].includes(a)) {
      const x = a === "forget" ? lib.find(v) : lib.discarded(v);
      if (!x) return;
      const [heading, info, ok, op] = {
        forget: [
          "Mover para a lixeira?",
          "As fotos e as versões anteriores ficam guardadas neste aparelho. O envio automático será desligado. Sites e cópias na nuvem continuam como estão.",
          "Mover para a lixeira",
          "trash",
        ],
        reinstate: [
          "Restaurar documento?",
          "O documento voltará à lista com suas fotos e versões anteriores. O envio automático continuará desligado.",
          "Restaurar",
          "restore",
        ],
        purge: [
          "Apagar de vez?",
          "Você perderá este rascunho, suas fotos e versões anteriores neste aparelho. Não há como desfazer. Sites, arquivos baixados e cópias na nuvem continuam como estão.",
          "Apagar definitivamente",
          "purge",
        ],
      }[a];
      if (
        !(await ask(
          heading,
          "<p><b>" + caption(x) + "</b></p><p>" + info + "</p>",
          ok,
        )) ||
        !active()
      )
        return;
      const done = await lib.moveDraft(v, op);
      if (!active()) return;
      if (!done)
        return notice(
          "Não consegui concluir. Confira o salvamento antes de tentar de novo.",
        );
      if (a === "forget") {
        if (editor.current === v) activate();
        source = null;
        editor.step = "desk";
        editor.history = ["home"];
      }
      if (a === "reinstate") {
        editor.portfolio = x.portfolio;
        editor.step = "library";
        editor.history = ["home", "hub", "documents"];
      }
      render();
      notice(
        a === "forget"
          ? "Documento na lixeira."
          : a === "reinstate"
            ? "Documento restaurado."
            : "Documento apagado deste aparelho.",
      );
      if (a === "reinstate")
        root.querySelector('[data-action="open:' + v + '"]')?.focus();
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
            "</p><p>Você perderá a conta, todas as cópias na nuvem e os dados desta conta neste aparelho, incluindo a lixeira. Outros aparelhos, downloads e sites independentes precisam ser limpos separadamente.</p><p>Entre novamente se o último login foi há mais de 5 minutos.</p>",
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
        fields: backupFields(profile.fields),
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
        fields: backupFields(x.fields),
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
function releasePreviews() {
  disposePreview?.();
  disposePreview = undefined;
  miniatureObserver?.disconnect();
  miniatureObserver = undefined;
}
// Scoped to one visit to Models. Share pending work with the thumbnail strip.
function pdfFor(id) {
  const cached = cache.get(id);
  if (cached?.bytes) return cached.bytes;
  const style = styleFor(false, id);
  const work = printBytes(
    visibleData(),
    style.print,
    false,
    formatFor(editor.custom, style),
  );
  if (cache.size >= 12) cache.delete(cache.keys().next().value);
  const entry = { bytes: work };
  cache.set(id, entry);
  work.then(
    (bytes) => {
      if (bytes.length > 262144) delete entry.bytes;
    },
    () => {
      if (cache.get(id) === entry) cache.delete(id);
    },
  );
  return work;
}
function observeSamples(rail, rev = revision, primary = Promise.resolve()) {
  const portfolio = editor.portfolio;
  if (portfolio && !editor.pdfView)
    return portfolioStrip(rail, visibleData, styleFor, editor.custom);
  const wanted = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      if (rev !== revision) return;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) {
          wanted.delete(target);
          continue;
        }
        if (wanted.has(target)) continue;
        wanted.add(target);
        const id = Number(
          target.dataset.model ?? target.dataset.action.split(":")[1],
        );
        const live = () =>
          rev === revision && target.isConnected && wanted.has(target);
        thumbQueue = thumbQueue
          .then(async () => {
            if (!live() || !target.querySelector(".thumb")) return;
            await primary;
            if (!live()) return;
            const style = styleFor(portfolio, id);
            const key = style.key + "@" + style.version;
            let src = samples.get(key);
            if (!src) {
              const bytes =
                id === activeStyle().id && editor.fileBytes
                  ? editor.fileBytes
                  : portfolio
                    ? await printStyle(style)
                    : await pdfFor(id);
              if (!live()) return;
              const doc = await openPDF(bytes.slice());
              try {
                if (!live()) return;
                const canvas = await raster(doc, 1, 0.36);
                src = canvas.toDataURL("image/jpeg", 0.92);
                canvas.width = canvas.height = 0;
                if (!live()) return;
                if (samples.size >= 24)
                  samples.delete(samples.keys().next().value);
                samples.set(key, src);
              } finally {
                await doc.destroy();
              }
            }
            if (!live()) return;
            const img = new Image();
            img.alt = "";
            img.className = "sample";
            img.src = src;
            target.querySelector(".thumb")?.replaceWith(img);
            wanted.delete(target);
            observer.unobserve(target);
          })
          .catch(() => wanted.delete(target));
      }
    },
    { root: rail, rootMargin: "40px 32px" },
  );
  rail
    .querySelectorAll(".choice,[data-model]")
    .forEach((t) => observer.observe(t));
  return {
    disconnect() {
      wanted.clear();
      observer.disconnect();
    },
  };
}
function printStyle(style) {
  const data = visibleData();
  return printBytes(
    data,
    editor.portfolio && data.photo
      ? { ...style.print, photo: "circle" }
      : style.print,
    editor.portfolio,
    formatFor(editor.custom, style),
  );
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
  compare.textContent = "Comparar modelos";
  if (editor.previousDesign)
    compare.textContent = "Comparar com " + editor.previousDesign.name;
}
const rememberText = paperCheck({
  id: "rememberText",
  title: "Guardar o texto escolhido",
  detail: "na minha biblioteca",
});
const guidedText = () =>
  guided(
    editor.data.place?.trim(),
    editor.picked,
    editor.data.duration?.trim(),
  );
function variations() {
  const picked = guidedText();
  return picked && editor.raw === picked.original
    ? picked
    : formats(editor.raw);
}
function formatChoices(choices) {
  if (!choices?.list || !wording(choices, editor.proposal)) return "";
  return (
    '<div class="writingModes" role="group" aria-label="Formato da sugestão">' +
    [
      ["sentence", "Em frase"],
      ["list", "Em tópicos"],
    ]
      .map(
        ([value, label]) =>
          '<button type="button" data-action="wording:' +
          value +
          '" aria-pressed="' +
          (editor.proposal === wording(choices, editor.proposal, value)) +
          '">' +
          label +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function activityOptions(index, search = "") {
  // Keep previously selected tasks visible when changing categories.
  const searching = search.trim().length > 0;
  const items = searching
    ? findActivities(search)
    : (activityGroups[index] || activityGroups[0]).items;
  const total = items.length;
  const caption = !total
    ? "Não encontrei essa atividade. Tente outra palavra ou escreva do seu jeito."
    : total === 1
      ? "1 resultado em todas as áreas"
      : total + " resultados em todas as áreas";

  return (
    (searching ? '<small role="status">' + caption + "</small>" : "") +
    '<div class="chips activityChoices" role="group" aria-label="Atividades">' +
    [
      ...new Set([
        ...editor.picked.filter((item) => !items.includes(item)),
        ...items,
      ]),
    ]
      .map(
        (item) =>
          '<button type="button" data-action="pick:' +
          esc(item) +
          '" aria-pressed="' +
          editor.picked.includes(item) +
          '">' +
          (editor.picked.includes(item) ? svg(Check) : "") +
          esc(item) +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function refreshPicks(focus) {
  const area = root.querySelector("#activityArea");
  const list = root.querySelector("#activities");
  const search = root.querySelector("#activitySearch").value;
  list.innerHTML = activityOptions(+area.value, search);
  root.querySelector('[data-action="clearSearch"]').hidden = !search;
  root.querySelector("#pickedCount").textContent = pickCount();
  if (focus)
    [...list.querySelectorAll("button")]
      .find((b) => b.dataset.action === focus)
      ?.focus({ preventScroll: true });
}
function pickCount() {
  const n = editor.picked.length;
  return n === 0
    ? "Marque só o que você fazia."
    : n === 1
      ? "1 atividade marcada"
      : n + " atividades marcadas";
}
let reviewJump;
function returnFromFinish() {
  // Every change from the final screen goes back through the real preview.
  if (editor.step !== "export") return;
  if (editor.history.at(-1) === "models") editor.history.pop();
  editor.step = "models";
}
function reviewTarget() {
  if (!reviewJump) return;
  if (reviewJump.doc !== editor.current || editor.step !== reviewJump.step) {
    reviewJump = null;
    return;
  }
  const { key, index, msg } = reviewJump;
  const project = key === "workGroups";
  const group = root.querySelector(
    project ? ".workManager" : '[data-list="' + key + '"]',
  );
  const field = root.querySelector('[data-field="' + key + '"]');
  const row = group?.querySelectorAll(project ? ".workCard" : ".recordCard")[
    index
  ];
  const target = field || (row || group)?.querySelector("button");
  if (!target) return;
  root.querySelector(".reviewJump")?.remove();
  const hint = document.createElement("aside");
  hint.className = "reviewJump";
  hint.innerHTML =
    "<span>" +
    esc(msg) +
    "</span>" +
    btn("returnReview", svg(FileCheck2) + "Revisar de novo");
  (field?.closest("label") || row || group).after(hint);
  return target;
}
function jumpToTip({ key, msg, index }) {
  returnFromFinish();
  const step =
    key === "workGroups"
      ? "pictures"
      : ["name", "role"].includes(key)
        ? "profile"
        : ["linkedin", "networks"].includes(key)
          ? "social"
          : "details";
  reviewJump = {
    key,
    index,
    msg,
    step,
    doc: editor.current,
    origin: editor.step,
  };
  go(step);
  const input = reviewTarget();
  input?.focus({ preventScroll: true });
  input?.scrollIntoView({ block: "center" });
}
function validProfile() {
  return (
    editor.data.name?.trim() &&
    editor.data.name.length <= 160 &&
    (editor.data.role || "").length <= 160
  );
}
function validSites() {
  return [
    editor.data.linkedin,
    ...(editor.data.networks || "").split("\n"),
  ].every((x) => !x?.trim() || url(x.trim()));
}
function revisit() {
  if (!reviewJump) return;
  if (editor.step === "profile" && !validProfile())
    return notice("Informe o nome e use até 160 caracteres por campo.");
  if (editor.step === "social" && !validSites())
    return notice("Confira os endereços dos sites.");
  const { origin } = reviewJump;
  reviewJump = null;
  if (editor.step !== origin && editor.history.at(-1) === origin) {
    editor.step = editor.history.pop();
    render();
  } else root.querySelector(".reviewJump")?.remove();
  return editor.step === "models" ? checkPrint() : dataReview();
}
function reviewButton() {
  const { count } = reportFor(editor);
  const badge = count
    ? '<strong class="reviewCount">' + count + "</strong>"
    : "";
  return btn("reviewPrint", svg(FileCheck2) + "Conferir o PDF" + badge);
}
async function dataReview(pdf) {
  const rev = revision;
  const result = await openReview(
    reportFor(editor),
    editor.data,
    pdf,
    editor.step,
    editor.portfolio,
  );
  if (!result || revision !== rev) return;
  const { tip, apply } = result;
  if (!apply) return jumpToTip(tip);
  const { key, proposal } = tip;
  if (proposal.rows) setRecords(editor.data, key, proposal.rows);
  else setText(editor.data, key, proposal.text);
  editor.fileBytes = null;
  clearPreviews();
  reviewJump = null;
  returnFromFinish();
  const y = scrollY;
  render();
  if (editor.step === "details") scrollTo(0, y);
  celebrate(svg(Check));
  notice("Repetição removida. Você pode desfazer.");
}
function render() {
  if (
    editor.portfolio ||
    ["home", "desk", "hub", "library", "trash", "cloud"].includes(editor.step)
  )
    prepareForWork = false;
  stopSpeech();
  for (const key of ["large", "contrast"])
    document.documentElement.classList.toggle(key, lib.state()[key]);
  document.documentElement.classList.toggle("quiet", lib.state().quiet);
  releasePreviews();
  if (editor.step !== "models") clearPreviews();
  const rev = ++revision;
  delete root.dataset.saving;
  window.scrollTo(0, 0);
  root.className =
    (editor.portfolio ? "p " : "") + (editor.step === "models" ? "models" : "");
  let s = top(1);
  if (pages.includes(editor.step) || ["trash", "help"].includes(editor.step)) {
    root.className = "settings";
    s =
      "<header>" +
      btn("back", svg(ArrowLeft) + "Voltar") +
      logo +
      "</header>" +
      (editor.step === "help"
        ? help(svg)
        : editor.step === "trash"
          ? desk()
          : toolsPanel().view(editor.step));
  } else if (editor.step === "start" || editor.step.startsWith("intro")) {
    root.className = "center";
    if (editor.step === "start") {
      s =
        '<div class="welcomeMark">' +
        pose("aceno") +
        '<div style="display:grid;justify-items:center;margin:18px">' +
        logo +
        "</div><p>Dobra, monta e mostra.</p></div>";
      setTimeout(
        () => {
          if (revision === rev) {
            // Only the splash advances on a timer. Saved data never skips the tour.
            editor.step = "intro0";
            render();
          }
        },
        lib.state().quiet ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 760,
      );
    } else {
      const j = +editor.step.at(-1);
      s =
        "<header>" +
        logo +
        btn("home", "Pular") +
        "</header>" +
        pose(introductions[j]) +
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
    root.className = "landing";
    s = landing(lib.state(), logo, svg);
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
            "Envie PDF, Word (.docx) ou foto.",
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
    if (!editor.portfolio && !prepareForWork) s += findWorkButton();
    if (editor.data.name) s += btn("profile", "Usar meus dados preenchidos");
    else if (!editor.data.experience)
      s += btn(
        "firstJob",
        svg(Sparkles) + "Buscar meu primeiro emprego",
        "firstJob",
      );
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
        "PDF, Word (.docx), TXT, JPG ou PNG, até 16 MB.",
      ) +
      (lib.state().files.length && !editor.importJob
        ? btn("pickfile", "Usar arquivo guardado")
        : "") +
      '<div role="status" id="progress"></div>' +
      (editor.imported
        ? readingGuide() +
          inputText("original", editor.imported, "Texto do currículo") +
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
      btn("guideWork", svg(MessageCircle) + "Responder tocando") +
      btn(
        "record:experience:start",
        svg(BriefcaseBusiness) + "Informar empresa e cargo",
      ) +
      next("suggest", "Ver sugestão");
  } else if (editor.step === "tap") {
    const index = groupIndex(
      editor.activityArea || guidance(editor.data, editor.goal).area,
    );
    s +=
      title("O que você fazia?") +
      '<label>Ver atividades por área<select id="activityArea">' +
      activityGroups
        .map(
          ({ name }, i) =>
            '<option value="' +
            i +
            '"' +
            (index === i ? " selected" : "") +
            ">" +
            esc(name) +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      '<div class="activityFind"><label>Buscar em todas as áreas<input id="activitySearch" type="search" autocomplete="off" maxlength="80" placeholder="Ex.: marcava consultas"></label><button data-action="clearSearch" hidden aria-label="Limpar busca">' +
      svg(X) +
      "</button></div>" +
      '<small id="pickedCount" role="status">' +
      pickCount() +
      "</small>" +
      '<div id="activities">' +
      activityOptions(index) +
      "</div>" +
      field("place", "Onde trabalhou? (opcional)", "Ex.: Loja do Centro") +
      field("duration", "Por quanto tempo? (opcional)", "Ex.: 2 anos") +
      next("suggest", "Ver sugestão");
  } else if (editor.step === "suggest") {
    const choices = variations();
    const canSwitch = wording(choices, editor.proposal, "other");
    s +=
      title("Olha como ficou") +
      '<div class="panel"><small>Você escreveu</small>' +
      rich(editor.raw, esc) +
      "</div>" +
      formatChoices(choices) +
      '<div class="panel suggest" aria-live="polite"><b>Sugestão do Dobli</b>' +
      rich(editor.proposal, esc) +
      "</div>" +
      (canSwitch
        ? btn("wording:other", svg(Sparkles) + "Outra sugestão", "anotherDraft")
        : "") +
      "<p>" +
      reviewNote(choices, editor.raw, editor.proposal) +
      "</p>" +
      rememberText +
      '<div class="row buttons">' +
      next("accept", svg(Check) + "Aceitar") +
      btn("edit", svg(PenLine) + "Editar") +
      "</div>" +
      btn("original", "Manter original");
  } else if (editor.step === "edit") {
    s +=
      title("Ajuste o texto") +
      inputText("proposal", editor.proposal, "Sua experiência") +
      rememberText +
      next("accept", "Aceitar minha versão") +
      btn("original", "Manter original");
  } else if (editor.step === "profile") {
    s =
      top(2) +
      title("Como te apresentamos?") +
      field("name", "Seu nome", "Nome e sobrenome") +
      field(
        "role",
        editor.goal === "first"
          ? "Área de interesse (opcional)"
          : "Profissão ou área",
        "Escolha abaixo ou escreva",
      ) +
      '<div class="careerOptions">' +
      careers(editor.data, "role") +
      "</div>" +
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
      goalCard() +
      (editor.portfolio
        ? ""
        : btn(
            "analyzeJob",
            svg(BriefcaseBusiness) + "Analisar vaga",
            "jobOpen",
          )) +
      field("email", "E-mail") +
      field("contact", "Telefone ou WhatsApp") +
      field("city", "Cidade") +
      field("bio", "Resumo", "Conte um pouco sobre você", true) +
      btn("buildSummary", svg(Sparkles) + "Montar meu resumo", "buildSummary") +
      recordGroup(
        editor.data,
        "experience",
        field(
          "experience",
          "Experiência",
          "Empresa, período e atividades",
          true,
        ),
      ) +
      btn("write", "Escrever outra experiência") +
      recordGroup(
        editor.data,
        "education",
        field("education", "Formação", "Curso, escola e ano", true),
      ) +
      recordGroup(
        editor.data,
        "courses",
        field("courses", "Cursos", "Um por linha", true),
      ) +
      recordGroup(
        editor.data,
        "certificates",
        field("certificates", "Certificados", "Nome e ano", true),
      ) +
      recordGroup(
        editor.data,
        "skills",
        field(
          "skills",
          "Habilidades",
          "Uma por linha. Ex.: Excel – Avançado",
          true,
        ),
      ) +
      recordGroup(
        editor.data,
        "languages",
        field("languages", "Idiomas", "Um por linha", true),
      ) +
      field(
        "projects",
        "Projetos e trabalhos",
        "Descreva seus projetos",
        true,
      ) +
      btn("import", svg(FileText) + "Atualizar com outro currículo") +
      btn("checkData", "Revisar informações") +
      next("social", "Conferir redes e área");
  } else if (editor.step === "pictures") {
    s +=
      title("Mostre seus trabalhos") +
      (editor.portfolio && (editor.data.role || editor.data.area || editor.goal)
        ? '<p class="workPrompt">' +
          esc(guidance(editor.data, editor.goal).project) +
          "</p>"
        : "") +
      workManager(editor.data) +
      (editor.data.gallery.length < 12
        ? btn("gallery", svg(ImagePlus) + "Escolher fotos") +
          btn("projectPDF", svg(FileText) + "Adicionar páginas de PDF")
        : "<small>Você chegou a 12 fotos. Remova uma foto avulsa para liberar espaço.</small>") +
      '<p id="progress"></p>' +
      (reviewJump?.key === "workGroups"
        ? ""
        : next(editor.history.at(-1) === "social" ? "back" : "profile"));
  } else if (editor.step === "social") {
    s =
      top(2) +
      title("Qual é a sua área?") +
      '<div class="careerOptions">' +
      careers(editor.data, "area") +
      "</div>" +
      field("linkedin", "LinkedIn", "linkedin.com/in/...") +
      "<h2>Onde te encontram?</h2>" +
      networks(editor.data) +
      field("networks", "Endereços, um por linha", "https://...", true) +
      btn(
        "pictures",
        svg(ImagePlus) + "Trabalhos (" + editor.data.gallery.length + ")",
      ) +
      next("models", "Ver modelos");
  } else if (editor.step === "models") {
    const list = editor.portfolio ? [] : ordered(),
      m = cardFor(editor.model);
    const favorites = new Set(lib.state().favorites);
    const original = selected();
    const displayName = (id, name) => {
      const pinned = editionFor(editor.portfolio, id);
      return pinned.version !== design(editor.portfolio, id).version
        ? pinned.name + " · v" + pinned.version
        : name;
    };
    s =
      top(3) +
      '<div class="liveTitle">' +
      title("Prévia ao vivo") +
      btn("customize", svg(Settings) + "Ajustes", "stageSettings") +
      '</div><div class="liveBar">' +
      '<div class="kindSwitch" role="group" aria-label="Tipo de documento">' +
      ["Portfólio", "Currículo"]
        .map((kind, i) => {
          const current = editor.portfolio === (i === 0);
          return (
            '<button type="button" aria-pressed="' +
            current +
            '" ' +
            (current
              ? "disabled"
              : 'data-action="convert" aria-label="Criar ' +
                kind +
                ' com estes dados"') +
            ">" +
            kind +
            "</button>"
          );
        })
        .join("") +
      '</div><span class="liveBadge">' +
      pose("aceno") +
      "Atualiza na hora</span></div>";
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
        '<div class="row buttons siteMode">' +
        btn("webView", "Site", editor.pdfView ? "" : "chosen") +
        btn("pdfView", "PDF", editor.pdfView ? "chosen" : "") +
        "</div>";
    const optionsList = editor.portfolio
      ? catalog.filter((x) => x.portfolio)
      : list;
    const shortList =
      optionsList.length > 180 ? around(optionsList, original.id) : optionsList;
    const select = editor.portfolio
      ? '<select id="chooseSite" aria-label="Escolher modelo de site">'
      : '<select id="cvName" aria-label="Escolher currículo">';
    s +=
      '<div class="paperStage"><div class="currentDesign">' +
      btn("favorite", svg(Heart), "heart") +
      '<label class="modelLabel"><span>Modelo atual: <b aria-live="polite">' +
      esc(displayName(original.id, original.name)) +
      "</b></span>" +
      svg(ChevronDown) +
      select +
      shortList
        .map(
          ({ name, id }) =>
            '<option value="' +
            id +
            '" ' +
            (id === original.id ? "selected" : "") +
            ">" +
            (favorites.has((editor.portfolio ? "site-" : "cv-") + id)
              ? "♥ "
              : "") +
            esc(displayName(id, name)) +
            "</option>",
        )
        .join("") +
      (shortList !== optionsList
        ? '<option value="more">Buscar em todos os modelos</option>'
        : "") +
      '</select></label></div><div class="stageBody"><div id="preview" aria-busy="true"></div>' +
      loadingCard() +
      "</div>" +
      btn("zoom", svg(Maximize2) + "Ampliar visualização", "expandPreview") +
      '</div><div class="stripHeading"><b>Modelos disponíveis</b><small>Deslize para ver mais. Toque para experimentar.</small></div><div class="rail" aria-label="Modelos disponíveis">' +
      (editor.portfolio
        ? around(
            catalog.filter((x) => x.portfolio),
            editor.theme,
          ).map(({ name, id: i }) =>
            btn(
              "theme:" + i,
              (editor.pdfView ? '<span class="thumb"></span>' : "") +
                esc(displayName(i, name)),
              "choice " + (i === editor.theme ? "active" : ""),
            ),
          )
        : around(list, editor.model).map((entry) => {
            const style = styleFor(false, entry.id);
            const o = style.version === entry.version ? entry : style.print;
            const tone = formatFor(editor.custom, style).color || o.color;
            return btn(
              "model:" + o.id,
              '<span class="thumb" style="--color:#' +
                colors[tone] +
                ";background:" +
                (o.side
                  ? "linear-gradient(" +
                    (o.side > 0 ? 90 : 270) +
                    "deg,#" +
                    colors[tone] +
                    "55 " +
                    Math.abs(o.side) +
                    "%,white 0)"
                  : "white") +
                '"></span>' +
                esc(displayName(o.id, o.name)),
              "choice " + (o.id === editor.model ? "active" : ""),
            );
          })
      ).join("") +
      "</div>" +
      '<div class="row buttons modelOptions">' +
      btn("recommend", svg(Sparkles) + "Sugestões") +
      btn("collections", "Novas famílias") +
      "</div>" +
      reviewButton() +
      btn("browse", "Buscar, filtrar e ver favoritos") +
      (editor.portfolio ? btn("visibility", "Escolher o que mostrar") : "") +
      btn("compare", "Comparar com o anterior") +
      btn("details", "Alterar meus dados") +
      '<div class="sticky">' +
      next("export", "Usar este modelo") +
      "</div>";
  }
  if (editorSteps.includes(editor.step)) {
    checkpoint();
    if (editor.step === "export")
      s = finishScreen({
        editor,
        svg,
        btn,
        manageOnline: PUBLICATION_ENABLED && !!account,
        findWorkButton,
        report: reportFor(editor),
      });

    if (editor.step === "publish")
      s =
        top(4) +
        linkScreen({
          editor,
          svg,
          btn,
          manageOnline: PUBLICATION_ENABLED && !!account,
          canPublish: !!PUBLISH_URL,
        });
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
  if (editorSteps.includes(editor.step))
    s +=
      '<button type="button" data-action="retrySave" hidden>' +
      svg(ArchiveRestore) +
      "Tentar salvar de novo</button>" +
      '<button type="button" data-action="rescue" hidden>' +
      svg(FileKey) +
      "Salvar uma cópia de emergência</button>";
  if (canSpeak(editor.step))
    s = s.replace(
      "</header>",
      "</header>" + btn("listen", "Ouvir orientações"),
    );
  if (canSpeak(editor.step) && !s.includes('data-action="listen"'))
    s += btn("listen", "Ouvir orientações");
  if (["home", "documents", "help"].includes(editor.step))
    s += tabs(editor.step, svg);
  root.innerHTML = s;
  enhance(root);
  reviewTarget();
  updateTravel();
  localStatus();
  root.dataset.screen = editor.step;
  if (editor.step === "cloud") identity.bind();
  if (editor.step === "social" && !editor.portfolio) {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 75));
    idle(() => {
      if (rev === revision) {
        warmPrint();
        warmReader().catch(() => {});
      }
    });
  }
  if (editor.step === "models") {
    const rail = document.querySelector(".rail"),
      active = rail.querySelector(".active");
    rail.scrollLeft =
      active.offsetLeft - rail.offsetLeft - rail.clientWidth / 2 + 64;
    syncHeart();
    active.setAttribute("aria-current", "true");
    const primary = preview(rev);
    miniatureObserver = observeSamples(rail, rev, primary);
  }
  if (editor.step === "publish" && editor.link) {
    if (!editor.outdated)
      QR.toDataURL(editor.link, { width: 560, margin: 4 })
        .then((x) => {
          if (rev === revision) document.querySelector("#qr").src = x;
        })
        .catch(() => {
          if (rev === revision)
            notice("Não foi possível gerar o QR code. Copie o link.");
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
    formatFor(editor.custom, activeStyle()),
  );
}
// Reuse a completed inspection only for the same generated bytes.
const inspections = new WeakMap();
async function inspectBytes(bytes) {
  if (inspections.has(bytes)) return inspections.get(bytes);
  const check = (async () => {
    const doc = await openPDF(bytes.slice());
    try {
      return await inspectPDF(doc);
    } finally {
      await doc.destroy();
    }
  })();
  inspections.set(bytes, check);
  try {
    return await check;
  } catch (error) {
    inspections.delete(bytes);
    throw error;
  }
}
async function checkPrint(exporting = false) {
  const rev = revision;
  const button = root.querySelector('[data-action="reviewPrint"]');
  if (
    !exporting &&
    (button?.disabled || document.querySelector("dialog[open]"))
  )
    return;
  if (button) {
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
  }
  let result;
  try {
    const bytes =
      editor.fileBytes ||
      (await (editor.portfolio ? makePrint() : pdfFor(editor.model)));
    if (rev !== revision) return false;
    result = await inspectBytes(bytes);
    if (rev !== revision) return false;
    editor.fileBytes = bytes;
  } catch (error) {
    if (exporting) throw error;
    if (rev === revision) return dataReview({ error: true });
    return false;
  } finally {
    if (button) {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }
  if (!exporting) {
    if (!document.querySelector("dialog[open]")) return dataReview(result);
    return false;
  }
  if (!result.warnings.length) return true;
  return !!(await ask(
    "Revisão do PDF",
    "<p>" +
      result.pages +
      (result.pages === 1 ? " página A4" : " páginas A4") +
      "</p>" +
      result.warnings.map((t) => "<p>" + esc(t) + "</p>").join("") +
      "<small>Confira também as imagens e os dados na prévia.</small>",
    "Continuar assim",
  ));
}
function clearFieldHint() {
  root.querySelector("#fieldHint")?.remove();
  root
    .querySelector("[aria-describedby=fieldHint]")
    ?.removeAttribute("aria-describedby");
}
function goalCard() {
  const guide = guidance(editor.data, editor.goal);
  return `<details class="goalCard" ${editor.goal ? "open" : ""}>
    <summary>${svg(Sparkles)}<span>O que quer destacar?<small>${goals[editor.goal] || "Ver perguntas para me ajudar"}</small></span>${svg(ChevronRight)}</summary>
    <div class="chips" role="group" aria-label="Objetivo deste documento">
    ${Object.entries(goals)
      .map(([key, label]) => {
        const on = key === editor.goal;
        return `<button type="button" data-action="goal:${key}" aria-pressed="${on}" class="${on ? "chosen" : ""}">${on ? svg(Check) : ""}${label}</button>`;
      })
      .join("")}</div>
    <small>Essa escolha só orienta as sugestões. Ela fica fora do documento.</small>
    <div class="goalPrompts" aria-live="polite"><b>${guide.area ? "Ideias para " + esc(guide.area) : "Ideias para começar"}</b>
    ${guide.questions.map(([key, question]) => btn("prompt:" + key, "<span>" + esc(question) + "<small>Ir para " + esc(key === "projects" ? "projetos" : key === "bio" ? "resumo" : kinds[key].label.toLowerCase()) + "</small></span>" + svg(ArrowRight))).join("")}</div></details>`;
}
function recommend() {
  const data = visibleData(),
    large = (data.experience || "").length > 600;
  const kind = editor.portfolio;
  const guide = guidance(data, editor.goal);
  const target = kind
    ? guide.siteCategory || design(true, guide.site).category
    : guide.cv;
  const style = activeStyle(),
    format = formatFor(editor.custom, style);
  const currentColor =
    format.color || style.defaults?.color || (!kind && style.print.color);
  const context = [guide.area, goals[editor.goal]].filter(Boolean).join(" · ");
  const focus =
    kind && data.gallery?.length
      ? "Destaque para seus trabalhos."
      : editor.goal === "first"
        ? kind
          ? "Conte o que aprendeu nos projetos."
          : "Priorize seus estudos e projetos."
        : editor.goal === "change"
          ? "Mostre habilidades úteis na nova área."
          : !kind && large
            ? "Mais espaço para contar sua trajetória."
            : "";
  const favorites = new Set(lib.state().favorites);
  const candidates = catalog
    .filter((x) => x.portfolio === kind)
    .map((entry) => {
      const x = editionFor(kind, entry.id);
      const reasons = [];
      let rank = 0;
      if (x.goals?.includes(editor.goal)) {
        rank += 7;
        reasons.push(
          editor.goal === "first"
            ? "Para o primeiro emprego"
            : "Destaca sua trajetória",
        );
      }
      if (guide.area && x.areas?.includes(guide.area)) {
        rank += 5;
        reasons.push("Combina com " + guide.area);
      }
      if (kind && data.gallery?.length && x.category === "Galeria") {
        rank += 3;
        reasons.push("Valoriza suas fotos");
      }
      if (kind && x.id === guide.site && x.category === target) rank += 3;
      if (!kind && editor.goal === "first" && x.category === "Simples e Seguro")
        rank += 4;
      if (x.category === target) {
        rank += 6;
        if (!kind && target === "Primeiro Emprego")
          reasons.push("Formação em destaque");
      }
      if (!kind) {
        const m = entry.version === x.version ? cardFor(x.id) : x.print;
        if (large && !m.side && m.style !== "grid") {
          rank += 5;
          reasons.push("Mais espaço para experiências");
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
      if (favorites.has(x.key)) {
        rank += 2;
        reasons.push("Entre seus favoritos");
      }
      if (kind) return { x, rank, reasons };
      const original = entry.version === x.version ? cardFor(x.id) : x.print;
      const color = formatFor(editor.custom, x).color || original.color;
      const card = { ...original, color };
      rank +=
        affinity(card, guide.area) *
        (editor.goal === "first" || editor.goal === "change" ? 0.5 : 1);
      if (editor.goal === "first" && x.category === "Primeiro Emprego")
        rank += 10;
      return { x, rank, reasons, card };
    })
    .sort((a, b) => b.rank - a.rank)
    .filter((c) => c.x.key !== style.key);
  const choices = kind ? candidates.slice(0, 3) : varied(candidates);

  const dialog = document.createElement("dialog");
  dialog.className = "review suggestions";
  dialog.innerHTML =
    "<h2>Modelos para você</h2>" +
    (context ? "<p>" + esc(context) + "</p>" : "") +
    "<small>" +
    (focus ? focus + " " : "") +
    "Toque para ver com seus dados.</small>" +
    choices
      .map(({ x, reasons, card }) =>
        opt(
          "try:" + x.id,
          Sparkles,
          esc(x.name),
          esc(
            [
              designFeature(x),
              ...(card ? [palette[card.color]] : []),
              ...reasons,
            ].join(" · "),
          ),
        ),
      )
      .join("") +
    '<div class="colorGuide"><b>Cor para ' +
    esc(style.name) +
    "</b>" +
    btn(
      "useColor",
      '<i style="background:#' +
        colors[guide.color] +
        '"></i>' +
        (currentColor === guide.color ? "Cor atual · " : "Usar ") +
        palette[guide.color],
    ) +
    "</div>" +
    "<button>Fechar</button>";
  if (currentColor === guide.color)
    dialog.querySelector('[data-action="useColor"]').disabled = true;
  dialog.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    dialog.close();
    if (b.dataset.action === "useColor") {
      if (activeStyle() !== style || editor.step !== "models") return;
      editor.custom = saveFormat(editor.custom, style, {
        ...format,
        color: guide.color,
      });
      editor.fileBytes = null;
      clearPreviews();
      return render();
    }
    const id = b.dataset.action?.split(":")[1];
    if (id !== undefined) {
      editor.filter = editor.subfilter = "";
      act((kind ? "theme:" : "model:") + id);
    }
  };
  dialog.querySelectorAll(".option").forEach((b) => {
    b.dataset.model = b.dataset.action.split(":")[1];
    b.querySelector("i").outerHTML =
      '<i class="miniCover" aria-hidden="true"><span class="thumb"></span></i>';
  });
  document.body.append(dialog);
  dialog.showModal();
  const watch = observeSamples(dialog);
  dialog.onclose = () => {
    watch.disconnect();
    dialog.remove();
  };
}
function loadingCard() {
  return (
    '<div class="previewLoad" role="status">' +
    pose("aceno") +
    logo +
    "<strong>Montando sua prévia…</strong></div>"
  );
}
async function preview(rev) {
  disposePreview?.();
  disposePreview = undefined;
  const el = document.querySelector("#preview");
  const actions = root.querySelectorAll(
    '[data-action="zoom"],[data-action="export"]',
  );
  el.setAttribute("aria-busy", "true");
  for (const button of actions) button.disabled = true;
  const ready = () => {
    if (rev !== revision) return;
    el.setAttribute("aria-busy", "false");
    const shown = el.querySelector("canvas,iframe");
    for (const button of actions) button.disabled = !shown;
  };
  try {
    if (editor.portfolio && !editor.pdfView) {
      const f = document.createElement("iframe");
      f.title = "Prévia de " + activeStyle().name;
      f.setAttribute("sandbox", "allow-scripts");
      const html = await currentSite();
      if (rev !== revision) return;
      const page = previewPage(html);
      // Avoid copying multi-megabyte attributes through the browser's srcdoc
      // path. The native WebView allowlist accepts srcdoc, not blob navigation.
      if (!native && page.length >= 512 * 1024) {
        const handle = URL.createObjectURL(
          new Blob([page], { type: "text/html;charset=utf-8" }),
        );
        f.src = handle;
        disposePreview = () => URL.revokeObjectURL(handle);
      } else f.srcdoc = page;
      f.addEventListener("load", ready, { once: true });
      el.replaceChildren(f);
      return;
    }
    editor.fileBytes = null;
    if (!editor.portfolio && !cache.get(editor.model)?.bytes) {
      // Let the paper and status paint before starting a cold renderer.
      await new Promise((done) =>
        requestAnimationFrame(() => setTimeout(done, 0)),
      );
      if (rev !== revision) return;
    }
    const bytes = await (editor.portfolio ? makePrint() : pdfFor(editor.model));
    if (rev !== revision) return;
    editor.fileBytes = bytes;
    await new Promise((resolve) => {
      disposePreview = mountPages(el, bytes, false, () => {
        ready();
        resolve();
      });
    });
  } catch (e) {
    if (rev !== revision) return;
    console.error(e);
    ready();
    el.textContent =
      "Não consegui gerar a prévia. Confira os dados ou tente outro modelo.";
  }
}
let reading = null;
// Keystrokes are already queued on input. Never create another revision or
// submit a consent dialog on backgrounding. Finish only the current PDF page.
function pauseWork() {
  if (reading?.pdf && reading.rev === revision) reading.paused = true;
  clearPreviews();
  releaseIdlePrint();
  stopSpeech();
}
window.dobliPause = pauseWork;
window.addEventListener("pagehide", pauseWork);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseWork();
});
window.addEventListener("beforeunload", (event) => {
  if (lib.state().status !== "saving" && !lib.hasUnsavedDraft()) return;
  event.preventDefault();
  event.returnValue = true;
});
async function files(kind) {
  const opened = revision;
  const picker = document.createElement("input");
  picker.type = "file";
  picker.multiple = kind === "gallery";
  picker.accept =
    kind === "read"
      ? "application/pdf,image/*,.txt,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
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
            ? pose("escrever") +
              esc(t) +
              (kind === "read" && reading?.pdf
                ? btn("pauseRead", "Pausar após esta página")
                : "")
            : "";
      };
    try {
      const file = picker.files[0];
      if (!file || reading?.rev === revision) return;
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
        let info = null;
        const value = await read(file, progress, {
          preview: (source) => checkPhoto(source, editor.portfolio),
          review: (report) => {
            info = report;
          },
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
        if (value === null) {
          progress("");
          return;
        }
        if (!value.trim())
          throw Error("Não encontrei texto. Tente outra foto.");
        if (retain && !(await archiveFile(file))) {
          if (revision !== rev) return;
          progress("");
          if (editor.importJob) render();
          return notice(
            "Não consegui guardar o arquivo. Confira o espaço e tente de novo.",
          );
        }
        if (revision !== rev) return;
        editor.importJob = null;
        editor.imported = value;
        editor.readingInfo = info;
      } else if (kind === "photo") {
        pending.push(await jpeg(file, true));
      } else if (kind === "gallery") {
        if (picker.files.length > 12 - editor.data.gallery.length)
          return notice(
            "Escolha até " +
              (12 - editor.data.gallery.length) +
              " fotos desta vez.",
          );
        for (const f of picker.files) {
          if (rev !== revision) return;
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
            if (rev !== revision) return;
            progress("Adicionando página " + i);
            let c = await raster(
              doc,
              i,
              Math.min(
                1.4,
                1500 / (await doc.getPage(i)).getViewport({ scale: 1 }).height,
              ),
            );
            try {
              if (rev !== revision) return;
              pending.push(compress(c));
            } finally {
              c.width = c.height = 0;
            }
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
          "<p>" +
            (kind === "photo"
              ? "Confira a foto de perfil."
              : editor.data.workGroups
                ? "As fotos avulsas ficam fora da prévia até você incluí-las em um projeto."
                : "As imagens ficarão na galeria simples e entrarão na prévia.") +
            '</p><div class="photos">' +
            pending
              .map((src) => '<img alt="Prévia" src="' + src + '">')
              .join("") +
            "</div>",
          "Confirmar seleção",
        );
        if (!ok || revision !== rev) return;
        if (kind === "photo") editor.data.photo = pending[0];
        else editor.data.gallery = [...editor.data.gallery, ...pending];
        editor.fileBytes = null;
        clearPreviews();
      }
      render();
      if (kind === "read")
        root
          .querySelector(".readOrder,.readCheck,#original")
          ?.scrollIntoView({ block: "start" });
    } catch (e) {
      if (rev !== revision) return;
      progress("");
      if (editor.importJob) render();
      notice(
        lib.failure(editor.current)
          ? statusText[lib.failure(editor.current)]
          : reading?.paused
            ? editor.importJob
              ? "Leitura pausada. Você pode retomar com o mesmo PDF."
              : "Leitura interrompida. Escolha o PDF de novo."
            : /^(Escolha|Use um arquivo|Não foi possível salvar)/.test(
                  e.message,
                )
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
  const rev = revision;
  const feedback = root.querySelector("#fileFeedback");
  const reportFile = (text) => {
    if (!feedback || revision !== rev) return;
    feedback.hidden = false;
    feedback.textContent = text;
    feedback.scrollIntoView({ block: "nearest" });
  };
  if (root.hasAttribute("data-saving")) return;
  root.dataset.saving = String(rev);
  try {
    if (isPdf && !(await checkPrint(true))) return;
    if (rev !== revision) return;
    reportFile(isPdf ? "Preparando seu PDF…" : "Preparando seu site…");
    const content = isPdf ? editor.fileBytes : await currentSite();
    if (rev !== revision) return;
    if (native) {
      let value = content;
      if (isPdf) {
        let bin = "";
        for (let i = 0; i < content.length; i += 8192)
          bin += String.fromCharCode(...content.subarray(i, i + 8192));
        value = btoa(bin);
      }
      reportFile(
        sharing
          ? "Escolha WhatsApp e confirme na conversa."
          : isPdf
            ? "Escolha onde guardar o PDF."
            : "Escolha onde salvar o arquivo HTML.",
      );
      send(isPdf && !sharing ? "savePdf" : type, value);
    } else {
      const file = new File([content], "Dobli." + type, {
        type: isPdf ? "application/pdf" : "text/html",
      });
      if (
        sharing &&
        navigator.share &&
        navigator.canShare?.({ files: [file] })
      ) {
        reportFile("Escolha WhatsApp e confirme na conversa.");
        try {
          await navigator.share({ files: [file] });
          return;
        } catch (e) {
          if (e.name === "AbortError") throw e;
        }
      }
      if (rev !== revision) return;
      if (
        sharing &&
        !(await ask(
          "Enviar o PDF pelo WhatsApp",
          "<p>Este navegador não conseguiu abrir a lista de aplicativos. Baixe o PDF e anexe o arquivo na conversa do WhatsApp.</p>",
          "Baixar PDF",
        ))
      ) {
        if (feedback) feedback.hidden = true;
        return;
      }
      if (rev === revision) downloadFile(file, feedback, sharing);
    }
  } catch (e) {
    reportFile(
      e.name === "AbortError"
        ? "Compartilhamento cancelado."
        : "Não consegui preparar o arquivo. Tente de novo ou abra o Dobli no navegador.",
    );
  } finally {
    if (root.dataset.saving === String(rev)) delete root.dataset.saving;
  }
}
root.oninput = (e) => {
  if (e.target.id === "activitySearch") return refreshPicks();
  if ((e.target.dataset.person || e.target.dataset.field) === "experience") {
    const organize = e.target
      .closest(".recordGroup")
      ?.querySelector("[data-organize]");
    if (organize) organize.hidden = !e.target.value.trim();
  }
  if (e.target.dataset.person)
    return editPerson(e.target.dataset.person, e.target.value);
  if (e.target.id === "raw") editor.raw = e.target.value;
  else if (e.target.id === "original") editor.imported = e.target.value;
  else if (e.target.id === "proposal") editor.proposal = e.target.value;
  else if (!e.target.dataset.field) return;
  if (e.target.dataset.field) {
    if (e.target.dataset.field === "role") changeRole(e.target.value);
    else editor.data[e.target.dataset.field] = e.target.value;
    editor.fileBytes = null;
  }
  if (e.formattedText) editor.data.typeset = "v1";
  checkpoint(e.smartEdit ? undefined : e.target.dataset.field || e.target.id);
  updateTravel();
};
function updateTravel() {
  for (const [i, key] of ["undo", "redo"].entries()) {
    const el = root.querySelector('[data-action="' + key + '"]');
    if (el) el.disabled = !canTravel()[i];
  }
}
root.onchange = (e) => {
  if (e.target.id === "activityArea") {
    editor.activityArea = activityGroups[+e.target.value].name;
    root.querySelector("#activitySearch").value = "";
    refreshPicks();
    checkpoint();
    updateTravel();
    return;
  }
  if (
    ["chooseSite", "cvName"].includes(e.target.id) &&
    e.target.value === "more"
  ) {
    e.target.value = selected().id;
    return act("browse");
  }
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
function applySummary(result) {
  editor.data.bio = result;
  const field = root.querySelector('[data-field="bio"]');
  field.value = result;
  field.scrollTop = 0;
  editor.fileBytes = null;
  clearPreviews();
  checkpoint();
  updateTravel();
  field.scrollIntoView({ block: "center" });
  celebrate(svg(Check));
}
async function employment() {
  if (
    !["choose", "desk", "export", "hub"].includes(editor.step) ||
    document.querySelector("dialog[open]")
  )
    return;
  const rev = revision,
    generation = lib.generation();
  const fromCurrent = editor.step === "export" && !editor.portfolio;
  const docs = fromCurrent
    ? [
        {
          id: editor.current,
          fields: editor.data,
          goal: editor.goal,
          label: editor.label,
        },
      ]
    : lib.sorted(false);
  const choice = await findWork(
    docs,
    () => rev === revision && generation === lib.generation(),
  );
  if (!choice || rev !== revision || generation !== lib.generation()) return;
  if (choice.id && !fromCurrent) {
    const doc = docs.find((x) => x.id === choice.id);
    const saved = lib.sorted(false).find((x) => x.id === choice.id);
    if (!doc || !saved || saved.updated !== doc.updated)
      return notice("O currículo mudou. Confira a versão mais recente.");
    await manage("open", choice.id);
    if (
      editor.current !== choice.id ||
      editor.portfolio ||
      generation !== lib.generation()
    )
      return;
  }
  if (choice.prepare) {
    if (!choice.id) {
      editor.portfolio = false;
      activate();
    } else if (
      fromCurrent ||
      ["export", "publish", "models"].includes(editor.step)
    ) {
      editor.step = "details";
      editor.history = ["home", "profile"];
    }
    prepareForWork = true;
    render();
    notice("Vamos preparar seu currículo agora mesmo!");
  } else if (choice.summary && choice.id === editor.current) {
    returnFromFinish();
    if (editor.step !== "details") go("details");
    if (choice.summary !== editor.data.bio) applySummary(choice.summary);
  }
}
async function act(action) {
  const [a, v] = action.split(":");
  if (switching || publishing) return;
  if (a === "findWork") return employment();
  const job = a === "analyzeJob" && !editor.portfolio;
  if ((a === "buildSummary" || job) && editor.step === "details") {
    const rev = revision;
    const result = await (job ? reviewVacancy(editor) : reviewSummary(editor));
    if (!result || rev !== revision || result === editor.data.bio) return;
    return applySummary(result);
  }
  if (a === "firstJob" && editor.step === "choose") {
    editor.goal = "first";
    return go("profile");
  }
  if (a === "goal" && editor.step === "details" && validGoal(v)) {
    editor.goal = editor.goal === v ? "" : v;
    clearFieldHint();
    const card = root.querySelector(".goalCard");
    card.outerHTML = goalCard();
    root.querySelector(".goalCard").open = true;
    root
      .querySelector('[data-action="goal:' + v + '"]')
      .focus({ preventScroll: true });
    checkpoint();
    updateTravel();
    return;
  }
  if (a === "prompt" && editor.step === "details") {
    const question = guidance(editor.data, editor.goal).questions.find(
      ([key]) => key === v,
    );
    if (!question) return;
    const target =
      root.querySelector('[data-field="' + v + '"]') ||
      root.querySelector('[data-list="' + v + '"] .recordAdd');
    if (!target) return;
    clearFieldHint();
    const hint = document.createElement("small");
    hint.id = "fieldHint";
    hint.textContent = question[1];
    target.before(hint);
    target.setAttribute("aria-describedby", "fieldHint");
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center" });
    return;
  }
  if (a === "retrySave") {
    const button = root.querySelector('[data-action="retrySave"]');
    if (!button || button.disabled) return;
    button.disabled = true;
    const rev = revision;
    document.querySelector("#toast")?.remove();
    const ok = await lib.retryDraft(editor.current);
    if (rev !== revision) return;
    button.disabled = false;
    if (!ok)
      notice(statusText[lib.failure(editor.current)] || statusText.error);
    return;
  }
  if (
    ["home", "desk", "copyProfile", "hub"].includes(a) &&
    editorSteps.includes(editor.step) &&
    !(await leaveDraft())
  )
    return;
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
  if (a === "order" && editor.readingInfo?.other) {
    const info = editor.readingInfo;
    const sourceOrder = v === "source";
    if (sourceOrder === info.sourceOrder) return;
    if (!editor.imported.trim())
      return notice("Use Desfazer para recuperar o texto apagado.");
    editor.readingInfo = { ...info, sourceOrder, other: editor.imported };
    editor.imported = info.other;
    const y = scrollY;
    render();
    scrollTo(0, y);
    root
      .querySelector(".readOrder [aria-pressed=true]")
      ?.focus({ preventScroll: true });
    return;
  }
  if (a === "locate") {
    const input = root.querySelector("#original");
    const term = editor.readingInfo?.uncertain?.[Number(v)];
    if (!term || !input) return;
    const index = input.value.indexOf(term);
    if (index < 0) return notice("Você já alterou esse trecho.");
    input.focus();
    input.setSelectionRange(index, index + term.length);
    input.scrollIntoView({ block: "center" });
    return;
  }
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
  if (a === "tab") {
    if (v === editor.step || !["home", "documents", "help"].includes(v)) return;
    if (v === "home") return home();
    editor.portfolio = false;
    editor.history = ["home"];
    editor.step = v;
    return render();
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
  if (a === "work") {
    const profile = editor.step === "personal";
    if (!profile && editor.step !== "pictures") return;
    const data = profile ? profileDraft() : editor.data,
      rev = revision;
    const result = await editWork(
      data,
      action,
      profile,
      lib.state().sync[profile ? "profile" : editor.current]?.enabled,
      !profile && editor.portfolio,
    );
    if (!result || rev !== revision) return;
    Object.assign(data, result);
    if (reviewJump?.key === "workGroups" && !profile) {
      reviewJump.index = undefined;
      reviewJump.msg = "Confira a seleção de projetos antes de compartilhar.";
    }
    if (!profile) {
      editor.fileBytes = null;
      clearPreviews();
    }
    const folds = [...root.querySelectorAll("details.fold")].map((f) => f.open),
      y = scrollY;
    render();
    root
      .querySelectorAll("details.fold")
      .forEach((f, i) => (f.open = folds[i]));
    scrollTo(0, y);
    const target =
      v === "new"
        ? root.querySelector(".workCard:last-of-type")
        : root.querySelector(".workManager");
    target?.scrollIntoView({ block: "nearest" });
    return;
  }
  if (a === "record") {
    const [, key, op, index] = action.split(":");
    const profile = editor.step === "personal";
    if (!["details", "personal", "write"].includes(editor.step)) return;
    const data = profile ? profileDraft() : editor.data;
    const rev = revision;
    const rows = await changeRecord(
      data,
      key,
      op,
      +index,
      editor.portfolio,
      profile,
      op === "start" ? editor.raw : "",
    );
    if (!rows || rev !== revision) return;
    setRecords(data, key, rows);
    if (!profile) {
      if (rows.formattedText) data.typeset = "v1";
      editor.fileBytes = null;
      clearPreviews();
    }
    if (op === "start") {
      editor.raw = editor.proposal = "";
      editor.picked = [];
      editor.activityArea = "";
      delete editor.data.place;
      delete editor.data.duration;
      if (editor.history.at(-1) === "details") return window.goBack();
      editor.step = "profile";
      return render();
    }
    const folds = [...root.querySelectorAll("details.fold")].map((d) => d.open);
    const y = scrollY;
    render();
    root
      .querySelectorAll("details.fold")
      .forEach((d, i) => (d.open = folds[i]));
    scrollTo(0, y);
    const group = root.querySelector('[data-list="' + key + '"]');
    const target =
      op === "new" ? group.querySelector("article:last-of-type") : group;
    (target || group).scrollIntoView({ block: "nearest" });
    return;
  }
  if (a === "checkData") return dataReview();
  if (a === "returnReview") return revisit();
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
    editor.data = { ...x.fields, ...media, typeset: "v1" };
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
    if (data) editor.data = { ...data, typeset: "v1" };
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
        scanPreview: (source) => checkPhoto(source, editor.portfolio),
        importText: (text, info) => {
          editor.readingInfo = info;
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
    "rememberLogin profileBackup removeAccount version archive new library reuse source open clone applyParts rename forget trash reinstate purge importLocal exportLocal rescue cloud refresh backup erase recover logout favorite"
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
    if (lib.all().length || lib.state().profile || lib.state().trash.length)
      editor.step = "desk";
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
    removeWorkPhoto(editor.data, +v);
    editor.fileBytes = null;
    clearPreviews();
    return render();
  }
  if (a === "removePhoto") {
    if (!(await ask("Remover a foto?", "", "Remover"))) return;
    delete editor.data.photo;
    return render();
  }
  if (a === "extract") {
    editor.imported = document.querySelector("#original").value;
    const skipped = [];
    const uncertain = new Set();
    const proposed = extract(editor.imported, skipped, uncertain);
    if (!Object.keys(proposed).length)
      return notice(
        skipped.length
          ? "Encontrei apenas dados pessoais que não entram na sugestão."
          : "Escreva ou envie um texto.",
      );
    const rev = revision;
    const approved = await reviewImport(
      proposed,
      editor.data,
      editor.portfolio,
      lib.state().sync[editor.current]?.enabled,
      skipped.length,
      uncertain,
    );
    if (!approved || rev !== revision) return;
    if (approved.formattedText) editor.data.typeset = "v1";
    editor.fileBytes = null;
    clearPreviews();
    for (const [key, value] of Object.entries(approved))
      if (Array.isArray(value)) setRecords(editor.data, key, value);
      else if (key === "role") changeRole(value);
      else setText(editor.data, key, value);
    editor.imported = "";
    editor.readingInfo = null;
    if (editor.history.at(-1) === "details" && !approved.name && !approved.role)
      return window.goBack();
    return go("profile");
  }
  if (a === "example") {
    const rev = revision;
    if (
      editor.raw.trim() &&
      editor.raw !== example &&
      !(await ask(
        "Testar com o exemplo?",
        "<p>O exemplo vai substituir o texto que você digitou.</p>",
        "Usar exemplo",
      ))
    )
      return;
    if (revision !== rev) return;
    editor.raw = document.querySelector("#raw").value = example;
    document.querySelector("#raw").dispatchEvent(new Event("refreshHelp"));
    checkpoint();
    return;
  }
  if (a === "guideWork") {
    const rev = revision;
    if (
      editor.raw.trim() &&
      !(await ask(
        "Responder tocando?",
        "<p>Ao pedir a sugestão, as atividades escolhidas vão substituir o texto que você digitou.</p>",
        "Escolher atividades",
      ))
    )
      return;
    if (revision === rev) go("tap");
    return;
  }
  if (a === "clearSearch" && editor.step === "tap") {
    const input = root.querySelector("#activitySearch");
    input.value = "";
    refreshPicks();
    input.focus();
    return;
  }
  if (a === "pick") {
    if (!activityGroups.some((g) => g.items.includes(v))) return;
    editor.picked = editor.picked.includes(v)
      ? editor.picked.filter((x) => x !== v)
      : [...editor.picked, v];
    refreshPicks(action);
    checkpoint();
    updateTravel();
    return;
  }
  if (a === "suggest") {
    if (editor.step === "tap") {
      const pick = guidedText();
      if (!pick) {
        const count = root.querySelector("#pickedCount");
        count.textContent = "Marque pelo menos uma atividade.";
        count.scrollIntoView({ block: "center" });
        return;
      }
      editor.raw = pick.original;
      editor.proposal = pick.sentence;
    } else {
      editor.raw = document.querySelector("#raw").value.trim();
      if (!editor.raw) return notice("Conte uma atividade para continuar.");
      editor.proposal = suggest(editor.raw);
    }
    return go("suggest");
  }
  if (a === "wording") {
    const choices = variations();
    if (editor.step !== "suggest" || !["sentence", "list", "other"].includes(v))
      return;
    const changed = wording(choices, editor.proposal, v);
    if (!changed || changed === editor.proposal) return;
    editor.proposal = changed;
    const card = root.querySelector(".panel.suggest");
    card.replaceChildren(
      card.querySelector("b"),
      document.createTextNode(editor.proposal),
    );
    for (const button of root.querySelectorAll(".writingModes button"))
      button.setAttribute(
        "aria-pressed",
        String(
          wording(
            choices,
            editor.proposal,
            button.dataset.action.split(":")[1],
          ) === editor.proposal,
        ),
      );
    checkpoint();
    updateTravel();
    return;
  }
  if (["accept", "original"].includes(a)) {
    if (editor.step === "edit")
      editor.proposal = document.querySelector("#proposal").value.trim();
    const text = a === "original" ? editor.raw : editor.proposal;
    if (!text?.trim()) return notice("Escreva sua experiência.");
    if (
      root.querySelector("#rememberText")?.checked &&
      !lib.state().texts.some((x) => x.text === text)
    ) {
      const rev = revision;
      if (!(await lib.keep({ id: lib.uid(), kind: "text", text })))
        return notice("Não consegui guardar o texto.");
      if (revision !== rev) return;
    }
    const previous = editor.data.experience || "";
    if (!("\n" + previous + "\n").includes("\n" + text + "\n"))
      setText(
        editor.data,
        "experience",
        [editor.data.experience, text].filter(Boolean).join("\n"),
      );
    celebrate(svg(Check));
    editor.raw = editor.proposal = "";
    editor.picked = [];
    editor.activityArea = "";
    delete editor.data.place;
    delete editor.data.duration;
    editor.fileBytes = null;
    // The accepted suggestion is no longer pending. Undo can still recover it.
    while (
      ["suggest", "edit", "tap", "write", "picktext"].includes(
        editor.history.at(-1),
      )
    )
      editor.history.pop();
    editor.step = "profile";
    return render();
  }
  if (a === "role") {
    const value = foldText(editor.data.role) === foldText(v) ? "" : v;
    root.querySelector('[data-field="role"]').value = value;
    changeRole(value, true);
    root
      .querySelector('[data-field="role"]')
      .dispatchEvent(new Event("refreshHelp"));
    checkpoint();
    updateTravel();
    return;
  }
  if (a === "area") {
    editor.data.area = editor.data.area === v ? "" : v;
    editor.areaFromRole = false;
    editor.fileBytes = null;
    return render();
  }
  if (a === "network") return networkField(root, v);
  if (a === "details" && !validProfile())
    return notice("Informe o nome e use até 160 caracteres por campo.");
  if (a === "customize") {
    const rev = revision;
    const f = await studio({
      data: visibleData(),
      model: editor.portfolio ? printable() : printModel(),
      style: activeStyle(),
      portfolio: editor.portfolio,
      pdf: editor.pdfView,
      format: formatFor(editor.custom, activeStyle()),
      quiet: lib.state().quiet,
    });
    if (!f || revision !== rev) return;
    editor.custom = saveFormat(editor.custom, activeStyle(), f.format);
    editor.fileBytes = null;
    clearPreviews();
    render();
    return;
  }
  if (a === "recommend") return recommend();
  if (a === "reviewPrint") return checkPrint();
  if (a === "browse" || a === "collections")
    return browse(
      editor.portfolio,
      lib.state(),
      (id) => {
        if (!editor.portfolio) editor.filter = editor.subfilter = "";
        act((editor.portfolio ? "theme:" : "model:") + id);
      },
      { samples: observeSamples, collections: a === "collections", editionFor },
    );
  if (a === "visibility") {
    const keys = Object.keys(visibleKeys).filter(
      (k) =>
        editor.data[k]?.length ||
        (k === "projects" && editor.data.workGroups?.length) ||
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
              detail:
                k === "projects" && editor.data.workGroups?.length
                  ? "Desmarcar oculta também as fotos desses projetos."
                  : k === "bio"
                    ? "Confira se o resumo menciona algo que você quer ocultar."
                    : undefined,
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
      clearPreviews();
      render();
    }
    return;
  }
  if (a === "models") {
    editor.pdfView = false;
    editor.fileBytes = null;
    cache = new Map();
    if (!validSites()) return notice("Confira os endereços dos sites.");
    if (!editor.chosen) {
      editor.filter = "";
      editor.subfilter = "";
      editor.model = ordered()[0].id;
      editor.theme = guidance(visibleData(), editor.goal).site;
      editor.chosen = true;
    }
  }
  if (a === "convert" && editor.step === "models") {
    const rev = revision;
    const target = !editor.portfolio;
    const record = lib.find(editor.current);
    if (
      !record ||
      record.kind ||
      ["error", "quota", "conflict"].includes(lib.state().status)
    )
      return notice("Guarde uma cópia do original antes de continuar.");
    if (
      !(await ask(
        target ? "Criar um portfólio?" : "Criar um currículo?",
        "<p>Escolha quais informações quer aproveitar. O original ficará em Meus documentos. Nada será publicado.</p>",
        "Escolher informações",
      )) ||
      revision !== rev
    )
      return;
    if (["error", "quota", "conflict"].includes(lib.state().status))
      return notice("Guarde uma cópia do original antes de continuar.");
    source = { record, data: editor.data, target };
    return go("parts");
  }
  if (a === "pdfView" || a === "webView") {
    editor.pdfView = a === "pdfView";
    editor.fileBytes = null;
    return render();
  }
  if (a === "theme" && editor.portfolio && editor.step === "models") {
    const target = Number(v);
    if (!design(true, target) || target === editor.theme) return;
    const rail = root.querySelector(".rail");
    const previous = rail.querySelector(".active");
    const active = rail.querySelector('[data-action="theme:' + target + '"]');
    if (!active || editor.pdfView) {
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
    root.querySelector(".modelLabel b").textContent = root
      .querySelector("#chooseSite")
      .selectedOptions[0].textContent.replace(/^♥ /, "");
    if (editor.pdfView) el.replaceChildren();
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
    if (editor.model === +v) return;
    editor.fileBytes = null;
    const y = scrollY;
    editor.model = +v;
    lib.remember(selected().key);
    render();
    window.scrollTo(
      0,
      Math.min(
        y,
        document.querySelector(".paperStage").getBoundingClientRect().top +
          scrollY -
          12,
      ),
    );
    return;
  }
  if (a === "compare" && editor.step === "models") {
    const current = activeStyle(),
      portfolio = editor.portfolio,
      rev = revision;
    const pick = (id) => {
      if (rev !== revision) return;
      editor.filter = editor.subfilter = "";
      act((portfolio ? "theme:" : "model:") + id);
    };
    const replace = () =>
      browse(portfolio, lib.state(), (id) => show(styleFor(portfolio, id)), {
        samples: observeSamples,
        editionFor,
        against: current,
      });
    const show = (alternative) =>
      compareDesigns({
        current,
        alternative,
        portfolio,
        web: portfolio && !editor.pdfView,
        choose: pick,
        replace,
        print: (style) =>
          style === current && editor.fileBytes
            ? editor.fileBytes
            : printStyle(style),
        site: async (style) =>
          previewPage(
            await renderSite(
              visibleData(),
              style,
              formatFor(editor.custom, style),
            ),
          ),
      });
    return editor.previousDesign &&
      editor.previousDesign.key !== current.key &&
      editor.previousDesign.portfolio === portfolio
      ? show(editor.previousDesign)
      : replace();
  }
  if (a === "zoom") {
    if (root.querySelector('#preview[aria-busy="true"]'))
      return notice("Aguarde a prévia.");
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
    let dispose;
    if (editor.portfolio && !editor.pdfView) {
      const frame = el.querySelector("iframe");
      if (!frame) {
        dialog.remove();
        return notice("Aguarde a prévia.");
      }
      const f = frame.cloneNode();
      f.style.height = "78vh";
      holder.append(f);
    } else {
      holder.className = "zoomSheets";
      dialog.className = "zoomPreview";
      holder.insertAdjacentHTML("afterend", loadingCard());
      const loading = dialog.lastElementChild;
      dispose = mountPages(holder, editor.fileBytes, true, () =>
        loading.remove(),
      );
    }
    dialog.firstChild.onclick = () => dialog.close();
    dialog.onclose = () => {
      dispose?.();
      dialog.remove();
    };
    dialog.showModal();
    return;
  }
  if (
    a === "export" &&
    (!editor.portfolio || editor.pdfView) &&
    !editor.fileBytes
  )
    return notice("Aguarde a prévia do PDF.");
  if (a === "export") {
    if (editor.step !== "models") return;
    lib.remember(selected().key);
    if (
      !lib.state().quiet &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      if (native) send("haptic");
      else if (navigator.vibrate) navigator.vibrate(12);
    }
  }
  if (a === "share" && editor.link && !editor.outdated) {
    const rev = revision;
    const choice = await chooseShare(editor.portfolio);
    if (!choice || rev !== revision) return;
    if (choice === "link") return act("wa");
  }
  if (["pdf", "html", "share"].includes(a))
    return save(a === "share" ? "pdf" : a, a === "share");
  if (
    (a === "prepareOnline" &&
      (editor.step === "publish" ||
        (editor.step === "export" && PUBLICATION_ENABLED && account))) ||
    (a === "myPublications" &&
      editor.step === "cloud" &&
      PUBLICATION_ENABLED &&
      account)
  ) {
    const prepare = a === "prepareOnline";
    if (prepare && !editor.data.name?.trim())
      return notice("Preencha seu nome antes de preparar o link.");
    const style = prepare ? activeStyle() : null;
    const format = prepare ? formatFor(editor.custom, style) : null;
    return openPublications({
      editor: prepare ? editor : null,
      svg,
      btn,
      source: prepare ? visibleData() : null,
      make: (data) =>
        editor.portfolio
          ? renderSite(data, style, format)
          : printBytes(data, style.print, false, format),
      save: async (plan) => {
        const previous = editor.publicPlan;
        editor.publicPlan = {
          ...plan,
          kind: editor.portfolio ? "perfil" : "cv",
        };
        if (!(await checkpoint())) {
          editor.publicPlan = previous;
          return false;
        }
        render();
        notice("Proposta salva aqui. Nada foi publicado.");
        return true;
      },
      copy: (value) => copyText(value, native ? (t) => send("copy", t) : null),
      whatsapp: (address) => {
        const u = "https://wa.me/?text=" + encodeURIComponent(address);
        if (native) send("link", u);
        else window.open(u, "_blank", "noopener");
      },
      onStatus: (row) => {
        editor.publicationStatus = row || null;
        render();
      },
      celebrate: (dialog) => celebrate(svg(Send), true, dialog),
    });
  }
  if (a === "online" && !editor.portfolio) return go("publish");
  if (a === "existing") {
    const input = root.querySelector("#address");
    const address = publicAddress(input.value);
    if (!address) {
      input.focus();
      return notice(
        "Use um link HTTPS já publicado. A prévia do Dobli ainda não abre um documento.",
      );
    }
    editor.link = address;
    editor.published = editor.deleteToken = "";
    return render();
  }
  if (a === "resetLink" && !editor.deleteToken) {
    editor.link = "";
    render();
    return notice(
      "Link removido deste rascunho. O endereço original continua disponível.",
    );
  }
  const requestRev = revision;
  if (a === "export" && editor.link && editor.deleteToken) {
    const snapshot = await currentSite();
    if (requestRev !== revision) return;
    editor.outdated = editor.published !== snapshot;
  }
  if (requestRev !== revision) return;
  if (a === "confirm") {
    if (
      !editor.portfolio ||
      !PUBLISH_URL ||
      editor.link ||
      editor.step !== "publish"
    )
      return;
    const snapshot = await currentSite();
    if (requestRev !== revision) return;
    const ok = await ask(
      "Publicar este site?",
      '<p>Confira o que ficará público por 30 dias, incluindo fotos, contatos e experiências. Qualquer pessoa com o link poderá compartilhar o site.</p><iframe sandbox="" title="Site a publicar" srcdoc="' +
        esc(snapshot) +
        '"></iframe>',
      "Confirmar publicação",
    );
    if (
      !ok ||
      editor.step !== "publish" ||
      snapshot !== (await currentSite()) ||
      requestRev !== revision
    )
      return;
    const confirm = root.querySelector("[data-action=confirm]");
    if (!confirm || confirm.disabled) return;
    confirm.disabled = true;
    const stop = new AbortController();
    const timeout = setTimeout(() => stop.abort(), 30000);
    publishing = true;
    try {
      const res = await fetch(PUBLISH_URL + "/sites", {
        method: "POST",
        signal: stop.signal,
        body: snapshot,
      });
      if (!res.ok) throw Error("publicação");
      const info = await res.json();
      editor.outdated = false;
      editor.published = snapshot;
      editor.link = PUBLISH_URL + "/s/" + info.id;
      editor.deleteToken = info.token;
      celebrate(svg(Send), true);
    } catch (e) {
      if (e.name === "AbortError")
        return notice(
          "O servidor não respondeu. Não conseguimos confirmar a publicação.",
        );
      throw e;
    } finally {
      clearTimeout(timeout);
      publishing = false;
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
    if (requestRev !== revision) return;
    editor.outdated = false;
    editor.link = editor.deleteToken = editor.published = "";
    return home();
  }
  if (a === "copy") {
    const preview = !editor.link || editor.outdated;
    const text = preview
      ? "Prévia não publicada · " +
        proposal(editor.data.name, editor.portfolio, editor.publicPlan)
      : editor.link;
    if (
      preview &&
      !(await ask(
        "Copiar a prévia?",
        "<p>Este endereço ainda não abre seu documento. A cópia vai incluir o aviso de prévia. Para compartilhar agora, envie o PDF ou informe um link publicado.</p>",
        "Copiar prévia",
      ))
    )
      return;
    if (requestRev !== revision) return;
    const ok = await copyText(
      text,
      native ? (value) => send("copy", value) : null,
    );
    if (ok && requestRev === revision)
      notice(preview ? "Prévia copiada com o aviso." : "Link copiado.");
    return;
  }
  if (a === "wa") {
    if (!editor.link || editor.outdated) return;
    const u = "https://wa.me/?text=" + encodeURIComponent(editor.link);
    if (native) send("link", u);
    else window.open(u, "_blank", "noopener");
    return;
  }
  go(a);
  if (a === "export" && prepareForWork && !editor.portfolio) {
    prepareForWork = false;
    return employment();
  }
}
root.onclick = (e) => {
  const button = e.target.closest("button");
  const a = button?.dataset.action;
  if (a && !button.disabled)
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
  if (!guestPreview) {
    loadCatalog();
    monitor();
    startSync(notice);
  }
  let problem = false;
  const owner = guestPreview ? null : await cloud.resume().catch(() => {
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
  render();
  if (problem) notice("Conta não retomada. Você está no modo visitante.");
}
if (!finishPopup()) boot();
