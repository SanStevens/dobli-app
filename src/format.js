import { levelStyles } from "./levels.mjs";
import { schemes } from "./cv-design.mjs";
import { contactTargets } from "./document-text";
import { withMovement } from "./site-motion";
import regularLora from "../assets/lora400.ttf";
import boldLora from "../assets/lora700.ttf";
import { colors, generate } from "./print-engine";
import { website, still } from "./catalog";
import { openPDF, cropPhoto } from "./read";
let faces;
function loraFaces() {
  const face = (font, weight) => {
    let data = "";
    for (let i = 0; i < font.length; i += 8192)
      data += String.fromCharCode(...font.subarray(i, i + 8192));
    return (
      "@font-face{font-family:Lora;font-weight:" +
      weight +
      ";src:url(data:font/ttf;base64," +
      btoa(data) +
      ")}"
    );
  };
  return (faces ??= face(regularLora, 400) + face(boldLora, 700));
}
export const sections = {
  bio: "Resumo",
  experience: "Experiência",
  education: "Formação e cursos",
  projects: "Projetos",
  contact: "Contato",
  skills: "Habilidades",
  languages: "Idiomas",
};
const main = ["bio", "experience", "education", "projects"];
export const secondary = ["contact", "skills", "languages"];
const full = [...main, ...secondary];
const isOrder = (order, keys) =>
  order.length === keys.length && keys.every((k) => order.includes(k));
export const minSize = 9.5,
  maxSize = 13;
