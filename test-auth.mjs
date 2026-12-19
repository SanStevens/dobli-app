import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const html = fs.readFileSync("build/index.html", "utf8");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const p = await ctx.newPage();
p.setDefaultTimeout(15000);
const events = [],
  errors = [];
p.on("pageerror", (err) => errors.push(err.message));
let enabled = true,
  confirmed = true,
  cancel = false;
const user = {
  id: "test",
  email: "ana@example.com",
  email_confirmed_at: "2026-01-01",
};
const session = {
  access_token: "test",
  refresh_token: "test",
  expires_in: 3600,
  token_type: "bearer",
  user,
};
const local = "https://dobli.test/";
const redirect = (r, canceled) =>
  r.fulfill({
    contentType: "text/html",
    body:
      '<script>location.replace("' +
      local +
      (canceled
        ? "?error=access_denied"
        : "?code=sample" + events.length + "") +
      '")</script>',
  });
await ctx.route("**/*", async (r) => {
  const url = new URL(r.request().url()),
    path = url.pathname.split("/").pop();
  const json = (data) => r.fulfill({ json: data });
  if (url.origin === "https://dobli.test")
    return r.fulfill({ body: html, contentType: "text/html" });
  events.push(path);
  if (path === "settings")
    return json({
      mailer_autoconfirm: false,
      external: { google: enabled, linkedin_oidc: enabled },
    });
  if (path === "signup") return json({ ...user, email_confirmed_at: null });
  if (path === "authorize" || path === "link") {
    assert.equal(url.searchParams.get("redirect_to"), local);
    if (url.pathname.includes("identities"))
      return json({ url: "https://www.linkedin.com/login" });
    assert.equal(url.searchParams.get("code_challenge_method"), "s256");
    return redirect(r, cancel);
  }
  if (path === "login" && url.host === "www.linkedin.com")
    return redirect(r, false);
  if (path === "verify" && r.request().postDataJSON().token === "000000")
    return r.fulfill({
      status: 400,
      json: { code: "otp_expired", message: "invalid" },
    });
  if (path === "token" || path === "verify")
    return json(
      confirmed
        ? session
        : { ...session, user: { ...user, email_confirmed_at: null } },
    );
  if (path === "user") return json(user);
  if (path === "dobli_backups") return json([]);
  if (["resend", "recover", "logout"].includes(path)) return json({});
  errors.push(path);
  return r.abort();
});
const hit = (a) => p.click('[data-action="' + a + '"]');
const auth = (a) => hit("auth:" + a);
const msg = async (s) =>
  p.waitForFunction(
    (s) => document.querySelector("#authMsg")?.textContent.includes(s),
    s,
  );
const secret = "ventania bosque raios cortina";
const start = async () => {
  await p.goto(local);
  await hit("home");
  await hit("cv");
  await hit("cloud");
};
const logout = async () => {
  await p.waitForSelector("[data-action=logout]");
  await hit("logout");
  await p.waitForSelector("#mail");
};
try {
  await start();
  await p.waitForSelector('[data-action="auth:google"]');
  await auth("register");
  await p.screenshot({ path: "docs/cadastro.png", fullPage: true });
  await p.fill("#mail", "ana@dominio");
  await auth("signup");
  await msg("endereço");
  await p.fill("#mail", user.email);
  await p.fill("#pass", "12345678901234567890");
  await auth("signup");
  await msg("previsível");
  await p.fill("#pass", secret);
  await p.fill("#again", "outra senha");
  await auth("signup");
  await msg("iguais");
  assert(!events.includes("signup"));
  await p.fill("#again", secret);
  await p.waitForSelector("#strength.valid");
  for (const width of [320, 390, 768]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await auth("signup");
  await p.fill("#otp", "000000");
  await auth("verify");
  await msg("incorreto");
  assert(!events.includes("dobli_backups"));
  await auth("resend");
  await msg("válida");
  await p.fill("#otp", "123456");
  await auth("verify");
  await logout();
  await p.fill("#mail", user.email);
  await auth("forgot");
  await auth("send");
  await p.fill("#otp", "234567");
  await auth("verify");
  await p.fill("#pass", secret);
  await p.fill("#again", secret);
  await auth("save");
  await msg("atualizada");
  assert(events.includes("user"));
  confirmed = false;
  await p.fill("#pass", "antiga");
  await auth("login");
  await p.waitForSelector("#otp");
  assert.equal(events.filter((x) => x === "dobli_backups").length, 1);
  await auth("return");
  confirmed = true;
  cancel = true;
  await auth("google");
  await msg("Google");
  cancel = false;
  await auth("google");
  await p.waitForSelector("[data-action=logout]");
  await auth("linkedin_oidc");
  await p.click("dialog button.primary");
  await p.waitForFunction(() => !document.querySelector("dialog"));
  await p.waitForFunction(
    () => !document.querySelector("#authMsg")?.textContent,
  );
  await p.waitForFunction(() => document.querySelector("[data-action=logout]"));
  for (
    let n = 0;
    n < 150 && events.filter((x) => x === "dobli_backups").length < 3;
    n++
  )
    await p.waitForTimeout(100);
  assert.equal(events.filter((x) => x === "dobli_backups").length, 3);
  await logout();
  assert.equal(
    await p.evaluate(() =>
      JSON.stringify(localStorage).includes("access_token"),
    ),
    false,
  );
  assert.deepEqual(errors, []);
  console.log(
    "OK cadastro, senha, OTP, recuperação, recusa sem confirmação, OAuth PKCE, cancelamento e vínculo simulados",
  );
} catch (e) {
  console.error(
    e.message.slice(0, 260),
    errors,
    events,
    await p
      .locator("body")
      .innerText()
      .then((x) => x.slice(0, 400)),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
