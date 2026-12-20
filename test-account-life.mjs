import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { removeCurrent } from "./supabase/functions/delete-account/remove.mjs";
const user = {
  email: "teste@example.org",
  id: "local01",
  email_confirmed_at: "2026-12-01",
};
let removed = "",
  now = Math.floor(Date.now() / 1000);
const mock = {
  getUser: async () => ({ data: { user } }),
  getClaims: async () => ({
    data: {
      claims: {
        session_id: "example",
        role: "authenticated",
        sub: user.id,
        amr: [{ method: "password", timestamp: now }],
      },
    },
  }),
  admin: {
    deleteUser: async (id) => {
      removed = id;
      return {};
    },
  },
};
const request = (confirm) =>
  removeCurrent(
    new Request("https://test.invalid/", {
      method: "POST",
      headers: { Authorization: "Bearer fictitious" },
      body: JSON.stringify({ id: "other", confirm }),
    }),
    mock,
  );
assert.equal((await request("")).status, 400);
now -= 400;
assert.equal((await request("EXCLUIR")).status, 403);
assert.equal(removed, "");
now += 400;
assert.equal((await request("EXCLUIR")).status, 200);
assert.equal(removed, user.id);
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
p.setDefaultTimeout(8000);
const hit = (a) => p.click('[data-action="' + a + '"]'),
  yes = () => p.click("dialog .primary");
let backup,
  renewal = 0,
  requests = 0;
const failures = [];
p.on("pageerror", (err) => failures.push(err.message));
await p.route(/^https?:/, async (r) => {
  const q = r.request(),
    url = new URL(q.url()),
    path = url.pathname.split("/").pop();
  const send = (json) => r.fulfill({ json });
  if (path === "settings" || path === "logout") return send({});
  if (path === "token") {
    if (url.searchParams.get("grant_type") === "refresh_token") renewal++;
    return send({
      access_token: "mock",
      refresh_token: "testing-token-" + renewal,
      expires_in: 3600,
      token_type: "bearer",
      user,
    });
  }
  if (path === "dobli_backups") {
    if (q.method() === "POST") {
      backup = q.postDataJSON();
      return send({});
    }
    if (url.searchParams.get("select") === "payload")
      return send({ payload: backup.payload });
    return send(
      backup
        ? [
            {
              id: "ex",
              title: backup.title,
              created_at: new Date().toISOString(),
            },
          ]
        : [],
    );
  }
  if (path === "delete-account") {
    requests++;
    return send({ code: "removed" });
  }
  failures.push(path);
  return r.abort();
});
try {
  await p.goto(pathToFileURL("build/index.html").href);
  await hit("home");
  await hit("hub");
  await hit("cloud");
  await p.fill("#mail", user.email);
  await p.fill("#pass", "fake");
  await hit("auth:login");
  await hit("rememberLogin");
  await yes();
  await p.waitForFunction(() =>
    document.body.innerText.includes("Pedir login ao reabrir"),
  );
  await hit("back");
  await hit("personal");
  await p.fill("[data-person=name]", "Nome para backup");
  await hit("saveProfile");
  await yes();
  await hit("cloud");
  await hit("profileBackup");
  await yes();
  await p.waitForSelector("[data-action='recover:ex']");
  assert.equal(backup.payload.fields.name, "Nome para backup");
  assert.equal(backup.payload.kind, "profile");
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("hub");
  assert.equal(renewal, 1);
  await hit("personal");
  await p.fill("[data-person=name]", "Outro perfil");
  await hit("saveProfile");
  await yes();
  await hit("cloud");
  await hit("recover:ex");
  assert.equal(await p.inputValue("[data-person=name]"), "Nome para backup");
  await hit("back");
  await hit("back");
  await hit("personal");
  assert.equal(await p.inputValue("[data-person=name]"), "Outro perfil");
  await hit("back");
  await hit("cloud");
  await hit("removeAccount");
  await yes();
  await p.fill("[name=confirm]", "NO");
  await yes();
  await p.waitForSelector("dialog", { state: "detached" });
  assert.equal(requests, 0);
  await hit("removeAccount");
  await yes();
  await p.fill("[name=confirm]", "EXCLUIR");
  await yes();
  await p.waitForSelector("#mail");
  assert.equal(requests, 1);
  await p.reload();
  await hit("home");
  assert.equal(renewal, 1);
  assert.deepEqual(failures, []);
  console.log(
    "OK sessão opcional, restauração sob revisão e exclusão simulada com login recente",
  );
} catch (e) {
  console.error(
    e.message.slice(0, 300),
    e.stack.split("\n").at(-1),
    failures,
    (await p.innerText("body")).slice(0, 450),
  );
  process.exitCode = 1;
} finally {
  await b.close();
}
