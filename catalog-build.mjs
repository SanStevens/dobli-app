import { schemes } from "./src/cv-design.mjs";
import { newEditions, validateDesigns } from "./cv-editions.mjs";
import { verifyCollections } from "./check-collections.mjs";
import fs from "node:fs";
import { createHash } from "node:crypto";
export function packedCatalog() {
  const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
  const approved = read("src/editions/locked.json");
  for (const [file, expected] of Object.entries(approved)) {
    const actual = createHash("sha256")
      .update(fs.readFileSync(file))
      .digest("hex");
    if (actual !== expected)
      throw Error(
        file + " pertence a uma edição preservada. Acrescente uma nova edição.",
      );
  }
  const models = read("src/models.json");
  const entries = [];
  function add(m) {
    const { id, name, category, subcategory, photo, color, side, detail } = m;
    const version = m.version || 1;
    if (
      !Number.isInteger(id) ||
      !name ||
      !category ||
      !subcategory ||
      !Number.isInteger(version) ||
      version < 1
    )
      throw Error(name);
    entries.push({
      id,
      name,
      category,
      subcategory,
      photo,
      color,
      side,
      detail: !!detail,
      version,
      ...(m.family
        ? {
            family: m.family,
            feature: m.feature,
            goals: m.goals,
            areas: m.areas,
          }
        : {}),
      ...(m.layoutGroup
        ? {
            layoutGroup: m.layoutGroup,
            areas: m.areas,
            typography: m.face === "lora" ? "Lora" : "Inter",
            head: m.head,
            style: m.style,
          }
        : {}),
      raw: JSON.stringify(m),
    });
  }
  models.forEach(add);
  const sites = read("src/portfolios.json");
  for (const file of fs
    .readdirSync("src/editions")
    .filter((x) => x.endsWith(".json") && x !== "locked.json")) {
    const entry = read("src/editions/" + file);
    if (entry.kind === "site") sites.push(entry);
    else add(entry);
  }
  const collections = verifyCollections(models, sites);
  for (const m of collections) {
    if (m.kind === "site") sites.push(m);
    else add(m);
  }
  const edition2 = newEditions(entries);
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([edition2, schemes]))
    .digest("hex");
  if (
    fingerprint !==
    "6d7e60277c0fcea9b8b4301328c1c389c6cf80f7d707b6b81aad95d0e58b6e99"
  )
    throw Error(
      "A segunda edição está preservada. Crie uma nova versão do modelo.",
    );
  for (const m of edition2) add(m);
  // Preserve v2 for existing documents. Each new design chooses its own meter.
  const meters = {
    classic: "line",
    executive: "pill",
    left: "pill",
    right: "marker",
    asym: "pill",
    timeline: "marker",
    editorial: "line",
    minimal: "line",
    grid: "pill",
    portrait: "marker",
    academic: "line",
    ats: "words",
  };
  for (const m of edition2) {
    const meter = meters[m.layoutGroup];
    if (!meter) throw Error("Estilo de nível ausente em " + m.name);
    add({ ...m, version: 3, meter });
  }
  const current = new Map();
  for (const entry of entries)
    if (!current.has(entry.id) || entry.version > current.get(entry.id).version)
      current.set(entry.id, entry);
  validateDesigns([...current.values()].map((x) => JSON.parse(x.raw)));
  for (const kind of [entries, sites]) {
    const seen = new Set();
    for (const m of kind) {
      const key = m.id + "@" + m.version;
      if (seen.has(key))
        throw Error("Identificador de modelo repetido: " + key);
      seen.add(key);
    }
  }
  return { entries, sites };
}
