// PDF text runs and OCR words share this coordinate system (origin at top left).
export function pdfBoxes(items, viewport) {
  const [a, b, c, d] = viewport.transform;
  const boxes = [];
  for (const item of items) {
    if (!item.str?.trim()) continue;
    const [u, v, , , x, y] = item.transform;
    // Mixed rotations, vertical writing and RTL keep the source order.
    if (
      item.dir !== "ltr" ||
      a * u + c * v <= 0 ||
      Math.abs(b * u + d * v) > 0.08 * Math.hypot(u, v)
    )
      return [];
    const [left, base] = viewport.convertToViewportPoint(x, y);
    const h = item.height * viewport.scale;
    if (!h || !item.width) return [];
    boxes.push({
      left,
      right: left + item.width * viewport.scale,
      y: base - h * 0.35,
      h,
      text: item.str.trim(),
    });
  }
  return boxes;
}
export function ocrBoxes(tsv) {
  const boxes = [];
  for (const line of tsv.split("\n")) {
    const tokens = line.split("\t");
    if (tokens[0] !== "5") continue;
    const [left, top, w, h, confidence] = tokens.slice(6, 11).map(Number);
    const text = tokens.slice(11).join(" ").trim();
    if (text && w > 0 && h > 0)
      boxes.push({
        left,
        right: left + w,
        y: top + h / 2,
        h,
        text,
        confidence,
      });
  }
  return boxes;
}
function toLines(boxes, size) {
  const lines = [];
  for (const box of [...boxes].sort((x, y) => x.y - y.y)) {
    const row = lines.at(-1);
    if (row && Math.abs(row.y - box.y) < size * 0.54) row.items.push(box);
    else lines.push({ y: box.y, items: [box] });
  }
  return lines.map(({ items }) => {
    items.sort((x, y) => x.left - y.left);
    let text = "",
      edge;
    for (const box of items) {
      if (edge !== undefined && box.left - edge > size * 0.11) text += " ";
      text += box.text;
      edge = box.right;
    }
    return { left: items[0].left, text };
  });
}
function columnEvidence(rows, size) {
  if (rows.length < 3) return false;
  // A date rail or a column of bullet marks belongs with the main lines.
  if (
    rows.filter(
      (r) =>
        /\p{L}{3}/u.test(r.text) &&
        !/^\s*(?:[0-9/ .–—-]+|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/i.test(
          r.text,
        ),
    ).length < 2
  )
    return false;
  const edges = rows.map((r) => r.left).sort((a, b) => a - b);
  return edges.some((x, i) => edges[i + 2] - x < size * 1.55);
}
export function columnText(boxes, width) {
  if (boxes.length < 6 || boxes.length > 6000 || !(width > 0)) return;
  const heights = boxes.map((x) => x.h).sort((a, b) => a - b);
  const size = heights[Math.floor(heights.length / 2)];
  const top = Math.min(...boxes.map((x) => x.y)),
    bottom = Math.max(...boxes.map((x) => x.y));
  if (!(size > 0) || bottom - top < 3 * size) return;
  // Look for a continuous gutter, ignoring full-width headings and footers.
  const margin = Math.max(size * 0.8, width * 0.012);
  // Keep a prominent title above the body even when the gutter misses it.
  const first = boxes.filter((b) => b.y - top < size * 0.8);
  const prominent = first.filter((b) => b.h > size * 1.32);
  const hasTitle =
    prominent.length > 0 &&
    Math.min(
      ...boxes.filter((b) => b.y - top >= size * 0.8).map((b) => b.y - top),
    ) >
      size * 1.6;
  // A smaller sidebar heading can sit beside the name on the same line.
  const title = new Set(hasTitle ? prominent : []);
  let best;
  for (let percent = 21; percent <= 79; percent++) {
    const x = (width * percent) / 100;
    let y0 = -Infinity,
      y1 = Infinity,
      blocked = false;
    for (const box of boxes) {
      if (title.has(box)) continue;
      if (box.left >= x + margin || box.right <= x - margin) continue;
      const fraction = (box.y - top) / (bottom - top);
      if (fraction < 0.22) y0 = Math.max(y0, box.y + size * 0.52);
      else if (fraction > 0.89) y1 = Math.min(y1, box.y - size * 0.52);
      else {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    const left = [],
      right = [],
      header = [],
      footer = [];
    let lEdge = 0,
      rEdge = width;
    for (const box of boxes) {
      if (title.has(box) || box.y <= y0) header.push(box);
      else if (box.y >= y1) footer.push(box);
      else if (box.right < x) {
        left.push(box);
        lEdge = Math.max(lEdge, box.right);
      } else {
        right.push(box);
        rEdge = Math.min(rEdge, box.left);
      }
    }
    if (left.length < 3 || right.length < 3) continue;
    const start = Math.max(
      ...[left, right].map((side) => Math.min(...side.map((b) => b.y))),
    );
    const end = Math.min(
      ...[left, right].map((side) => Math.max(...side.map((b) => b.y))),
    );
    if (end - start < 1.6 * size) continue;
    const score =
      Math.min(x - lEdge, rEdge - x) -
      0.3 * size * (header.length + footer.length);
    if (best && score <= best.score) continue;
    const L = toLines(left, size),
      R = toLines(right, size);
    if (!columnEvidence(L, size) || !columnEvidence(R, size)) continue;
    best = {
      score,
      rows: [...toLines(header, size), ...L, ...R, ...toLines(footer, size)],
    };
  }
  return best?.rows.map((row) => row.text).join("\n");
}
