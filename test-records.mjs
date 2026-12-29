import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { mkdtempSync, rmSync, copyFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import {
  combined,
  recordsFor,
  asRows,
  chronological,
  setRecords,
  restoreRecords,
  backupFields,
  copyRecords,
  setText,
  validateRecord,
} from "./src/records.mjs";
const previous = "Atendia no mercado\n2020 – 2021";
const old = { experience: previous };
const current = {
  title: "Manicure",
  org: "Estúdio Vila",
  start: "03/2024",
  current: true,
};
setRecords(old, "experience", [...asRows(old, "experience"), current]);
assert.equal(
  old.experience,
  previous + "\nManicure · Estúdio Vila · 03/2024 – Atual",
);
const { records, ...plain } = old;
assert.deepEqual(
  restoreRecords({ ...plain }, JSON.parse(JSON.stringify(records))),
  old,
);
assert.deepEqual(restoreRecords({ experience: previous }, records), {
  experience: previous,
});
assert.deepEqual(copyRecords({ courses: "A" }, old), { courses: "A" });
assert.deepEqual(backupFields({ ...old, experience: "Novo texto" }), {
  experience: "Novo texto",
});
assert.deepEqual(backupFields(old), old);
assert.equal(combined("skills", [{}]), "");
const prior = { ...old };
setText(old, "experience", old.experience + "\nOutro emprego");
assert.equal(recordsFor(old, "experience").length, 3);
assert.equal(recordsFor(prior, "experience").length, 2);
setText(old, "experience", "Texto revisado");
assert.equal(old.records, undefined);
assert.match(
  validateRecord("education", { title: "A", start: "11/2024", end: "01/2024" }),
  /antes/,
);
assert.match(
  validateRecord("courses", { title: "B", start: "15/2024" }),
  /datas/,
);
assert.equal(
  validateRecord("courses", { title: "C", start: "2024", end: "2024" }),
  "",
);
const list = [{ title: "Vendas", start: "2022" }, { text: previous }, current];
assert.equal(chronological(list)[1].text, previous);
assert.equal(chronological(list)[0], current);
assert.equal(combined("skills", [{ title: "Excel", level: 4 }]), "Excel: 4/5");
const temp = mkdtempSync(join(tmpdir(), "dobli-records-"));
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const p = await b.newPage({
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
const hit = (key) =>
  p
    .locator('[data-action="' + key + '"]')
    .first()
    .click();
const fill = (k, v) => p.fill("dialog [name=" + k + "]", v);
const field = (k, v) => p.fill("[data-field=" + k + "]", v);
const yes = async () => {
  await p.click("dialog .primary");
  await p.waitForSelector("dialog", { state: "detached" });
};
const save = () =>
  p.waitForFunction(() =>
    document.querySelector("#saveStatus")?.innerText.includes("Salvo"),
  );
const add = (k) => hit("record:" + k + ":new:");
const open = () => p.locator('[data-action^="open:"]').first().click();
const shot = async (name) => {
  await p.screenshot({ path: "/tmp/rec-" + name + ".png" });
};
const printText = async () => {
  const dl = p.waitForEvent("download");
  await hit("pdf");
  const doc = await getDocument({
    data: Uint8Array.from(readFileSync(await (await dl).path())),
    useSystemFonts: true,
  }).promise;
  try {
    const lines = [];
    for (let page = 1; page <= doc.numPages; page++) {
      const sheet = await doc.getPage(page);
      const { items } = await sheet.getTextContent();
      lines.push(...items.map((i) => i.str));
    }
    return lines.join("").replace(/\s+/g, "").toLowerCase();
  } finally {
    await doc.destroy();
  }
};
const widths = async () => {
  for (const width of [320, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    assert.ok(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog,.recordFields"),
        ].every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
    );
  }
};
try {
  await p.goto(pathToFileURL("build/index.html").href);
  await hit("home");
  assert.equal(await p.locator(".hero").count(), 2);
  await hit("cv");
  await hit("write");
  await p.fill("#raw", "atendia clientes e organizava produtos");
  await hit("record:experience:start");
  assert.match(
    await p.inputValue("dialog [name=description]"),
    /organizava produtos/,
  );
  await fill("title", "Atendente");
  await fill("org", "Loja Horizonte");
  await fill("start", "2023");
  await fill("end", "2021");
  await p.click("dialog .primary");
  assert.match(await p.innerText("dialog [role=alert]"), /antes/);
  await fill("end", "2024");
  await p.click("[data-suggest]");
  await p.click("[data-other]");
  assert.equal(
    await p.inputValue(".recordSuggestion textarea"),
    "Atender clientes e organizar produtos.",
  );
  assert.equal(
    await p.inputValue("dialog [name=description]"),
    "atendia clientes e organizava produtos",
  );
  await p.click("[data-other]");
  await p.click("[data-edit]");
  assert.ok(await p.locator("[data-other]").isHidden());
  assert.ok(await p.locator("[data-suggest]").isDisabled());
  await p.click("dialog .primary");
  assert.match(await p.innerText("dialog [role=alert]"), /Aceite/);
  await p.click("[data-accept]");
  assert.match(
    await p.inputValue("dialog [name=description]"),
    /Atendimento ao cliente/,
  );
  await yes();
  await field("name", "Lia Duarte");
  await hit("details");
  await add("experience");
  await fill("title", "Manicure");
  await fill("org", "Estúdio Vila");
  await fill("start", "03/2024");
  await p.click("dialog label.paperCheck");
  assert.ok(await p.isHidden("dialog [name=end]"));
  await fill("description", "Cuidados com unhas e esmaltação.");
  await widths();
  await p.locator(".recordFields").evaluate((el) => (el.scrollTop = 0));
  await shot("form");
  await yes();
  await hit("record:experience:sort:");
  await p.click("dialog button:last-child");
  assert.match(
    await p.locator(".recordCard").first().innerText(),
    /Loja Horizonte/,
  );
  await hit("record:experience:sort:");
  await yes();
  assert.match(
    await p.locator(".recordCard").first().innerText(),
    /Estúdio Vila/,
  );
  await p
    .locator("[data-list=experience]")
    .evaluate((d) => d.scrollIntoView({ block: "start" }));
  await widths();
  await shot("list");
  await hit("record:experience:remove:1");
  await yes();
  await hit("undo");
  assert.equal(await p.locator(".recordCard").count(), 2);
  await hit("record:experience:edit:0");
  await fill("org", "Descartar");
  await p.click("dialog [data-close]");
  assert.doesNotMatch(await p.innerText("main"), /Descartar/);
  for (const [k, title] of Object.entries({
    education: "Ensino médio",
    courses: "Esmaltação",
    certificates: "Certificado técnico",
    skills: "Atendimento",
    languages: "Inglês",
  })) {
    await add(k);
    await fill("title", title);
    if (k === "skills" || k === "languages") {
      await p.click("[data-level='4']");
      assert.equal(await p.innerText(".levelName"), "Intermediário superior");
      assert.doesNotMatch(await p.innerText(".recordForm"), /4\s*\/\s*5/);
      await p.click("[data-level='4']");
      assert.equal(await p.innerText(".levelName"), "Sem nível");
      await p.click("[data-level='4']");
      await widths();
      if (k === "languages") await shot("level");
    } else await fill("start", "2022");
    await yes();
  }
  await save();
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("cv");
  await open();
  assert.equal(await p.locator(".recordCard").count(), 7);
  await hit("record:experience:edit:0");
  assert.equal(await p.inputValue("dialog [name=org]"), "Estúdio Vila");
  assert.ok(await p.isChecked("#entryCurrent"));
  await p.click("dialog [data-close]");
  await hit("copyProfile");
  await yes();
  await hit("saveProfile");
  await yes();
  await hit("back");
  await hit("portfolio");
  await hit("source:profile");
  await widths();
  await p.click(".part:has(input[value='0']:not([name]))");
  await p.click(".part:has(input[name=take-experience][value='0'])");
  await shot("choices");
  await hit("applyParts");
  await hit("details");
  assert.match(await p.innerText("main"), /Estúdio Vila/);
  assert.doesNotMatch(await p.innerText("main"), /Loja Horizonte|Inglês/);
  await hit("social");
  await hit("models");
  await hit("export");
  const dl = p.waitForEvent("download");
  await hit("html");
  const html = readFileSync(await (await dl).path(), "utf8");
  assert.ok(
    html.includes("Estúdio Vila") &&
      !html.includes("Loja Horizonte") &&
      !html.includes("Inglês"),
  );
  const portfolioPDF = await printText();
  assert.ok(portfolioPDF.includes("estúdiovila"));
  assert.doesNotMatch(portfolioPDF, /lojahorizonte|inglês|objectobject/);
  await hit("desk");
  await hit("back");
  await hit("hub");
  await hit("personal");
  await p.locator("details.fold").nth(2).locator("summary").click();
  await hit("record:experience:edit:0");
  await fill("org", "Vila Nova");
  await yes();
  assert.match(await p.innerText("main"), /Vila Nova/);
  await hit("saveProfile");
  await yes();
  await p.waitForSelector("main[data-screen=updates]");
  await hit("allMatches");
  await hit("applyUpdates");
  await yes();
  await hit("back");
  await hit("cv");
  await open();
  await hit("record:experience:edit:0");
  assert.equal(await p.inputValue("dialog [name=org]"), "Vila Nova");
  await p.click("dialog [data-close]");
  await hit("social");
  await hit("models");
  await hit("export");
  const cvPDF = await printText();
  for (const word of [
    "vilanova",
    "lojahorizonte",
    "inglês",
    "2023",
    "03/2024",
    "certificadotécnico",
  ])
    assert.ok(cvPDF.includes(word), word);
  assert.doesNotMatch(cvPDF, /estúdiovila|objectobject|undefined/);
  await hit("desk");
  await hit("back");
  await hit("portfolio");
  await open();
  assert.equal(await printText(), portfolioPDF);
  const priorPage = await b.newPage({
    offline: true,
    viewport: { width: 360, height: 730 },
  });
  priorPage.setDefaultTimeout(9000);
  priorPage.on("pageerror", (e) => errors.push(e.message));
  const appPath = join(temp, "app.html");
  copyFileSync(process.env.PREVIOUS_DOBLI_HTML || "build/index.html", appPath);
  await priorPage.goto(pathToFileURL(appPath).href);
  const click = (action) => priorPage.click('[data-action="' + action + '"]');
  await click("home");
  await click("cv");
  await click("write");
  await priorPage.fill("#raw", previous);
  await click("suggest");
  await click("original");
  await priorPage.fill("[data-field=name]", "Lia Duarte");
  await click("details");
  await priorPage.waitForFunction(() =>
    document.querySelector("#saveStatus")?.innerText.includes("Salvo"),
  );
  copyFileSync("build/index.html", appPath);
  await priorPage.reload();
  await priorPage.getByRole("button", { name: "Pular", exact: true }).click();
  await click("cv");
  await priorPage.locator('[data-action^="open:"]').first().click();
  assert.equal(await priorPage.inputValue("[data-field=experience]"), previous);
  await priorPage.click("[data-organize]");
  assert.equal(await priorPage.inputValue("[name=description]"), previous);
  assert.equal(await priorPage.inputValue("[name=title]"), "");
  await priorPage.click("[data-close]");
  assert.equal(await priorPage.inputValue("[data-field=experience]"), previous);
  await priorPage.click("[data-organize]");
  await priorPage.fill("[name=org]", "Loja local");
  await priorPage.click("[data-suggest]");
  await priorPage.click("[data-edit]");
  await priorPage.fill(".recordSuggestion textarea", "Não salvar");
  await priorPage.click("[data-original]");
  await priorPage.click("dialog .primary");
  await priorPage.waitForSelector(".recordCard");
  assert.equal(await priorPage.locator(".recordCard").count(), 1);
  assert.equal(await priorPage.textContent(".recordCard small"), previous);
  await priorPage.close();
  assert.deepEqual(errors, []);
  console.log(
    "OK registros, sugestão, datas, níveis, desfazer, retomada, perfil, seleção de um emprego e exportação offline",
  );
} catch (err) {
  console.error(
    await p.locator("main").getAttribute("data-screen"),
    (await p.innerText("body")).slice(0, 400),
    errors,
  );
  throw err;
} finally {
  await b.close();
  rmSync(temp, { recursive: true, force: true });
}
