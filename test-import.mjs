import assert from "node:assert/strict";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";
import { chromium } from "playwright-core";
import { analyzeEntries } from "./src/import-entries.mjs";
import { extract, reviewItems } from "./src/text.mjs";
const first =
  "Empresa: Loja A\nCargo: Atendente\nPeríodo: Jan de 2021 até março de 2022";
const second = "Empresa: Loja B\nCargo: Gerente\nPeríodo: 04/2022 – Atual";
const raw = [first, second, second].join("\n");
assert.equal(extract(first.replaceAll("\n", " | ")).experience, first);
assert(
  reviewItems({ education: "Previsão de conclusão: 2020" }).some((x) =>
    x.msg.includes("já passou"),
  ),
);
assert(
  !reviewItems({ education: "Conclusão em 2020" }).some((x) =>
    x.msg.includes("já passou"),
  ),
);
const analysis = analyzeEntries("experience", raw, {}, false);
assert.equal(analysis.duplicates.length, 1);
assert.deepEqual(analysis.rows[0], {
  title: "Atendente",
  org: "Loja A",
  start: "01/2021",
  end: "03/2022",
});
assert.equal(analysis.rows[1].current, true);
assert.equal(analysis.reduced, [first, second].join("\n"));
assert.equal(
  analyzeEntries("experience", raw, { experience: first }, true).reduced,
  second,
);
assert.equal(
  analyzeEntries(
    "experience",
    first + "\n" + first.replace("2021", "2020"),
    {},
    false,
  ).duplicates.length,
  0,
);
assert.equal(
  analyzeEntries("experience", "Loja A\nAtendimento\n2020 a 2023", {}, false)
    .rows,
  null,
);
assert.equal(
  analyzeEntries("experience", first.replace("2022", "2020"), {}, false).rows,
  null,
);
assert.equal(
  analyzeEntries(
    "courses",
    "Curso: Excel\nInstituição: Exemplo\n2023 a 2024",
    {},
    false,
  ).rows[0].org,
  "Exemplo",
);
assert.equal(
  analyzeEntries("skills", "Excel\nExcel avançado\nEXCEL", {}, false).reduced,
  "Excel\nExcel avançado",
);
assert.equal(
  analyzeEntries("languages", "Inglês\nFrancês", { languages: "inglês" }, true)
    .reduced,
  "Francês",
);
const sample = extract(
  "Perfil: Atendimento\n2. Experiências e estágios\n" +
    first +
    "\nPós-graduação em Letras\nInstituição: Escola X\nCurso de revisão\n20 horas\nCertificação em Escrita\n2026",
);
assert.equal(sample.bio, "Atendimento");
assert.equal(sample.experience, first);
assert.equal(
  sample.education,
  "Pós-graduação em Letras\nInstituição: Escola X",
);
assert.equal(sample.courses, "Curso de revisão\n20 horas");
assert.equal(sample.certificates, "Certificação em Escrita\n2026");
console.log("Divisão de seções, datas, duplicatas e dados ambíguos OK");

// Generate small offline Word ZIP parts without installing a Word processor.
function pack(entries, stored = false) {
  const blocks = [],
    central = [];
  let offset = 0;
  for (const [name, value] of Object.entries(entries)) {
    const bytes = Buffer.from(value),
      data = stored ? bytes : deflateRawSync(bytes),
      filename = Buffer.from(name);
    const local = Buffer.alloc(30),
      dir = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(stored ? 0 : 8, 8);
    local.writeUInt32LE(crc32(bytes), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(bytes.length, 22);
    local.writeUInt16LE(filename.length, 26);
    dir.writeUInt32LE(0x02014b50);
    dir.writeUInt16LE(20, 4);
    local.copy(dir, 6, 4, 30);
    dir.writeUInt32LE(offset, 42);
    blocks.push(local, filename, data);
    central.push(dir, filename);
    offset += 30 + filename.length + data.length;
  }
  const end = Buffer.alloc(22),
    table = Buffer.concat(central);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(table.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...blocks, table, end]);
}
const w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  r = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const para = (t) => "<w:p><w:r><w:t>" + t + "</w:t></w:r></w:p>";
const table = raw
  .split("\n")
  .map(
    (line) =>
      "<w:tr>" +
      line
        .split(": ")
        .map((cell) => "<w:tc>" + para(cell) + "</w:tc>")
        .join("") +
      "</w:tr>",
  )
  .join("");
