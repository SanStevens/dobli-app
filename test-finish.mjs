import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import QR from "qrcode";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const pageURL = pathToFileURL("build/index.html").href;
try {
  for (const portfolio of [false, true]) {
    const kind = portfolio ? "portfolio" : "cv",
      errors = [];
    const p = await browser.newPage({
      viewport: { width: 360, height: 760 },
      offline: true,
      colorScheme: "dark",
      reducedMotion: "reduce",
      hasTouch: true,
    });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.addInitScript(() => {
      window.handoff = { copied: [], opened: [], files: [] };
      window.open = (u) => window.handoff.opened.push(u);
      Object.defineProperties(navigator, {
        clipboard: {
          value: {
            writeText: async (text) => window.handoff.copied.push(text),
          },
          configurable: true,
        },
        canShare: { value: () => true, configurable: true },
        share: {
          value: async ({ files }) => window.handoff.files.push(files[0].type),
        },
      });
    });
    const hit = (a) =>
      p
        .locator('[data-action="' + a + '"]')
        .first()
        .tap();
    const yes = () => p.locator("dialog .primary").tap();
    const cancel = () => p.locator("dialog button").last().tap();
    const screen = (s) => p.waitForSelector('main[data-screen="' + s + '"]');
    const waitPreview = () =>
      p.waitForSelector(portfolio ? "#preview iframe" : "#preview canvas");
    const download = async (a, ext) => {
      const [file] = await Promise.all([p.waitForEvent("download"), a()]);
      assert.equal(file.suggestedFilename(), "Dobli." + ext);
      const bytes = await readFile(await file.path());
      if (ext === "pdf") assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
      else assert.match(bytes.toString(), /Luísa da Silva/);
      await p.waitForSelector("#fileFeedback button");
    };
    await p.goto(pageURL);
    await hit("home");
    await hit(kind);
    await hit("write");
    await hit("example");
    await hit("suggest");
    await hit("accept");
    await p.fill("[data-field=name]", "Luísa da Silva");
    await hit("role:Atendente de loja");
    await hit("details");
    await hit("social");
    await hit("models");
    await waitPreview();
    await hit("export");
    await screen("export");
    const preview = "dobli.app/luisa-silva" + (portfolio ? "/portfolio" : "");
    assert.equal(await p.textContent(".displayLink"), preview);
    assert.deepEqual(
      await p.evaluate(() =>
        ["main", ".whats", ".downloadPdf"].map(
          (s) => getComputedStyle(document.querySelector(s)).backgroundColor,
        ),
      ),
      ["rgb(255, 248, 236)", "rgb(15, 163, 107)", "rgb(255, 107, 74)"],
    );
    await hit("copy");
    await cancel();
    assert.deepEqual(await p.evaluate(() => handoff.copied), []);
    await hit("copy");
    await yes();
    await p.waitForFunction(() => handoff.copied.length === 1);
    assert.deepEqual(await p.evaluate(() => handoff.copied), [
      "Prévia não publicada · " + preview,
    ]);
    await hit("share");
    await p.waitForFunction(() => handoff.files.length === 1);
    assert.deepEqual(await p.evaluate(() => handoff.files), [
      "application/pdf",
    ]);
    await download(() => hit("pdf"), "pdf");
    if (portfolio) {
      await download(() => hit("html"), "html");
      await download(
        () => p.locator("#fileFeedback button").first().tap(),
        "html",
      );
      await p.getByText("Conferir meu site", { exact: true }).tap();
      await p
        .frameLocator(".siteCheck iframe")
        .getByText("Luísa da Silva", { exact: false })
        .first()
        .waitFor({ state: "attached" });
      await p.getByText("Fechar prévia", { exact: true }).tap();
    }
    console.log(kind, "PDF e compartilhamento de arquivo OK");
    const manage = () => hit(portfolio ? "publish" : "online");
    await manage();
    await screen("publish");
    for (const invalid of [
      preview,
      "http://example.org/arquivo",
      "https://nome:senha@example.org/a",
      "ftp://example.org",
      "https://dobli.app./x",
    ]) {
      await p.fill("#address", invalid);
      await hit("existing");
      assert.equal(await p.locator("#qr").count(), 0);
    }
    const addr = "https://example.org/" + kind + "/luisa?versao=2&nome=Silva";
    await p.fill("#address", addr);
    await hit("existing");
    await p.waitForSelector("#qr[src]");
    const qr = await p.getAttribute("#qr", "src");
    assert(qr.startsWith("data:image/png"));
    const matrix = QR.create(addr).modules;
    assert(
      await p.evaluate(
        ({ data, size }) => {
          const c = document.createElement("canvas");
          c.width = c.height = 560;
          const ctx = c.getContext("2d");
          ctx.drawImage(document.querySelector("#qr"), 0, 0);
          const pixels = ctx.getImageData(0, 0, 560, 560).data;
          const coord = (x) => Math.floor(((x + 4.5) * 560) / (size + 8));
          return data.every(
            (m, i) =>
              Number(
                pixels[
                  (coord(i % size) + 560 * coord(Math.floor(i / size))) * 4
                ] < 128,
              ) === m,
          );
        },
        { data: [...matrix.data], size: matrix.size },
      ),
    );
    await hit("back");
    await screen("export");
    assert.equal(await p.textContent(".displayLink"), addr.slice(8));
    for (const large of [false, true]) {
      await p.setViewportSize({ width: 320, height: 640 });
      await p.evaluate((big) => {
        for (const c of ["large", "contrast"])
          document.documentElement.classList.toggle(c, big);
      }, large);
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            [...document.querySelectorAll(".finishButtons button")].every(
              (b) => b.offsetHeight >= 56,
            ),
        ),
      );
    }
    await p.setViewportSize({ width: 360, height: 760 });
    await hit("copy");
    await p.waitForFunction(() => handoff.copied.length === 2);
    assert.equal(await p.evaluate(() => handoff.copied.at(-1)), addr);
    await hit("share");
    await cancel();
    assert.deepEqual(await p.evaluate(() => handoff.opened), []);
    await hit("share");
    await p.locator("dialog .siteSave").tap();
    await p.waitForFunction(() => handoff.opened.length === 1);
    assert.deepEqual(await p.evaluate(() => handoff.opened), [
      "https://wa.me/?text=" + encodeURIComponent(addr),
    ]);
    await p.waitForFunction(() =>
      document.querySelector("#saveStatus")?.textContent.includes("Salvo"),
    );
    await p.reload();
    await hit("home");
    await p.locator(".resume button").tap();
    await screen("export");
    assert.equal(await p.textContent(".displayLink"), addr.slice(8));
    await manage();
    await p.waitForSelector("#qr[src]");
    assert.equal(await p.getAttribute("#qr", "src"), qr);
    await hit("resetLink");
    await hit("back");
    assert.equal(await p.textContent(".displayLink"), preview);
    await p.evaluate(() =>
      Object.defineProperty(navigator, "canShare", { value: () => false }),
    );
    await hit("share");
    await cancel();
    await p.waitForSelector("main:not([data-saving])");
    await hit("share");
    await download(yes, "pdf");
    await manage();
    await p.fill("#address", addr);
    await hit("existing");
    await p.waitForSelector("#qr[src]");
    await hit("back");
    await hit("back");
    await waitPreview();
    await p.selectOption(portfolio ? "#chooseSite" : "#cvName", { index: 1 });
    await waitPreview();
    await hit("export");
    await screen("export");
    assert.equal(await p.textContent(".displayLink"), preview);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      kind,
      "link, QR, WhatsApp simulado, retomada, remoção, troca de modelo OK",
    );
  }
} finally {
  await browser.close();
}
