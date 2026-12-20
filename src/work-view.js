import style from "./work-view.css";
export const workStyle = style;
export function comparison(left, right, esc) {
  return `<div class="splitView"><img alt="Depois" src="${esc(right)}"><img alt="Antes" src="${esc(left)}"><div aria-hidden="true"><b>Antes</b><b>Depois</b></div><i aria-hidden="true"></i><input aria-label="Comparar antes e depois" type="range" min="0" max="100" value="50"></div>`;
}
export function workView(d, esc, layout) {
  let offset = 0;
  const cards = (d.works || [])
    .map((work, n) => {
      const photos = d.gallery.slice(offset, offset + work.count);
      offset += work.count;
      const compare = work.compare && photos.length >= 2;
      const title = esc(work.title);
      const caption = `<div class="workCopy"><small>${String(n + 1).padStart(2, "0")} / ${String(d.works.length).padStart(2, "0")}</small><h3>${title}</h3>${work.description ? "<p>" + esc(work.description) + "</p>" : ""}</div>`;
      const media = photos.length
        ? `<div class="workMedia">${compare ? comparison(photos[0], photos[1], esc) : ""}<div class="workShots">${photos
            .slice(compare ? 2 : 0)
            .map(
              (src, i) =>
                `<button class="workZoom" aria-label="Ampliar foto de ${title}"><img loading="lazy" decoding="async" alt="${title} · Foto ${i + (compare ? 3 : 1)}" src="${esc(src)}"></button>`,
            )
            .join("")}</div></div>`
        : "";
      return `<div class="workStory" role="group" aria-label="${title}">${caption}${media}</div>`;
    })
    .join("");
  const mode = [2, 6, 7, 9, 12, 16, 18, 20, 21, 24].includes(layout)
    ? "editorial"
    : [3, 4, 13, 17, 19, 23, 25].includes(layout)
      ? "mosaic"
      : layout === 14
        ? "reel"
        : "stack";
  return cards ? `<div class="workDeck ${mode}">${cards}</div>` : "";
}
