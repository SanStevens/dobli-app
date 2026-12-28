import { layouts, schemes, colorGroups } from "./cv-design.mjs";
import { typesetSite } from "./document-text";
import { projectSite } from "./work-site";
import { site, esc } from "./site";
const { entries, sites } = CATALOG_DATA;
const sheets = new Map();
const localStart = 1000000;
const registry = new Map(),
  latest = new Map();
const keyFor = (portfolio, id) => (portfolio ? "site-" : "cv-") + id;
function add(meta, portfolio, load) {
  const { id, version, name, category } = meta,
    key = keyFor(portfolio, id);
  const tag = key + "@" + version;
  if (registry.has(tag) || !Number.isInteger(version) || !name || !category)
    throw Error("Edição inválida " + tag);
  const item = {
    key,
    id,
    name,
    category,
    portfolio,
    version,
    engine: 1,
    ...(meta.layoutGroup
      ? { layoutGroup: meta.layoutGroup, areas: meta.areas, tone: meta.color }
      : {}),
    ...(meta.family
      ? {
          family: meta.family,
          feature: meta.feature,
          goals: meta.goals,
          areas: meta.areas,
        }
      : {}),
    subcategory: meta.subcategory || category,
    typography: meta.typography || (category === "Elegante" ? "Lora" : "Inter"),
    motion: meta.motion || "paper",
    layout: meta.layout ?? id,
    compatibility: portfolio ? ["mobile", "desktop", "pdf"] : ["mobile", "pdf"],
  };
  let print;
  Object.defineProperty(item, "print", {
    enumerable: true,
    get: () => (print ??= load()),
  });
  registry.set(tag, item);
  if ((latest.get(key)?.version || 0) < version) latest.set(key, item);
}
for (const meta of entries) add(meta, false, () => JSON.parse(meta.raw));
for (const site of sites) {
  const print = registry.get("cv-" + site.printId + "@" + site.printVersion);
  if (
    !print ||
    !Number.isInteger(site.layout) ||
    site.layout < 0 ||
    site.layout >= 26
  )
    throw Error("Layout de impressão inválido");
  if (site.sheet)
    sheets.set(keyFor(true, site.id) + "@" + site.version, site.sheet);
  add(site, true, () => print.print);
}
export const catalog = [...latest.values()];
const positionByKey = new Map(catalog.map((x, i) => [x.key, i]));
export const design = (portfolio, id, version) => {
  const key = keyFor(portfolio, id);
  return version ? registry.get(key + "@" + version) : latest.get(key);
};
const ordered = (kind) =>
  catalog
    .filter((x) => x.portfolio === kind && x.id < localStart)
    .sort((a, b) => a.id - b.id)
    .map((x, i) => {
      if (i !== x.id) throw Error("Não remova IDs do catálogo");
      return x;
    });
