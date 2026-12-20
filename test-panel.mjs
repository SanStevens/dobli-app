import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
  locale: "pt-BR",
});
p.setDefaultTimeout(8000);
const errors = [],
  events = [],
  writes = [];
const user = {
  id: "ficticio-0001",
  email: "lia@example.org",
  email_confirmed_at: "2026-12-19",
};
const session = {
  user,
  access_token: "demo",
  refresh_token: "sample",
  expires_in: 3600,
  token_type: "bearer",
};
const model = {
  edition: 1,
  kind: "cv",
  slot: 110,
  version: 1,
  base_id: 0,
  name: "Marés",
  color: "green",
  font: "inter",
  density: "normal",
  motion: false,
};
const rows = [model];
let allowed = false,
  offline = false;
p.on("pageerror", (e) => errors.push(e.message));
await p.route(/^https?:/, async (r) => {
  const req = r.request(),
    path = new URL(req.url()).pathname.split("/").pop();
  const send = (json, status = 200) => r.fulfill({ json, status });
  events.push(path);
  switch (path) {
    case "settings":
      return send({ mailer_autoconfirm: false });
    case "signup":
      return send({ ...user, email_confirmed_at: null });
    case "verify":
      return req.postDataJSON().token === "000000"
        ? send({ code: "otp_expired", message: "expired" }, 400)
        : send(session);
    case "resend":
    case "logout":
    case "recover":
      return send({});
    case "token":
      return send(session);
    case "dobli_can_publish":
      return offline ? send({ message: "offline" }, 403) : send(allowed);
    case "dobli_catalog":
      return send(rows);
    case "dobli_publish_model":
      writes.push(req.postDataJSON());
      return send({ message: "edition conflict" }, 409);
    default:
      errors.push(path);
      return r.abort();
  }
});
const auth = (name) => p.click('[data-action="auth:' + name + '"]');
const waitText = (selector, expected) =>
  p.waitForFunction(
    ([s, t]) => document.querySelector(s)?.textContent.includes(t),
    [selector, expected],
  );
const blocked = async () => assert.equal(await p.isDisabled("#publish"), true);
const yes = () => p.click("dialog .primary");
const cancel = () => p.click("dialog button:last-child");
const checkWidth = async () =>
  assert.ok(
    await p.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll("dialog")].every(
        (e) => e.scrollWidth <= e.clientWidth + 1,
      ),
    ),
  );
const shot = (name) => p.screenshot({ path: "/tmp/panel-" + name + ".png" });
try {
  await p.goto(pathToFileURL("build/admin.html").href);
  await p.waitForSelector("#stage canvas");
  await blocked();
  await p.click("#account");
  await auth("register");
  await checkWidth();
  await shot("register");
  await p.fill("#mail", "lia@demo");
  await auth("signup");
  await waitText("#authMsg", "endereço");
  await p.fill("#mail", user.email);
  await p.fill("#pass", "123");
  await auth("signup");
  await waitText("#authMsg", "15 caracteres");
  assert.equal(events.includes("signup"), false);
  const password = "ventania bosque raios cortina";
  await p.fill("#pass", password);
  await p.fill("#again", password);
  await auth("signup");
  await p.fill("#otp", "000000");
  await auth("verify");
  await waitText("#authMsg", "vencido");
  await auth("resend");
  await waitText("#authMsg", "outro e-mail");
  await p.fill("#otp", "123456");
  await auth("verify");
  await waitText("#permissionTitle", "visualizar");
  await blocked();
  await p.click("#permission summary");
  assert.equal(await p.textContent("#uid"), user.id);
  await checkWidth();
  await shot("access");
  await p.click("#copyUid");
  await p.waitForFunction(
    () => !!document.querySelector("#copied").textContent,
  );
  assert.ok(
    !(await p.evaluate(() => JSON.stringify(localStorage))).includes(user.id),
  );
  console.log(
    "Cadastro, validação, confirmação, orientação e restrição editorial OK",
  );
  offline = true;
  await p.click("#recheck");
  await waitText("#permissionHint", "conexão");
  await blocked();
  offline = false;
  allowed = true;
  await p.click("#recheck");
  await waitText("#permissionTitle", "autorizada");
  await p.click("#load");
  await waitText("#result", "consultado");
  await p.selectOption("#edition", "110");
  await p.click("#review");
  await waitText("#check", "conferida");
  await blocked(); // No changes to publish
  await p.fill("#name", "Estação");
  await p.click("#load");
  await waitText("#result", "consultado");
  assert.equal(await p.inputValue("#name"), "Estação");
  await p.click("#review");
  await p.click("#publish");
  await waitText(".editionSummary", "Marés");
  assert.equal(await p.locator(".editionSummary dt").count(), 1);
  await checkWidth();
  await shot("summary");
  allowed = false; // Role revoked while the confirmation was open
  await yes();
  await waitText("#result", "não foi enviada");
  await blocked();
  assert.equal(writes.length, 0);
  allowed = true;
  await p.click("#recheck");
  await waitText("#permissionTitle", "autorizada");
  await blocked();
  await p.click("#review");
  await p.click("#publish");
  await yes();
  await waitText("#result", "sem confirmação");
  await blocked();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].p_previous, 1);
  rows.push({ ...model, name: "Folhas", version: 2, edition: 2 });
  await p.click("#load");
  await waitText("dialog", "mais recente");
  await cancel();
  await waitText("#result", "mantidos");
  assert.equal(await p.inputValue("#name"), "Estação");
  await p.click("#save");
  await p.click("#load");
  await yes();
  await waitText("#result", "consultado");
  assert.equal(await p.inputValue("#name"), "Folhas");
  p.once("dialog", (d) => d.accept());
  await p.click("#restore");
  await waitText("#result", "aberto");
  assert.equal(await p.inputValue("#edition"), "");
  assert.equal(await p.inputValue("#name"), "Estação");
  await blocked();
  console.log(
    "Mudanças, permissão revogada, conflito e recuperação de rascunho OK",
  );
  await p.click("#account");
  await p.waitForSelector("#permission", { state: "hidden" });
  assert.equal(await p.textContent("#uid"), "");
  assert.equal(await p.textContent("#permissionAccount"), "");
  await blocked();
  for (const width of [320, 360, 390, 768, 820, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    await p.fill("#name", "A".repeat(48));
    await waitText("#caption", "A".repeat(48));
    await checkWidth();
    await p.click("#account");
    await checkWidth();
    await p.click("#cancelLogin");
    await p.waitForSelector("dialog", { state: "detached" });
  }
  await p.fill("#name", "Horizonte");
  await waitText("#check", "ao vivo");
  await p.evaluate(() => scrollTo(0, 0));
  await shot("wide");
  assert.deepEqual(errors, []);
  console.log("Saída, privacidade e larguras de 320 a 1280 px OK");
} finally {
  await browser.close();
}
