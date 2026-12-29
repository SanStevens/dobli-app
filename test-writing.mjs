import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import {
  formats,
  groups,
  guided,
  structure,
  suggest,
  findActivities,
  wording,
} from "./src/writing.mjs";
import { extract, reviewItems } from "./src/text.mjs";

const all = new Set(groups.flatMap((g) => g.items));
assert.equal(all.size, 130);
for (const item of all) {
  assert.equal(structure(item), item + ".");
  const choices = guided("", [item], "");
  assert.equal(choices.sentence, item + ".");
  assert.ok(choices.actions);
  assert.notEqual(choices.actions, choices.sentence);
  assert.equal(wording(choices, choices.sentence, "other"), choices.actions);
  assert.equal(wording(choices, choices.actions, "other"), choices.sentence);
  assert.ok(findActivities(choices.actions.slice(0, -1)).includes(item));
  assert.equal(formats(item).actions, choices.actions);
}
const report =
  "trabalhava numa loja recebia mercadoria atendia cliente e ajudava no caixa";
const options = formats(report);
assert.equal(
  options.list,
  "Loja\n• Recebimento de mercadorias\n• Atendimento ao cliente\n• Apoio nas operações de caixa",
);
assert.equal(
  options.actionList,
  "Loja\n• Receber mercadorias\n• Atender clientes\n• Auxiliar nas operações de caixa",
);
assert.equal(wording(options, options.list, "other"), options.actionList);
assert.equal(wording(options, options.actions, "list"), options.actionList);
assert.equal(wording(options, options.actionList, "sentence"), options.actions);
assert.equal(wording(options, "Minha versão", "other"), undefined);
assert.equal(
  suggest(
    "trabalhei numa loja atendia cliente organizava produto e mexia no caixa",
  ),
  "Atendimento ao cliente, organização de produtos e operação de caixa em estabelecimento comercial.",
);
for (const phrase of [
  "eu trabalhei por 2 anos e 3 meses numa loja, atendia cliente e também ajudava no caixa",
  "trabalhei numa loja por 2 anos e 3 meses, atendia cliente e eu ajudava no caixa",
  "trabalhei numa loja\n• atendia cliente\n• ajudava no caixa durante 2 anos e 3 meses",
])
  assert.equal(
    formats(phrase)?.actionList,
    "Loja · 2 anos e 3 meses\n• Atender clientes\n• Auxiliar nas operações de caixa",
  );
