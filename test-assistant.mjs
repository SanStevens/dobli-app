import { readFileSync } from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { summarySources, composeSummary } from "./src/summary.mjs";
import { setRecords } from "./src/records.mjs";
import {
  groups,
  groupIndex,
  findActivities,
  structure,
  suggest,
} from "./src/writing.mjs";
import { optionsFor } from "./src/career.mjs";

const areas = optionsFor({}).areas.filter((a) => a !== "Outro");
assert.equal(new Set(areas.map(groupIndex)).size, 15);
for (const area of areas) assert(groupIndex(area) > 0);
for (const [i, g] of groups.entries()) {
  assert.equal(groupIndex(g.name), i);
  for (const item of g.items) assert(findActivities(item).includes(item));
}
assert.deepEqual(findActivities("  marcava CONSULTAS  "), [
  "Agendamento de consultas",
]);
assert.deepEqual(findActivities("pesquisava precos"), ["Pesquisa de preços"]);
assert.deepEqual(findActivities(""), []);
assert.equal(
  suggest(
    "trabalhei na clínica marcava consultas e recebia pacientes por 6 meses",
  ),
  "Clínica · 6 meses\nAgendamento de consultas e recepção de pacientes.",
);
assert.equal(
  suggest("fazia pesquisa de mercado e coletava dados"),
  "Pesquisa de mercado e coleta de dados.",
);
for (const t of [
  "não fazia conciliação bancária",
  "coletava dados e nunca aplicava questionários",
  "quero fazer pesquisa de preços",
  "observava quem fazia pesquisa de mercado",
  "eu queria testar sistemas",
])
  assert.equal(structure(t), undefined);
