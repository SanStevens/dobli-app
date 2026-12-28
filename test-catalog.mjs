import { build } from "esbuild";
import { packedCatalog } from "./catalog-build.mjs";
import assert from "node:assert/strict";
import { structure } from "./src/text.mjs";
const data = packedCatalog();
const countLocal = new Set(
  data.entries.filter((x) => x.family).map((x) => x.id),
).size;
const countSites = new Set(data.sites.map((x) => x.id)).size;
const baseline = data.entries.find((x) => x.id === 77 && x.version === 1);
const updated = {
  ...baseline,
  version: 4,
  raw: JSON.stringify({ ...JSON.parse(baseline.raw), version: 4, side: -40 }),
};
data.entries.push(updated);
const available = 110;
for (let id = available; id < 3000; id++)
  data.entries.push({ ...baseline, id, raw: JSON.stringify({ id, side: 30 }) });
data.entries.find((x) => x.id === 2998).raw = "not parsed by search";
const out = await build({
  stdin: {
    contents:
      'export * from "./src/catalog.js"; export {createEditor} from "./src/editor.js";',
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  loader: { ".css": "text", ".woff2": "dataurl" },
  define: { CATALOG_DATA: JSON.stringify(data) },
});
const { design, catalog, searchDesigns, createEditor } = await import(
  "data:text/javascript;base64," +
    Buffer.from(out.outputFiles[0].contents).toString("base64")
);
assert.equal(catalog.length, 3000 + countLocal + countSites);
// Search only summary fields, even if no print definition is available.
const linear = searchDesigns(
  false,
  { text: "tecnologia", layoutGroup: "ats", toneGroup: "Minimalista" },
  {},
);
assert.ok(
  linear.length >= 2 &&
    linear.every(
      (x) => x.layoutGroup === "ats" && x.areas.includes("Tecnologia"),
    ),
);
const lazy = catalog.find((x) => x.key === "cv-2998");
const names = ["cv-2998", "cv-77", "cv-134"];
const expected = [2998, 77, 134];
for (const text of ["cadencia", "CADÊNCIA", ""]) {
  const matches = searchDesigns(
    false,
    { text, group: "favorites" },
    { favorites: names },
  );
  assert.deepEqual(
    matches.map((item) => item.id),
    expected,
  );
  assert.equal(matches[0], lazy);
}
assert.deepEqual(
  searchDesigns(true, { group: "favorites" }, { favorites: names }),
  [],
);
assert.equal(searchDesigns(false, { text: "" }, {}).length, 3000 + countLocal);
assert.equal(design(false, 77, 1).print.side, 34);
assert.equal(design(false, 77, 2).print.layoutGroup, "timeline");
assert.equal(design(false, 77, 3).print.meter, "marker");
assert.equal(design(false, 77).print.side, -40);
assert.equal(design(false, 2999).print.id, 2999);
const { editor, activate, selected, visibleData } = createEditor(
  () => catalog,
  () => {},
);
activate({
  model: 77,
  pinned: structuredClone(design(false, 77, 1)),
  chosen: true,
});
assert.equal(selected().print.side, 34);
editor.model = 4;
assert.equal(selected().id, 4);
editor.model = 77;
assert.equal(selected().print.side, 34);
activate({ model: 77 });
assert.equal(selected().print.side, -40);
editor.portfolio = true;
editor.data = {
  education: "Escola",
  courses: "Curso",
  certificates: "Certificado",
  gallery: ["Foto"],
  email: "não compartilhar",
};
editor.hidden = ["gallery", "education", "email"];
assert.deepEqual(visibleData(), { gallery: [] });
assert.equal(editor.data.courses, "Curso");
assert.equal(
  searchDesigns(
    false,
    { text: "cadencia", group: "recent" },
    { recent: ["cv-77"] },
  )[0].id,
  77,
);
assert.equal(
  structure("trabalhei numa loja atendia cliente e nunca mexia no caixa"),
  undefined,
);
console.log(
  "OK catálogo sintético com",
  catalog.length,
  "itens e quatro versões de Cadência",
);