const word = {
  "word/document.xml": `<w:document xmlns:w="${w}" xmlns:r="${r}"><w:body>
 ${para("Analista de dados")}<w:p><w:hyperlink r:id="profile"><w:r><w:t>LinkedIn</w:t></w:r></w:hyperlink></w:p>
 <w:del>${para("Removido")}</w:del><w:p><w:r><w:rPr><w:vanish/></w:rPr><w:t>Oculto</w:t></w:r></w:p>
 ${para("Resumo: Organizo dados e planilhas.")}${para("1. Experiências profissionais")}<w:tbl>${table}</w:tbl>
 ${["Formações e cursos", "Graduação em Administração", "Instituição: Escola Exemplo", "2020 – 2024", "Curso de dados", "40 horas", "Certificado de Planilhas", "Emissor: Escola Exemplo", "2025", "Habilidades", "Excel", "EXCEL", "Gestão"].map(para).join("")}
 <w:sectPr><w:headerReference r:id="head"/><w:footerReference r:id="foot"/></w:sectPr></w:body></w:document>`,
  "word/_rels/document.xml.rels": `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
 <Relationship Id="head" Type="${r}/header" Target="header1.xml"/><Relationship Id="foot" Type="${r}/footer" Target="footer1.xml"/>
 <Relationship Id="profile" Type="${r}/hyperlink" TargetMode="External" Target="https://www.linkedin.com/in/exemplo/"/></Relationships>`,
  "word/header1.xml": `<w:hdr xmlns:w="${w}">${para("Nome: Marina Exemplo")}</w:hdr>`,
  "word/footer1.xml": `<w:ftr xmlns:w="${w}">${para("E-mail: exemplo@example.org")}</w:ftr>`,
  "word/header2.xml": `<w:hdr xmlns:w="${w}">${para("Ignorar")}</w:hdr>`,
};
const bytes = process.env.WORD_FIXTURE
  ? readFileSync(process.env.WORD_FIXTURE)
  : pack(word);
const file = (buffer) => ({
  name: "arquivo.docx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  buffer,
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: 360, height: 780 },
  reducedMotion: "reduce",
  offline: true,
});
page.setDefaultTimeout(10000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  if (/^https?:/.test(r.url())) errors.push(r.url());
});
const hit = (a) =>
  page
    .locator('[data-action^="' + a + '"]')
    .first()
    .click();
const yes = () => page.click("dialog .primary");
const review = () => hit("extract");
const part = (key) => page.locator('[data-part="' + key + '"]');
const command = (key, name) =>
  part(key).getByRole("button", { name, exact: true }).click();
const saved = () =>
  page.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
