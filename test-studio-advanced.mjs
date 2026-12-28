import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    offline: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(22000);
  const hit = (k) => p.click('[data-action="' + k + '"]');
  const ready = () => p.waitForSelector(".studio [data-apply]:enabled");
  const open = async () => {
    await hit("customize");
    await ready();
  };
  const close = async (apply = false) => {
    await p.click(apply ? ".studio [data-apply]" : ".studio [data-close]");
    await p.waitForSelector(".studio", { state: "detached" });
  };
  const tap = async (q) => {
    await p.click(".studio " + q);
    await ready();
  };
  const sheets = async () =>
    Number((await p.textContent(".leafNav span")).split(" de ")[1]);
  const setSize = async () => {
    await p.locator('[data-size="0.5"]').evaluate((b) => {
      for (let i = 0; i < 8; i++) b.click();
    });
    await ready();
  };
  await p.goto(pathToFileURL("build/index.html").href);
  await hit("home");
  await hit("cv");
  await hit("write");
  await p.fill("#raw", "Atendimento ao cliente");
  await hit("suggest");
  await hit("accept");
  await p.fill("[data-field=name]", "Clara Nogueira");
  await p.fill("[data-field=role]", "Assistente administrativa");
  await hit("details");
  await p.fill("[data-field=email]", "clara@example.com");
  await p.fill("[data-field=skills]", "Atendimento\nExcel: 4/5");
  await p.fill("[data-field=languages]", "Português\nInglês: 3/5");
  await p.fill("[data-field=education]", "Técnico em Administração");
  await p.fill(
    "[data-field=bio]",
    "Atuo na organização de documentos e no atendimento ao público.",
  );
  const lines = [
    "Organização de documentos e arquivos",
    "Controle de pedidos e cadastro de clientes",
    "Registro de entregas e recebimentos",
    "Atendimento no balcão e por telefone",
    "Conferência das mercadorias recebidas",
  ];
  await p.fill(
    "[data-field=experience]",
    Array.from({ length: 62 }, (_, i) => lines[i % lines.length]).join("\n"),
  );
  await hit("social");
  await hit("models");
  await p.selectOption("#cvName", "0");
  await open();
  for (const style of ["words", "line", "pill", "marker"]) {
    await p.selectOption(".studio [name=meter]", style);
    await ready();
  }
  await p.selectOption(".studio [name=density]", "airy");
  await p.check(".studio [value=ocean]");
  await setSize();
  assert.equal(await p.innerText(".fontScale output"), "13 pt");
  const before = await sheets();
  assert.ok(before >= 2);
  console.log("Folhas iniciais", before);
  const preview = () =>
    p
      .locator(".studio canvas")
      .first()
      .evaluate((c) => c.toDataURL().length);
  const first = await preview();
  await tap('[data-turn="1"]');
  assert.notEqual(await preview(), first);
  assert.match(await p.textContent(".leafNav span"), /^2 de/);
  await tap('[data-turn="-1"]');
  assert.equal(await preview(), first);
  await p.click(".studio details:last-of-type summary");
  assert.equal(await p.locator("[data-row]").count(), 7);
  await tap('[aria-label="Subir Idiomas"]');
  assert.ok(await p.isDisabled('[aria-label="Subir Contato"]'));
  await p.click(".studio details:last-of-type summary");
  for (const width of [320, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    await p.locator(".studio").evaluate((el) => (el.scrollTop = 0));
    assert.ok(
      await p
        .locator(".studio")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: "/tmp/studio-" + width + ".png" });
  }
  await tap("[data-fit]");
  const after = await sheets();
  console.log("Ajuste", await p.innerText(".fitNote"));
  assert.ok(after < before);
  await p.screenshot({ path: "/tmp/studio-fit.png" });
  await tap("[data-fit]");
  assert.equal(await sheets(), before);
  assert.equal(await p.inputValue(".studio [name=density]"), "airy");
  await tap("[data-fit]");
  await close(true);
  await p.selectOption("#cvName", "1");
  await open();
  assert.equal(await p.innerText(".fontScale output"), "10 pt");
  assert.ok(await p.isChecked('.studio [value=""]'));
  await p.check(".studio [value=wine]");
  await ready();
  await close(true);
  await p.selectOption("#cvName", "0");
  await open();
  assert.ok(await p.isChecked(".studio [value=ocean]"));
  assert.equal(await sheets(), after);
  assert.equal(await p.inputValue(".studio [name=meter]"), "marker");
  await tap("[data-reset]");
  assert.equal(await p.inputValue(".studio [name=meter]"), "");
  assert.equal(await p.innerText(".fontScale output"), "10 pt");
  await close();
  await p.waitForFunction(() =>
    document.querySelector("#saveStatus").innerText.includes("Salvo"),
  );
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("cv");
  await p.locator('[data-action^="open:"]').first().click();
  await open();
  assert.equal(await p.inputValue(".studio [name=meter]"), "marker");
  assert.ok(await p.isChecked(".studio [value=ocean]"));
  assert.equal(await sheets(), after);
  await close();
  await hit("export");
  const dl = p.waitForEvent("download");
  await hit("pdf");
  const file = await dl;
  const doc = await PDFDocument.load(readFileSync(await file.path()));
  assert.equal(doc.getPageCount(), after);
  assert.deepEqual(errors, []);
  console.log(
    "Navegação A4, ajuste reversível, seções, formatos por modelo, recarga, exportação OK",
  );
} finally {
  await browser.close();
}
