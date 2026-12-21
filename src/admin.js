import {
  createElement,
  FileText,
  PanelsTopLeft,
  RefreshCw,
  Save,
  Send,
  Check,
  Eye,
  Undo2,
} from "lucide";
import { catalog, variant, prepareEditions, isBase } from "./catalog";
import { readNew } from "./distribution";
import { publishEdition } from "./cloud";
import { studioAccess } from "./admin-access";
import { differences, summary } from "./admin-review";
import { ask, celebrate } from "./feedback";
import { formattedSite, printBytes, inspectPDF } from "./format";
import { openPDF, raster } from "./read";
import { paperCheck } from "./paper-check";
import { esc } from "./site";
import jakarta from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2";
import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";
import sheet from "../assets/mascote.png";
import base from "./ui.css";
import css from "./admin.css";
const $ = (id) => document.getElementById(id),
  icon = (i) => createElement(i).outerHTML;
document.title = "Dobli · Estúdio de modelos";
const style = document.createElement("style");
style.textContent =
  "@font-face{font-family:Jakarta;src:url(" +
  jakarta +
  ")}@font-face{font-family:Inter;src:url(" +
  inter +
  ")}" +
  base +
  css;
document.head.append(style);
document.querySelector("main").innerHTML = `
<header><div class="brand"><i aria-hidden="true" style="background-image:url(${sheet})"></i><span class="logo">dobli</span></div>
<button id="account">Entrar no painel</button></header>
<section id="permission" aria-live="polite" hidden></section>
<div class="intro"><div><small id="counts">110 currículos · 26 portfólios</small><h1>Estúdio de modelos</h1></div>
<button id="load">${icon(RefreshCw)}Consultar catálogo</button></div>
<div class="workspace">
<section class="controls">
<div class="switch"><button id="cv" aria-pressed="true">${icon(FileText)}Currículo</button><button id="site" aria-pressed="false">${icon(PanelsTopLeft)}Portfólio</button></div>
<label>Edição<select id="edition"><option value="">Criar modelo</option></select></label>
<label>Estrutura de origem<select id="base"></select></label>
<label>Nome do modelo<input id="name" maxlength="48" value="Horizonte" autocomplete="off"></label>
<label>Cor de destaque<select id="color"><option value="green">Verde</option><option value="peach">Terracota</option><option value="ink">Tinta</option><option value="ocean">Oceano</option><option value="wine">Vinho</option></select></label>
<div class="pair"><label>Fonte<select id="font"><option value="inter">Inter</option><option value="lora">Lora</option></select></label>
<label>Espaço<select id="density"><option value="normal">Normal</option><option value="compact">Compacto</option><option value="airy">Amplo</option></select></label></div>
<div id="motionWrap">${paperCheck({ id: "motion", title: "Usar animações", checked: true, coral: true })}</div>
<button id="review" class="primary">${icon(Eye)}Conferir prévia</button>
<div class="pair"><button id="save">${icon(Save)}Guardar</button><button id="restore">${icon(Undo2)}Reabrir</button></div>
<p id="result" role="status">O rascunho fica neste navegador.</p>
<div class="release" tabindex="-1">
<b id="target">Nova versão</b>
<ul id="steps" aria-live="polite"></ul>
<button id="publish" disabled>${icon(Send)}Publicar versão</button><small id="access">Para publicar, entre com uma conta autorizada.</small></div>
</section>
<section class="preview"><div class="row"><div><small>Prévia com dados fictícios</small><h2 id="caption"></h2></div><button id="mode" hidden>Ver PDF</button></div>
<div id="stage"></div><p id="check" role="status"></p><button id="mobileReview">Conferir prévia</button></section></div>`;
const sample = {
  name: "Lia Martins",
  role: "Designer de interiores",
  city: "Recife, PE",
  email: "lia@example.org",
  bio: "Crio espaços de trabalho e de convivência. Gosto de unir luz natural, plantas e móveis que acompanham a rotina de cada pessoa.",
  experience:
    "Estúdio das Marés · 2022 a 2025\nDesenvolvi projetos residenciais, acompanhei obras e preparei desenhos técnicos.\n\nCasa Norte · 2020 a 2022\nParticipei de visitas técnicas e da seleção de materiais.",
  education:
    "Design de interiores · 2019\nCurso de iluminação residencial · 2021",
  skills: "Desenho técnico, Planejamento, SketchUp, Iluminação",
  projects:
    "Casa do Jardim — reforma de uma varanda para leitura.\nAteliê Norte — mobiliário para um pequeno estúdio.",
  gallery: [],
};
let kind = "cv",
  releases = [],
  fetching = false,
  run = 0,
  pdf = false,
  reviews = new Map(),
  pending = false,
  locked = false;
