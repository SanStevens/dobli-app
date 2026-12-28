import { build } from "esbuild";
import { packedCatalog } from "./catalog-build.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const out = await build({
  stdin: {
    contents: `
    import {printBytes,inspectPDF,formatFor,saveFormat,cleanFormats} from "./src/format";
    import {openPDF} from "./src/read";
    import {catalog} from "./src/catalog"; const models=catalog.filter(x=>!x.portfolio).map(x=>x.print);
    window.check={printBytes,inspectPDF,formatFor,saveFormat,cleanFormats,openPDF,models};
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
  const prefs = await p.evaluate(() => {
    const { formatFor, saveFormat, cleanFormats } = window.check;
    const style = { key: "cv-9", version: 1 };
    const saved = saveFormat({ font: "lora" }, style, {
      font: "inter",
      points: 11.5,
    });
    const fresh = cleanFormats(JSON.parse(JSON.stringify(saved)));
    return [
      formatFor(fresh, style),
      formatFor(fresh, { ...style, version: 2 }),
      formatFor(fresh, { key: "site-9", version: 1 }),
      formatFor(saveFormat(fresh, style, {}), style),
      cleanFormats({
        points: -1,
        order: ["skills"],
        byModel: { invalid: { font: "inter" } },
      }),
    ];
  });
  assert.deepEqual(prefs, [
    { font: "inter", points: 11.5 },
    { font: "lora" },
    { font: "lora" },
    {},
    { byModel: {} },
  ]);
  console.log("Versões, rascunhos anteriores, restauração e validação OK");
  p.on("console", (m) => {
    if (m.text().startsWith("A4 ")) console.log(m.text());
  });
  const results = await p.evaluate(async (styled) => {
    const { models, printBytes, openPDF, inspectPDF } = window.check;
    const data = {
      name: "Beatriz Ribeiro da Silva",
      role: "Assistente de operações",
      city: "Recife",
      email: "contato@example.com",
      contact: "(81) 98888-0000",
      bio: "Trabalho com organização de documentos e estoque.",
      skills: "Excel: 4/5\nVendas: 3/5",
      languages: "Inglês: 3/5\nEspanhol: 4/5",
      education:
        "Administração de empresas\nOrganização de arquivos e controle de estoque",
      projects: "Projeto de inventário anual",
      experience:
        (
          "Atendimento ao público e organização de produtos. ".repeat(9) + "\n"
        ).repeat(8) + "TERMINOU",
    };
    if (styled)
      Object.assign(data, {
        typeset: "v1",
        bio: "**Trabalho** com *organização de documentos* e estoque.\n\n• Atendimento ao público",
        networks: "https://example.org/portfolio",
      });
    let pages = 0,
      total = 0;
    const errors = [];
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    context.fillStyle = "#0FA36B";
    context.fillRect(0, 0, 128, 128);
    const photo = canvas.toDataURL("image/jpeg");
    for (const m of models) {
      for (const points of m.family ? [9.5, 13, m.size] : [9.5, 13]) {
        const format = {
          points,
          density: points === 13 ? "airy" : "compact",
          font: points === 13 ? "lora" : "inter",
          order: [
            "languages",
            "projects",
            "skills",
            "contact",
            "education",
            "bio",
            "experience",
          ],
        };
        const doc = await openPDF(
          await printBytes(
            m.family ? { ...data, photo } : data,
            m,
            false,
            m.family && points === m.size ? {} : format,
          ),
        );
        try {
          const report = await inspectPDF(doc);
          const links = new Set();
          let text = "",
            match = false;
          for (let i = 1; i <= doc.numPages; i++) {
            const current = await doc.getPage(i);
            if (styled)
              for (const a of await current.getAnnotations())
                links.add(a.unsafeUrl);
            const items = (await current.getTextContent()).items;
            text += items.map((it) => it.str).join("");
            match ||= items.some(
              (it) =>
                it.str.includes("TERMINOU") &&
                Math.abs(it.height - points) < 0.01,
            );
          }
          const warnings = report.warnings.filter(
            (w) => !w.includes("pouco texto"),
          );
          if (
            (styled &&
              (text.includes("*") ||
                !text.includes("Trabalho") ||
                !links.has("tel:+5581988880000") ||
                !links.has("https://example.org/portfolio") ||
                !links.has("mailto:contato@example.com"))) ||
            /[1-5]\s*\/\s*5/.test(text) ||
            !match ||
            !text.includes("Inglês") ||
            !text.includes("inventário") ||
            warnings.length
          )
            errors.push([m.id, points, warnings, match]);
          pages += report.pages;
          total++;
        } finally {
          await doc.destroy();
        }
      }
      if (total % 40 === 0) console.log("A4 " + total);
    }
    return { total, pages, errors };
  }, process.argv.includes("--styled"));
  console.log(
    results.total +
      " PDFs, " +
      results.pages +
      " folhas, " +
      results.errors.length +
      " falhas",
  );
  assert.deepEqual(results.errors, []);
} finally {
  await browser.close();
}
