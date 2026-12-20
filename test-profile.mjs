import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { extract } from "./src/text.mjs";
import { optionsFor } from "./src/career.mjs";
const rows = [
  "Lia Teste",
  "Estudante de Pós-graduação em engenharia de software Santa Inês - MA",
  "(11) 9 0000-0000",
  "lia@example.org",
  "LinkedIn",
  "GitHub: https://github.com/exemplo",
  "Resumo profissional",
  "Disponível pela manhã.",
  "Formações e cursos",
  "Técnico em Finanças",
  "Técnico",
  "Escola Exemplo",
  "Jan de 2018 - Dez de 2018",
  "Planilhas",
  "Curso livre",
  "Centro de Ensino",
  "40 horas",
  "Experiências profissionais",
  "Loja Teste",
  "Abr de 2021 - Mar de 2024",
  "Pesquisa de Mercado: coleta de dados.",
  "Habilidades",
  "Controle de Produção - Avançado",
  "Auditoria - Avançado",
];
const expected = extract(rows.join("\n"));
assert.equal(expected.bio, rows[7]);
assert.equal(expected.city, "Santa Inês - MA");
assert.equal(expected.contact, rows[2]);
assert.equal(
  expected.education,
  [
    "Estudante de Pós-graduação em engenharia de software",
    ...rows.slice(9, 13),
  ].join("\n"),
);
assert.equal(expected.courses, rows.slice(13, 17).join("\n"));
assert.equal(expected.experience, rows.slice(18, 21).join("\n"));
assert.equal(expected.skills, rows.slice(22).join("\n"));
for (const title of [
  "Formação e cursos",
  "FORMAÇÕES E CURSOS",
  "Formação acadêmica e cursos",
  "Formação / cursos",
]) {
  const result = extract(
    "Resumo: Vendas\n" +
      title +
      "\nGraduação em Biologia\n2023\nCurso de desenho\n30h\nExperiência\nLoja",
  );
  assert.equal(result.education, "Graduação em Biologia\n2023");
  assert.equal(result.courses, "Curso de desenho\n30h");
  assert.equal(result.bio, "Vendas");
  assert.equal(result.experience, "Loja");
}
assert.equal(
  extract("Formações e cursos\nFinanças\nCurso técnico\nEscola Modelo\n2024")
    .education,
  "Finanças\nCurso técnico\nEscola Modelo\n2024",
);
assert.equal(
  extract("Site: http://example.org/lia").networks,
  "http://example.org/lia",
);
const links = extract(
  "Ana Teste\nRedes sociais\nLinkedIn: linkedin.com/in/ana\nhttps://www.linkedin.com/in/ana/\ngithub.com/teste | https://site.example.org\nHabilidades: Excel",
);
assert.equal(links.linkedin, "linkedin.com/in/ana");
assert.equal(links.networks, "github.com/teste\nhttps://site.example.org");
assert.equal(links.skills, "Excel");
assert.equal(optionsFor({ role: "Programador" }).matches[0], "Tecnologia");
assert.equal(
  optionsFor({
    experience: "Recepção e atendimento ao cliente",
  }).matches.includes("Comércio e Vendas"),
  true,
);
assert.equal(
  optionsFor({ education: "Técnico em finanças" }).matches[0],
  "Finanças e Contabilidade",
);
assert.equal(
  optionsFor({ education: "Engenharia de software" }).matches[0],
  "Tecnologia",
);
const file = await PDFDocument.create();
const page = file.addPage([595, 842]);
rows.forEach((line, i) =>
  page.drawText(line, { x: 36, y: 806 - 27 * i, size: 11 }),
);
const linkedin = "https://www.linkedin.com/in/perfil-teste";
const annotation = file.context.register(
  file.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [36, 690, 107, 710],
    A: { Type: "Action", S: "URI", URI: PDFString.of(linkedin) },
  }),
);
page.node.set(PDFName.of("Annots"), file.context.obj([annotation]));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  p.setDefaultTimeout(12000);
  const errors = [];
  if (process.env.NO_WORKER)
    await p.addInitScript(() => {
      window.Worker = class {
        constructor() {
          throw Error("workers disabled");
        }
      };
    });
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("network");
  });
  p.on("pageerror", (e) => errors.push(e.message));
  const sel = (a) => p.locator('[data-action="' + a + '"]').first(),
    hit = (a) => sel(a).tap();
  const field = (k) => p.locator('[data-field="' + k + '"]');
  const check = async (name) => {
    for (const width of [320, 360, 390]) {
      await p.setViewportSize({ width, height: 844 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name + width,
      );
    }
    if (process.env.SHOTS)
      await p.screenshot({
        path: "build/" + name + ".png",
        fullPage: true,
        animations: "disabled",
      });
  };
  await p.goto(pathToFileURL("build/index.html").href);
  await hit("home");
  await hit("cv");
  await hit("import");
  await hit("read");
  const fc = p.waitForEvent("filechooser");
  await p.tap("dialog .primary");
  await (
    await fc
  ).setFiles({
    name: "modelo.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await file.save()),
  });
  await p.waitForSelector("#original");
  await hit("extract");
  for (const [k, v] of Object.entries({ ...expected, linkedin }))
    assert.equal(await p.inputValue("dialog [name=" + k + "]"), v, k);
  for (const k of ["linkedin", "networks"]) {
    assert.equal(await p.isChecked("#use-" + k), false);
    await p.locator('[data-part="' + k + '"] .paperCheck').tap();
  }
  await p.tap("dialog .primary");
  await p.waitForSelector("[data-field=role]");
  assert(await sel("role:Programador").isVisible());
  await check("matched");
  assert(!(await sel("role:Eletricista").isVisible()));
  await p.locator(".careerOptions summary").tap();
  await hit("role:Eletricista");
  assert.equal(await field("role").inputValue(), "Eletricista");
  await hit("role:Eletricista");
  assert.equal(await field("role").inputValue(), "");
  await hit("role:Barbeiro");
  await field("role").fill("");
  await field("role").pressSequentially("programador ");
  assert.equal(
    await sel("role:Barbeiro").getAttribute("aria-pressed"),
    "false",
  );
  assert.equal(
    await sel("role:Programador").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await p.locator(".careerOptions .chosen").count(), 1);
  assert(await field("role").evaluate((e) => e === document.activeElement));
  await hit("details");
  for (const key of ["education", "courses", "experience", "bio", "skills"])
    assert.equal(await field(key).inputValue(), expected[key]);
  await hit("social");
  await check("matchedArea");
  assert.equal(
    await sel("area:Tecnologia").getAttribute("aria-pressed"),
    "true",
  );
  for (const name of ["Pesquisa e Marketing", "Finanças e Contabilidade"])
    assert(await sel("area:" + name).isVisible());
  assert.equal(await field("linkedin").inputValue(), linkedin);
  assert.equal(await field("networks").inputValue(), expected.networks);
  await hit("network:GitHub");
  assert.equal(await field("networks").inputValue(), expected.networks);
  await hit("area:Pesquisa e Marketing");
  await hit("back");
  await hit("back");
  await hit("role:Programador");
  assert.equal(await field("role").inputValue(), "");
  await hit("role:Programador");
  await hit("details");
  await hit("social");
  assert.equal(
    await sel("area:Pesquisa e Marketing").getAttribute("aria-pressed"),
    "true",
  );
  await hit("area:Tecnologia");
  await p.evaluate(() => {
    document.querySelector("[data-action=models]").click();
    if (
      !document.querySelector("[data-action=export]").disabled ||
      !document.querySelector("[data-action=zoom]").disabled
    )
      throw Error("Ações ativas antes da prévia");
    if (document.querySelector("#preview").getAttribute("aria-busy") !== "true")
      throw Error("status");
  });
  await p.waitForSelector("#preview canvas");
  await p.waitForSelector(".rail .sample");
  await check("realPreview");
  assert(await sel("export").isEnabled());
  assert(await sel("zoom").isEnabled());
  assert.equal(await p.locator(".previewLoad").isVisible(), false);
  if (process.env.SHOTS) {
    await p.evaluate(() =>
      document.querySelector("#preview").setAttribute("aria-busy", "true"),
    );
    await p.screenshot({ path: "build/loading.png" });
    await p.evaluate(() =>
      document.querySelector("#preview").setAttribute("aria-busy", "false"),
    );
  }
  await p.selectOption("#cvName", { index: 2 });
  await p.waitForSelector("#preview canvas");
  assert.equal(
    await p.innerText(".modelLabel b"),
    await p.innerText(".rail .active"),
  );
  await hit("zoom");
  await p.waitForSelector(".zoomSheets canvas");
  await p.tap("dialog button");
  await hit("export");
  const dl = p.waitForEvent("download");
  await hit("pdf");
  const output = await getDocument({
    data: Uint8Array.from(readFileSync(await (await dl).path())),
    useSystemFonts: true,
  }).promise;
  try {
    const lines = [];
    for (let n = 1; n <= output.numPages; n++) {
      const sheet = await output.getPage(n);
      lines.push(...(await sheet.getTextContent()).items.map((x) => x.str));
    }
    const normalize = (t) => t.toLowerCase().replace(/\s+/g, "");
    for (const item of [
      "programador",
      "Pós-graduação",
      "Planilhas",
      "Curso livre",
      "Loja Teste",
      "Técnico em Finanças",
      "Controle de Produção",
      linkedin,
      "github.com/exemplo",
    ]) {
      assert(normalize(lines.join("")).includes(normalize(item)), item);
    }
    assert(!normalize(lines.join("")).includes("barbeiro"));
  } finally {
    await output.destroy();
  }
  assert.deepEqual(errors, []);
  console.log(
    "PDF, campos, revisão de links, sugestões, digitação, desmarcação e troca de modelo OK",
  );
} finally {
  await browser.close();
}
