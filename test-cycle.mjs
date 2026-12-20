import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const user = {
  id: "mock01",
  email: "demo@example.org",
  email_confirmed_at: "2026-12-01",
};
let revision = 0,
  conflicts = 0,
  sent = [],
  rows = [],
  admin = false,
  published = [],
  errors = [],
  writes = 0;
const store = new Map();
const create = async (file = "index", width = 390) => {
  const p = await browser.newPage({
    viewport: { width, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ localService: true, lang: "pt-BR" }],
        speak(msg) {
          window.spoken = msg.text;
        },
        cancel() {
          window.spoken = null;
        },
      },
    });
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  });
  await p.route(/^https?:/, async (r) => {
    const req = r.request(),
      url = new URL(req.url()),
      path = url.pathname.split("/").pop(),
      method = req.method(),
      send = (json, status = 200) => r.fulfill({ json, status });
    if (url.host.endsWith("sentry.io")) {
      sent.push(req.postData());
      return send({});
    }
    if (path === "settings" || path === "logout") return send({});
    if (path === "token")
      return send({
        access_token: "fake",
        refresh_token: "mock",
        expires_in: 3600,
        token_type: "bearer",
        user,
      });
    if (path === "dobli_backups") return send([]);
    if (path === "dobli_catalog")
      return send(
        rows.filter(
          (x) => x.edition > Number(url.searchParams.get("edition").slice(3)),
        ),
      );
    if (path === "dobli_can_publish") return send(admin);
    if (path === "dobli_publish_model") {
      published.push(req.postDataJSON());
      return send({});
    }
    if (path === "dobli_sync") {
      const id = url.searchParams.get("item_key")?.slice(3),
        old = store.get(id);
      if (!id && method === "GET")
        return send([...store.values()].map(({ payload, ...m }) => m));
      if (id && url.searchParams.get("revision") !== "eq." + old?.revision) {
        conflicts++;
        return send({ code: "PGRST116" }, 406);
      }
      if (method === "DELETE") {
        store.delete(id);
        return send({ item_key: id });
      }
      if (method === "GET") return send(old);
      const value = req.postDataJSON(),
        key = id || value.item_key;
      if (method === "POST" && store.has(key))
        return send({ code: "23505" }, 409);
      const up = {
        ...old,
        ...value,
        revision: "r" + ++revision,
        updated_at: new Date().toISOString(),
      };
      writes++;
      store.set(key, up);
      return send(up);
    }
    errors.push(path);
    return r.abort();
  });
  await p.goto(pathToFileURL("build/" + file + ".html").href);
  const hit = (a) => p.click('[data-action="' + a + '"]'),
    yes = () => p.click("dialog .primary"),
    op = (a) => p.click('[data-op="' + a + '"]');
  const login = async () => {
    await hit("home");
    await hit("hub");
    await hit("cloud");
    await p.fill("#mail", user.email);
    await p.fill("#pass", "fake");
    await hit("auth:login");
    await p.waitForSelector("[data-action=sync]");
  };
  const profile = async (name) => {
    await hit("back");
    await hit("personal");
    await p.fill("[data-person=name]", name);
    await hit("saveProfile");
    await yes();
    await hit("cloud");
  };
  const sync = async (action, compare = false) => {
    await hit("sync");
    await op(action);
    if (action !== "pause") await yes();
    if (compare) await yes();
    await op("close");
  };
  return { p, hit, yes, op, login, profile, sync };
};
try {
  const a = await create(),
    b = await create();
  await a.login();
  await a.profile("Exemplo inicial");
  assert.equal(writes, 0);
  await a.sync("send");
  assert.equal(store.get("profile").payload.fields.name, "Exemplo inicial");
  await b.login();
  await b.sync("receive");
  await b.sync("send");
  await b.profile("Dispositivo B");
  await b.p.waitForTimeout(2200);
  await a.profile("Dispositivo A");
  await a.p.waitForTimeout(2600);
  assert.ok(conflicts >= 1);
  assert.equal(store.get("profile").payload.fields.name, "Dispositivo B");
  await b.sync("pause");
  const prior = writes;
  await b.profile("Privado");
  await b.p.waitForTimeout(2200);
  assert.equal(writes, prior);
  await a.sync("receive", true);
  await a.sync("delete");
  assert.equal(store.size, 0);
  console.log("Dois aparelhos simulados, conflito, pausa e exclusão OK");
  const { p, hit, yes } = a;
  await hit("back");
  await hit("back");
  await hit("cv");
  await hit("new");
  await hit("write");
  await p.fill("#raw", "Um documento fictício");
  await p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
  await hit("desk");
  await hit("cloud");
  await hit("sync");
  await p.click(".sync section:not([data-id=profile]) [data-op=send]");
  await yes();
  await a.op("close");
  const first = [...store.values()][0];
  assert.equal(first.payload.raw, "Um documento fictício");
  assert.equal(first.payload.proposal, undefined);
  await b.sync("receive");
  await b.hit("back");
  await b.hit("back");
  await b.hit("cv");
  await b.p.locator('[data-action^="open:"]').first().click();
  assert.equal(await b.p.inputValue("#raw"), "Um documento fictício");
  console.log("Documento transferido e aberto em outro navegador OK");
  const beforeTrash = writes;
  await hit("back");
  await hit("library");
  await p.click('[data-action^="forget:"]');
  await yes();
  await hit("cloud");
  await hit("sync");
  await p.waitForSelector(
    ".sync section:not([data-id=profile]) [data-op=copy]",
  );
  assert.equal(await p.locator(".sync [data-op=receive]").count(), 0);
  await a.op("close");
  await hit("back");
  await hit("trash");
  await p.click('[data-action^="reinstate:"]');
  await yes();
  await p.click('[data-action^="open:"]');
  await p.fill("#raw", "Rascunho restaurado apenas aqui");
  await p.waitForTimeout(2250);
  assert.equal(writes, beforeTrash);
  assert.equal(store.get(first.item_key).payload.raw, "Um documento fictício");
  console.log("Restauração preserva a nuvem e mantém o envio desligado");
  await hit("desk");
  await hit("back");
  await hit("hub");
  await hit("privacy");
  await p.evaluate(() => dispatchEvent(new Event("error")));
  assert.equal(sent.length, 0);
  await hit("speak");
  await hit("listen");
  assert.match(await p.evaluate(() => window.spoken), /contraste/);
  await hit("listen");
  await hit("contrast");
  await hit("large");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await hit("diagnostics");
  await yes();
  await hit("testError");
  await yes();
  await p.waitForFunction(() =>
    document.querySelector("#toast")?.textContent.includes("recebido"),
  );
  assert.equal(sent.length, 1);
  assert.doesNotMatch(
    sent[0],
    /example.org|Dispositivo|request|stacktrace|breadcrumb|file:\/\//,
  );
  await hit("diagnostics");
  await p.evaluate(() => dispatchEvent(new Event("error")));
  assert.equal(sent.length, 1);
  console.log("Leitura, contraste e diagnóstico optativo OK");
  // CATALOG_TEST
  const row = {
    edition: 1,
    kind: "cv",
    slot: 110,
    version: 1,
    base_id: 0,
    name: "Novo estilo",
    font: "lora",
    color: "green",
    density: "normal",
    motion: false,
  };
  rows = [
    row,
    { ...row, edition: 2, kind: "site", slot: 26, name: "Ilha", motion: true },
  ];
  await hit("catalogUpdate");
  await p.click("dialog button:last-child");
  assert.equal(
    await p.evaluate(() => localStorage.getItem("dobli.catalog.v1")),
    null,
  );
  await hit("catalogUpdate");
  await yes();
  await p.waitForFunction(() => localStorage.getItem("dobli.catalog.v1"));
  rows.push({ ...row, edition: 3, version: 2, name: "<b>erro</b>" });
  await hit("catalogUpdate");
  await p.waitForFunction(() =>
    document
      .querySelector("#toast")
      .innerText.includes("Não consegui atualizar"),
  );
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("dobli.catalog.v1")).length,
    ),
    2,
  );
  rows.pop();
  await p.reload();
  await hit("home");
  await hit("cv");
  await hit("write");
  await p.fill("#raw", "Atendimento");
  await hit("suggest");
  await hit("accept");
  await p.fill("[data-field=name]", "Teste");
  await hit("role:Atendente de loja");
  await hit("details");
  await hit("social");
  await hit("models");
  await p.selectOption("#filter", "");
  await p.selectOption("#cvName", "110");
  await p.waitForFunction(() =>
    document
      .querySelector("#cvName")
      ?.selectedOptions[0].textContent.includes("Novo estilo"),
  );
  await p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("hub");
  await hit("privacy");
  rows.push({
    ...row,
    edition: 3,
    version: 2,
    name: "Nova revisão",
    font: "inter",
  });
  await hit("catalogUpdate");
  await yes();
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem("dobli.catalog.v1")).length === 3,
  );
  await hit("back");
  await hit("back");
  await hit("cv");
  await p.locator('[data-action^="open:"]').first().click();
  await p.waitForFunction(() =>
    document
      .querySelector("#cvName")
      ?.selectedOptions[0].textContent.includes("Novo estilo · v1"),
  );
  rows.pop();
  console.log(
    "Distribuição, cancelamento, integridade, cache e preservação da versão OK",
  );
  const panel = await create("admin", 1260),
    c = panel.p;
  await c.waitForSelector("#stage canvas");
  await c.screenshot({ path: "/tmp/admin-wide.png" });
  await c.click("#load");
  await c.waitForFunction(() =>
    document.querySelector("#result").textContent.includes("consultado"),
  );
  await c.selectOption("#edition", "110");
  assert.equal(await c.inputValue("#name"), "Novo estilo");
  await c.fill("#name", "Novo desenho");
  await c.click("#save");
  await c.fill("#name", "Outro");
  await c.click("#restore");
  assert.equal(await c.inputValue("#name"), "Novo desenho");
  await c.click("#review");
  await c.waitForFunction(() =>
    document.querySelector("#check").textContent.includes("conferida"),
  );
  assert.ok(await c.isDisabled("#publish"));
  await c.click("#site");
  await c.waitForSelector("#stage iframe");
  await c.setViewportSize({ width: 360, height: 800 });
  await c.screenshot({ path: "/tmp/admin-small.png", fullPage: true });
  assert.ok(
    await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  const enter = async () => {
    await c.click("#account");
    await c.fill("dialog input[type=email]", user.email);
    await c.fill("dialog input[type=password]", "fake");
    await c.click("dialog .primary");
    await c.waitForSelector("dialog", { state: "detached" });
  };
  await enter();
  await c.click("#review");
  await c.waitForFunction(() =>
    document.querySelector("#check").textContent.includes("conferida"),
  );
  assert.ok(await c.isDisabled("#publish"));
  await c.click("#account");
  admin = true;
  await enter();
  await c.fill("#name", "Teste privado");
  assert.ok(await c.isDisabled("#publish"));
  await c.click("#review");
  await c.waitForSelector("#steps li:nth-child(2).done");
  assert.ok(await c.isDisabled("#publish"));
  await c.click("#mode");
  await c.waitForSelector("#stage canvas");
  await c.click("#mobileReview");
  await c.waitForSelector("#steps li:nth-child(3).done");
  await c.click("#mobileReview");
  await c.click("#publish");
  await c.click("dialog button:last-child");
  assert.equal(published.length, 0);
  await c.click("#publish");
  await panel.yes();
  await c.waitForFunction(() =>
    document.querySelector("#result").textContent.includes("publicada"),
  );
  assert.equal(published.length, 1);
  assert.equal(published[0].p_name, "Teste privado");
  console.log("Painel, rascunho, prévia, permissões e publicação simulada OK");
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
}
