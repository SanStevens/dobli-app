import { chromium } from "playwright-core";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { guidance, goals, validGoal } from "./src/guidance.mjs";
import { optionsFor } from "./src/career.mjs";
const catalog = JSON.parse(readFileSync("src/models.json"));
const sites = JSON.parse(readFileSync("src/portfolios.json"));
const areas = optionsFor({}).areas.filter((area) => area !== "Outro");
assert.equal(areas.length, 15);
for (const area of areas)
  for (const goal of ["", ...Object.keys(goals)]) {
    const info = guidance({ area, role: "Manicure" }, goal);
    assert.equal(info.area, area);
    assert(catalog.some((m) => m.category === info.cv));
    assert(sites[info.site]);
    assert.equal(new Set(info.questions.map(([k]) => k)).size, 3);
    assert(["ink", "green", "peach", "wine", "ocean"].includes(info.color));
  }
assert.equal(guidance({ area: "Outro", role: "Programador" }).area, "");
assert.equal(
  guidance({ education: "Engenharia de software" }).area,
  "Tecnologia",
);
assert.equal(
  guidance({ gallery: ["image"] }, "change").siteCategory,
  "Galeria",
);
assert.equal(validGoal("__proto__"), "");
assert.equal(validGoal(["first"]), "");
console.log("OK 15 áreas, 3 objetivos, opção livre, galeria e área manual");
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const errors = [];
try {
  for (const kind of ["cv", "portfolio"]) {
    const cv = kind === "cv";
    const p = await b.newPage({
      viewport: { width: cv ? 320 : 390, height: 780 },
      hasTouch: true,
      reducedMotion: "reduce",
      offline: true,
    });
    p.setDefaultTimeout(12000);
    p.on("pageerror", (err) => errors.push(err.message));
    p.on("request", (req) => {
      if (/^https?:/.test(req.url())) errors.push("external request");
    });
    const el = (a) => p.locator('[data-action="' + a + '"]').first();
    const hit = (a) => el(a).tap();
    const field = (k) => p.locator('[data-field="' + k + '"]');
    const size = async () =>
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll(".goalCard,.suggestions")].every(
              (e) => e.scrollWidth <= e.clientWidth + 1,
            ),
        ),
      );
    const shot = async (name) => {
      if (process.env.SHOTS)
        await p.screenshot({
          path: "build/goal-" + kind + "-" + name + ".png",
        });
    };
    const ready = () => p.waitForSelector('#preview[aria-busy="false"]');
    await p.goto(pathToFileURL("build/index.html").href);
    await hit("home");
    await hit(kind);
    if (cv) await hit("firstJob");
    else {
      await hit("write");
      await p.fill("#raw", "atendia clientes");
      await hit("suggest");
      await hit("accept");
    }
    await field("name").fill("Ana Exemplo");
    await field("role").fill(cv ? "Manicure" : "Programador");
    await hit("details");
    if (cv) {
      assert.equal(await field("experience").inputValue(), "");
      assert.equal(await el("goal:first").getAttribute("aria-pressed"), "true");
      assert.match(await el("prompt:skills").innerText(), /unhas/);
      await hit("prompt:education");
      assert(
        await field("education").evaluate(
          (el) => el === document.activeElement,
        ),
      );
      await field("education").fill("Escola Exemplo");
      await hit("goal:first");
      assert.equal(await p.locator(".goalCard .chosen").count(), 0);
      await hit("undo");
      assert.equal(await el("goal:first").getAttribute("aria-pressed"), "true");
    } else {
      await p.locator(".goalCard summary").tap();
      await hit("goal:practice");
      assert.match(await el("prompt:skills").innerText(), /linguagens/);
      const original = await field("experience").inputValue();
      await hit("goal:change");
      await hit("prompt:bio");
      assert.equal(await field("bio").inputValue(), "");
      assert.equal(await field("experience").inputValue(), original);
      await field("bio").fill("Quero trabalhar com sites.");
    }
    const goal = cv ? "first" : "change";
    await field("projects").fill("Projeto Aurora");
    await p.waitForFunction(
      () =>
        document.querySelector("#saveStatus")?.textContent ===
        "Salvo neste aparelho",
    );
    await p.reload();
    await hit("home");
    await hit(kind);
    await p.locator('[data-action^="open:"]').first().tap();
    assert.equal(await el("goal:" + goal).getAttribute("aria-pressed"), "true");
    await p.locator(".goalCard").evaluate((e) => e.scrollIntoView());
    await size();
    await shot("guide");
    await hit("social");
    if (!cv) {
      await hit("pictures");
      assert.match(await p.innerText(".workPrompt"), /projeto resolve/);
      await hit("back");
      await p.locator(".moreChoices summary").first().tap();
      await hit("area:Direito");
    }
    await hit("models");
    await ready();
    const pick = cv ? "#cvName" : "#chooseSite";
    const initial = await p.inputValue(pick);
    assert.equal(initial, cv ? "74" : "10");
    await hit("recommend");
    await size();
    await shot("suggestions");
    const features = await p
      .locator(".suggestions .option small")
      .allTextContents();
    assert.equal(new Set(features).size, 3);
    if (cv) assert(features.some((text) => text.includes("Linha do tempo")));
    assert.match(
      await p.innerText(".suggestions"),
      cv ? /Beleza · Primeiro emprego/ : /Direito · Mudar de área/,
    );
    await p.getByRole("button", { name: "Fechar", exact: true }).tap();
    assert.equal(await p.inputValue(pick), initial);
    await hit("recommend");
    assert.match(
      await el("useColor").innerText(),
      cv ? /Usar Terracota/ : /Usar Tinta/,
    );
    await hit("useColor");
    await ready();
    await hit("recommend");
    assert(await el("useColor").isDisabled());
    await p.keyboard.press("Escape");
    await hit("undo");
    await ready();
    await hit("recommend");
    assert(await el("useColor").isEnabled());
    await hit("useColor");
    await ready();
    await hit("export");
    const dl = p.waitForEvent("download");
    await hit(cv ? "pdf" : "html");
    const bytes = readFileSync(await (await dl).path());
    let text = "";
    if (cv) {
      const pdf = await getDocument({
        data: Uint8Array.from(bytes),
        useSystemFonts: true,
      }).promise;
      try {
        for (let i = 1; i <= pdf.numPages; i++)
          text += (await (await pdf.getPage(i)).getTextContent()).items
            .map((x) => x.str)
            .join("");
      } finally {
        await pdf.destroy();
      }
      assert.match(text, /Escola\s*Exemplo/i);
      assert.doesNotMatch(text, /experiência/i);
    } else {
      text = bytes.toString();
      assert.match(text, /#12211B!important/);
    }
    assert.match(text, /Projeto\s*Aurora/i);
    assert.doesNotMatch(
      text,
      /primeiro\s*emprego|mudar\s*de\s*área|O que você estuda|goalCard/i,
    );
    await hit("back");
    await ready();
    await p.setViewportSize({ width: 768, height: 960 });
    await hit("recommend");
    await size();
    await p.locator('.suggestions [data-action^="try:"]').first().tap();
    await ready();
    assert.notEqual(await p.inputValue(pick), initial);
    assert.deepEqual(errors, []);
    console.log(
      "OK",
      kind,
      "retomada, perguntas, escolha e desfazer, sugestões, exportação e privacidade offline",
    );
    await p.close();
  }
} finally {
  await b.close();
}