export const themes = ordered(true).map((x) => x.name);
const byPrint = new Map(entries.map((x) => [x.id + "@" + x.version, x]));
function summaryFor(x) {
  const { raw, ...summary } = byPrint.get(x.id + "@" + x.version);
  return summary;
}
function byPrintSummary(id) {
  return summaryFor({ id, version: 1 });
}
export const cards = ordered(false).map(summaryFor);
const bundled = new Map(
  catalog
    .filter((x) => !x.portfolio && x.id >= localStart)
    .map((x) => [x.id, summaryFor(x)]),
);
export const cardFor = (id) => bundled.get(id) ?? cards[id];
export const allCards = () => [...cards, ...bundled.values()];
export const models = new Proxy(cards, {
  get(target, k) {
    if (typeof k === "string" && /^\d+$/.test(k))
      return design(false, +k)?.print;
    return Reflect.get(target, k);
  },
});
export function website(data, style) {
  if ((style.engine || 1) !== 1) throw Error("Versão indisponível");
  let html = typesetSite(data, (d) =>
    (d.works?.length ? projectSite : site)(d, style.layout ?? style.id),
  );
  const sheet = sheets.get(keyFor(true, style.id) + "@" + style.version);
  if (sheet) html = html.replace("</style>", () => sheet + "</style>");
  if (style.motion === "none") html = still(html);
  return html;
}
export function still(html) {
  return html
    .replace(
      "<script data-dobli-motion=",
      '<script data-paused="true" data-dobli-motion=',
    )
    .replace(
      "</style>",
      "*,*::before,*::after,dialog::backdrop{animation:none!important;transition:none!important;scroll-behavior:auto!important}</style>",
    )
    .replace(
      "const reduce=matchMedia('(prefers-reduced-motion: reduce)')",
      "const reduce={matches:true}",
    );
}
const normalize = (v) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const terms = new WeakMap();
function matchesText(item, wanted) {
  if (!wanted) return true;
  if (!terms.has(item))
    terms.set(
      item,
      normalize(
        [
          item.name,
          item.category,
          item.subcategory,
          item.feature,
          layouts[item.layoutGroup],
          schemes[item.tone]?.name,
          schemes[item.tone]?.group,
          ...(item.areas || []),
        ].join(" "),
      ),
    );
  return terms.get(item).includes(wanted);
}
export function searchDesigns(
  kind,
  {
    text = "",
    group = "",
    category = "",
    photo = "",
    layoutGroup = "",
    toneGroup = "",
    editionFor,
  },
  state,
) {
  const wanted = normalize(text.trim());
  const keys =
    group === "recent"
      ? state.recent
      : group === "favorites"
        ? state.favorites
        : null;
  const positions = keys && new Map(keys.map((key, i) => [key, i]));
  const matches = [];
  for (const row of catalog) {
    if (row.portfolio !== kind) continue;
    const x = editionFor?.(kind, row.id) ?? row;
    if (
      (!positions || positions.has(x.key)) &&
      (group !== "collections" || x.family) &&
      (!category || x.category === category) &&
      (!layoutGroup || x.layoutGroup === layoutGroup) &&
      (!toneGroup || schemes[x.tone]?.group === toneGroup) &&
      (!photo ||
        (row.version === x.version ? cardFor(x.id)?.photo : x.print.photo) ===
          photo) &&
      matchesText(x, wanted)
    )
      matches.push(x);
  }
  return keys
    ? matches.sort((a, b) => positions.get(a.key) - positions.get(b.key))
    : matches;
}
export function browse(
  kind,
  state,
  select,
  { samples, against, collections, editionFor } = {},
) {
  const dialog = document.createElement("dialog");
  dialog.className = "review finder modelFinder" + (kind ? " p" : "");
  dialog.setAttribute("aria-labelledby", "findTitle");
  const options = [
    ...new Set(
      catalog.filter((x) => x.portfolio === kind).map((x) => x.category),
    ),
  ]
    .map((x) => "<option>" + esc(x) + "</option>")
    .join("");
  dialog.innerHTML = `<h2 id="findTitle">${against ? "Comparar com " + esc(against.name) : "Encontrar modelo"}</h2>
   <input type="search" aria-label="Buscar modelo" placeholder="${kind ? "Nome, categoria ou estilo" : "Nome, área, cor ou estilo"}">
   <div class="filterLine"><select aria-label="Minha seleção"><option value="">Todos</option><option value="collections">Novas famílias</option><option value="favorites">Favoritos</option><option value="recent">Recentes</option></select>
   <select aria-label="Categoria"><option value="">Categoria</option>${options}</select>
   ${kind ? "" : '<select aria-label="Foto"><option value="">Foto</option><option value="none">Sem foto</option><option value="circle">Redonda</option><option value="square">Quadrada</option><option value="initials">Iniciais</option></select>'}</div>
   ${
     kind
       ? ""
       : `<div class="cvFilter"><select aria-label="Estrutura"><option value="">Estrutura</option>${Object.entries(
           layouts,
         )
           .map(([k, v]) => `<option value="${k}">${v}</option>`)
           .join(
             "",
           )}</select><select aria-label="Paleta"><option value="">Paleta</option>${colorGroups.map(({ name }) => `<option>${name}</option>`).join("")}</select></div>`
   }
   <small role="status"></small><section></section>
   <footer><button data-prev>Voltar</button><button data-close>Fechar</button><button data-next>Avançar</button></footer>`;
  const [q, g, c, p, structure, tones] =
    dialog.querySelectorAll("input,select");
  const list = dialog.querySelector("section"),
    prev = dialog.querySelector("[data-prev]"),
    next = dialog.querySelector("[data-next]");
  let results, page, watch;
  const size = 12;
  function draw() {
    watch?.disconnect();
    const begin = page * size,
      end = Math.min(begin + size, results.length);
    list.innerHTML = results
      .slice(begin, end)
      .map(
        (x) => `<button data-model="${x.id}" class="modelHit">
    <i class="miniCover" aria-hidden="true"><span class="thumb"></span></i>
    <span><b>${esc(x.name)}${x.version !== design(kind, x.id).version ? " · v" + x.version : ""}</b><small>${esc(x.layoutGroup ? layouts[x.layoutGroup] + " · " + schemes[x.tone].name : x.feature || x.subcategory)}</small></span></button>`,
      )
      .join("");
    prev.disabled = !page;
    next.disabled = end >= results.length;
    dialog.querySelector("[role=status]").textContent = results.length
      ? `${begin + 1} a ${end} de ${results.length} ${results.length === 1 ? "modelo" : "modelos"}`
      : "Nenhum resultado. Experimente outro filtro.";
    list.scrollTop = 0;
    watch = samples?.(list);
  }
  function filter() {
    results = searchDesigns(
      kind,
      {
        text: q.value,
        group: g.value,
        category: c.value,
        photo: p?.value,
        layoutGroup: structure?.value,
        toneGroup: tones?.value,
        editionFor,
      },
      state,
    ).filter((x) => x.key !== against?.key);
    page = 0;
    draw();
  }
  if (collections) g.value = "collections";
  dialog.oninput = filter;
  prev.onclick = () => {
    if (page > 0) {
      page--;
      draw();
    }
  };
  next.onclick = () => {
    if ((page + 1) * size < results.length) {
      page++;
      draw();
    }
  };
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  list.onclick = (e) => {
    const b = e.target.closest("[data-model]");
    if (!b) return;
    dialog.close();
    select(Number(b.dataset.model));
  };
  dialog.onclose = () => {
    watch?.disconnect();
    dialog.remove();
  };
  document.body.append(dialog);
  dialog.querySelector("[data-close]").autofocus = true;
  dialog.showModal();
  filter();
}

