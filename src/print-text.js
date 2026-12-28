import { degrees, PDFString } from "pdf-lib";
import { runs } from "./emphasis.mjs";

// Measure each span with the same embedded font used when painting it.
export function styledLines(value, normal, strong, size, max) {
  if (!value?.includes("*")) return;
  const spans = runs(value.normalize("NFC"));
  if (!spans.some((r) => r.italic || r.bold)) return;
  const lines = [];
  let parts = [],
    width = 0,
    gap = false;
  const flush = () => {
    if (parts.length) lines.push(parts);
    parts = [];
    width = 0;
    gap = false;
  };
  for (const { text, bold, italic } of spans) {
    const font = bold ? strong : normal;
    const measure = (s) => font.widthOfTextAtSize(s, size);
    const limit = max - (italic ? size * 0.25 : 0);
    function append(s) {
      const previous = parts.at(-1);
      if (previous && previous.font === font && previous.italic === italic) {
        previous.text += s;
        width = previous.x + measure(previous.text);
      } else {
        parts.push({ text: s, x: width, font, italic });
        width += measure(s);
      }
    }
    for (const word of text.match(/\S+|\n|[^\S\n]+/g) || []) {
      if (word === "\n") {
        flush();
        continue;
      }
      if (!word.trim()) {
        gap = true;
        continue;
      }
      const s = gap && width ? " " + word : word;
      if (width + measure(s) > limit) flush();
      gap = false;
      if (measure(word) > limit) {
        for (const ch of word) {
          if (width + measure(ch) > limit) flush();
          append(ch);
        }
      } else append(width ? s : word);
    }
  }
  flush();
  return lines;
}
export function drawStyled(p, parts, x, y, size, color) {
  for (const span of parts)
    p.drawText(span.text, {
      x: x + span.x,
      y,
      font: span.font,
      size,
      color,
      ySkew: degrees(span.italic ? 11 : 0),
    });
}
export function linkArea(pdf, page, href, x, y, width, size) {
  if (!href || !width || !/^(?:https?:\/\/|mailto:|tel:\+)/.test(href)) return;
  const annotation = pdf.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [x, y - 2, x + width, y + size],
    Border: [0, 0, 0],
    A: {
      Type: "Action",
      S: "URI",
      URI: PDFString.of(href.replaceAll("(", "%28").replaceAll(")", "%29")),
    },
  });
  page.node.addAnnot(pdf.context.register(annotation));
}
