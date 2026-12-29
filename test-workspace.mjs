import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
p.setDefaultTimeout(8000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const hit = (a) =>
  p
    .locator('[data-action="' + a + '"]')
    .first()
    .click();
const yes = () => p.click("dialog button.primary");
const screen = (name) => p.waitForSelector('main[data-screen="' + name + '"]');
const stored = () =>
  p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
const back = () => hit("back");
const open = () => p.locator('[data-action^="open:"]').first().click();
const key = (k, v) => p.fill("[data-person=" + k + "]", v);
const login = async (id) => {
  await hit("cloud");
  await p.fill("#mail", id + "@example.com");
  await p.fill("#pass", "local-fake");
  await hit("auth:login");
  await p.waitForSelector("[data-action=logout]");
  await back();
};
const logout = async () => {
  await hit("cloud");
  await hit("logout");
  await p.waitForSelector("#mail");
  await back();
};
await p.route(/^https?:/, async (r) => {
  const path = new URL(r.request().url()).pathname;
  if (path.endsWith("token")) {
    const { email } = r.request().postDataJSON();
    return r.fulfill({
      json: {
        access_token: "mock",
        refresh_token: "mock",
        expires_in: 3600,
        token_type: "bearer",
        user: {
          email,
          id: email.split("@")[0],
          email_confirmed_at: "2026-01-01",
        },
      },
    });
  }
  if (path.endsWith("dobli_backups")) return r.fulfill({ json: [] });
  if (path.endsWith("logout") || path.endsWith("settings"))
    return r.fulfill({ json: {} });
  errors.push(path);
  return r.abort();
});
try {
  await p.goto(pathToFileURL(process.cwd() + "/build/index.html").href);
  await hit("home");
  assert.equal(await p.locator(".hero").count(), 2);
  await hit("hub");
  await hit("personal");
  await key("name", "Ana Souza");
  await key("role", "Manicure");
  await p.locator(".fold summary").nth(1).click();
  await key("email", "ana@example.com");
  await key("contact", "0000");
  await hit("saveProfile");
  await yes();
  await screen("hub");
  await hit("vault");
  const wait = p.waitForEvent("filechooser");
  await hit("archiveCert");
  await yes();
  await (
    await wait
  ).setFiles({
    name: "curso.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Ana Souza\nCursos\nFormação profissional"),
  });
  await p.waitForSelector('[data-action^="getFile:"]');
  await back();
  await back();
  await hit("cv");
  await hit("useProfile");
  await hit("details");
  assert.equal(await p.inputValue("[data-field=contact]"), "0000");
  await hit("write");
  await p.fill(
    "#raw",
    "trabalhei numa loja atendia cliente organizava produto e mexia no caixa",
  );
  await hit("suggest");
  assert.equal(
    await p.locator(".panel.suggest").textContent(),
    "Sugestão do DobliAtendimento ao cliente, organização de produtos e operação de caixa em estabelecimento comercial.",
  );
  await p.check("#rememberText");
  await hit("accept");
  await hit("details");
  await hit("social");
  await hit("models");
  await hit("browse");
  await p.fill("dialog input[type=search]", "cadencia");
  await p.click('dialog [data-model="77"]');
  await hit("favorite");
  await p.waitForSelector("[aria-pressed=true].heart");
  await stored();
  await hit("desk");
  await back();
  await hit("hub");
  await p.waitForTimeout(400);
  await p.screenshot({ path: "build/hub.png", fullPage: true });
  await hit("personal");
  await p.locator(".fold summary").nth(1).click();
  await key("contact", "1111");
  await hit("saveProfile");
  await yes();
  await screen("updates");
  await hit("allMatches");
  await hit("applyUpdates");
  await yes();
  await screen("hub");
  await hit("book");
  assert.match(await p.innerText("main"), /organização de produtos/);
  await back();
  await hit("collection");
  assert.match(await p.innerText("main"), /Cadência/);
  await hit("startDesign:cv-77");
  assert.equal(await p.isChecked("dialog [name=reuse]"), false);
  await p.click("dialog button:last-child");
  await hit("collectionTab:recent");
  assert.match(await p.innerText("main"), /Cadência/);
  await back();
  await back();
  await hit("cv");
  await open();
  await hit("details");
  const updatedContact = await p.inputValue("[data-field=contact]");
  assert.equal(updatedContact, "(11) 11");
  assert.equal(updatedContact.replace(/\D/g, ""), "1111");
  await hit("desk");
  await back();
  await hit("portfolio");
  await hit("useProfile");
  await hit("details");
  await hit("social");
  await hit("models");
  await hit("visibility");
  await p.uncheck("dialog [name=email]");
  await yes();
  await p.waitForSelector("dialog", { state: "detached" });
  await p.waitForSelector("#preview iframe");
  assert(
    !(await p.getAttribute("#preview iframe", "srcdoc")).includes(
      "ana%40example.com",
    ),
  );
  await hit("desk");
  await back();
  await hit("hub");
  await login("alpha");
  assert(!/Ana Souza/.test(await p.innerText("main")));
  await hit("personal");
  await key("name", "Conta A");
  await hit("saveProfile");
  await yes();
  await screen("hub");
  await logout();
  assert.match(await p.innerText("main"), /Ana Souza/);
  await login("beta");
  assert(!/Ana Souza|Conta A/.test(await p.innerText("main")));
  await hit("privacy");
  await hit("quiet");
  await p.waitForSelector("html.quiet");
  await hit("storage");
  await hit("wipe");
  await yes();
  await screen("home");
  await hit("hub");
  await logout();
  await login("alpha");
  assert.match(await p.innerText("main"), /Conta A/);
  await logout();
  await hit("vault");
  assert.match(await p.innerText("main"), /curso.txt/);
  await back();
  for (const w of [320, 390, 768]) {
    await p.setViewportSize({ width: w, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "OK perfil, arquivos, texto, versões, filtros, visibilidade, troca de duas contas e visitante",
  );
} catch (e) {
  console.error(
    e.stack.slice(0, 550),
    errors,
    (await p.innerText("body")).slice(0, 520),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
