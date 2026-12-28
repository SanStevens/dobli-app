import { build } from "esbuild";
import { packedCatalog } from "./catalog-build.mjs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const out = await build({
  stdin: {
    contents: `
import {catalog,website,design} from "./src/catalog";
import {site} from "./src/site";
import {printBytes,inspectPDF} from "./src/format";
import {openPDF} from "./src/read";
window.api={ids:catalog.filter(x=>x.portfolio).map(x=>x.id),site,website,design,printBytes,openPDF,inspectPDF}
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
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const engine = await b.newPage({ offline: true }),
    p = await b.newPage({
      offline: true,
      viewport: { width: 360, height: 760 },
      reducedMotion: "reduce",
    });
  const problems = [];
  p.on("pageerror", (e) => problems.push(e.message));
  p.setDefaultTimeout(4400);
  await engine.addScriptTag({ content: out.outputFiles[0].text });
  await engine.evaluate(() => {
    const gallery = ["#ff6b4a", "#0fa36b", "#12211b", "#fff8ec"].map(
      (clr, i) => {
        const c = document.createElement("canvas");
        c.width = i === 0 ? 400 : 240;
        c.height = 300;
        const ctx = c.getContext("2d");
        ctx.fillStyle = clr;
        ctx.fillRect(0, 0, c.width, 300);
        return c.toDataURL("image/jpeg");
      },
    );
    window.sample = {
      name: "Lia Duarte",
      role: "Design",
      gallery,
      bio: "Design de interiores e estampas",
      works: [
        {
          title: "Jardim",
          description: "Padrão floral e formas",
          count: 3,
          compare: true,
        },
        {
          title: "Estúdio",
          description: "Teste da galeria",
          count: 1,
          compare: false,
        },
      ],
    };
  });
  let pages = 0;
  const ids = await engine.evaluate(() => window.api.ids);
  for (const id of ids) {
    const result = await engine.evaluate(async (id) => {
      const { website, site, design, printBytes, openPDF, inspectPDF } =
        window.api;
      const style = design(true, id),
        { works, ...legacy } = window.sample;
      if (
        !style.family &&
        website(legacy, style) !== site(legacy, style.layout)
      )
        throw Error("Modelo anterior alterado");
      if (style.family && website(legacy, style) === site(legacy, style.layout))
        throw Error("Estilo da coleção ausente");
      if (style.family) {
        window.sample.photo = window.sample.gallery[0];
        window.sample.name = "Lia Duarte da Silva Oliveira";
      }
      const typeset = {
        ...window.sample,
        typeset: "v1",
        contact: "(11) 98765-4321",
        works: works.map((w) => ({
          ...w,
          description: "**Projeto** de *teste*",
        })),
      };
      const html = website(
        { ...typeset, projects: id % 2 ? "Texto anterior" : "" },
        style,
      );
      const doc = await openPDF(
        await printBytes(
          typeset,
          style.print,
          true,
          id % 2 ? { font: "lora", points: 11 } : {},
        ),
      );
      try {
        const checks = await inspectPDF(doc);
        let text = "";
        for (let j = 1; j <= doc.numPages; j++)
          text += (await (await doc.getPage(j)).getTextContent()).items
            .map((i) => i.str)
            .join(" ");
        return { html, checks, text };
      } finally {
        await doc.destroy();
      }
    }, id);
    if (result.checks.warnings.length)
      problems.push([id, result.checks.warnings]);
    for (const term of ["Antes", "Depois", "Jardim", "Estúdio"])
      assert.ok(result.text.includes(term), id + " " + term);
    assert(
      !result.text.includes("*") && result.text.includes("Projeto"),
      "Formatação no PDF " + id,
    );
    assert(result.html.includes('href="tel:+5511987654321"'), "Telefone " + id);
    pages += result.checks.pages;
    await p.goto("about:blank");
    await p.setContent(result.html);
    if (id >= 1000000) {
      assert.equal(
        await p.locator("h1").innerText(),
        "Lia Duarte da Silva Oliveira",
      );
      assert(
        await p
          .locator(".portrait")
          .evaluate((img) => img.complete && img.naturalWidth > 0),
      );
    }
    if (id === 5) await p.click('.desk [data-open="fotos"]');
    if (id === 11) await p.click('[data-panel="fotos"]');
    assert.equal(await p.locator(".workCopy p b").count(), 2);
    assert.equal(await p.locator(".workCopy p i").count(), 2);
    assert.equal(await p.locator(".workStory").count(), 2);
    const input = p.locator(".splitView input");
    await input.press("ArrowLeft");
    assert.equal(
      await p
        .locator(".splitView")
        .evaluate((n) => n.style.getPropertyValue("--cut")),
      "49%",
    );
    for (const width of id >= 1000000 ? [320, 390, 768, 1200] : [360, 1200]) {
      await p.setViewportSize({ width, height: 780 });
      const status = await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            ".workStory,.workDeck,.splitView,.workMedia",
          ),
        ]
          .filter((n) => !n.clientWidth || n.scrollWidth > n.clientWidth + 3)
          .map((n) => [n.className, n.clientWidth, n.scrollWidth]),
      );
      if (status.length) problems.push([id, width, status]);
    }
    await p.setViewportSize({ width: 360, height: 760 });
    if (id % 5 === 0) console.log(id);
  }
  console.log(
    ids.length + " sites, " + ids.length + " PDFs,",
    pages,
    "páginas",
    JSON.stringify(problems).slice(0, 1500),
  );
  assert.deepEqual(problems, []);
} finally {
  await b.close();
}
