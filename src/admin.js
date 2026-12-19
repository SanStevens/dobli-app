import {
  createElement,
  FileText,
  PanelsTopLeft,
  RefreshCw,
  Save,
  Send,
  LockKeyhole,
  Eye,
  Undo2,
} from "lucide";
import { catalog, variant } from "./catalog";
import { readNew } from "./distribution";
import { canPublish, publishEdition, login, logout } from "./cloud";
import { ask } from "./feedback";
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
<button id="account">${icon(LockKeyhole)}Entrar no painel</button></header>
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
<button id="publish" disabled>${icon(Send)}Publicar versão</button><small id="access">Para publicar, entre com uma conta autorizada.</small>
</section>
<section class="preview"><div class="row"><div><small>Prévia com dados fictícios</small><h2 id="caption"></h2></div><button id="mode" hidden>Ver PDF</button></div>
<div id="stage"></div><p id="check" role="status"></p></section></div>`;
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
  editor = false,
  session = false,
  run = 0,
  pdf = false,
  reviewed = "",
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
function gate() {
  $("publish").disabled =
    !editor || pending || locked || signature() !== reviewed;
  $("access").textContent = editor
    ? "Confira a prévia e confirme antes de publicar."
    : "Só uma conta autorizada pode publicar.";
}
function fill(r) {
  $("base").value = r.base_id;
  for (const key of ["name", "color", "font", "density"]) $(key).value = r[key];
  $("motion").checked = r.motion;
}
function selectKind(value) {
  kind = value;
  pdf = false;
  reviewed = "";
  const site = value === "site";
  for (const key of ["site", "cv"])
    $(key).setAttribute("aria-pressed", String(key === value));
  $("mode").hidden = $("motionWrap").hidden = !site;
  $("base").replaceChildren(
    ...catalog
      .filter((x) => x.portfolio === site)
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
  clearTimeout(delay);
  run++;
  reviewed = "";
  gate();
  $("check").textContent = "Atualizando prévia…";
  delay = setTimeout(() => preview(false), 220);
}
async function preview(approve) {
  clearTimeout(delay);
  const ticket = ++run,
    row = draft(),
    sig = signature();
  reviewed = "";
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
    if (!site || pdf || approve) {
      const doc = await openPDF(
        await printBytes(sample, model.print, site, {}),
      );
      try {
        warnings = (await inspectPDF(doc)).warnings;
        if (!site || pdf)
          for (let i = 1; i <= doc.numPages && ticket === run; i++)
            nodes.push(await raster(doc, i, 1.6));
      } finally {
        await doc.destroy();
      }
    }
    if (ticket !== run || sig !== signature()) return;
    stage.replaceChildren(...nodes);
    $("check").textContent =
      warnings[0] ||
      (approve
        ? "Prévia conferida. Revise o resultado antes de publicar."
        : "Atualização ao vivo · " + (site && !pdf ? "Site" : "PDF A4"));
    if (approve && !warnings.length) reviewed = sig;
    gate();
  } catch {
    if (ticket === run) {
      stage.replaceChildren();
      $("check").textContent = "Confira o nome e a estrutura do modelo.";
    }
  }
}
async function refresh() {
  const prev = draft();
  const data = await readNew();
  for (const r of data) variant(r);
  if (signature() !== JSON.stringify(prev)) throw Error("changed");
  releases = data;
  $("counts").textContent =
    "110 currículos · 26 portfólios · " + data.length + " versões online";
  selectKind(kind);
  if (prev.slot !== null) $("edition").value = prev.slot;
  if (latest()) fill(latest());
  else fill(prev);
  changed();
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
$("review").onclick = () => preview(true);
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
    $("edition").value = row.slot ?? "";
    if (row.previous !== (latest()?.version || 0))
      return tell("Há uma edição mais recente. Confira antes de alterar.");
    fill(row);
    changed();
    tell("Rascunho aberto.");
  } catch {
    tell("Nenhum rascunho disponível deste tipo.");
  }
};
$("load").onclick = async () => {
  try {
    await refresh();
    locked = false;
    gate();
    tell("Catálogo consultado.");
  } catch {
    tell("Não consegui buscar as versões online.");
  }
};
$("account").onclick = async () => {
  if (session) {
    editor = session = false;
    gate();
    $("account").innerHTML = icon(LockKeyhole) + "Entrar no painel";
    await logout(false).catch(() => {});
    return tell("Você saiu do painel.");
  }
  const d = document.createElement("dialog");
  d.className = "review";
  d.innerHTML =
    '<form><h2>Entrar no painel</h2><label>E-mail<input type="email" required autocomplete="username"></label><label>Senha<input type="password" required autocomplete="current-password"></label><p role="status"></p><button class="primary">Entrar</button><button type="button">Cancelar</button></form>';
  d.querySelector('[type="button"]').onclick = () => d.close();
  d.onclose = () => d.remove();
  d.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    form.querySelector("button").disabled = true;
    try {
      await login(false, form.elements[0].value, form.elements[1].value);
      const grant = await canPublish();
      if (!d.open) {
        await logout(false);
        return;
      }
      session = true;
      editor = grant === true;
      d.close();
      gate();
      $("account").textContent = "Sair do painel";
      tell(editor ? "Conta autorizada." : "Esta conta pode apenas visualizar.");
    } catch {
      form.querySelector("p").textContent = "Confira a conta e a conexão.";
    } finally {
      form.elements[1].value = "";
      form.querySelector("button").disabled = false;
    }
  };
  document.body.append(d);
  d.showModal();
};
$("publish").onclick = async () => {
  if ($("publish").disabled) return;
  const r = draft(),
    sig = signature();
  if (
    !(await ask(
      "Publicar no catálogo?",
      "<p>Disponibilizar " +
        esc(r.name) +
        " · versão " +
        (r.previous + 1) +
        " para quem atualizar os modelos?</p>",
      "Publicar versão",
    ))
  )
    return;
  if (sig !== signature() || sig !== reviewed || !editor) return;
  locked = pending = true;
  reviewed = "";
  gate();
  try {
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
    tell("Versão publicada. Consulte o catálogo para continuar.");
  } catch {
    tell(
      "Publicação sem confirmação. Consulte o catálogo antes de tentar de novo.",
    );
  } finally {
    pending = false;
    gate();
  }
};
selectKind(kind);
preview(false);
