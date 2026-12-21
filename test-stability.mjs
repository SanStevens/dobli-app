import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const url = pathToFileURL("build/index.html").href;
const errors = [];
async function open(context) {
  const page = await (
    context ||
    (await browser.newContext({
      viewport: { width: 320, height: 740 },
      reducedMotion: "reduce",
      offline: true,
    }))
  ).newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("rede");
  });
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === window.failStore)
        throw new DOMException("Sem espaço", "QuotaExceededError");
      return add.apply(this, args);
    };
    const write = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "docs") window.writes = (window.writes || 0) + 1;
      if (this.name === window.failStore)
        throw new DOMException("Sem espaço", "QuotaExceededError");
      return write.apply(this, args);
    };
  });
  await page.goto(url);
  await page.getByRole("button", { name: "Pular", exact: true }).click();
  return page;
}
let p;
const click = (a) =>
  p
    .locator('[data-action^="' + a + '"]')
    .first()
    .click();
const saved = () =>
  p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
const quota = () =>
  p
    .getByText(/Faltou espaço/)
    .first()
    .waitFor();
const fail = (name) =>
  p.evaluate((name) => {
    window.failStore = name;
  }, name);
const confirm = () => p.click("dialog .primary");
async function choose(action, file) {
  await click(action);
  const event = p.waitForEvent("filechooser");
  await confirm();
  await (await event).setFiles(file);
}
async function reopen() {
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await click("cv");
  await click("open:");
  await saved();
}
const name = "[data-field=name]";
const field = "#raw";
try {
  p = await open();
  await click("cv");
  await click("write");
  await fail("vault");
  await p.fill(field, "Primeiro texto");
  await quota();
  await fail("");
  await click("retrySave");
  await saved();
  await p.evaluate(() => {
    window.writes = 0;
    const raw = document.querySelector("#raw");
    for (let i = 1; i <= 120; i++) {
      raw.value = "Edição " + i;
      raw.dispatchEvent(new Event("input", { bubbles: true }));
    }
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
  });
  await saved();
  assert.equal(await p.evaluate(() => window.writes), 1);
  // Shut down the page without unload handlers, then open a fresh editor.
  const context = p.context();
  await p.close({ runBeforeUnload: false });
  p = await open(context);
  await click("cv");
  await click("open:");
  assert.equal(await p.inputValue(field), "Edição 120");
  await saved();
  console.log(
    "120 edições na mesma tarefa, uma gravação, retomada offline sem evento de saída OK",
  );
  await fail("docs");
  await p.fill(field, "Texto em edição");
  await quota();
  await p.locator(field).pressSequentially(" agora");
  if (process.env.SHOTS)
    await p.screenshot({ path: "build/quota.png", fullPage: true });
  await click("desk");
  await p.click("dialog button:last-child");
  assert.equal(await p.inputValue(field), "Texto em edição agora");
  assert(await p.locator("[data-action=rescue]").isVisible());
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("retrySave");
  await p.locator("#toast").filter({ hasText: "Faltou espaço" }).waitFor();
  await fail("");
  await click("retrySave");
  await saved();
  await reopen();
  assert.equal(await p.inputValue(field), "Texto em edição agora");
  console.log(
    "Sem espaço, edição após falha, cancelar saída e tentar novamente OK",
  );
  await click("suggest");
  await click("edit");
  await p.fill("#proposal", "Atendimento no caixa");
  await click("accept");
  await p.fill(name, "Ana Teste");
  await saved();
  await fail("media");
  await choose("photo", "assets/mascote.png");
  await confirm();
  await quota();
  await p.fill(name, "Ana Teste Final");
  await fail("");
  await click("retrySave");
  await saved();
  await reopen();
  assert.equal(await p.inputValue(name), "Ana Teste Final");
  await p.waitForSelector("[data-action=removePhoto]");
  console.log(
    "Falha na mídia, gravação atômica de foto e texto após nova tentativa OK",
  );
  await fail("docs");
  await p.fill(name, "Alteração sem espaço");
  await quota();
  const original = p;
  p = await open(p.context());
  await click("cv");
  await click("open:");
  await saved();
  await p.fill(name, "Outra aba");
  await saved();
  await p.close();
  p = original;
  await fail("");
  await click("retrySave");
  await p
    .locator("#saveStatus")
    .filter({ hasText: "Outra aba alterou" })
    .waitFor();
  assert(!(await p.locator("[data-action=retrySave]").isVisible()));
  assert.equal(await p.inputValue(name), "Alteração sem espaço");
  await reopen();
  assert.equal(await p.inputValue(name), "Outra aba");
  console.log("Nova tentativa respeita versão gravada em outra aba OK");
  await p.context().close();
  p = await open();
  await click("cv");
  await click("import");
  const doc = await PDFDocument.create();
  for (let n = 1; n <= 6; n++) doc.addPage().drawText("Pagina " + n);
  const file = {
    name: "leitura.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await doc.save()),
  };
  await p.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (
        !document.querySelector("#progress")?.textContent.includes("página 2")
      )
        return;
      observer.disconnect();
      dispatchEvent(new Event("pagehide"));
      window.dobliPause();
    });
    observer.observe(document.querySelector("#progress"), { childList: true });
  });
  await choose("read", file);
  await p.getByText(/2 de 6 páginas lidas/).waitFor();
  await saved();
  await reopen();
  await p.getByText(/2 de 6 páginas lidas/).waitFor();
  await choose("read", {
    ...file,
    buffer: Buffer.concat([file.buffer, Buffer.from(" ")]),
  });
  await p.getByText(/Escolha o mesmo arquivo/).waitFor();
  await saved();
  await fail("docs");
  await choose("read", file);
  await quota();
  await p.getByText(/3 de 6 páginas lidas/).waitFor();
  await click("rescue");
  const password = "campo neblina falésia longa 91";
  await p.fill("[name=secret]", password);
  await p.fill("[name=repeat]", password);
  const download = p.waitForEvent("download");
  await confirm();
  const copy = readFileSync(await (await download).path());
  assert(!copy.includes("Pagina 1"));
  await p.context().close();
  p = await open();
  await click("hub");
  await click("documents");
  await click("importLocal");
  await p.locator("dialog input[type=file]").setInputFiles({
    name: "teste.dobli",
    mimeType: "application/octet-stream",
    buffer: copy,
  });
  await p.fill("[name=secret]", password);
  await confirm();
  await p.getByText("Salvar como novo documento?").waitFor();
  await confirm();
  await click("open:");
  await p.getByText(/3 de 6 páginas lidas/).waitFor();
  await choose("read", file);
  assert.equal(
    await p.inputValue("#original"),
    Array.from({ length: 6 }, (_, i) => "Pagina " + (i + 1)).join("\n"),
  );
  await saved();
  await reopen();
  assert.equal((await p.inputValue("#original")).split("\n").length, 6);
  assert.equal(await p.locator("[data-action=discardJob]").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Pausa, PDF diferente recusado, cópia parcial com senha e retomada em outro perfil offline OK",
  );
} catch (error) {
  console.error(
    (await p.innerText("body").catch(() => "")).slice(-650),
    errors,
  );
  throw error;
} finally {
  await browser.close();
}
