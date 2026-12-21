import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { reportFor } from "./src/document-review.mjs";
import { setRecords } from "./src/records.mjs";

const checks = (data, options = {}) => reportFor({ data, ...options }).items;
const job = {
  org: "Loja",
  title: "Atendente",
  start: "2022",
  end: "2023",
  description: "Atendimento",
};
const x = {};
setRecords(x, "experience", [job, { ...job, start: "2021" }]);
assert(!checks(x).some((i) => i.proposal));
setRecords(x, "experience", [job, { ...job }, { ...job, description: "" }]);
const snapshot = JSON.stringify(x);
const repeat = checks(x).find((i) => i.proposal);
assert.equal(repeat.index, 1);
assert.deepEqual(repeat.proposal.rows, [job, { ...job, description: "" }]);
assert(checks(x).some((i) => i.index === 2 && i.kind === "idea"));
assert.equal(JSON.stringify(x), snapshot);
assert.equal(
  checks({ skills: "Excel, Word, excel" }).find((i) => i.proposal).proposal
    .text,
  "Excel, Word",
);
assert(
  !checks({ experience: "Atendente\n2020 – 2022\nLoja\n2020 – 2022" }).some(
    (i) => i.proposal,
  ),
);
assert(
  checks({ education: "Curso 12/2025 a 01/2025" }).some(
    (i) => i.key === "education" && i.kind === "check",
  ),
);
const dates = checks({
  certificates: "Validade 12/2099\nValidade 01/2018\nVálido até 2020",
}).filter((i) => i.key === "certificates");
assert.equal(dates.length, 1);
assert.match(dates[0].msg, /2018/);
const privateData = {
  email: "fora@example.org",
  contact: "(11) 99880-1234",
  bio: "E-mail FORA@example.org",
  education: "[empresa]",
  courses: "Validade 01/2019",
  projects: "fora@example.org",
  skills: "Excel\nExcel",
  gallery: ["secret"],
};
const portfolio = {
  portfolio: true,
  hidden: ["email", "contact", "education", "projects", "skills", "gallery"],
};
const project = { title: "Trabalho", description: privateData.email };
const workData = {
  ...privateData,
  bio: "",
  gallery: ["a", "b"],
  workGroups: [
    { ...project, photos: [0], show: false },
    { ...project, photos: [1], show: true },
  ],
};
const selected = checks(workData, {
  portfolio: true,
  hidden: ["email", "gallery"],
}).filter((i) => i.key === "workGroups");
assert.equal(selected.length, 1);
assert.equal(selected[0].index, 1);
assert(!JSON.stringify(selected).includes(privateData.email));
assert(!checks(workData, portfolio).some((i) => i.key === "workGroups"));
const report = reportFor({ data: privateData, ...portfolio });
assert.equal(report.count, 1);
assert.equal(report.items.find((i) => i.kind === "privacy").key, "bio");
assert(!JSON.stringify(report).toLowerCase().includes("fora@example.org"));
assert(!report.items.some((i) => portfolio.hidden.includes(i.key)));
assert(
  checks({ ...privateData, bio: "WhatsApp 11998801234" }, portfolio).some(
    (i) => i.kind === "privacy",
  ),
);
assert(
  !checks({ linkedin: "linkedin.com/in/ana" }).some((i) => i.key === "email"),
);
assert(
  checks({
    linkedin: "linkedin.com/in/ana",
    networks: "https://www.linkedin.com/in/ana/",
  }).some((i) => i.key === "networks"),
);
assert(
  !checks({ role: "Estudante", courses: "2024" }, { goal: "first" }).some(
    (i) => i.key === "experience",
  ),
);
assert.equal(
  reportFor({
    data: {
      name: "Lia",
      role: "Manicure",
      contact: "11999999999",
      skills: "Esmaltação",
    },
  }).items.length,
  0,
);
console.log(
  "OK privacidade, fichas, repetições, datas, redes e primeiro emprego",
);

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  for (const kind of ["cv", "portfolio"]) {
    const cv = kind === "cv",
      errors = [];
    const p = await browser.newPage({
      offline: true,
      hasTouch: true,
      viewport: { width: cv ? 320 : 390, height: 795 },
      reducedMotion: cv ? "reduce" : "no-preference",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push("request");
    });
    p.setDefaultTimeout(14000);
    const hit = (a) =>
      p
        .locator('[data-action="' + a + '"]')
        .first()
        .tap();
    const fill = (k, v) => p.fill('[data-field="' + k + '"]', v);
    const tip = (k) =>
      p
        .locator('.documentReview [data-key="' + k + '"]')
        .first()
        .tap();
    const summary = () => p.waitForSelector(".documentReview[open]");
    const ready = () => p.waitForSelector('#preview[aria-busy="false"]');
    const shot = async (tag) => {
      const els = await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            ".documentReview,.reviewBody,.reviewFoot,.reviewCompare",
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className || e.tagName),
      );
      assert.deepEqual(els, []);
      if (process.env.SHOTS) {
        await p.waitForTimeout(480);
        await p.screenshot({
          path: "build/cycle10-" + kind + "-" + tag + ".png",
        });
      }
    };
    await p.goto(pathToFileURL("build/index.html").href);
    await hit("home");
    await hit(kind);
    await hit("firstJob");
    await fill("name", "Ana Exemplo");
    await fill("role", "Designer");
    await hit("details");
    await fill("email", cv ? "erro@" : "oculto@example.org");
    await fill(
      "bio",
      cv ? "Busco projetos criativos." : "Contato oculto@example.org",
    );
    await fill("education", "Curso de artes 2023");
    await fill("skills", "Figma\nExcel\nFigma");
    await fill("projects", "Projeto Estrela");
    await hit("checkData");
    await summary();
    await shot("review");
    await tip("skills");
    await shot("compare");
    await p.locator("[data-keep]").tap();
    assert.equal(
      await p.inputValue("[data-field=skills]"),
      "Figma\nExcel\nFigma",
    );
    await tip("skills");
    await p.locator("[data-edit]").tap();
    assert.equal(
      await p.evaluate(() => document.activeElement.dataset.field),
      "skills",
    );
    await hit("returnReview");
    await tip("skills");
    await p.locator("[data-accept]").tap();
    assert.equal(await p.inputValue("[data-field=skills]"), "Figma\nExcel");
    await hit("undo");
    assert.equal(
      await p.inputValue("[data-field=skills]"),
      "Figma\nExcel\nFigma",
    );
    await hit("social");
    await hit("models");
    await ready();
    const model = cv ? "#cvName" : "#chooseSite";
    const design = await p.inputValue(model);
    if (!cv) {
      await hit("visibility");
      await p.uncheck("dialog [name=email]");
      await p.locator("dialog .primary").tap();
      await ready();
    }
    await hit("export");
    await p.waitForSelector("main[data-screen=export]");
    await shot("final");
    assert.equal(await p.innerText(".reviewBadge strong"), "2");
    await hit("reviewPrint");
    await summary();
    assert.match(await p.innerText("dialog"), /A4/);
    await shot("pdf");
    if (!cv) assert(!/oculto@example.org/.test(await p.innerText("dialog")));
    await tip(cv ? "email" : "bio");
    const target = cv ? "email" : "bio";
    assert.equal(
      await p.evaluate(() => document.activeElement.dataset.field),
      target,
    );
    await fill(target, cv ? "ana@example.org" : "Trabalhos de design.");
    await shot("jump");
    await hit("returnReview");
    await summary();
    assert.equal(await p.inputValue(model), design);
    assert.equal(
      await p.locator(".documentReview [data-key=" + target + "]").count(),
      0,
    );
    await tip("skills");
    await p.locator("button[data-accept]").tap();
    await ready();
    assert.equal(await p.inputValue(model), design);
    await hit("reviewPrint");
    await summary();
    assert.match(await p.innerText("dialog"), /Sem alertas/);
    await p.setViewportSize({ width: 768, height: 910 });
    await shot("clear");
    await p.locator(".documentReview [data-close]").tap();
    await hit("export");
    await p.waitForSelector(".reviewBadge");
    assert.equal(await p.locator(".reviewBadge strong").count(), 0);
    const download = p.waitForEvent("download");
    await hit(cv ? "pdf" : "html");
    const bytes = readFileSync(await (await download).path());
    let text = "";
    if (cv) {
      const doc = await getDocument({
        data: Uint8Array.from(bytes),
        useSystemFonts: true,
      }).promise;
      try {
        for (let i = 1; i <= doc.numPages; i++)
          text += (await (await doc.getPage(i)).getTextContent()).items
            .map((t) => t.str)
            .join("");
      } finally {
        await doc.destroy();
      }
      assert.match(text, /ana@example.org/i);
      assert(!text.includes("erro@"));
      assert.equal(text.match(/figma/gi)?.length, 1);
    } else {
      text = bytes.toString();
      assert(!text.includes("oculto@example.org"));
      assert(text.includes("Trabalhos de design."));
    }
    assert(!text.includes("Revisão do Dobli"));
    await p.waitForFunction(
      () =>
        document.querySelector("#saveStatus")?.textContent ===
        "Salvo neste aparelho",
    );
    await p.reload();
    await hit("home");
    await hit(kind);
    await p.locator('[data-action^="open:"]').first().tap();
    await p.waitForSelector(
      "main:is([data-screen=export],[data-screen=models])",
    );
    await hit("reviewPrint");
    await summary();
    assert.match(await p.innerText("dialog"), /Sem alertas/);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      kind,
      "OK comparar, manter, editar, aceitar, desfazer, voltar da tela final, exportar e reabrir",
    );
  }
} finally {
  await browser.close();
}
