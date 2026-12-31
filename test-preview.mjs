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
      json: {
        rows: [
          {
            id: "jobs",
            url: "https://www.joonow.com/pt-br/vaga/atendente-abc1234567",
            title: "Atendente CLT",
            company: "Loja Modelo",
            date: new Date(Date.now() - 30000).toISOString(),
            location: "Pindaré-Mirim · MA",
            description: "Atendimento ao cliente, Excel e inglês. CLT",
            mode: "onsite",
          },
        ],
        status: { jobs: { ok: 1, failed: 0 } },
      },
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
  await set("city", "Santa Inês - MA");
  await hit("social");
  await hit("models");
  await p.waitForSelector('#preview[aria-busy="false"]', { timeout: 19000 });
  await hit("export");
  await job("use");
  await p.locator("#findAdvanced").check();
  await job("role-0");
  await job("filters");
  async function shot(name) {
    for (const width of [320, 390]) {
      await p.setViewportSize({ width, height: 820 });
      assert(
        await p
          .locator(".findWork")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        name,
      );
    }
    await p.locator(".findWork").evaluate((el) => (el.scrollTop = 0));
    if (process.env.SHOTS)
      await p.screenshot({ path: "/tmp/" + name + ".png" });
  }
  await job("suggestCity");
  await shot("city136");
  await job("expand");
  await job("another");
  await p.fill("#findGeoSearch", "Pindare");
  await job("area-0");
  assert.match(await p.innerText(".findWork"), /Pindaré/);
  await job("radius-25");
  await shot("area136");
  await job("reach-br");
  await job("location");
  await job("period");
  await job("days-15");
  await p.tap(".moreFilters summary");
  await p.selectOption("[data-refine=contract]", "1");
  await shot("filter136");
  await job("saveSearch");
  await p.waitForFunction(() =>
    document.querySelector("#filterError").textContent.includes("salva"),
  );
  await job("directory");
  await job("review");
  assert.deepEqual(outgoing, []);
  await job("run");
  await p.waitForSelector(".oppResults");
  assert.equal(outgoing.length, 1);
  assert.equal(outgoing[0][0], base + "/api/empregos");
  assert.doesNotMatch(outgoing[0][1], /Lia|example.org|Excel/);
  assert.equal(JSON.parse(outgoing[0][1]).radius, 25);
  assert.equal(JSON.parse(outgoing[0][1]).reach, "br");
  assert.equal(JSON.parse(outgoing[0][1]).days, 15);
  assert(!outgoing[0][1].includes("contract"));
  await shot("results136");
  await p.waitForSelector("[data-find=star-0]");
  await job("star-0");
  await p.waitForSelector('[data-find="star-0"][aria-pressed="true"]');
  await job("hide-0");
  await job("hidefirm-0");
  await p.waitForSelector("article.oppCard", { state: "detached" });
  await p.tap("#jobShelf summary");
  await job("clear");
  await p.waitForSelector("[data-find=star-0]");
  await job("period");
  await job("directory");
  await job("review");
  await job("run");
  await p.waitForSelector(".oppResults");
  await job("period");
  await job("directory");
  await job("review");
  await job("run");
  await p.waitForSelector(".oppResults");
  assert.equal(outgoing.length, 2);
  assert.match(await p.innerText(".oppResults"), /Resultado recente/);
  await job("close");
  await p.reload();
  await hit("home");
  await hit("hub");
  await hit("findWork");
  await job("use");
  await job("restoreSearch");
  await job("filters");
  assert.match(await p.innerText(".findWork"), /25 km/);
  await job("period");
  await job("directory");
  await p.tap("#jobShelf summary");
  await p.waitForSelector("[data-find=saved-0]");
  await job("drop");
  assert.deepEqual(errors, []);
  console.log(
    "OK prévia isolada, limite, currículo, filtros e destino da consulta.",
  );
} finally {
  await browser.close();
}
