import { levelStyles, parseLevel, levelText } from "./src/levels.mjs";
import fs from "node:fs";
import {
  schemes,
  layouts,
  colorGroups,
  preferences,
  affinity,
  varied,
} from "./src/cv-design.mjs";
import { validateDesigns } from "./cv-editions.mjs";
import { build } from "esbuild";
import { packedCatalog } from "./catalog-build.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
assert.equal(parseLevel("Excel: 4/5").level, 4);
assert.equal(parseLevel("Gestão de Pessoas - Avançado").level, 5);
assert.equal(parseLevel("**Inglês: 3 / 5**").title, "**Inglês**");
assert.equal(parseLevel("HTML5"), undefined);
assert.equal(levelText("HTML5: 2/5"), "HTML5 · Pré-intermediário");
assert.equal(levelText("Excel 365"), "Excel 365");
const out = await build({
  stdin: {
    contents: `
    import {printBytes,inspectPDF,formatFor,saveFormat,cleanFormats} from "./src/format";
    import {openPDF,raster} from "./src/read";
    import {catalog} from "./src/catalog"; const models=catalog.filter(x=>!x.portfolio).map(x=>x.print);
    window.check={raster,printBytes,inspectPDF,formatFor,saveFormat,cleanFormats,openPDF,models};
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  minify: true,
  loader: {
    ".gz": "binary",
    ".woff2": "dataurl",
    ".png": "dataurl",
    ".ttf": "binary",
    ".css": "text",
  },
  define: {
    CATALOG_DATA: JSON.stringify(packedCatalog()),
    TEST_MODE: "false",
    OCR_WORKER: '""',
    PUBLISH_URL: '""',
  },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ offline: true });
  await p.addScriptTag({ content: out.outputFiles[0].text });
  const models = await p.evaluate(() => window.check.models);
  validateDesigns(models);
  assert.ok(models.length >= 113);
  assert.equal(new Set(models.map((m) => m.color)).size, 36);
  assert.equal(new Set(models.map((m) => m.layoutGroup)).size, 12);
  assert.equal(colorGroups.length, 6);
  assert.throws(() => validateDesigns([...models, models[0]]), /repetida/);
  for (const area of Object.keys(preferences)) {
    const ranked = models
      .filter((x) => x.areas.includes(area))
      .map((card) => ({ card, rank: affinity(card, area) }))
      .sort((a, b) => b.rank - a.rank);
    const choices = varied(ranked).map((x) => x.card);
    for (const key of ["layoutGroup", "color"])
      assert.equal(new Set(choices.map((x) => x[key])).size, 3, area);
  }
  const gallery = [],
    prints = new Map(),
    problems = [];
  const distance = (a, b) =>
    a.reduce((v, n, i) => v + Math.abs(n - b[i]), 0) / a.length;
  let min = Infinity,
    closest = "";
  for (const model of models) {
    const sample = await p.evaluate(async (m) => {
      const { printBytes, inspectPDF, openPDF, raster } = window.check;
      const data = {
        typeset: "v1",
        name: "Ana Martins",
        role: "Analista de projetos",
        email: "ana@example.org",
        contact: "(11) 90000-0000",
        city: "São Paulo, SP",
        bio: "Organizo projetos de tecnologia e educação. Tenho experiência em planejamento de entregas, análise de indicadores e facilitação de oficinas.",
        experience:
          "**Analista de projetos**\nEstúdio Ipê  |  2023 – atual\n• Coordeno entregas com equipes de design e desenvolvimento.\n• Organizei a implantação de uma biblioteca digital em três escolas.\n\n**Assistente de operações**\nInstituto Horizonte  |  2020 – 2023\n• Acompanhei o orçamento de oficinas e os prazos de fornecedores.\n• Criei relatórios para a equipe de educação.",
        education:
          "**Administração de empresas**\nFaculdade do Vale  |  2016 – 2019",
        skills:
          "Planejamento: 5/5\nAnálise de dados: 3/5\nExcel – Avançado\nGestão de prazos: 4/5",
        languages: "Inglês: 3/5\nEspanhol: 1/5",
        projects:
          "**Biblioteca aberta**\nOrganização de acervo e treinamento dos monitores.",
        gallery: [],
      };
      const doc = await openPDF(await printBytes(data, m, false, {}));
      try {
        const report = await inspectPDF(doc);
        const large = await raster(doc, 1, 1.18),
          small = await raster(doc, 1, 0.36);
        function fingerprint(c) {
          const cv = document.createElement("canvas");
          cv.width = 60;
          cv.height = 85;
          const ctx = cv.getContext("2d");
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(c, 0, 0, 60, 85);
          const px = ctx.getImageData(0, 0, 60, 85).data;
          return Array.from({ length: 5100 }, (_, i) =>
            Math.round((px[4 * i] + px[4 * i + 1] + px[4 * i + 2]) / 3),
          );
        }
        return {
          warnings: report.warnings,
          pages: doc.numPages,
          src: large.toDataURL("image/jpeg", 0.9),
          large: fingerprint(large),
          small: fingerprint(small),
        };
      } finally {
        await doc.destroy();
      }
    }, model);
    const gap = distance(sample.large, sample.small);
    if (sample.pages !== 1 || sample.warnings.length || gap > 10)
      problems.push([model.id, sample.pages, sample.warnings, gap]);
    for (const [id, v] of prints) {
      const d = distance(sample.large, v);
      if (d < min) {
        min = d;
        closest = id + " / " + model.id;
      }
      if (d < 1) problems.push([id, model.id, "Imagens muito parecidas", d]);
    }
    prints.set(model.id, sample.large);
    const { name, category, layoutGroup, color, areas, id } = model;
    gallery.push({
      id,
      name,
      category,
      layout: layouts[layoutGroup],
      meter: levelStyles[model.meter],
      accent: schemes[color].accent,
      group: schemes[color].group,
      tone: schemes[color].name,
      areas,
      src: sample.src,
    });
  }
  if (process.env.SHOTS)
    fs.writeFileSync(process.env.SHOTS, JSON.stringify(gallery));
  console.log(
    models.length,
    "modelos. Menor diferença de luminosidade",
    min,
    closest,
    problems.length,
    "alertas",
    problems.slice(0, 12),
  );
  assert.equal(problems.length, 0);
} finally {
  await browser.close();
}
