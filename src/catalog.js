import { projectSite } from "./work-site";
import { site, esc } from "./site";
const { entries, sites } = CATALOG_DATA;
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
  add(site, true, () => print.print);
}
export const catalog = [...latest.values()];
export const design = (portfolio, id, version) => {
  const key = keyFor(portfolio, id);
  return version ? registry.get(key + "@" + version) : latest.get(key);
};
const ordered = (kind) =>
  catalog
    .filter((x) => x.portfolio === kind)
    .sort((a, b) => a.id - b.id)
    .map((x, i) => {
      if (i !== x.id) throw Error("Não remova IDs do catálogo");
      return x;
    });
export const themes = ordered(true).map((x) => x.name);
const byPrint = new Map(entries.map((x) => [x.id + "@" + x.version, x]));
export const cards = ordered(false).map((x) => {
  const { raw, ...summary } = byPrint.get(x.id + "@" + x.version);
  return summary;
});
export const models = new Proxy(cards, {
  get(target, k) {
    if (typeof k === "string" && /^\d+$/.test(k))
      return design(false, +k)?.print;
    return Reflect.get(target, k);
  },
});
export function website(data, style) {
  if ((style.engine || 1) !== 1) throw Error("Versão indisponível");
  let html = (data.works?.length ? projectSite : site)(
    data,
    style.layout ?? style.id,
  );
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
      normalize([item.name, item.category, item.subcategory].join(" ")),
    );
  return terms.get(item).includes(wanted);
}
export function searchDesigns(
  kind,
  { text = "", group = "", category = "", photo = "" },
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
  const matches = catalog.filter(
    (x) =>
      x.portfolio === kind &&
      (!positions || positions.has(x.key)) &&
      (!category || x.category === category) &&
      (!photo || cards[x.id]?.photo === photo) &&
      matchesText(x, wanted),
  );
  return keys
    ? matches.sort((a, b) => positions.get(a.key) - positions.get(b.key))
    : matches;
}
export function browse(kind, state, select) {
  const dialog = document.createElement("dialog");
  dialog.className = "review finder";
  const options = (items) =>
    items.map((x) => "<option>" + esc(x) + "</option>").join("");
  dialog.innerHTML =
    '<h2>Encontrar modelo</h2><input type="search" aria-label="Buscar modelo" placeholder="Nome, categoria ou estilo"><select aria-label="Minha seleção"><option value="">Todos os modelos</option><option value="favorites">Favoritos</option><option value="recent">Recentes</option></select><select aria-label="Categoria"><option value="">Todas as categorias</option>' +
    options([
      ...new Set(
        catalog.filter((x) => x.portfolio === kind).map((x) => x.category),
      ),
    ]) +
    "</select>" +
    (kind
      ? ""
      : '<select aria-label="Foto"><option value="">Todas as fotos</option><option value="none">Sem foto</option><option value="circle">Foto redonda</option><option value="square">Foto quadrada</option><option value="initials">Iniciais</option></select>') +
    '<small role="status"></small><section></section><button>Fechar</button>';
  const [q, g, c, p] = dialog.querySelectorAll("input,select");
  const list = dialog.querySelector("section");
  let results, limit;
  function draw() {
    list.innerHTML =
      results
        .slice(0, limit)
        .map(
          (x) =>
            '<button data-model="' +
            x.id +
            '">' +
            esc(x.name) +
            "<small>" +
            esc(x.subcategory) +
            "</small></button>",
        )
        .join("") +
      (results.length > limit ? "<button data-more>Mostrar mais</button>" : "");
  }
  function filter() {
    results = searchDesigns(
      kind,
      { text: q.value, group: g.value, category: c.value, photo: p?.value },
      state,
    );
    dialog.querySelector("[role=status]").textContent = results.length
      ? "Opções encontradas · " + results.length
      : "Nenhum resultado. Experimente outro filtro.";
    limit = 24;
    draw();
    list.scrollTop = 0;
  }
  dialog.oninput = filter;
  list.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-more")) {
      limit += 24;
      draw();
      return;
    }
    dialog.close();
    select(Number(b.dataset.model));
  };
  dialog.lastChild.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  filter();
  dialog.showModal();
}

// Editions reference a frozen bundled layout. Remote data never supplies code.
const limits = { cv: 110, site: 26 };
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
      if (old) catalog[catalog.indexOf(old)] = item;
      else catalog.push(item);
      if (site) themes[slot] = item.name;
      else
        cards[slot] = {
          ...cards[row.base_id],
          id: slot,
          name: item.name,
          color: row.color,
          version,
        };
    };
  });
  return () => queue.forEach((install) => install());
}