const tell = (text) => ($("result").textContent = text);
const latest = () =>
  [...releases]
    .reverse()
    .find((x) => x.kind === kind && String(x.slot) === $("edition").value);
const draft = () => ({
  kind,
  base_id: Number($("base").value),
  name: $("name").value.trim(),
  color: $("color").value,
  font: $("font").value,
  density: $("density").value,
  motion: kind === "site" && $("motion").checked,
  slot: latest()?.slot ?? null,
  previous: latest()?.version || 0,
});
const signature = () => JSON.stringify(draft());
const permission = studioAccess((sessionChanged) => {
  if (sessionChanged) {
    reviews.clear();
    run++;
    tell("O rascunho fica neste navegador.");
    preview(false);
  } else gate();
});
const mode = () => (kind === "site" && !pdf ? "site" : "pdf");
const required = () => (kind === "site" ? ["site", "pdf"] : ["pdf"]);
function ready() {
  return (
    required().every((key) => reviews.get(key) === signature()) &&
    !!differences(draft(), latest())
  );
}
function gate() {
  const row = draft(),
    current = latest();
  $("target").textContent = current
    ? "Atualizar " + current.name + " · v" + (current.version + 1)
    : "Criar modelo · v1";
  const line = (ok, label) =>
    '<li class="' +
    (ok ? "done" : "") +
    '">' +
    (ok ? icon(Check) : "<i></i>") +
    label +
    "</li>";
  $("steps").innerHTML =
    line(
      permission.allowed,
      permission.allowed ? "Conta autorizada" : "Autorização para publicar",
    ) +
    required()
      .map((key) =>
        line(
          reviews.get(key) === signature(),
          key === "site" ? "Prévia do site" : "Prévia do PDF A4",
        ),
      )
      .join("");
  $("publish").disabled =
    !permission.allowed || pending || fetching || locked || !ready();
  $("load").disabled = pending || fetching;
  $("mobileReview").textContent =
    reviews.get(mode()) === signature()
      ? "Ir para a revisão"
      : mode() === "site"
        ? "Conferir site"
        : "Conferir PDF";
  $("review").disabled = $("mobileReview").disabled = pending;
  $("access").textContent = pending
    ? "Verificando a publicação…"
    : locked
      ? "Consulte o catálogo para continuar."
      : !permission.allowed
        ? permission.signedIn
          ? "Verifique a permissão no início do painel."
          : "Entre no painel com uma conta autorizada."
        : !differences(row, current)
          ? "A versão já publicada tem esses mesmos ajustes."
          : ready()
            ? "Confira o resumo antes de confirmar."
            : reviews.get(mode()) === signature()
              ? pdf
                ? "Toque em Ver site e confira a prévia."
                : "Toque em Ver PDF e confira a prévia."
              : "Toque em Conferir prévia para revisar.";
}
function fill(r) {
  $("base").value = r.base_id;
  for (const key of ["name", "color", "font", "density"]) $(key).value = r[key];
  $("motion").checked = r.motion;
}
function selectKind(value) {
  kind = value;
  pdf = false;
  reviews.clear();
  const site = value === "site";
  for (const key of ["site", "cv"])
    $(key).setAttribute("aria-pressed", String(key === value));
  $("mode").hidden = $("motionWrap").hidden = !site;
  $("base").replaceChildren(
    ...catalog
      .filter((x) => x.portfolio === site && isBase(x))
      .map((x) => new Option(x.name + " · " + x.category, x.id)),
  );
  const unique = new Map(
    releases.filter((x) => x.kind === value).map((x) => [x.slot, x]),
  );
  $("edition").replaceChildren(
    new Option("Criar modelo", ""),
    ...[...unique.values()].map(
      (x) => new Option("Atualizar " + x.name + " · v" + x.version, x.slot),
    ),
  );
}
let delay;
function changed() {
  tell("O rascunho fica neste navegador.");
  clearTimeout(delay);
  run++;
  reviews.clear();
  gate();
  $("check").textContent = "Atualizando prévia…";
  delay = setTimeout(() => preview(false), 220);
}
async function preview(approve) {
  clearTimeout(delay);
  const ticket = ++run,
    row = draft(),
    sig = signature();
  const key = mode();
  if (approve) reviews.delete(key);
  gate();
  const stage = $("stage");
  $("caption").textContent = row.name || "Sem nome";
  $("mode").textContent = pdf ? "Ver site" : "Ver PDF";
  $("check").textContent = "Preparando prévia…";
  try {
    const model = variant(row),
      site = kind === "site";
    const nodes = [];
    if (site && !pdf) {
      const frame = document.createElement("iframe");
      frame.title = "Site de exemplo";
      frame.setAttribute("sandbox", "allow-scripts");
      frame.srcdoc = formattedSite(sample, model, {});
      nodes.push(frame);
    }
    let warnings = [];
    if (!site || pdf) {
      const doc = await openPDF(
        await printBytes(sample, model.print, site, {}),
      );
      try {
        warnings = (await inspectPDF(doc)).warnings;
        for (let i = 1; i <= doc.numPages && ticket === run; i++)
          nodes.push(await raster(doc, i, 1.6));
      } finally {
        await doc.destroy();
      }
    }
    if (ticket !== run || sig !== signature()) return;
    stage.replaceChildren(...nodes);
    stage.scrollTop = 0;
    $("check").textContent =
      warnings[0] ||
      (approve
        ? "Prévia conferida. Revise o resultado antes de publicar."
        : "Atualização ao vivo · " + (site && !pdf ? "Site" : "PDF A4"));
    if (warnings.length) {
      reviews.delete(key);
      if (approve) tell(warnings[0]);
    } else if (approve) {
      reviews.set(key, sig);
      tell(
        kind === "site" && reviews.size === 1
          ? "Prévia conferida. Confira também " + (pdf ? "o site." : "o PDF.")
          : "Prévia conferida.",
      );
    }
    gate();
  } catch {
    if (ticket === run) {
      reviews.delete(key);
      gate();
      stage.replaceChildren();
      $("check").textContent = "Confira o nome e a estrutura do modelo.";
    }
  }
}
async function refresh() {
  const prev = draft(),
    sig = signature();
  const data = await readNew();
  prepareEditions(data); // Validate the entire sequence without installing it in the editor.
  if (signature() !== sig) throw Error("changed");
  const match = [...data]
    .reverse()
    .find((x) => x.kind === prev.kind && x.slot === prev.slot);
  if (prev.slot !== null && (!match || match.version < prev.previous))
    throw Error("missing");
  if (match && match.version !== prev.previous) {
    locked = true;
    reviews.clear();
    if (
      !(await ask(
        "Há uma versão mais recente",
        "<p>Carregar " +
          esc(match.name) +
          " · v" +
          match.version +
          " no lugar dos ajustes atuais? Cancele para manter seu trabalho e guardar um rascunho.</p>",
        "Carregar nova versão",
      ))
    )
      return false;
    if (signature() !== sig) throw Error("changed");
  }
  releases = data;
  $("counts").textContent =
    "110 currículos · 26 portfólios · " + data.length + " versões online";
  selectKind(kind);
  if (prev.slot !== null) $("edition").value = prev.slot;
  fill(match && match.version !== prev.previous ? match : prev);
  changed();
  return true;
}
for (const key of ["cv", "site"])
  $(key).onclick = () => {
    if (kind !== key) {
      selectKind(key);
      changed();
    }
  };