async function load(buffer) {
  await hit("read");
  const event = page.waitForEvent("filechooser");
  await yes();
  const chooser = await event;
  assert.match(await chooser.element().getAttribute("accept"), /docx/);
  await chooser.setFiles(file(buffer));
}
try {
  await page.goto(pathToFileURL("build/index.html").href);
  await hit("home");
  await hit("cv");
  await hit("import");
  await load(Buffer.from("arquivo inválido"));
  await page.getByText(/Escolha um DOCX válido/).waitFor();
  assert.equal(await page.locator("#original").count(), 0);
  assert(!(await page.isChecked("#keepOriginal")));
  await page.click("label:has(#keepOriginal)");
  assert(await page.isChecked("#keepOriginal"));
  await load(bytes);
  const original = await page.inputValue("#original");
  assert(!/Removido|Oculto|Ignorar/.test(original));
  await saved();
  await review();
  assert.equal(await page.inputValue("dialog [name=experience]"), raw);
  assert.equal(
    await page.inputValue("dialog [name=email]"),
    "exemplo@example.org",
  );
  assert.equal(
    await page.inputValue("dialog [name=role]"),
    "Analista de dados",
  );
  assert(!(await page.isChecked("#use-role")));
  assert(!(await page.isChecked("#use-linkedin")));
  assert.equal(
    await page.inputValue("dialog [name=linkedin]"),
    "https://www.linkedin.com/in/exemplo/",
  );
  await command("experience", "Remover repetições");
  await command("experience", "Desfazer remoção");
  assert.equal(await page.inputValue("dialog [name=experience]"), raw);
  await command("experience", "Remover repetições");
  await command("experience", "Separar em 2 fichas");
  assert.equal(await part("experience").locator(".entryList div").count(), 2);
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(() =>
      document
        .querySelector("[data-part=experience] .entryReview")
        .scrollIntoView({ block: "center" }),
    );
    assert(
      await page
        .locator(".importFields")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    if (process.env.SHOTS)
      await page.screenshot({ path: "build/import-" + width + ".png" });
  }
  await page.click("dialog [data-dismiss]");
  assert.equal(await page.inputValue("#original"), original);
  await review();
  assert.equal(await page.inputValue("dialog [name=experience]"), raw);
  await command("experience", "Remover repetições");
  await command("experience", "Separar em 2 fichas");
  await command("skills", "Remover repetições");
  await command("education", "Organizar em uma ficha");
  await command("certificates", "Organizar em uma ficha");
  await yes();
  assert.equal(await page.inputValue("[data-field=role]"), "");
  await hit("details");
  await saved();
  const jobs = page.locator("[data-list=experience] article");
  assert.equal(await jobs.count(), 2);
  assert.match(
    await jobs.nth(0).innerText(),
    /Atendente · Loja A · 01\/2021 – 03\/2022/,
  );
  assert.match(
    await jobs.nth(1).innerText(),
    /Gerente · Loja B · 04\/2022 – Atual/,
  );
  assert.equal(await page.inputValue("[data-field=skills]"), "Excel\nGestão");
  assert.equal(
    await page.inputValue("[data-field=courses]"),
    "Curso de dados\n40 horas",
  );
  await page.reload();
  await hit("home");
  await hit("cv");
  await hit("open:");
  await page.waitForSelector("[data-list=experience] article");
  assert.equal(await jobs.count(), 2);
  await hit("import");
  await hit("pickfile");
  await hit("readSaved:");
  await yes();
  assert.equal(await page.inputValue("#original"), original);
  await review();
  assert(!(await page.isChecked("#use-experience")));
  await page.click("dialog [data-dismiss]");
  await load(
    pack(
      {
        ...word,
        "word/document.xml": word["word/document.xml"].replace(
          "Loja B",
          "Loja C",
        ),
      },
      true,
    ),
  );
  await page.waitForFunction(() =>
    document.querySelector("#original")?.value.includes("Loja C"),
  );
  await saved();
  // The file still under review must not leak into the final PDF.
  await hit("back");
  await hit("social");
  await hit("models");
  await page.waitForSelector("#preview canvas");
  await hit("export");
  const exportPDF = page.waitForEvent("download");
  await hit("pdf");
  const pdf = await getDocument({
    data: Uint8Array.from(readFileSync(await (await exportPDF).path())),
    useSystemFonts: true,
  }).promise;
  try {
    let output = "";
    for (let n = 1; n <= pdf.numPages; n++) {
      const sheet = await pdf.getPage(n);
      output += (await sheet.getTextContent()).items.map((x) => x.str).join("");
    }
    output = output.toLowerCase().replace(/\s/g, "");
    for (const value of [
      "lojaa",
      "lojab",
      "excel",
      "gerente",
      "administração",
      "certificadodeplanilhas",
      "cursodedados",
    ]) {
      assert.equal(output.split(value).length - 1, 1, value);
    }
    assert(!/lojac|linkedin|analistadedados/.test(output));
  } finally {
    await pdf.destroy();
  }
  console.log(
    "PDF final contém apenas as fichas aprovadas, sem emprego duplicado ou link desmarcado",
  );
  await hit("desk");
  await hit("back");
  await hit("hub");
  await hit("vault");
  assert.equal(await page.locator('[data-action^="getFile:"]').count(), 1);
  const download = page.waitForEvent("download");
  await hit("getFile:");
  assert.deepEqual(readFileSync(await (await download).path()), bytes);
  assert.deepEqual(errors, []);
  console.log(
    "Word offline, links, revisão, cancelamento, fichas, retomada e original idêntico OK",
  );
} catch (e) {
  console.log((await page.innerText("body")).slice(-600), errors);
  throw e;
} finally {
  await browser.close();
}
