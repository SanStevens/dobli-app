import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const url = pathToFileURL(process.cwd() + "/build/index.html").href;
let p,
  network = 0,
  backup,
  errors = [];
await ctx.route(/^https?:/, async (r) => {
  network++;
  const u = r.request().url(),
    method = r.request().method();
  if (u.includes("/auth/v1/token"))
    return r.fulfill({
      json: {
        access_token: "example",
        refresh_token: "example",
        expires_in: 3600,
        token_type: "bearer",
        user: {
          id: "user",
          email_confirmed_at: "2026-01-01",
          email: "teste@example.com",
        },
      },
    });
  if (u.includes("/rest/v1/dobli_backups")) {
    if (method === "POST") {
      backup = {
        ...r.request().postDataJSON(),
        id: "one",
        created_at: new Date().toISOString(),
      };
      return r.fulfill({ status: 201 });
    }
    if (method === "DELETE") {
      backup = null;
      return r.fulfill({ json: { id: "one" } });
    }
    return r.fulfill({
      json: u.includes("select=payload") ? backup : backup ? [backup] : [],
    });
  }
  return r.abort();
});
const launch = async () => {
  p = await ctx.newPage();
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(url);
};
const hit = (a) =>
  console.log(a) ||
  p
    .locator('[data-action^="' + a + '"]')
    .first()
    .click();
const approve = () => p.locator("dialog button.primary").click();
const saved = () =>
  p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
const restart = async (type = "cv") => {
  await saved();
  await p.close();
  await launch();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit(type);
  await hit("open:");
};
try {
  await launch();
  await hit("home");
  await hit("cv");
  await hit("write");
  await p.fill("#raw", "Trabalhei em uma loja de roupas");
  await restart();
  assert.equal(await p.inputValue("#raw"), "Trabalhei em uma loja de roupas");
  await hit("suggest");
  await hit("edit");
  await p.fill("#proposal", "Atendi no caixa");
  await restart();
  assert.equal(await p.inputValue("#proposal"), "Atendi no caixa");
  await hit("accept");
  await p.fill("[data-field=name]", "Ana Silva");
  await hit("role:Atendente");
  await hit("photo");
  const pick = p.waitForEvent("filechooser");
  await approve();
  await (await pick).setFiles("assets/mascote.png");
  await approve();
  await p.waitForSelector("[data-action=removePhoto]");
  await restart();
  await p.waitForSelector("[data-action=removePhoto]");
  await hit("details");
  assert.equal(
    await p.inputValue("[data-field=experience]"),
    "Atendi no caixa",
  );
  await p.fill("[data-field=email]", "teste@example.com");
  await hit("social");
  await hit("models");
  await p.selectOption("#cvName", "87");
  await hit("compare");
  await p.waitForSelector("dialog section:nth-child(2) canvas");
  await p.click("dialog button");
  await hit("favorite");
  await p.waitForSelector(".heart[aria-pressed=true]");
  await restart();
  assert.equal(await p.inputValue("#cvName"), "87");
  assert.equal(await p.getAttribute(".heart", "aria-pressed"), "true");
  await p.waitForSelector("#preview canvas");
  await hit("desk");
  await p.screenshot({ path: "docs/rascunhos.png" });
  await hit("library");
  await hit("archive:");
  await p.waitForSelector("[data-action^=version]");
  await hit("back");
  await hit("clone:");
  await p.waitForFunction(
    () => document.querySelectorAll(".draft").length === 2,
  );
  await hit("forget:");
  await approve();
  await p.waitForFunction(
    () => document.querySelectorAll(".draft").length === 1,
  );
  await hit("back");
  if (await p.locator("[data-action=back]").count()) await hit("back");
  await hit("portfolio");
  await hit("reuse");
  await hit("source:");
  await p.check('.part input[value="0"]');
  await hit("applyParts");
  assert.equal(await p.inputValue("[data-field=name]"), "Ana Silva");
  assert.equal(await p.locator("[data-action=removePhoto]").count(), 0);
  await hit("details");
  assert.equal(await p.inputValue("[data-field=email]"), "");
  await hit("social");
  await hit("models");
  await p.selectOption("#chooseSite", "21");
  await restart("portfolio");
  assert.equal(await p.inputValue("#chooseSite"), "21");
  await hit("desk");
  await hit("library");
  for (let width of [320, 390, 768]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  assert.equal(network, 0);
  await hit("backup:");
  await p.fill("#mail", "teste@example.com");
  await p.fill("#pass", "teste-ficticio");
  await hit("auth:login");
  await approve();
  await p.waitForSelector("[data-action=logout]");
  await hit("back");
  await hit("backup:");
  assert(!backup);
  await approve();
  await p.waitForSelector("#toast");
  assert.equal(backup.payload.key, "site-21");
  await hit("back");
  await hit("cloud");
  await hit("recover:");
  await saved();
  await p.waitForSelector("[data-field=name]");
  assert.equal(await p.inputValue("[data-field=name]"), "Ana Silva");
  await hit("desk");
  await hit("cloud");
  await hit("erase:");
  await approve();
  await p.waitForFunction(
    () => !document.querySelector('[data-action^="erase:"]'),
  );
  assert(!backup);
  assert.deepEqual(errors, []);
  console.log(
    "OK rascunhos, sugestão, mídia, modelos, perfil, exclusão, rede simulada",
  );
} catch (e) {
  console.error(
    e.message.slice(0, 500),
    errors.slice(-2),
    await p
      .locator("body")
      .innerText()
      .then((t) => t.slice(0, 400)),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