$("mode").onclick = () => {
  pdf = !pdf;
  preview(false);
};
$("review").onclick = () => {
  if (matchMedia("(max-width:800px)").matches) {
    document.querySelector(".preview").scrollIntoView({ block: "start" });
    $("mobileReview").focus({ preventScroll: true });
  }
  preview(true);
};
$("mobileReview").onclick = () => {
  if (reviews.get(mode()) !== signature()) return preview(true);
  const target = document.querySelector(".release");
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
};
document.querySelector(".controls").oninput = (e) => {
  if (e.target.id === "edition" && latest()) fill(latest());
  changed();
};
$("save").onclick = () => {
  try {
    variant(draft());
    const k = "dobli.admin." + kind;
    if (
      localStorage.getItem(k) &&
      !confirm("Substituir o rascunho salvo deste tipo?")
    )
      return;
    localStorage.setItem(k, signature());
    tell("Rascunho guardado neste navegador.");
  } catch {
    tell("Confira o nome e o armazenamento.");
  }
};
$("restore").onclick = () => {
  try {
    const row = JSON.parse(localStorage.getItem("dobli.admin." + kind));
    variant(row);
    if (
      row.slot !== null &&
      !releases.some(
        (x) =>
          x.kind === kind && x.slot === row.slot && x.version === row.previous,
      )
    )
      return tell("Consulte o catálogo antes de reabrir.");
    const online = [...releases]
      .reverse()
      .find((x) => x.kind === kind && x.slot === row.slot);
    if (row.previous !== (online?.version || 0)) {
      if (
        !confirm(
          "Há uma versão mais recente. Reabrir o rascunho como um modelo novo, separado do original?",
        )
      )
        return;
      row.slot = null;
    }
    $("edition").value = row.slot ?? "";
    fill(row);
    changed();
    tell("Rascunho aberto.");
  } catch {
    tell("Nenhum rascunho disponível deste tipo.");
  }
};
$("load").onclick = async () => {
  if (fetching || pending) return;
  fetching = true;
  gate();
  try {
    if (!(await refresh())) return tell("Seus ajustes foram mantidos.");
    locked = false;
    tell("Catálogo consultado.");
  } catch {
    tell("Não consegui atualizar o catálogo. Seus ajustes foram mantidos.");
  } finally {
    fetching = false;
    gate();
  }
};
$("publish").onclick = async () => {
  if ($("publish").disabled) return;
  const r = draft(),
    sig = signature();
  if (
    !(await ask(
      "Publicar no catálogo?",
      summary(r, latest()),
      "Publicar versão",
    ))
  )
    return;
  if (sig !== signature() || $("publish").disabled) return;
  pending = true;
  permission.lock(true);
  gate();
  try {
    if (!(await permission.verify())) {
      reviews.clear();
      return tell("Não consegui confirmar o acesso. A versão não foi enviada.");
    }
    if (sig !== signature() || !ready())
      return tell("Os ajustes mudaram. Confira novamente.");
    locked = true;
    reviews.clear();
    gate();
    await publishEdition({
      p_kind: r.kind,
      p_slot: r.slot,
      p_previous: r.previous,
      p_base: r.base_id,
      p_name: r.name,
      p_color: r.color,
      p_font: r.font,
      p_density: r.density,
      p_motion: r.motion,
    });
    celebrate(icon(Send), true);
    tell("Versão publicada. Consulte o catálogo para continuar.");
  } catch {
    tell(
      "Publicação sem confirmação. Consulte o catálogo antes de tentar de novo.",
    );
  } finally {
    pending = false;
    permission.lock(false);
    gate();
  }
};
selectKind(kind);
preview(false);