// Editions reference a frozen bundled layout. Remote data never supplies code.
const limits = { cv: 110, site: 26 };
export const isBase = (x) => x.id < limits[x.portfolio ? "site" : "cv"];
export function variant(row) {
  const { kind, base_id, name, color, font, density, motion } = row;
  if (
    !Object.hasOwn(limits, kind) ||
    !Number.isInteger(base_id) ||
    base_id < 0 ||
    base_id >= limits[kind] ||
    typeof name !== "string" ||
    name.trim().length < 2 ||
    [...name].length > 48 ||
    /[<>&"\x00-\x1f\x7f]/.test(name) ||
    !["green", "peach", "ink", "ocean", "wine"].includes(color) ||
    !["inter", "lora"].includes(font) ||
    !["normal", "compact", "airy"].includes(density) ||
    typeof motion !== "boolean"
  )
    throw Error("Edição inválida");
  const base = design(kind === "site", base_id, 1);
  const defaults = { color, font, density };
  return {
    name,
    category: base.category,
    subcategory: base.subcategory,
    layout: base.layout,
    defaults,
    typography: font === "lora" ? "Lora" : "Inter",
    motion: motion ? base.motion : "none",
    get print() {
      return { ...base.print, name, color, defaults };
    },
  };
}

export function prepareEditions(rows) {
  const counts = { site: themes.length, cv: cards.length },
    versions = new Map();
  const queue = rows.map((row) => {
    const { kind, slot, version } = row,
      site = kind === "site",
      key = keyFor(site, slot);
    const template = variant(row);
    const previous = versions.get(key) || latest.get(key)?.version || 0;
    if (
      !Number.isSafeInteger(slot) ||
      slot < limits[kind] ||
      slot >= localStart ||
      slot > counts[kind] ||
      version !== previous + 1 ||
      (previous === 0 && slot !== counts[kind])
    )
      throw Error("Sequência inválida");
    if (!previous) counts[kind]++;
    versions.set(key, version);
    return () => {
      const old = latest.get(key);
      const meta = Object.create(template);
      meta.version = version;
      meta.id = slot;
      add(meta, site, () => ({ ...template.print, id: slot }));
      const item = latest.get(key);
      item.defaults = template.defaults;
      if (old) catalog[positionByKey.get(key)] = item;
      else {
        positionByKey.set(key, catalog.length);
        catalog.push(item);
      }
      if (site) themes[slot] = item.name;
      else
        cards[slot] = {
          ...byPrintSummary(row.base_id),
          id: slot,
          name: item.name,
          color: row.color,
          version,
        };
    };
  });
  return () => queue.forEach((install) => install());
}