for (const phrase of [
  "Trabalhei na loja Maria atendia clientes",
  "atendia clientes e tinha outras funções",
  "Trabalhei na loja Azul Atendia Clientes, organizava produtos",
  "Trabalhei na loja. Ela fazia vendas.",
  "eu pretendo trabalhar na loja",
  "atendia clientes de 2025 a 2020",
  "atendia clientes por 0 meses",
  "trabalhei 2 anos numa loja atendia clientes por 3 meses",
  "atendia clientes e nunca operava o caixa",
  "ajudava no caixa?",
  "atendia clientes teste@example.com",
]) {
  assert.equal(formats(phrase), undefined);
  assert.equal(suggest(phrase), phrase);
}
assert.equal(guided("Loja Sol", [], "12 anos"), undefined);
assert.equal(
  formats("Trabalhei na loja Atendia Clientes, organizava produtos").actionList,
  "Loja\n• Atender clientes\n• Organizar produtos",
);
assert.equal(
  formats("trabalhei na loja Horizonte onde eu atendia clientes").actions,
  "Loja Horizonte\nAtender clientes.",
);
assert.equal(
  formats("trabalhei no salão fazia unhas em gel").actions,
  "Salão\nAplicar unhas em gel.",
);
assert.equal(
  suggest(
    "trabalhei numa loja atendendo cliente e mexendo no caixa por 2 anos",
  ),
  "Atendimento ao cliente e operação de caixa em estabelecimento comercial (2 anos).",
);
assert.equal(
  suggest(
    "trabalhei na Padaria Sol, atendia clientes e fazia entregas de 2021 a 2023",
  ),
  "Padaria Sol · de 2021 a 2023\nAtendimento ao cliente e entregas.",
);
assert.equal(
  suggest("trabalhei no salão fazia unhas e pintava unhas por 8 meses"),
  "Salão · 8 meses\nCuidados com unhas e esmaltação.",
);
assert.equal(
  suggest("atendia clintes, organizava estoqe e mexia no caxa"),
  "Atendimento ao cliente, organização de estoque e operação de caixa.",
);
assert.equal(groups.length, 16);
assert.equal(
  suggest("trabalhava na escola preparava aulas e corrigia atividades"),
  "Escola\nPreparo de aulas e correção de atividades.",
);
assert.equal(suggest("nao montava moveis"), "nao montava moveis");
assert.equal(suggest("cuidava de crianças"), "Cuidados com crianças.");
assert.equal(
  suggest("fazia carga e descarga e embalava produtos"),
  "Carga e descarga e embalagem de produtos.",
);
assert.equal(
  formats("criava sites e editava videos").list,
  "• Criação de sites\n• Edição de vídeos",
);
assert.equal(
  structure("atendia clientes e atendia clientes"),
  "Atendimento ao cliente.",
);
assert(!suggest("trabalhei numa loja atendia clientes").includes("varejo"));
for (const phrase of [
  "não operava o caixa",
  "nao atendia cliente",
  "SEM experiência",
  "nunca fazia entregas",
  "trabalhei numa loja atendia cliente e nunca mexia no caixa",
  "ajudava a fazer entregas",
  "talvez atendia clientes",
  "quero trabalhar no caixa",
  "meu pai atendia cliente",
  "Trabalhei em outro setor.\nNão fiz vendas.",
]) {
  assert.equal(structure(phrase), undefined);
  assert.equal(suggest(phrase), phrase);
}
for (const phrase of [
  "loja, eu vi alguém que fazia entregas",
  "minha colega, atendia clientes",
  "trabalhei no mercado e ajudava meu pai que atendia clientes",
  "trabalhei no salão observando quem fazia unhas",
  "trabalhei na loja de móveis que vendia roupas",
  "atendia clientes e preenchia fichas",
  "atendia clientes e fazia algo novo",
  "Ana vendia roupas",
  "Loja Azul, atendia clientes em 2019 e depois mudei de cidade",
  "trabalhei no mercado só de vez em quando fazia entregas",
  "<b>Teste</b>",
  "eu tinha 15 anos",
  "(11) 99999-9999",
  "x".repeat(4000),
])
  assert.equal(structure(phrase), undefined);
assert.deepEqual(
  reviewItems({
    role: "Barbeiro",
    contact: "123",
    experience: "Corte de cabelo por 1 mês",
    courses: "Curso em andamento",
  }).map((t) => t.key),
  ["contact", "courses"],
);
console.log("130 atividades, datas, negações, autoria e campos opcionais OK");
const oldCV = extract(
  "Currículo\nAna Souza\nCargo: Atendente\nCidade: Recife\nExperiência profissional\nLoja da Praça\n2025 - 2023\nFormação acadêmica: Ensino médio\nCursos: Vendas\nCertificados\nAtendimento\nIdiomas: Português",
);
assert.deepEqual(oldCV, {
  name: "Ana Souza",
  role: "Atendente",
  city: "Recife",
  experience: "Loja da Praça\n2025 - 2023",
  education: "Ensino médio",
  courses: "Vendas",
  certificates: "Atendimento",
  languages: "Português",
});
assert.ok(
  reviewItems(oldCV).some(
    (h) => h.key === "experience" && h.msg.includes("2025 - 2023"),
  ),
);
assert.ok(
  reviewItems({ courses: "11/2024 até 03/2024" }).some(
    (h) => h.key === "courses",
  ),
);
assert.ok(
  !reviewItems({ courses: "2023 a 2025\n2020 a 2021" }).some(
    (h) => h.key === "courses",
  ),
);
assert.equal(extract("trabalhei numa loja").name, undefined);
assert.equal(
  extract("Experiência: Prestação de serviços\n2021-2024").experience,
  "Prestação de serviços\n2021-2024",
);
const skipped = [];
assert.deepEqual(
  extract(
    "DADOS PESSOAIS\nNome completo:\nBia Freitas\nTelefone: (81) 99999-0000 | E-mail: bia@example.com\nCPF: exemplo\nFormacao academica\nTecnologia\nExperiencia Profissional\nLoja das Flores\nCargo: Florista\nCidade: Recife\nCertificacoes: Vendas",
    skipped,
  ),
  {
    name: "Bia Freitas",
    contact: "(81) 99999-0000",
    email: "bia@example.com",
    education: "Tecnologia",
    experience: "Loja das Flores\nCargo: Florista\nCidade: Recife",
    certificates: "Vendas",
  },
);
assert.deepEqual(skipped, ["cpf"]);
assert.ok(
  reviewItems({ courses: "Dez. 2023 até março de 2023" }).some(
    (h) => h.key === "courses",
  ),
);
assert.ok(
  !reviewItems({ courses: "fevereiro/2023 até março de 2023" }).some(
    (h) => h.key === "courses",
  ),
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const errors = [];
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  offline: true,
  reducedMotion: "reduce",
});
const url = pathToFileURL("build/index.html").href;
let p;
async function launch() {
  p = await ctx.newPage();
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("network");
  });
  await p.goto(url);
}
const hit = (a) =>
  p
    .locator('[data-action="' + a + '"]')
    .first()
    .click();
