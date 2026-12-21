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
