import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const url = pathToFileURL("build/index.html").href;
const errors = [];
let p;
async function start(context) {
  const ctx =
    context ||
    (await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      offline: true,
    }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => {
    console.log("Erro", e.message);
    errors.push(e.message);
  });
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("network");
  });
  await page.goto(url);
  return page;
}
const act = (a) =>
  p
    .locator('[data-action^="' + a + '"]')
    .first()
    .click();
const yes = () => p.locator("dialog .primary").click();
const cancel = () => p.locator("dialog button:last-child").click();
const ready = () =>
  p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
const count = async (prefix, n) =>
  p.waitForFunction(
    ([k, n]) =>
      document.querySelectorAll('[data-action^="' + k + '"]').length === n,
    [prefix, n],
  );
const fit = async (name) => {
  for (const width of [320, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    const bad = await p.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll("dialog,.draft,.tools"),
      ]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName + "." + el.className),
    );
    assert.deepEqual(bad, [], name + " " + width);
  }
  await p.screenshot({ path: "build/recovery-" + name + ".png" });
};
const password = "prado litorâneo rega vitral 94";
async function download(action) {
  await act(action);
  await p.waitForSelector(".localCopy");
  if (action !== "rescue") await fit("export");
  await p.fill("[name=secret]", password);
  await p.fill("[name=repeat]", "desigual");
  await yes();
  await p.getByText(/senhas são diferentes/).waitFor();
  await p.fill("[name=repeat]", password);
  const event = p.waitForEvent("download");
  await yes();
  const file = await event;
  assert(file.suggestedFilename().endsWith(".dobli"));
  const bytes = readFileSync(await file.path());
  assert(!bytes.includes(password) && !bytes.includes("Lia Duarte"));
  return bytes;
}
async function choose(bytes, pass = password) {
  await p.locator("dialog input[type=file]").setInputFiles({
    name: "copia.dobli",
    mimeType: "application/octet-stream",
    buffer: bytes,
  });
  await p.fill("[name=secret]", pass);
  await yes();
}
const modal = () => p.getByText("Salvar como novo documento?").waitFor();
const storage = () =>
  p.evaluate(async () => {
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open("dobli-editor");
      r.onsuccess = () => ok(r.result);
      r.onerror = no;
    });
    const rows = await Promise.all(
      ["docs", "media"].map(
        (k) =>
          new Promise((ok) => {
            const r = db.transaction(k).objectStore(k).getAll();
            r.onsuccess = () => ok(r.result);
          }),
      ),
    );
    db.close();
    return rows.map((items) => ({
      n: items.length,
      sealed: items.every((x) => x.sealed === 1),
    }));
  });
