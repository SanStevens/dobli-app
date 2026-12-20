import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const url = pathToFileURL("build/index.html").href;
const errors = [];
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    offline: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(16000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("rede");
  });
  const click = (a) =>
    p
      .locator('[data-action="' + a + '"]')
      .first()
      .click();
  const yes = () => p.locator("dialog .primary").click();
  async function check(name, shot = name) {
    await p.waitForSelector('main[data-screen="' + name + '"]');
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll(".pose img")].map((x) => x.decode()),
      );
    });
    for (const w of [320, 360, 430, 390]) {
      await p.setViewportSize({
        width: w,
        height: w === 390 ? 844 : Math.round(w * 1.94),
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name + " " + w,
      );
    }
    assert.equal(await p.locator("main h1").count(), 1, name);
    assert.equal(
      await p.locator("main nav.tabs").count(),
      ["help", "documents", "home"].includes(name) ? 1 : 0,
    );
    await p.evaluate(() => scrollTo(0, 0));
    if (process.env.SHOTS)
      await p.screenshot({ path: "build/" + shot + ".png", fullPage: true });
    console.log(shot);
  }
  await p.goto(url);
  for (let i = 0; i < 3; i++) {
    await check("intro" + i);
    await p.getByRole("button", { name: "Continuar", exact: true }).click();
  }
  await check("home");
  assert.equal(await p.locator(".hero").count(), 2);
  assert.equal(await p.locator(".resume").count(), 0);
  await p.setViewportSize({ width: 320, height: 640 });
  assert(
    await p.evaluate(
      () =>
        document.querySelector(".hero.p").getBoundingClientRect().bottom <
        document.querySelector(".tabs").getBoundingClientRect().top,
    ),
  );
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  await p.evaluate(() =>
    document.documentElement.classList.add("large", "contrast"),
  );
  await check("home", "homeAccessible");
  await click("tab:help");
  await check("help");
  await p.locator(".faq summary").first().click();
  await click("tab:documents");
  await check("documents");
  await click("tab:documents");
  await p.evaluate(() => window.goBack());
  await check("home");
  await click("hub");
  await check("hub");
  await click("back");
  await click("portfolio");
  await check("choose", "chooseSite");
  await click("back");
  await click("cv");
  await check("choose");
  await click("import");
  await check("import");
  assert.equal(await p.isChecked("#keepOriginal"), false);
  await click("back");
  await click("linkedin");
  await check("linkedin");
  await click("back");
  await click("tap");
  await check("tap");
  await click("back");
  await click("write");
  await click("example");
  await check("write");
  assert(await p.inputValue("#raw"));
  await click("suggest");
  await check("suggest");
  await click("accept");
  await p.fill("[data-field=name]", "Lia Duarte");
  await click("role:Atendente de loja");
  await click("details");
  const original = await p.inputValue("[data-field=experience]");
  assert(original);
  await click("social");
  await click("models");
  await p.waitForSelector("#preview canvas");
  await p.waitForSelector(".rail .sample");
  await p.locator(".celebrate").waitFor({ state: "detached" });
  await check("models");
  const model = await p.inputValue("#cvName");
  await click("convert");
  await p.locator("dialog button").last().click();
  assert.equal(await p.inputValue("#cvName"), model);
  await click("convert");
  await yes();
  await check("parts");
  await click("back");
  await p.waitForSelector("#preview canvas");
  assert.equal(await p.inputValue("#cvName"), model);
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await click("export");
  await p.waitForSelector(".celebration");
  assert(
    await p.evaluate(() =>
      document.getAnimations().some((a) => a.animationName === "cheer55"),
    ),
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await check("export");
  assert.equal(await p.locator("[data-action=publish]").count(), 0);
  await click("home");
  await check("home", "resume");
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await p.locator(".resume button").click();
  await check("export");
  await click("back");
  await p.waitForSelector("#preview canvas");
  await click("convert");
  await yes();
  assert.equal(await p.locator("main .part input:checked").count(), 0);
  await p.locator("main .part").first().click();
  await click("applyParts");
  assert.equal(await p.inputValue("[data-field=name]"), "Lia Duarte");
  await click("details");
  await click("social");
  await click("models");
  await p.waitForSelector("#preview iframe");
  await p.waitForSelector(".siteThumb iframe");
  await p
    .frameLocator(".siteThumb iframe")
    .first()
    .locator("body")
    .waitFor({ state: "attached" });
  await check("models", "site");
  const site = await p.inputValue("#chooseSite");
  await click("convert");
  await yes();
  await check("parts", "siteParts");
  await p.evaluate(() => window.goBack());
  await p.waitForSelector("#preview iframe");
  assert.equal(await p.inputValue("#chooseSite"), site);
  await click("export");
  await check("export", "finalSite");
  await click("publish");
  await check("publish");
  assert.equal(await p.locator("[data-action=confirm]").count(), 0);
  await p.fill("#address", "https://example.org/lia");
  await click("existing");
  await p.waitForSelector("#qr[src]");
  await click("resetLink");
  await click("back");
  await click("home");
  await click("tab:documents");
  await click("listKind:0");
  assert.equal(await p.locator('button[data-action^="open:"]').count(), 1);
  await p.locator('button[data-action^="open:"]').first().click();
  await p.waitForSelector("#preview canvas");
  assert.equal(await p.inputValue("#cvName"), model);
  await click("desk");
  await click("back");
  await click("tab:documents");
  await click("listKind:1");
  assert.equal(await p.locator('button[data-action^="open:"]').count(), 1);
  await p.locator('button[data-action^="open:"]').first().click();
  await click("back");
  await p.waitForSelector("#preview iframe");
  await click("convert");
  await yes();
  await p.locator("main .part").first().click();
  await click("applyParts");
  assert.equal(await p.locator("header b").innerText(), "Currículo");
  assert.equal(await p.inputValue("[data-field=name]"), "Lia Duarte");
  await click("desk");
  await click("library");
  assert.equal(await p.locator('button[data-action^="open:"]').count(), 2);
  await p.locator('button[data-action^="open:"]').last().click();
  await p.waitForSelector("#preview canvas");
  await click("back");
  await click("back");
  assert.equal(await p.inputValue("[data-field=experience]"), original);
  assert.deepEqual(errors, []);
  console.log(
    "OK sem duplicar documentos. Cancelamento, retomada, troca e conclusão offline.",
  );
} finally {
  await browser.close();
}
