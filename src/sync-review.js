import { fields } from "./profile-labels.mjs";
import { copyRecords } from "./records.mjs";
import { paperCheck } from "./paper-check";
import { esc } from "./site";
const labels = { ...fields, place: "Local de trabalho", duration: "Período" };
const show = (value) => esc(value || "Em branco");
const entry = (title, a, b, key) =>
  `<section class="syncPair"><h3>${esc(title)}</h3>
  <div><small>Neste aparelho</small>${show(a)}</div>
  <div><small>Na nuvem</small>${show(b)}</div>
  ${key ? paperCheck({ name: key, title: b ? "Usar da nuvem" : "Limpar este campo", detail: title }) : ""}</section>`;
const design = (x) =>
  x.chosen && x.pinned
    ? (x.pinned.name || x.pinned.key) + " · v" + x.pinned.version
    : "Sem modelo escolhido";
const works = (groups) =>
  groups
    ?.map((g) =>
      [
        g.title,
        g.description,
        g.photos.map((i) => i + 1).join(", "),
        g.show ? "Selecionado" : "Oculto",
        g.compare ? "Antes e depois" : "",
      ]
        .filter(Boolean)
        .join(" · "),
    )
    .join("\n") ?? "Galeria simples";
const hidden = (item) =>
  (item.hidden || [])
    .map(
      (k) => labels[k] || { photo: "Foto", gallery: "Fotos dos trabalhos" }[k],
    )
    .sort()
    .join(", ") || "Nenhuma";
const sameGallery = (a, b) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
const photoCount = (x) => (x.length === 1 ? "1 foto" : x.length + " fotos");
export function differences(x, local, snapshot, images, choose = false) {
  const rows = [];
  let selectable = 0;
  for (const [key, title] of Object.entries(labels)) {
    const a = x.fields[key] || "",
      b = snapshot.fields[key] || "";
    if (a === b) continue;
    const canSelect = choose && (key !== "name" || !!b.trim());
    if (canSelect) selectable++;
    rows.push(entry(title, a, b, canSelect ? key : null));
  }
  function add(title, a, b) {
    if ((a || "") !== (b || "")) rows.push(entry(title, a, b));
  }
  if (x.kind !== "profile") {
    add("Texto livre", x.raw, snapshot.raw);
    add("Modelo", design(x), design(snapshot));
    add("Seções ocultas", hidden(x), hidden(snapshot));
    if (
      JSON.stringify(x.custom || {}) !== JSON.stringify(snapshot.custom || {})
    )
      rows.push(
        "<p>Confira os ajustes visuais. As configurações dos modelos diferem.</p>",
      );
  }
  if (local.photo !== images.photo)
    rows.push(
      entry(
        "Foto de perfil",
        local.photo ? "Foto deste aparelho" : "Sem foto",
        images.photo ? "Foto da nuvem" : "Sem foto",
      ),
    );
  if (!sameGallery(local.gallery, images.gallery))
    rows.push(
      entry(
        "Fotos dos trabalhos diferentes",
        photoCount(local.gallery),
        photoCount(images.gallery),
      ),
    );
  add(
    "Organização dos trabalhos",
    works(x.fields.workGroups),
    works(snapshot.fields.workGroups),
  );
  return {
    selectable,
    html: `<div class="syncReview">${rows.join("") || "<p>Os textos, as fotos e as opções comparadas coincidem.</p>"}</div>`,
  };
}
export function combineProfile(x, snapshot, approved) {
  const keys = Object.keys(labels).filter(
    (k) =>
      approved[k] === true &&
      (x.fields[k] || "") !== (snapshot.fields[k] || ""),
  );
  if (!keys.length) return null;
  const next = { ...x.fields, records: { ...x.fields.records } };
  for (const k of keys) {
    delete next.records[k];
    next[k] = snapshot.fields[k] || "";
  }
  if (!next.name?.trim() || next.name.length > 160 || next.role?.length > 160)
    throw Error("profile");
  copyRecords(next, snapshot.fields, keys);
  if (!Object.keys(next.records).length) delete next.records;
  return { ...x, fields: next };
}