try {
  p = await start();
  await act("home");
  await act("cv");
  await act("write");
  await p.fill("#raw", "Trabalhei na loja de tecidos");
  await ready();
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await act("cv");
  await act("open:");
  await p.fill("#raw", "Trabalhei em duas lojas de tecidos");
  await act("suggest");
  await act("edit");
  await p.fill("#proposal", "Atendimento em duas lojas de tecidos.");
  await act("accept");
  await p.fill("[data-field=name]", "Lia Duarte");
  await act("role:Atendente");
  await act("photo");
  const pick = p.waitForEvent("filechooser");
  await yes();
  await (await pick).setFiles("assets/mascote.png");
  await yes();
  await p.waitForSelector("[data-action=removePhoto]");
  await ready();
  await act("desk");
  await act("library");
  await p.locator(".celebrate").waitFor({ state: "detached" });
  await fit("library");
  const bytes = await download("exportLocal:");
  console.log("Cópia do currículo com foto criada");
  await act("forget:");
  await cancel();
  await count("open:", 1);
  await act("forget:");
  await yes();
  await act("trash");
  await count("reinstate:", 1);
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await act("cv");
  await count("open:", 0);
  await act("trash");
  await fit("trash");
  assert((await storage()).every((x) => x.n === 1 && x.sealed));
  await act("purge:");
  await cancel();
  await count("reinstate:", 1);
  await act("reinstate:");
  await yes();
  await count("archive:", 1);
  await act("open:");
  assert.equal(await p.inputValue("[data-field=name]"), "Lia Duarte");
  await p.waitForSelector("[data-action=removePhoto]");
  await act("desk");
  await act("library");
  await act("archive:");
  await act("version:");
  assert.equal(await p.inputValue("#raw"), "Trabalhei na loja de tecidos");
  await ready();
  await act("desk");
  await act("library");
  await count("open:", 2);
  const dropped = (
    await p
      .locator('[data-action^="forget:"]')
      .last()
      .getAttribute("data-action")
  ).split(":")[1];
  await p.locator('[data-action^="forget:"]').last().click();
  await yes();
  await act("trash");
  await act("purge:");
  await yes();
  await p.waitForSelector(".emptyTrash");
  const [docs, media] = await storage();
  assert.equal(docs.n, 1);
  assert.equal(media.n, 1); // the restored historical document retains its own media row
  assert(
    await p.evaluate(async (id) => {
      const db = await new Promise((ok) => {
        const r = indexedDB.open("dobli-editor");
        r.onsuccess = () => ok(r.result);
      });
      const rows = await Promise.all(
        ["docs", "media"].map(
          (k) =>
            new Promise((ok) => {
              const r = db.transaction(k).objectStore(k).get(id);
              r.onsuccess = () => ok(r.result);
            }),
        ),
      );
      db.close();
      return rows.every((x) => x === undefined);
    }, dropped),
  );
  console.log(
    "Lixeira, reinício, restauração, versões anteriores e exclusão definitiva OK",
  );
  await p.close();
  p = await start();
  await act("home");
  await act("hub");
  await act("documents");
  await fit("documents");
  await act("importLocal");
  await fit("import");
  await choose(bytes, "outra senha");
  await p.getByText(/Confira a senha e o arquivo/).waitFor();
  const modified = Buffer.from(bytes);
  modified[modified.length - 1] ^= 1;
  await choose(modified);
  await p.waitForSelector("dialog button.primary:enabled");
  await p.getByText(/Confira a senha e o arquivo/).waitFor();
  await choose(bytes);
  await modal();
  await cancel();
  assert.equal((await storage())[0].n, 0);
  await act("importLocal");
  await choose(bytes);
  await modal();
  await yes();
  await count("open:", 1);
  await act("importLocal");
  await choose(bytes);
  await modal();
  await yes();
  await count("open:", 2);
  await act("open:");
  await p.waitForSelector("[data-action=removePhoto]");
  assert.equal(await p.inputValue("[data-field=name]"), "Lia Duarte");
  await ready();
  console.log(
    "Senha incorreta, arquivo alterado, cancelar e recuperar duas vezes em outra instalação sem substituir OK",
  );
  const first = p;
  p = await start(p.context());
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await act("cv");
  await act("open:");
  await p.fill("[data-field=name]", "Versão mais recente");
  await ready();
  await p.close();
  p = first;
  await p.fill("[data-field=name]", "Versão em conflito");
  await p.waitForSelector("#saveStatus.warning");
  const emergency = await download("rescue");
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await act("hub");
  await act("documents");
  await act("importLocal");
  await choose(emergency);
  await modal();
  await yes();
  await count("open:", 3);
  await act("open:");
  assert.equal(await p.inputValue("[data-field=name]"), "Versão em conflito");
  await act("desk");
  await act("library");
  await p.locator('[data-action^="open:"]').nth(1).click();
  assert.equal(await p.inputValue("[data-field=name]"), "Versão mais recente");
  assert.deepEqual(errors, []);
  console.log(
    "Conflito entre abas, recuperação de emergência e funcionamento sem rede OK",
  );
} catch (e) {
  console.log(
    (
      await p
        ?.locator("body")
        .innerText()
        .catch(() => "")
    )?.slice(-800),
  );
  throw e;
} finally {
  await browser.close();
}
