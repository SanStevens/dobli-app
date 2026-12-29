import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { host } from "./publication/preview-build.mjs";
import worker from "./build/preview/editor.mjs";
assert(host);
const base = "https://" + host;
const html = readFileSync("build/preview/index.html");
const assets = new Map();
let offset = 0;
for (const [path, { size }] of Object.entries(
  JSON.parse(readFileSync("build/preview/manifest.json")),
)) {
  assets.set(path, html.subarray(offset, offset + size));
  offset += size;
}
const env = {
  ASSETS: { fetch: (r) => new Response(assets.get(new URL(r.url).pathname)) },
};
const page = await worker.fetch(new Request(base), env);
assert.equal(page.status, 200);
assert.match(
  page.headers.get("Content-Security-Policy"),
  /connect-src 'self' blob: data:;/,
);
assert.deepEqual(Buffer.from(await page.arrayBuffer()), html);
const prod = "https://dobli.kavri.site";
assert.equal((await worker.fetch(new Request(prod), env)).status, 404);
for (const route of ["/api/vaga", "/api/empregos"]) {
  const run = (Origin, e = env) =>
    worker.fetch(
      new Request(base + route, {
        method: "POST",
        headers: { Origin },
        body: "{}",
      }),
      e,
    );
  assert.equal((await run(prod)).status, 403);
  assert.equal((await run(base)).status, 429);
  assert.equal(
    (
      await run(base, {
        PREVIEW_LIMIT: { limit: async () => ({ success: true }) },
      })
    ).status,
    400,
  );
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 820 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(8000);
  const outgoing = [],
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (r) => {
    if (r.request().url() === base + "/")
      return r.fulfill({
        headers: Object.fromEntries(page.headers),
        body: html,
      });
    outgoing.push([r.request().url(), r.request().postData()]);
    return r.fulfill({
      json: { rows: [], status: { jobs: { ok: 1, failed: 0 } } },
    });
  });
  const hit = (a) =>
    p
      .locator('[data-action="' + a + '"]')
      .first()
      .tap();
  const job = (a) =>
    p
      .locator('[data-find="' + a + '"]')
      .first()
      .tap();
  const set = (k, v) => p.fill('[data-field="' + k + '"]', v);
  await p.goto(base);
  await hit("home");
  await hit("hub");
  await hit("findWork");
  await job("create");
  await hit("write");
  await p.fill("#raw", "atendia clientes e organizava produtos");
  await hit("suggest");
  await hit("accept");
  await set("name", "Lia Exemplo");
  await set("role", "Atendente");
  await hit("details");
  await set("email", "lia@example.org");
  await set("skills", "Excel");
  await hit("social");
  await hit("models");
  await p.waitForSelector('#preview[aria-busy="false"]', { timeout: 19000 });
  await hit("export");
  await job("use");
  await job("role-0");
  await job("filters");
  await job("period");
  await job("directory");
  await job("review");
  assert.deepEqual(outgoing, []);
  await job("run");
  await p.waitForSelector(".oppResults");
  assert.equal(outgoing.length, 1);
  assert.equal(outgoing[0][0], base + "/api/empregos");
  assert.doesNotMatch(outgoing[0][1], /Lia|example.org|Excel/);
  assert.deepEqual(errors, []);
  console.log(
    "OK prévia isolada, limite, currículo, filtros e destino da consulta.",
  );
} finally {
  await browser.close();
}