const data = {
  role: "Programador",
  area: "Tecnologia",
  skills: "Quero aprender SQL",
  projects: "Projeto A",
  education: "Curso em andamento",
  courses: "Curso de escrita",
  imported: "Não confirmado",
  contact: "12345",
  workGroups: [{ title: "Privado", show: false }],
};
setRecords(data, "experience", [
  { title: "Auxiliar", org: "Oficina", current: true, start: "2025" },
  { text: "não operava o caixa" },
]);
const options = summarySources(data, "change", ["projects", "education"]);
assert.deepEqual(
  options.map((c) => c.key),
  ["skills", "experience", "experience"],
);
assert.deepEqual(
  composeSummary("", options),
  "Habilidades · Quero aprender SQL\nAuxiliar · Oficina · 2025 – Atual\nnão operava o caixa",
);
assert.equal(
  composeSummary(
    "busco uma oportunidade",
    summarySources({ experience: "pesquisava preços", skills: "Excel" }),
  ),
  "Busco uma oportunidade.\nPesquisa de preços.\nHabilidades · Excel",
);
assert.equal(composeSummary("", []), "");
assert.equal(summarySources(data, "first")[0].key, "education");
console.log(
  "OK 15 áreas, nomes e formas de busca, contexto, negações e privacidade",
);
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const errors = [];
try {
  for (const kind of ["cv", "portfolio"]) {
    const p = await b.newPage({
      hasTouch: true,
      viewport: { width: kind === "cv" ? 320 : 390, height: 805 },
      offline: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push("request");
    });
    const hit = (a) =>
      p
        .locator('[data-action="' + a + '"]')
        .first()
        .tap();
    const go = (a) => p.locator('[data-summary="' + a + '"]').tap();
    const field = (k) => p.locator('[data-field="' + k + '"]');
    const shot = async (name) => {
      assert(
        await p.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll("dialog"),
          ].every((e) => e.scrollWidth <= e.clientWidth + 1),
        ),
      );
      if (process.env.SHOTS)
        await p.screenshot({
          path: "build/assistant-" + kind + "-" + name + ".png",
        });
    };
    const saved = () =>
      p.waitForFunction(
        () =>
          document.querySelector("#saveStatus")?.textContent ===
          "Salvo neste aparelho",
      );
    const reopen = async () => {
      await saved();
      await p.reload();
      await hit("home");
      await hit(kind);
      await p.locator('[data-action^="open:"]').first().tap();
    };
    const close = () =>
      p.waitForSelector(".summaryDraft", { state: "detached" });
    await p.goto(pathToFileURL("build/index.html").href);
    await hit("home");
    await hit(kind);
    if (kind === "cv") await hit("tap");
    else {
      await hit("write");
      await hit("guideWork");
    }
    await p.selectOption("#activityArea", { label: "Saúde" });
    await hit("pick:Agendamento de consultas");
    await p.fill("#activitySearch", "pesquisava precos");
    await hit("pick:Pesquisa de preços");
    assert.equal(
      await p.locator(".activityChoices [aria-pressed=true]").count(),
      2,
    );
    await shot("search");
    await p.fill("#activitySearch", "atividade inexistente");
    assert.match(await p.innerText("#activities"), /Não encontrei/);
    await hit("clearSearch");
    assert.equal(await p.inputValue("#activitySearch"), "");
    await p.fill("#activitySearch", "termo transitório");
    await reopen();
    assert.equal(await p.inputValue("#activitySearch"), "");
    assert.equal(await p.innerText("#activityArea option:checked"), "Saúde");
    assert.equal(
      await p.locator(".activityChoices [aria-pressed=true]").count(),
      2,
    );
    await hit("pick:Pesquisa de preços");
    await hit("pick:Recepção de pacientes");
    await hit("suggest");
    await hit("accept");
    await field("name").fill("Luísa Teste");
    await hit("details");
    const old = "Meu resumo anterior.";
    await field("bio").fill(old);
    await field("skills").fill("Excel");
    await field("education").fill("Graduação em andamento");
    await field("projects").fill("Projeto particular");
    await hit("buildSummary");
    assert(await p.locator("[data-summary=preview]").isDisabled());
    assert.equal(await p.locator(".summaryDraft input:checked").count(), 0);
    await p.check(".summaryDraft input[name=skills]");
    await p.check(".summaryDraft input[name=experience]");
    await shot("select");
    await go("preview");
    assert.equal(
      await p.inputValue("#summaryText"),
      "Agendamento de consultas e recepção de pacientes.\nHabilidades · Excel",
    );
    assert.equal(await field("bio").inputValue(), old);
    await shot("preview");
    assert(
      await p
        .locator("[data-summary=edit]")
        .evaluate(
          (b) => b.clientHeight === 56 && b.scrollWidth <= b.clientWidth,
        ),
    );
    await go("back");
    assert.equal(await p.locator(".summaryDraft input:checked").count(), 2);
    await go("preview");
    await go("edit");
    await p.fill("#summaryText", "Não aplicar");
    await go("cancel");
    await close();
    assert.equal(await field("bio").inputValue(), old);
    await hit("buildSummary");
    await p.fill("#summaryIntro", "quero trabalhar na recepção");
    await go("preview");
    assert.equal(
      await p.inputValue("#summaryText"),
      "Quero trabalhar na recepção.",
    );
    await go("edit");
    await p.fill("#summaryText", "   ");
    assert(await p.locator("[data-summary=accept]").isDisabled());
    const accepted = "Busco uma vaga na recepção.";
    await p.fill("#summaryText", accepted);
    await go("accept");
    await close();
    assert.equal(await field("bio").inputValue(), accepted);
    await hit("undo");
    assert.equal(await field("bio").inputValue(), old);
    await hit("redo");
    await reopen();
    assert.equal(await field("bio").inputValue(), accepted);
    await hit("social");
    await hit("models");
    await p.waitForSelector('#preview[aria-busy="false"]');
    if (kind === "portfolio") {
      await hit("visibility");
      await p.uncheck("dialog [name=projects]");
      await p.locator("dialog .primary").tap();
      await p.waitForSelector("dialog", { state: "detached" });
    }
    await hit("details");
    await hit("buildSummary");
    if (kind === "portfolio")
      assert.equal(await p.locator(".summaryDraft [name=projects]").count(), 0);
    await p.setViewportSize({ width: 768, height: 920 });
    await shot("large");
    await p.keyboard.press("Escape");
    await close();
    assert.equal(await field("bio").inputValue(), accepted);
    await hit("social");
    await hit("models");
    await p.waitForSelector('#preview[aria-busy="false"]');
    await hit("export");
    const download = p.waitForEvent("download");
    await hit(kind === "cv" ? "pdf" : "html");
    const bytes = readFileSync(await (await download).path());
    let output = "";
    if (kind === "cv") {
      const doc = await getDocument({
        data: Uint8Array.from(bytes),
        useSystemFonts: true,
      }).promise;
      try {
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          output += (await page.getTextContent()).items
            .map((x) => x.str)
            .join("");
        }
      } finally {
        await doc.destroy();
      }
    } else {
      output = bytes.toString();
      assert(!output.includes("Projeto particular"));
    }
    const plain = output.replace(/\s/g, "").toLowerCase();
    assert(plain.includes("buscoumavaganarecepção."));
    for (const forbidden of [
      "meuresumoanterior",
      "nãoaplicar",
      "termotransitório",
      "querotrabalharnarecepção",
      "montarmeuresumo",
    ])
      assert(!plain.includes(forbidden));
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      "OK",
      kind,
      "busca, reinício, seleção, cancelamento, edição, aceite, desfazer, refazer, prévia e exportação sem rede",
    );
  }
} finally {
  await b.close();
}
