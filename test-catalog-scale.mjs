import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const current = pathToFileURL("build/index.html").href;
const previous = process.env.DOBLI_PREVIOUS
  ? pathToFileURL(process.env.DOBLI_PREVIOUS).href
  : current;
const errors = [];
try {
  for (const kind of ["cv", "portfolio"]) {
    const p = await browser.newPage({
      offline: true,
      hasTouch: true,
      reducedMotion: "reduce",
      viewport: { width: 360, height: 820 },
    });
    const web = kind === "portfolio",
      selector = web ? "#chooseSite" : "#cvName";
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    p.setDefaultTimeout(14000);
    const hit = (a) =>
      p
        .locator('[data-action="' + a + '"]')
        .first()
        .tap();
    const ready = () => p.waitForSelector('#preview[aria-busy="false"]');
    const saved = () =>
      p.waitForFunction(
        () =>
          document.querySelector("#saveStatus")?.textContent ===
          "Salvo neste aparelho",
      );
    const fingerprint = () =>
      p.evaluate(async (web) => {
        const src = web
          ? document.querySelector("#preview iframe").srcdoc
          : document.querySelector("#preview canvas").toDataURL();
        if (!src) throw Error("Prévia sem conteúdo");
        return Array.from(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(src),
            ),
          ),
        );
      }, web);
    const open = async () => {
      await p.goto(current);
      await hit("home");
      await hit(kind);
      await p.locator('[data-action^="open:"]').first().tap();
      await ready();
    };
    await p.goto(previous);
    await hit("home");
    await hit(kind);
    await hit("firstJob");
    await p.fill("[data-field=name]", "Ana Modelo");
    await p.fill("[data-field=role]", "Designer");
    await hit("details");
    await p.fill(
      "[data-field=bio]",
      "Projeto para conferir os modelos antigos.",
    );
    await hit("social");
    await hit("models");
    await ready();
    await p.selectOption(selector, web ? "2" : "77");
    await ready();
    await saved();
    const before = await fingerprint();
    await p.evaluate(() => {
      const rows = [];
      for (const [kind, base] of [
        ["cv", 110],
        ["site", 26],
      ]) {
        for (let i = 0; i < 1500; i++)
          rows.push({
            edition: rows.length + 1,
            kind,
            slot: base + i,
            version: 1,
            base_id: i % 5,
            name: "Coleção " + kind + " " + i,
            font: "inter",
            color: "green",
            density: "normal",
            motion: true,
          });
      }
      localStorage.setItem("dobli.catalog.v1", JSON.stringify(rows));
    });
    await open();
    assert.equal(await p.inputValue(selector), web ? "2" : "77");
    assert.deepEqual(await fingerprint(), before);
    assert((await p.locator(selector + " option").count()) <= 34);
    assert((await p.locator(".rail .choice").count()) <= 33);
    await p.selectOption(selector, "more");
    await p.waitForSelector(".modelFinder[open]");
    assert.equal(await p.locator(".modelHit").count(), 12);
    const name = "Coleção " + (web ? "site" : "cv") + " 1499";
    await p.fill(
      ".modelFinder input",
      "colecao " + (web ? "site" : "cv") + " 1499",
    );
    const slot = String((web ? 26 : 110) + 1499);
    const item = p.locator('.modelHit[data-model="' + slot + '"]');
    assert((await item.innerText()).includes(name));
    await item.tap();
    await ready();
    await saved();
    assert.equal(await p.inputValue(selector), slot);
    await p.evaluate(() => {
      const rows = JSON.parse(localStorage.getItem("dobli.catalog.v1"));
      for (const kind of ["cv", "site"]) {
        const last = rows.filter((x) => x.kind === kind).at(-1);
        rows.push({
          ...last,
          version: 2,
          edition: rows.length + 1,
          name: "Nova edição",
          color: "wine",
        });
      }
      localStorage.setItem("dobli.catalog.v1", JSON.stringify(rows));
    });
    const onV1 = await fingerprint();
    await open();
    assert.equal(await p.inputValue(selector), slot);
    assert((await p.innerText(".modelLabel b")).includes(name));
    assert.deepEqual(await fingerprint(), onV1);
    await hit("collections");
    await p.locator('[data-model="1000001"]').tap();
    await ready();
    await hit("browse");
    await p.fill(".modelFinder input", name);
    assert.equal(await item.locator("b").innerText(), name + " · v1");
    await p.locator(".modelFinder [data-close]").tap();
    await hit("compare");
    await p.waitForSelector('.pairPaper[aria-busy="false"]');
    await p.locator('[data-pick="0"]').tap();
    await ready();
    assert.deepEqual(await fingerprint(), onV1);
    assert.deepEqual(errors, []);
    console.log(
      kind,
      "3.000 edições simuladas, pesquisa, comparação, reabertura, fidelidade da prévia e v1 preservada",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
