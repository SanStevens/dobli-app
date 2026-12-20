import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const user = {
  id: "demo",
  email: "ana@example.org",
  email_confirmed_at: "2026-12-19",
};
const session = {
  user,
  access_token: "demo",
  refresh_token: "demo",
  expires_in: 3600,
  token_type: "bearer",
};
const network = [],
  errors = [],
  checks = [];
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  locale: "pt-BR",
  reducedMotion: "reduce",
});
p.setDefaultTimeout(8000);
p.on("pageerror", (e) => errors.push(e.message));
await p.route(/^https?:/, (r) => {
  const req = r.request(),
    path = new URL(req.url()).pathname.split("/").pop(),
    send = (json, status = 200) => r.fulfill({ json, status });
  network.push(path);
  if (path === "verify") {
    const data = req.postDataJSON();
    checks.push([data.email, data.type, data.token]);
    if (data.token === "101010") return send({ message: "wait" }, 429);
    if (data.token === "111111") return send({ message: "temporary" }, 500);
    if (data.token === "000000")
      return send({ code: "otp_expired", message: "invalid" }, 400);
    return send(session);
  }
  if (path === "settings")
    return send({ mailer_autoconfirm: false, external: {} });
  if (path === "resend" || path === "logout") return send({});
  if (path === "dobli_can_publish") return send(false);
  if (path === "dobli_backups") return send([]);
  errors.push(path);
  return r.abort();
});
const local = (path) => p.goto(pathToFileURL("build/" + path + ".html").href);
const auth = (a) => p.click('[data-action="auth:' + a + '"]');
const msg = (t) =>
  p.waitForFunction(
    (t) => document.querySelector("#authMsg")?.innerText.includes(t),
    t,
  );
const width = (w) => p.setViewportSize({ width: w, height: 844 });
const fit = async () =>
  assert(
    await p.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll("dialog")].every(
        (el) => el.scrollWidth <= el.clientWidth + 1,
      ),
    ),
  );
const shot = (k) =>
  p.screenshot({ path: "/tmp/dobli-" + k + ".png", fullPage: true });
try {
  await local("mail/preview");
  for (const k of ["confirmation", "recovery"]) {
    const original = fs.readFileSync("build/mail/" + k + ".html", "utf8");
    assert.equal(original.match(/{{ .Token }}/g)?.length, 1);
    assert(
      !/localhost|href=|<img|<script|ConfirmationURL|TokenHash|482916/.test(
        original,
      ),
    );
    await p.click("#" + k);
    const frame = p.frameLocator("iframe");
    await frame.getByText("482916").waitFor();
    assert.equal(await p.inputValue("#html"), original);
    for (const w of [320, 390, 1150]) {
      await width(w);
      await fit();
      await p.waitForFunction(() => {
        const f = document.querySelector("iframe");
        const body = f.contentDocument?.documentElement;
        return (
          body &&
          body.scrollHeight <= f.clientHeight + 1 &&
          body.scrollWidth <= f.clientWidth + 1
        );
      });
      if (w === 390 || w === 1150) await shot(k + w);
    }
  }
  assert.deepEqual(network, []);
  console.log("Prévia, dois modelos sem links e layouts de e-mail OK");
  await width(390);
  for (const panel of [true, false]) {
    await local(panel ? "admin" : "index");
    if (panel) await p.click("#account");
    else {
      for (const a of ["home", "cv", "cloud"])
        await p.click('[data-action="' + a + '"]');
    }
    await auth("received");
    await auth(panel ? "resumeConfirm" : "resumeRecover");
    await p.fill("#mail", user.email);
    await p.fill("#otp", "123 456");
    assert.equal(await p.inputValue("#otp"), "123456");
    await p.fill("#mail", "bia@example.org");
    assert.equal(await p.inputValue("#otp"), "");
    await p.fill("#mail", user.email);
    await p.fill("#otp", "0-123 45");
    assert.equal(await p.inputValue("#otp"), "012345");
    for (const w of [320, 390, 768]) {
      await width(w);
      await fit();
      if (w === 390)
        await p.screenshot({ path: "/tmp/dobli-otp-" + panel + ".png" });
    }
    await width(390);
    assert(!network.some((a) => ["resend", "recover", "signup"].includes(a)));
    const start = checks.length;
    await p.fill("#otp", "12345678900");
    await auth("verify");
    await msg("números");
    assert.equal(checks.length, start);
    await p.fill("#otp", "101010");
    await auth("verify");
    await msg("Aguarde");
    await p.fill("#otp", "111111");
    await auth("verify");
    await msg("conexão");
    await p.fill("#otp", "000000");
    await auth("verify");
    await msg("vencido");
    await p.fill("#otp", "0-123 45");
    await auth("verify");
    if (panel) await p.waitForSelector("#permission:not([hidden])");
    else await p.waitForSelector("#again");
    assert.deepEqual(checks.at(-1), [
      user.email,
      panel ? "email" : "recovery",
      "012345",
    ]);
    assert(
      !(
        await p.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
      ).includes("012345"),
    );
    console.log(
      (panel ? "Painel" : "Editor") +
        " · retomada, colagem, erro de rede, limite, expiração e confirmação OK",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
