import assert from "node:assert/strict";
import { packedCatalog } from "./catalog-build.mjs";
const definitions = packedCatalog();
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const errors = [];
try {
  for (const kind of ["cv", "portfolio"]) {
    const web = kind === "portfolio";
    const p = await browser.newPage({
      offline: true,
      hasTouch: true,
      reducedMotion: web ? "no-preference" : "reduce",
      viewport: { width: web ? 390 : 320, height: 806 },
    });
    p.setDefaultTimeout(16000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const tap = (q) => p.locator(q).first().tap();
    const hit = (a) => tap('[data-action="' + a + '"]');
    const fill = (k, t) => p.fill('[data-field="' + k + '"]', t);
    const selector = web ? "#chooseSite" : "#cvName";
    const ready = () => p.waitForSelector('#preview[aria-busy="false"]');
    const shot = async (key) => {
      if (process.env.SHOTS) {
        await p.waitForTimeout(480);
        await p.screenshot({
          path: "build/explore-" + kind + "-" + key + ".png",
        });
      }
      const sizes = await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            "dialog[open],.pairGrid,.modelHit,.filterLine,.pairPaper,.cvTones,.cvFilter",
          ),
        ]
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
          .map((n) => [n.className || n.tagName, n.clientWidth, n.scrollWidth]),
      );
      assert.deepEqual(
        sizes,
        [],
        kind + " " + key + " " + JSON.stringify(sizes),
      );
    };
    try {
      await p.goto(pathToFileURL("build/index.html").href);
      await hit("home");
      await hit(kind);
      await hit("firstJob");
      await fill("name", "Ana Martins");
      await fill("role", "Designer");
      await hit("details");
      await fill(
        "bio",
        "Crio identidades visuais e materiais para pequenas empresas.",
      );
      await fill("skills", "Desenho, ilustração, diagramação");
      await fill("education", "Design gráfico · 2025");
      await fill(
        "experience",
        "Pesquisa visual e criação de peças gráficas. ".repeat(95) +
          "Fim do relato.",
      );
      await fill("projects", "Projeto Horizonte");
      await hit("social");
      await hit("models");
      await ready();
      const first = await p.inputValue(selector);
      if (!web) {
        await hit("browse");
        await p.selectOption('[aria-label="Estrutura"]', "ats");
        await p.selectOption('[aria-label="Paleta"]', "Minimalista");
        const matches = await p.locator(".modelHit").allTextContents();
        assert.ok(
          matches.length >= 2 &&
            matches.every((x) => x.includes("Leitura linear")),
        );
        await shot("filters");
        await tap(".modelFinder [data-close]");
        await hit("customize");
        const swatches = p.locator(".cvTones input[name=color]");
        assert.equal(await swatches.count(), 37);
        await p.check('.cvTones input[value="indigo"]');
        await p.waitForSelector(".studio [data-apply]:enabled");
        assert.match(await p.innerText(".currentTone"), /Índigo/);
        await p.locator(".currentTone").scrollIntoViewIfNeeded();
        await shot("colors");
        await tap(".studio [data-close]");
        await ready();
      }
      await hit("collections");
      await p.waitForSelector(".modelHit " + (web ? "iframe" : ".sample"));
      const families = new Set(
        (web ? definitions.sites : definitions.entries)
          .filter((x) => x.family)
          .map((x) => x.id),
      );
      assert.equal(
        await p.locator(".modelHit").count(),
        Math.min(12, families.size),
      );
      await shot("families");
      await tap('[data-model="1000001"]');
      await ready();
      assert.equal(await p.inputValue(selector), "1000001");
      await p.locator(".paperStage").evaluate((n) => n.scrollIntoView());
      await shot("atelier");
      await hit("browse");
      await p.fill("dialog input[type=search]", "meridiano");
      await tap('[data-model="1000002"]');
      await ready();
      await hit("compare");
      await p.waitForFunction(
        () =>
          document.querySelectorAll(".pairPaper[aria-busy=false]").length === 2,
      );
      assert.equal(
        (await p
          .locator(".pairPaper " + (web ? "iframe" : "canvas"))
          .count()) >= 2,
        true,
      );
      await shot("pair");
      await tap('[data-view="0"]');
      await shot("large");
      await tap('[data-view="1"]');
      await tap(".designPair header button");
      assert.equal(await p.inputValue(selector), "1000002");
      await hit("compare");
      await tap(".swapDesign");
      assert.equal(await p.locator(".modelHit").count(), 12);
      assert.equal(await p.locator("[data-model='1000002']").count(), 0);
      await tap(".modelFinder [data-next]");
      await tap(".modelFinder [data-prev]");
      await p.fill("dialog input[type=search]", "brotar");
      await tap('[data-model="1000000"]');
      await p.waitForSelector('[data-pick="0"]:enabled');
      await tap('[data-pick="0"]');
      await ready();
      assert.equal(await p.inputValue(selector), "1000000");
      await hit("recommend");
      await p.waitForSelector(".suggestions " + (web ? "iframe" : ".sample"));
      await shot("tips");
      if (!web) {
        const ids = await p
          .locator('.suggestions [data-action^="try:"]')
          .evaluateAll((items) =>
            items.map((item) => Number(item.dataset.action.slice(4))),
          );
        const choices = ids.map((id) =>
          definitions.entries.filter((m) => m.id === id).at(-1),
        );
        for (const key of ["layoutGroup", "color"])
          assert.equal(
            new Set(choices.map((m) => m[key])).size,
            3,
            JSON.stringify(ids),
          );
      }
      await p.getByRole("button", { name: "Fechar", exact: true }).tap();
      if (web) {
        await hit("pdfView");
        await ready();
        await p.waitForSelector(".rail img.sample");
        assert.equal(await p.locator(".rail iframe").count(), 0);
        await hit("compare");
        await p.waitForSelector(".pairPaper canvas");
        await tap(".designPair header button");
        await hit("webView");
        await ready();
      }
      await p.waitForFunction(
        () =>
          document.querySelector("#saveStatus")?.textContent ===
          "Salvo neste aparelho",
      );
      await p.reload();
      await hit("home");
      await hit(kind);
      await tap('[data-action^="open:"]');
      await ready();
      assert.equal(await p.inputValue(selector), "1000000");
      await p.setViewportSize({ width: 768, height: 910 });
      await p.locator(".paperStage").evaluate((n) => n.scrollIntoView());
      await shot("reopen");
      await hit("export");
      const dl = p.waitForEvent("download");
      await hit(web ? "html" : "pdf");
      const bytes = readFileSync(await (await dl).path());
      if (web) {
        const html = bytes.toString();
        assert.match(html, /Ana Martins/);
        assert.match(
          html,
          /body.design-14 main>header|body.design-14 main > header/,
        );
      } else {
        const doc = await getDocument({
          data: Uint8Array.from(bytes),
          useSystemFonts: true,
        }).promise;
        assert(doc.numPages > 1);
        const text = (await (await doc.getPage(1)).getTextContent()).items
          .map((i) => i.str)
          .join(" ");
        assert.match(text, /ANA MARTINS/i);
        assert.match(
          (await (await doc.getPage(doc.numPages)).getTextContent()).items
            .map((i) => i.str)
            .join(" "),
          /Fim\s+do\s+relato/,
        );
        await doc.destroy();
      }
      assert.deepEqual(errors, []);
      console.log(
        kind,
        first,
        "OK busca, miniaturas, comparação, cancelamento, troca, retomada e exportação offline",
      );
    } catch (e) {
      await p.screenshot({ path: "build/explorer-failure.png" });
      console.log(errors);
      throw e;
    }
    await p.close();
  }
} finally {
  await browser.close();
}
