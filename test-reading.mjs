import { chromium } from "playwright-core";
import { PDFDocument } from "pdf-lib";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

import { columnText, ocrBoxes } from "./src/reading-order.mjs";
import { extract, suspectEmail } from "./src/text.mjs";
assert.equal(suspectEmail("biaQ&example.com"), true);
assert.equal(suspectEmail("www.example.com"), false);
assert.equal(suspectEmail("bia@example.com"), false);
assert.deepEqual(extract("Contato\nbiaQ&example.com\nExperiência\nLoja"), {
  email: "biaQ&example.com",
  experience: "Loja",
});
assert.equal(
  ocrBoxes(
    "5\\t1\\t1\\t1\\t1\\t1\\t30\\t45\\t52\\t10\\t30.4\\tTeste".replaceAll(
      "\\t",
      "\t",
    ),
  )[0].text,
  "Teste",
);
const box = (text, x, y, h = 12) => ({ text, left: x, right: x + 90, y, h });
const series = (items, x) => items.map((text, i) => box(text, x, 40 + i * 30));
const jobs = series(["Loja A", "Loja B", "Loja C", "Loja D"], 50);
assert.equal(columnText(jobs, 600), undefined);
assert.equal(
  columnText([...jobs, ...series(["2010", "2011", "2012", "2013"], 420)], 600),
  undefined,
);
assert.equal(
  columnText(
    [
      ...jobs,
      box("Lia Silva", 380, 40, 24),
      ...series(["Atendimento", "Vendas", "Entregas"], 380).map((b) => ({
        ...b,
        y: b.y + 30,
      })),
    ],
    600,
  ).split("\n")[0],
  "Lia Silva",
);
const pdf = await PDFDocument.create();
const a4 = pdf.addPage([600, 842]);
const left = [
  "Contato",
  "bia@example.com",
  "(81) 99999-0000",
  "Idiomas",
  "Português",
  "Habilidades",
  "Excel",
];
const right = [
  "Experiência profissional",
  "Loja das Flores",
  "Atendimento ao cliente",
  "2021 a 2024",
  "Formação acadêmica",
  "Ensino médio",
  "2020",
];
a4.drawText("Beatriz Lima", { x: 236, y: 790, size: 24 });
for (let i = 0; i < left.length; i++) {
  const y = 720 - i * 30;
  a4.drawText(left[i], { x: 40, y, size: 13 });
  a4.drawText(right[i], { x: 274, y, size: 13 });
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const p = await browser.newPage({
  offline: true,
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("request", (r) => {
  if (/^https?:/.test(r.url())) errors.push("network");
});
p.setDefaultTimeout(12000);
const hit = (action) =>
  p
    .locator('[data-action="' + action + '"]')
    .first()
    .click();
async function selectFile(name, mimeType, buffer) {
  await hit("read");
  const picker = p.waitForEvent("filechooser");
  await p.click("dialog .primary");
  await (
    await picker
  ).setFiles({ name, mimeType, buffer: Buffer.from(buffer) });
}
try {
  await p.goto(pathToFileURL("build/index.html").href);
  await hit("home");
  await hit("cv");
  await hit("import");
  await selectFile("colunas.pdf", "application/pdf", await pdf.save());
  await p.waitForSelector("#original");
  const parsed = await p.inputValue("#original");
  console.log(parsed);
  assert.equal(parsed, ["Beatriz Lima", ...left, ...right].join("\n"));
  await p.screenshot({ path: "/tmp/dobli-columns.png" });
  await hit("order:source");
  assert.match(
    await p.inputValue("#original"),
    /Contato Experiência profissional/,
  );
  await hit("order:columns");
  assert.equal(await p.inputValue("#original"), parsed);
  await p.fill("#original", parsed.replace("Excel", "Excel e Word"));
  await hit("order:source");
  await hit("order:columns");
  assert.match(await p.inputValue("#original"), /Excel e Word/);
  await hit("extract");
  for (const [k, v] of Object.entries({
    name: "Beatriz Lima",
    email: left[1],
    contact: left[2],
    skills: "Excel e Word",
    languages: "Português",
    experience: right.slice(1, 4).join("\n"),
    education: right.slice(5).join("\n"),
  }))
    assert.equal(await p.inputValue("dialog [name=" + k + "]"), v);
  await p.click("dialog [data-dismiss]");
  await p.waitForFunction(() =>
    document.querySelector("#saveStatus").innerText.includes("Salvo"),
  );
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("cv");
  await p.locator('[data-action^="open:"]').first().click();
  await hit("order:source");
  await hit("order:columns");
  assert.match(await p.inputValue("#original"), /Excel e Word/);
  console.log("Colunas, revisão por campo e retomada OK");
  const scanBytes = await p.evaluate(
    ([left, right]) => {
      const c = document.createElement("canvas");
      c.width = 1560;
      c.height = 1440;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "black";
      ctx.font = "bold 70px Arial";
      ctx.fillText("Beatriz Lima", 550, 120);
      ctx.font = "42px Arial";
      for (let i = 0; i < left.length; i++) {
        ctx.fillText(left[i], 80, 285 + i * 90);
        ctx.fillText(right[i], 720, 285 + i * 90);
      }
      return c.toDataURL("image/png").split(",")[1];
    },
    [left, right],
  );
  const mixed = await PDFDocument.create();
  const png = await mixed.embedPng(Buffer.from(scanBytes, "base64"));
  mixed
    .addPage([520, 480])
    .drawImage(png, { x: 0, y: 0, width: 520, height: 480 });
  mixed
    .addPage()
    .drawText("Projetos: Cadastro de mercadorias", { x: 60, y: 760, size: 13 });
  await selectFile("digitalizado.pdf", "application/pdf", await mixed.save());
  await p.waitForSelector(".readCheck", { timeout: 45000 });
  const scanned = await p.inputValue("#original");
  console.log("Digitalização", scanned);
  assert.match(scanned, /Loja das Flores\s+Atendimento ao cliente/);
  assert.match(scanned, /Projetos: Cadastro de mercadorias$/);
  assert.doesNotMatch(scanned, /Contato +Experi/);
  const damaged = scanned.split("\n").find(suspectEmail);
  if (damaged) {
    await p.locator(".readCheck button").filter({ hasText: damaged }).click();
    assert.equal(
      await p
        .locator("#original")
        .evaluate((t) => t.value.slice(t.selectionStart, t.selectionEnd)),
      damaged,
    );
  }
  await hit("extract");
  if (damaged) {
    assert.equal(await p.isChecked("#use-email"), false);
    assert.equal(await p.inputValue("dialog [name=email]"), damaged);
    assert.match(await p.textContent("#check-email"), /e-mail/);
  }
  assert.match(
    await p.inputValue("dialog [name=experience]"),
    /Loja das Flores/,
  );
  assert.equal(
    await p.inputValue("dialog [name=projects]"),
    "Cadastro de mercadorias",
  );
  await p.click("dialog [data-dismiss]");
  console.log("PDF com digitalização e texto OK");
  const picture = await p.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 960;
    const ctx = c.getContext("2d");
    ctx.translate(0, 960);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#e5e5e5";
    ctx.fillRect(0, 0, 960, 1200);
    ctx.fillStyle = "#424242";
    ctx.font = "bold 67px Arial";
    ctx.fillText("Ana Souza", 80, 152);
    ctx.font = "bold 48px Arial";
    ctx.fillText("Experiência", 80, 320);
    ctx.font = "44px Arial";
    ctx.fillText("Loja Central", 80, 410);
    ctx.fillText("Atendimento ao cliente", 80, 500);
    ctx.fillText("2021 a 2023", 80, 590);
    ctx.font = "bold 48px Arial";
    ctx.fillText("Cursos", 80, 760);
    ctx.font = "44px Arial";
    ctx.fillText("Informática", 80, 850);
    return c.toDataURL("image/jpeg", 0.9).split(",")[1];
  });
  const photo = () =>
    selectFile("foto.jpg", "image/jpeg", Buffer.from(picture, "base64"));
  await photo();
  await p.click("dialog.checkPhoto [data-back]");
  await p.waitForSelector("dialog.checkPhoto", { state: "detached" });
  assert.equal(await p.inputValue("#original"), scanned);
  await photo();
  await p.click("dialog [data-turn]");
  await p.click("dialog label.paperCheck");
  assert.equal(await p.locator("dialog canvas").evaluate((c) => c.width), 960);
  for (const width of [320, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    assert.ok(
      await p
        .locator("dialog")
        .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
    );
  }
  await p.screenshot({ path: "/tmp/dobli-scan.png" });
  await p.click("dialog.checkPhoto .primary");
  await p.waitForFunction(
    () => document.querySelector("#original")?.value.includes("Ana Souza"),
    undefined,
    { timeout: 45000 },
  );
  const text = await p.inputValue("#original");
  console.log(text);
  assert.match(text, /Ana Souza/);
  assert.match(text, /Loja Central/);
  assert.match(text, /2021 a 2023/);
  assert.equal(await p.locator(".readOrder").count(), 0);
  await p.screenshot({ path: "/tmp/dobli-done.png" });
  await hit("extract");
  assert.equal(await p.inputValue("dialog [name=name]"), "Ana Souza");
  assert.match(
    await p.inputValue("dialog [name=experience]"),
    /Atendimento ao cliente/,
  );
  await p.click("dialog.importReview .primary");
  await p.waitForSelector("[data-field=name]");
  assert.equal(await p.inputValue("[data-field=name]"), "Ana Souza");
  assert.deepEqual(errors, []);
  console.log("Foto girada, contraste, cancelar, OCR local e aprovação OK");
} finally {
  await browser.close();
}
