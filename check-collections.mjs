import fs from "node:fs";
import { createHash } from "node:crypto";
const dir = "src/collections/";
export const firstLocal = 1000000;
const read = (file) => fs.readFileSync(dir + file, "utf8");
export function verifyCollections(models, sites) {
  const files = fs.readdirSync(dir);
  const lock = JSON.parse(read("releases.json"));
  for (const f of files)
    if (f !== "releases.json" && !Object.hasOwn(lock, f))
      throw Error("Arquivo de coleção sem registro: " + f);
  const rows = [];
  const invalid = (s) => {
    throw Error("Coleção inválida: " + s);
  };
  for (const [file, hash] of Object.entries(lock)) {
    if (!/^(?:cv|site)-[0-9]+-[0-9]+\.(?:json|css)$/.test(file)) invalid(file);
    const content = read(file);
    if (createHash("sha256").update(content).digest("hex") !== hash)
      invalid(file + " pertence a uma edição preservada.");
    if (file.endsWith(".css")) continue;
    const m = JSON.parse(content);
    if (
      !["cv", "site"].includes(m.kind) ||
      file !== m.kind + "-" + m.id + "-" + m.version + ".json" ||
      !Number.isSafeInteger(m.id) ||
      m.id < firstLocal ||
      m.id > 999999999 ||
      !Number.isSafeInteger(m.version) ||
      m.version < 1 ||
      m.version > 999999999 ||
      ![m.family, m.name, m.category, m.subcategory, m.feature].every(
        (s) => typeof s === "string" && s.trim() && !/[<>&]/.test(s),
      ) ||
      ![m.areas ?? [], m.goals ?? []].every(
        (a) => Array.isArray(a) && a.every((s) => typeof s === "string"),
      )
    )
      invalid(file);
    if (m.kind === "cv") {
      for (const prop of [
        "head",
        "style",
        "detail",
        "photo",
        "color",
        "side",
        "size",
        "category",
      ])
        if (!models.some((base) => base[prop] === m[prop]))
          invalid(file + " " + prop);
    } else {
      if (
        !sites.some((base) => base.layout === m.layout) ||
        !["adaptive", "none"].includes(m.motion)
      )
        invalid(file);
      const css = file.replace(".json", ".css");
      m.sheet = read(css);
      if (!lock[css] || /<|@import|url\s*\(/i.test(m.sheet)) invalid(css);
    }
    rows.push(m);
  }
  const versions = new Map(
    rows.map((m) => [[m.kind, m.id, m.version].join("/"), m]),
  );
  for (const m of rows) {
    if (m.version > 1 && !versions.has([m.kind, m.id, m.version - 1].join("/")))
      invalid("versão ausente");
    if (
      m.kind === "site" &&
      versions.get(["cv", m.printId, m.printVersion].join("/"))?.family !==
        m.family
    )
      invalid("impressão ausente");
  }
  return rows;
}