const fill = (k, v) => p.fill('[data-field="' + k + '"]', v);
const goStep = (s) => p.waitForSelector('main[data-screen="' + s + '"]');
const store = () =>
  p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
const capture = async (name) => {
  await store();
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: "/tmp/assist-" + name + ".png", fullPage: true });
};
const fit = async () => {
  for (const width of [320, 390, 768]) {
    await p.setViewportSize({ width, height: 844 });
    assert.ok(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog"),
        ].every((e) => e.scrollWidth <= e.clientWidth + 1),
      ),
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
};
try {
  await launch();
  await hit("home");
  assert.equal(await p.locator(".hero").count(), 2);
  await hit("cv");
  await hit("tap");
  await fill("place", "Salão Horizonte");
  await hit("suggest");
  await goStep("tap");
  await p.selectOption("#activityArea", { label: "Beleza" });
  await hit("pick:Cuidados com unhas");
  await hit("pick:Esmaltação");
  await hit("pick:Agendamento de horários");
  await fill("duration", "2023 a 2025");
  await fit();
  await capture("tap");
  await p.selectOption("#activityArea", { label: "Escritório e recepção" });
  assert.equal(
    await p.locator(".activityChoices [aria-pressed=true]").count(),
    3,
  );
  await hit("suggest");
  await hit("wording:list");
  const expected =
    "Salão Horizonte · 2023 a 2025\n• Cuidados com unhas\n• Esmaltação\n• Agendamento de horários";
  assert.equal(
    await p.textContent(".panel.suggest"),
    "Sugestão do Dobli" + expected,
  );
  await fit();
  const alternative =
    "Salão Horizonte · 2023 a 2025\n• Cuidar das unhas\n• Fazer esmaltação\n• Agendar horários";
  await hit("wording:other");
  assert.equal(
    await p.textContent(".panel.suggest"),
    "Sugestão do Dobli" + alternative,
  );
  await hit("wording:sentence");
  assert.match(
    await p.textContent(".panel.suggest"),
    /Cuidar das unhas, fazer esmaltação e agendar horários/,
  );
  await hit("wording:list");
  await fit();
  await capture("suggest");
  await p.close();
  await launch();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("cv");
  await p.locator('[data-action^="open:"]').first().click();
  await goStep("suggest");
  assert.equal(
    await p.textContent(".panel.suggest"),
    "Sugestão do Dobli" + alternative,
  );
  await hit("wording:other");
  assert.equal(
    await p.textContent(".panel.suggest"),
    "Sugestão do Dobli" + expected,
  );
  await hit("wording:sentence");
  await hit("wording:list");
  await hit("edit");
  assert.equal(await p.inputValue("#proposal"), expected);
  await hit("accept");
  await fill("name", "Lia Martins");
  await hit("details");
  assert.equal(await p.inputValue("[data-field=experience]"), expected);
  await fill("courses", "Curso em andamento");
  await fill("education", "Curso técnico · 2025 a 2023");
  await hit("checkData");
  await fit();
  await capture("review");
  await p
    .locator("button[data-tip]")
    .filter({ hasText: "Revisar cursos" })
    .click();
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.field),
    "courses",
  );
  await hit("write");
  await hit("guideWork");
  assert.equal(await p.inputValue("[data-field=place]"), "");
  assert.equal(await p.inputValue("[data-field=duration]"), "");
  assert.equal(
    await p.locator(".activityChoices [aria-pressed=true]").count(),
    0,
  );
  await hit("back");
  const input = "trabalhei numa loja atendia cliente e nunca mexia no caixa";
  await p.fill("#raw", input);
  await hit("guideWork");
  await p.locator("dialog button:last-child").click();
  assert.equal(await p.inputValue("#raw"), input);
  await hit("suggest");
  assert.equal(await p.locator(".writingModes").count(), 0);
  assert.equal(await p.locator(".anotherDraft").count(), 0);
  assert.match(await p.innerText("main"), /Mantive seu texto/);
  await hit("edit");
  await p.fill("#proposal", "");
  await hit("original");
  await hit("details");
  assert.equal(
    await p.inputValue("[data-field=experience]"),
    expected + "\n" + input,
  );
  await hit("social");
  await hit("models");
  await p.waitForSelector("#preview canvas", { timeout: 18000 });
  await hit("reviewPrint");
  await p.waitForSelector("dialog h2");
  assert.match(await p.innerText("dialog"), /A4/);
  assert.match(await p.innerText("dialog"), /Nenhuma sobreposição/);
  await p.click("dialog .primary");
  console.log(
    "Currículo, campos de revisão, retomada, original e segunda experiência OK",
  );
  await p.close();

  const p2 = await browser.newPage({
    viewport: { width: 390, height: 844 },
    offline: true,
    reducedMotion: "reduce",
  });
  p = p2;
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("network");
  });
  await p.goto(url);
  await hit("home");
  await hit("portfolio");
  await hit("write");
  await p.fill("#raw", "criava sites e editava videos");
  await hit("suggest");
  await hit("wording:list");
  await hit("wording:other");
  assert.equal(
    await p.textContent(".panel.suggest"),
    "Sugestão do Dobli• Criar sites\n• Editar vídeos",
  );
  await capture("portfolio");
  await fit();
  await hit("edit");
  await p.fill("#proposal", "Criei sites e editei vídeos.");
  await hit("accept");
  await fill("name", "Lia");
  await hit("details");
  assert.equal(
    await p.inputValue("[data-field=experience]"),
    "Criei sites e editei vídeos.",
  );
  await hit("import");
  await hit("read");
  const pickText = p.waitForEvent("filechooser");
  await p.click("dialog .primary");
  await (
    await pickText
  ).setFiles({
    name: "trabalhos.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Nome: Lia\nExperiência: Criei sites e editei vídeos."),
  });
  await p.waitForSelector("#original");
  await hit("extract");
  assert.match(await p.innerText("dialog.importReview.p"), /Tudo igual/);
  assert.equal(await p.locator("dialog .primary").count(), 0);
  await p.click("dialog [data-dismiss]");
  await p.fill("#original", "Projetos: Site de uma loja\nCPF: exemplo");
  await hit("extract");
  assert.match(await p.innerText("dialog"), /Deixei de fora/);
  await p.click("[data-part=projects] label.paperCheck");
  await fit();
  await p.click("dialog .primary");
  await goStep("details");
  assert.equal(await p.inputValue("[data-field=projects]"), "Site de uma loja");
  await p.close();
  await launch();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("cv");
  await hit("new");
  await hit("import");
  await hit("read");
  const selected = p.waitForEvent("filechooser");
  await p.click("dialog .primary");
  await (
    await selected
  ).setFiles({
    name: "antigo.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(
      "Ana Souza\nCargo: Atendente\nCidade: Recife\nExperiência profissional\nLoja da Praça\n2025 - 2023\nCursos: Vendas\nCertificados: Atendimento",
    ),
  });
  await p.waitForSelector("#original");
  await hit("extract");
  assert.equal(await p.inputValue("dialog [name=courses]"), "Vendas");
  await p.click(".importReview [data-dismiss]");
  await goStep("import");
  await hit("extract");
  assert.equal(
    await p.inputValue("dialog [name=experience]"),
    oldCV.experience,
  );
  const corrected = "Loja da Praça\n2023 - 2025";
  await p.fill("dialog [name=experience]", corrected);
  await p.click("dialog .primary");
  await hit("details");
  assert.equal(await p.inputValue("[data-field=experience]"), corrected);
  assert.equal(await p.inputValue("[data-field=certificates]"), "Atendimento");
  console.log(
    "Prévia A4, importação, cancelamento e aprovação de currículo antigo OK",
  );
  await fill("contact", "(81) 98888-0000");
  await hit("import");
  await hit("read");
  const choosePDF = p.waitForEvent("filechooser");
  await p.click("dialog .primary");
  const doc = await PDFDocument.create();
  doc
    .addPage()
    .drawText(
      "Ana Souza\nTelefone: (81) 99999-0000\nExperiencia profissional\nLoja da Vila\nCargo: Vendedora\nNovembro de 2022 a maio de 2022\nCursos: Informática\nIdiomas: Português",
      { x: 48, y: 770, size: 13, lineHeight: 23 },
    );
  await (
    await choosePDF
  ).setFiles({
    name: "atualizar.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await doc.save()),
  });
  await p.waitForSelector("#original", { timeout: 15000 });
  await hit("extract");
  await fit();
  const modal = p.locator("dialog.importReview");
  assert.equal(await modal.locator("[name=name],[name=role]").count(), 0);
  assert.equal(await modal.locator("#use-contact").isChecked(), false);
  assert.equal(await modal.locator("#use-experience").isChecked(), false);
  assert.equal(await modal.locator("#use-languages").isChecked(), false);
  assert.ok(await modal.locator(".primary").isDisabled());
  assert.match(await p.textContent("#check-experience"), /fim vem antes/);
  await modal.locator(".importFields").evaluate((d) => (d.scrollTop = 0));
  await p.screenshot({ path: "/tmp/dob-comparar.png" });
  await p.setViewportSize({ width: 320, height: 600 });
  await p.evaluate(() => document.documentElement.classList.add("large"));
  assert.ok(
    await modal
      .locator(".importFields")
      .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
  );
  await p.screenshot({ path: "/tmp/dob-small.png" });
  await p.evaluate(() => document.documentElement.classList.remove("large"));
  await p.setViewportSize({ width: 390, height: 844 });
  await modal.locator("[data-part=experience] label.paperCheck").click();
  const extra =
    "Loja da Vila\nCargo: Vendedora\nMaio de 2022 a novembro de 2022";
  await modal.locator("[name=experience]").fill(corrected);
  assert.ok(await modal.locator(".primary").isDisabled());
  await modal.locator("[name=experience]").fill(extra);
  await modal
    .locator("[data-part=experience]")
    .evaluate((d) => d.scrollIntoView({ block: "center" }));
  await p.screenshot({ path: "/tmp/dob-join.png" });
  assert.equal(await p.textContent("#check-experience"), "");
  assert.equal(await p.inputValue("[data-part=experience] select"), "append");
  await modal.locator("[data-part=courses] label.paperCheck").click();
  await modal.locator("[data-part=courses] select").selectOption("replace");
  await modal.locator("[data-part=languages] label.paperCheck").click();
  assert.equal(await p.innerText("dialog .primary"), "Aceitar 3 campos");
  await modal.locator("[data-part=languages] label.paperCheck").click();
  assert.equal(await p.innerText("dialog .primary"), "Aceitar 2 campos");
  await modal.locator("[name=contact]").fill("00000");
  await p.click("dialog .primary");
  await goStep("details");
  assert.equal(
    await p.inputValue("[data-field=experience]"),
    corrected + "\n" + extra,
  );
  assert.equal(await p.inputValue("[data-field=contact]"), "(81) 98888-0000");
  assert.equal(await p.inputValue("[data-field=languages]"), "");
  assert.equal(await p.inputValue("[data-field=courses]"), "Informática");
  await hit("undo");
  await goStep("import");
  await hit("back");
  assert.equal(await p.inputValue("[data-field=experience]"), corrected);
  assert.equal(await p.inputValue("[data-field=courses]"), "Vendas");
  await hit("redo");
  await goStep("details");
  assert.equal(await p.inputValue("[data-field=courses]"), "Informática");
  console.log(
    "PDF com conflitos, avisos, dados preservados, substituição, acréscimo e desfazer OK",
  );
  assert.deepEqual(errors, []);
  console.log("Portfólio, edição, responsividade e operação sem rede OK");
} finally {
  await browser.close();
}
