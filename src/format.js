import regularLora from "../assets/lora400.ttf";
import boldLora from "../assets/lora700.ttf";
import { colors, generate } from "./pdf";
import { generateCustom } from "./pdf-custom";
import { website, still } from "./catalog";
import { openPDF } from "./read";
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
};
export const palette = {
  green: "Verde",
  peach: "Terracota",
  ink: "Tinta",
  ocean: "Oceano",
  wine: "Vinho",
};
export function cleanFormat(value) {
  if (!value || typeof value !== "object") return {};
  const safe = {};
  if (Object.hasOwn(palette, value.color)) safe.color = value.color;
  if (["inter", "lora"].includes(value.font)) safe.font = value.font;
  if (["none", "circle", "square"].includes(value.photo))
    safe.photo = value.photo;
  if (["compact", "airy", "fit"].includes(value.density))
    safe.density = value.density;
  if (value.still === true) safe.still = true;
  if (
    Array.isArray(value.order) &&
    value.order.length === 4 &&
    Object.keys(sections).every((k) => value.order.includes(k))
  )
    safe.order = value.order;
  return safe;
}
export function defaultOrder(m) {
  return m.category === "Primeiro Emprego"
    ? ["bio", "education", "experience", "projects"]
    : Object.keys(sections);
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
  return f.still ? still(result) : result;
}
export async function printBytes(data, model, portfolio, format) {
  const f = cleanFormat({ ...model.defaults, ...format });
  if (!Object.keys(f).some((k) => k !== "still"))
    return generate(data, model, portfolio);
  const m = {
    ...model,
    color: f.color || model.color,
    photo: f.photo || model.photo,
  };
  const prefs = { ...f, order: f.order || defaultOrder(model) };
  const render = (spacing, size) =>
    generateCustom(data, { ...m, size }, portfolio, { ...prefs, spacing });
  if (f.density === "fit") {
    const regular = await render(1, m.size);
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
      Math.min(m.size, Math.max(9.5, m.size - 0.5)),
    );
    return (await pages(shorter)) < count ? shorter : regular;
  }
  return render(
    f.density === "airy" ? 1.13 : f.density === "compact" ? 0.92 : 1,
    m.size,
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
