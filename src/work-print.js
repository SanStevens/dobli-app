// Keep each pair together on paper and use the full images, never a clipped slider.
export async function printWorks(d, pdf, col, x, width, height, bold, accent) {
  // Allow a short collection to fit the remaining column, while keeping larger
  // collections legible and flowing to the next page.
  const rows = d.works.reduce((n, g) => n + Math.ceil(g.count / 2), 0);
  const reserve = d.works.reduce(
    (n, g) =>
      n +
      40 +
      (g.description ? 20 : 0) +
      (g.compare ? 18 : 0) +
      16 * Math.ceil(g.count / 2),
    0,
  );
  const available = Math.floor(
    (height - 35 - col.y - reserve) / Math.max(1, rows),
  );
  const maxHeight = available >= 105 ? Math.min(190, available) : 165;
  let index = 0;
  for (const group of d.works) {
    col.room(
      group.count
        ? maxHeight +
            45 +
            (group.description ? 20 : 0) +
            (group.compare ? 18 : 0)
        : 45,
    );
    col.y += 10;
    col.text(group.title, 12, bold, accent);
    col.y += 4;
    if (group.description) col.text(group.description);
    for (let j = 0; j < group.count; j += 2) {
      const pair = group.compare && j === 0;
      const count = Math.min(2, group.count - j);
      const w = (width - 10 * (count - 1)) / count;
      const h = Math.min(maxHeight, w * 0.94);
      const page = col.room(h + (pair ? 34 : 16));
      col.y += 8;
      for (let k = 0; k < count; k++) {
        const img = await pdf.embedJpg(d.gallery[index++]);
        const scale = Math.min(w / img.width, h / img.height);
        const left = x + k * (w + 10);
        if (pair)
          page.drawText(k ? "Depois" : "Antes", {
            x: left,
            y: height - col.y - 10,
            size: 10,
            font: bold,
            color: accent,
          });
        page.drawImage(img, {
          x: left + (w - img.width * scale) / 2,
          y: height - col.y - (pair ? 18 : 0) - (h + img.height * scale) / 2,
          width: img.width * scale,
          height: img.height * scale,
        });
      }
      col.y += h + (pair ? 26 : 8);
    }
  }
}