export const palette = Object.fromEntries(
  Object.entries(schemes).map(([key, s]) => [key, s.name]),
);
export const sitePalette = {
  green: "Verde",
  peach: "Terracota",
  ink: "Tinta",
  ocean: "Oceano",
  wine: "Vinho",
};
export function cleanFormat(value) {
  if (!value || typeof value !== "object") return {};
  const safe = {};
  if (Object.hasOwn(levelStyles, value.meter)) safe.meter = value.meter;
  if (Object.hasOwn(palette, value.color)) safe.color = value.color;
  if (["inter", "lora"].includes(value.font)) safe.font = value.font;
  if (["none", "circle", "square"].includes(value.photo))
    safe.photo = value.photo;
  if (["compact", "airy", "fit"].includes(value.density))
    safe.density = value.density;
  if (["soft", "cinema"].includes(value.movement))
    safe.movement = value.movement;
  if (value.still === true) safe.still = true;
  if (
    Array.isArray(value.order) &&
    (isOrder(value.order, main) || isOrder(value.order, full))
  )
    safe.order = value.order;
  if (
    typeof value.points === "number" &&
    Number.isInteger(value.points * 2) &&
    value.points >= minSize &&
    value.points <= maxSize
  )
    safe.points = value.points;
  const crop = value.crop;
  if (
    crop &&
    [crop.scale, crop.x, crop.y].every(Number.isInteger) &&
    crop.scale > 100 &&
    crop.scale <= 250 &&
    Math.min(crop.x, crop.y) >= 0 &&
    Math.max(crop.x, crop.y) <= 100
  )
    safe.crop = { scale: crop.scale, x: crop.x, y: crop.y };
  return safe;
}
// Legacy documents used a single format. Retain that baseline, including on
// older pinned editions, until the user explicitly edits an individual model.
const edition = (style) => style.key + "@" + style.version;
export function cleanFormats(value) {
  const safe = cleanFormat(value);
  if (
    value?.byModel &&
    typeof value.byModel === "object" &&
    !Array.isArray(value.byModel)
  ) {
    safe.byModel = {};
    for (const [key, prefs] of Object.entries(value.byModel)) {
      if (/^(cv|site)-\d{1,9}@[1-9]\d{0,8}$/.test(key))
        safe.byModel[key] = cleanFormat(prefs);
    }
  }
  return safe;
}
export function formatFor(value, style) {
  return cleanFormat(value?.byModel?.[edition(style)] ?? value);
}
export function saveFormat(value, style, format) {
  return {
    ...cleanFormat(value),
    byModel: { ...value?.byModel, [edition(style)]: cleanFormat(format) },
  };
}
export function defaultOrder(m) {
  if (m.order) return [...m.order];
  return m.category === "Primeiro Emprego"
    ? ["bio", "education", "experience", "projects"]
    : [...main];
}
export const splitLayout = (m) => !!m.side || m.style === "grid";
export function layoutOrder(m, order = defaultOrder(m)) {
  if (order.length === full.length)
    return splitLayout(m)
      ? [
          ...order.filter((k) => main.includes(k)),
          ...order.filter((k) => secondary.includes(k)),
        ]
      : [...order];
  return splitLayout(m)
    ? [...order, ...secondary]
    : ["contact", ...order, "skills", "languages"];
}
// Persist coordinates only, never a separate copy of the portrait per model.
async function withCrop(data, format) {
  const { crop, photo } = cleanFormat(format);
  if (!data.photo || !crop || photo === "none") return data;
  return {
    ...data,
    photo: await cropPhoto(data.photo, crop.scale / 100, crop.x, crop.y),
  };
}
export async function renderSite(data, style, format) {
  return formattedSite(await withCrop(data, format), style, format);
}
export function formattedSite(data, style, format) {
  const f = cleanFormat({ ...style.defaults, ...format });
  const html = website(
    f.photo === "none" ? { ...data, photo: undefined } : data,
    style,
  );
  if (!Object.keys(f).length) return html;
  let css = "";
  if (f.color)
    css +=
      "body h1,body h2,body a:not(.cta),body .role{color:#" +
      colors[f.color] +
      "!important}";
  if (f.color)
    css +=
      "body header a:not(.cta),body nav a:not(.cta){background:#" +
      colors[f.color] +
      "!important;color:white!important;border-color:#" +
      colors[f.color] +
      "!important}";
  if (f.font === "lora" && style.defaults) css += loraFaces();
  if (f.font)
    css +=
      "body,body :is(h1,h2,h3,strong,p,a){font-family:" +
      (f.font === "inter"
        ? "Inter,I,system-ui,sans-serif"
        : style.defaults
          ? "Lora,Georgia,serif"
          : "Georgia,serif") +
      "!important}";
  if (f.density && f.density !== "fit")
    css +=
      "body p,body li{line-height:" +
      (f.density === "airy" ? 1.85 : 1.4) +
      "!important}";
  if (f.photo)
    css +=
      'img.portrait,img[alt="Foto de perfil"]{border-radius:' +
      (f.photo === "circle" ? "50%" : "8px") +
      "!important}";
  const painted = style.defaults
    ? html.replaceAll(
        " ↗︎</a>",
        ' <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M3 13 13 3M4 3h9v9"/></svg></a>',
      )
    : html;
  const result = painted.replace("</style>", "\n" + css + "</style>");
  return f.still ? still(result) : withMovement(result, style, f.movement);
}
export async function printBytes(data, model, portfolio, format) {
  const f = cleanFormat({ ...model.defaults, ...format });
  delete f.movement;
  if (f.crop) {
    data = await withCrop(data, f);
    delete f.crop;
  }
  if (
    !model.layoutGroup &&
    data.typeset !== "v1" &&
    !data.works &&
    !Object.keys(f).some((k) => k !== "still")
  )
    return generate(data, model, portfolio);
  const { generateCustom } = await import("./pdf-custom");
  const m = {
    ...model,
    color: f.color || model.color,
    photo: f.photo || model.photo,
  };
  const prefs = {
    ...f,
    order: layoutOrder(model, f.order),
    targets: data.typeset === "v1" ? contactTargets(data) : [],
  };
  const points = f.points ?? m.size;
  const render = (spacing, size) =>
    generateCustom(data, { ...m, size }, portfolio, { ...prefs, spacing });
  if (f.density === "fit") {
    const regular = await render(1, points);
    const pages = async (bytes) => {
      const doc = await openPDF(bytes.slice());
      try {
        return doc.numPages;
      } finally {
        await doc.destroy();
      }
    };
    const count = await pages(regular);
    if (count < 2) return regular;
    const shorter = await render(
      0.92,
      f.points ?? Math.min(m.size, Math.max(minSize, m.size - 0.5)),
    );
    return (await pages(shorter)) < count ? shorter : regular;
  }
  return render(
    f.density === "airy" ? 1.13 : f.density === "compact" ? 0.92 : 1,
    points,
  );
}
export async function inspectPDF(doc) {
  const warnings = new Set();
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const { width, height } = page.getViewport({ scale: 1 });
    const items = (await page.getTextContent()).items;
    const boxes = [];
    if (Math.abs(width - 595.28) > 1 || Math.abs(height - 841.89) > 1)
      warnings.add("Formato diferente de A4 na página " + i + ".");
    for (const item of items) {
      if (!item.str?.trim()) continue;
      const [x, y] = item.transform.slice(4),
        right = x + item.width,
        top = y + item.height;
      if (x < 0 || right > width + 1 || y < 12 || top > height + 1)
        warnings.add("Confira o texto perto da margem na página " + i + ".");
      if (
        boxes.some(
          (b) =>
            Math.min(b.right, right) - Math.max(b.x, x) > 1 &&
            Math.min(b.top, top) - Math.max(b.y, y) > 1,
        )
      )
        warnings.add("Possível sobreposição de textos na página " + i + ".");
      boxes.push({ x, y, right, top });
    }
    if (
      i === doc.numPages &&
      i > 1 &&
      boxes.length > 0 &&
      boxes.every((b) => b.y > height * 0.78)
    )
      warnings.add(
        "A última página tem pouco texto. Confira as imagens ou experimente o ajuste automático.",
      );
  }
  return { pages: doc.numPages, warnings: [...warnings] };
}
