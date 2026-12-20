import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const url = pathToFileURL("build/index.html").href;
const page = async () => {
  const p = await b.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
    offline: true,
  });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => console.error(e.message));
  await p.goto(url);
  return p;
};
const actions = (p) => ({
  hit: (a) =>
    p
      .locator('[data-action="' + a + '"]')
      .first()
      .click(),
  starts: (a) =>
    p
      .locator('[data-action^="' + a + '"]')
      .first()
      .click(),
  saved: () =>
    p.waitForFunction(
      () =>
        document.querySelector("#saveStatus")?.textContent ===
        "Salvo neste aparelho",
    ),
  ok: () => p.click("dialog button.primary"),
});
const selectFile = async (p, data) => {
  const wait = p.waitForEvent("filechooser");
  await actions(p).ok();
  await (await wait).setFiles(data);
};
let p;
try {
  p = await page();
  const { hit, starts, saved, ok } = actions(p);
  await hit("home");
  await hit("cv");
  await hit("write");
  await p.fill("#raw", "Atendimento em loja");
  await hit("undo");
  assert.equal(await p.inputValue("#raw"), "");
  await hit("redo");
  assert.equal(await p.inputValue("#raw"), "Atendimento em loja");
  await hit("suggest");
  await hit("accept");
  await p.fill("[data-field=name]", "Ana Teste");
  await hit("role:Atendente de loja");
  await hit("photo");
  await selectFile(p, "assets/mascote.png");
  await ok();
  await p.waitForSelector("[data-action=removePhoto]");
  await saved();
  const protectedData = await p.evaluate(async () => {
    const db = await new Promise((r) => {
      const q = indexedDB.open("dobli-editor");
      q.onsuccess = () => r(q.result);
    });
    return Promise.all(
      ["docs", "media"].map(
        (name) =>
          new Promise((r) => {
            const q = db.transaction(name).objectStore(name).getAll();
            q.onsuccess = () => r(q.result);
          }),
      ),
    );
  });
  assert(
    protectedData.every(
      (group) => group.length && group.every((x) => x.sealed === 1 && x.body),
    ),
  );
  assert(!JSON.stringify(protectedData).includes("Ana Teste"));
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("cv");
  await starts("open:");
  await hit("removePhoto");
  await ok();
  await p.waitForSelector("[data-action=removePhoto]", { state: "detached" });
  await saved();
  await hit("desk");
  await hit("library");
  await starts("archive:");
  await hit("version:0");
  await p.waitForSelector("[data-action=removePhoto]");
  console.log("OK mídia e dados protegidos, restauração da foto histórica");
  await hit("details");
  await p.fill("[data-field=email]", "ana@example.org");
  await p.fill("[data-field=education]", "Curso A");
  await p.fill(
    "[data-field=experience]",
    "Atendimento no comércio. ".repeat(35),
  );
  await hit("social");
  await hit("models");
  await hit("customize");
  const ready = () => p.waitForSelector(".studio [data-apply]:enabled");
  await ready();
  await p.check('.studio input[value="ocean"]');
  await p.selectOption(".studio [name=font]", "lora");
  await p.selectOption(".studio [name=density]", "fit");
  await p.click(".studio details:last-of-type summary");
  await p.click('.studio [aria-label="Subir Formação e cursos"]');
  await p.click(".studio details:first-of-type summary");
  await p.locator(".studio [name=scale]").fill("130");
  await ready();
  for (const width of [320, 390, 768]) {
    await p.setViewportSize({ width, height: 844 });
    await p.locator(".studio").evaluate((el) => (el.scrollTop = 0));
    assert(
      await p
        .locator(".studio")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: "build/personalizar-" + width + ".png" });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click(".studio [data-apply]");
  await p.waitForSelector(".studio", { state: "detached" });
  await hit("undo");
  await hit("customize");
  await ready();
  assert(await p.isChecked('.studio [value=""]'));
  await p.click(".studio [data-close]");
  await hit("redo");
  await saved();
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("cv");
  await starts("open:");
  await hit("customize");
  await ready();
  assert(await p.isChecked(".studio [value=ocean]"));
  assert.equal(await p.inputValue(".studio [name=font]"), "lora");
  assert.equal(await p.inputValue(".studio [name=scale]"), "130");
  await p.click(".studio [data-close]");
  const oldId = await p.inputValue("#cvName");
  await p.selectOption("#cvName", oldId === "1" ? "0" : "1");
  await hit("customize");
  await ready();
  assert.equal(await p.inputValue(".studio [name=scale]"), "100");
  await p.click(".studio [data-close]");
  await p.selectOption("#cvName", oldId);
  await hit("reviewPrint");
  await p.waitForSelector("dialog h2");
  console.log(await p.innerText("dialog"));
  await ok();
  await hit("recommend");
  await p.click(".suggestions [data-action^='try:']");
  await p.waitForSelector("#preview canvas");
  console.log("OK personalização, desfazer, refazer, A4 e sugestões");
  await hit("desk");
  await hit("back");
  await hit("portfolio");
  await hit("reuse");
  await starts("source:");
  await p.check('.part input[value="0"]');
  await p.check('.part input[value="1"]');
  await hit("applyParts");
  await hit("details");
  await hit("social");
  await hit("models");
  await hit("visibility");
  await p.uncheck("dialog [name=email]");
  await ok();
  await p.waitForSelector("dialog", { state: "detached" });
  await hit("customize");
  await ready();
  assert.equal(await p.locator(".studio .printTools").isVisible(), false);
  await p.selectOption(".studio [name=view]", "pdf");
  await ready();
  assert.equal(await p.locator(".studio .printTools").isVisible(), true);
  await p.selectOption(".studio [name=view]", "desktop");
  await p.check(".studio [name=still]");
  await p.check(".studio [value=wine]");
  await ready();
  await p.click(".studio [data-apply]");
  await p.waitForSelector(".studio", { state: "detached" });
  await hit("export");
  const wait = p.waitForEvent("download");
  await hit("html");
  const content = readFileSync(await (await wait).path(), "utf8");
  assert(!content.includes("example.org"));
  assert(content.includes("Ana Teste"));
  assert(content.includes("#82283d"));
  assert(content.includes("animation:none!important"));
  console.log("OK site baixado sem e-mail, com personalização");
  await p.close();
  p = await page();
  const a = actions(p);
  await a.hit("home");
  await a.hit("cv");
  await a.hit("import");
  const doc = await PDFDocument.create();
  for (let n = 0; n < 10; n++) doc.addPage().drawText("Folha " + n);
  const file = {
    name: "exemplo.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await doc.save()),
  };
  await p.evaluate(() => {
    const observer = new MutationObserver(() => {
      const pause = document.querySelector("[data-action=pauseRead]");
      if (
        pause &&
        document.querySelector("#progress").textContent.includes("página 3")
      ) {
        observer.disconnect();
        pause.click();
      }
    });
    observer.observe(document.querySelector("main"), {
      childList: true,
      subtree: true,
    });
  });
  await a.hit("read");
  await selectFile(p, file);
  await p.waitForSelector("[data-action=discardJob]");
  await a.saved();
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await a.hit("cv");
  await a.starts("open:");
  await p.waitForSelector("[data-action=discardJob]");
  await a.hit("read");
  await selectFile(p, file);
  await p.waitForSelector("#original");
  const output = await p.inputValue("#original");
  assert.equal(output.match(/Folha/g).length, 10);
  assert(output.includes("Folha 9"));
  console.log("OK retomada de PDF após fechar e reabrir");
} catch (e) {
  console.error(
    e.message.slice(0, 550),
    e.stack.split("\n").at(-1),
    (await p.innerText("body")).slice(-350),
  );
  await p.screenshot({ path: "build/erro.png" });
  process.exitCode = 1;
} finally {
  await b.close();
}
