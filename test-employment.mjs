import { strict as assert } from "node:assert";
import { chromium } from "playwright-core";

import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { jobProfile, ready, orderResults } from "./src/employment/profile.mjs";
import { linkedInPosts, moreSearches } from "./src/employment/search-links.mjs";
import { inArea, validArea } from "./src/employment/geography.mjs";
import { choicesFor, filterChoices } from "./src/employment/locations.mjs";
import {
  criteria,
  trusted,
  recent,
  windows,
  stamp,
} from "./src/employment/policy.mjs";
import { publicJob } from "./publication/job-source.mjs";
import { searchPublic } from "./publication/job-search.mjs";
import editor from "./publication/editor.mjs";

const now = Date.now(),
  iso = (ms) => new Date(ms).toISOString();
const data = {
  name: "Lia Exemplo",
  role: "Atendente",
  skills: "Excel\nInglês",
  experience: "atendia clientes",
  contact: "11911116666",
  email: "privado@exemplo.com",
  imported: "Manicure",
  bio: "Não tenho experiência em programação",
  photo: "SEGREDO",
  city: "Cidade privada",
};
const profile = jobProfile(data);
const filters = { roles: ["Atendente"], place: "", mode: "all", days: 7 };
assert(
  !jobProfile({ ...data, role: "Atendente Lía Exemplo" }).options.some((x) =>
    x.value.includes("Exemplo"),
  ),
);
assert(!trusted("https://linkedin.com/posts/../in/perfil"));
assert(!trusted("https://www.linkedin.com/posts/%2e%2e/in/perfil"));
assert(Number.isNaN(stamp("2026-02-30T01:00:00Z")));
assert(ready(data));
assert(!ready({ name: "Lia", imported: "Atendente" }));
assert(!ready({ raw: "vendas" }));
assert(profile.options.some((x) => x.value === "Auxiliar administrativo"));
assert(!JSON.stringify(profile.options).includes("Manicure"));
assert.deepEqual(criteria({ ...filters, ...data }), filters);
for (const bad of [
  { roles: [] },
  { roles: Array(6).fill("Analista") },
  { roles: ["Ana@exemplo.com"] },
  { place: "11911116666" },
  { days: 16 },
  { mode: "empresa" },
])
  assert.throws(() => criteria({ ...filters, ...bad }));
for (const days of windows) {
  const from = now - days * 86400000;
  assert(recent(iso(from), days, now));
  assert(!recent(iso(from - 1), days, now));
  assert(!recent(iso(now + 1), days, now));
  assert(!recent(undefined, days, now));
  assert(!recent("2026-02-30", days, now));
}
assert(trusted(linkedInPosts(filters, "Atendente"), true));
assert(moreSearches(filters, "Atendente").every((x) => trusted(x.url, true)));
assert(!trusted("https://linkedin.com.evil.example/posts/abc", true));
assert(!trusted("javascript:alert(1)", true));
const allCountries = choicesFor("country", {});
assert.equal(allCountries.length, 249);
for (const { id: country } of allCountries) {
  const f = { ...filters, country, region: "" };
  for (const link of moreSearches(f, "Atendente")) {
    assert(trusted(link.url, true));
    assert.doesNotMatch(
      decodeURIComponent(link.url),
      /queridodiario|site:in\.gov\.br|site:boe\.es|gazettes/i,
    );
  }
}
const states = choicesFor("region", { country: "BR" });
assert.equal(states.length, 27);
let totalCities = 0;
for (const { id: region } of states) {
  const list = choicesFor("place", { country: "BR", region });
  totalCities += list.length;
  for (const { id: place } of list)
    assert(validArea("BR", region, place), place);
}
assert.equal(totalCities, 5571);
assert.equal(
  filterChoices(
    choicesFor("place", { country: "BR", region: "MA" }),
    "santa ines",
  )[0].id,
  "Santa Inês",
);
assert(!validArea("BR", "CA", ""));
assert(!validArea("BR", "", "Recife"));
const maranhao = { ...filters, country: "BR", region: "MA", place: "" };
assert(inArea("Imperatriz - MA", maranhao));
assert(inArea("Santa Inês · Maranhão", maranhao));
assert(!inArea("Santa Inês · PB", maranhao));
assert(!inArea("Dourados · Mato Grosso do Sul", { ...maranhao, region: "MT" }));
assert(!inArea("Santa Inês · MA", { ...maranhao, place: "São Luís" }));
assert(inArea("Sao Luis, MA", { ...maranhao, place: "São Luís" }));
assert(
  !inArea("São Luís Gonzaga do Maranhão · MA", {
    ...maranhao,
    place: "São Luís",
  }),
);
assert(
  !inArea("São Paulo, Brasil", {
    ...maranhao,
    region: "SP",
    place: "São Paulo",
  }),
);
assert.throws(() => criteria({ ...maranhao, sources: ["remote"] }));
assert.throws(() =>
  criteria({ ...filters, country: "PT", region: "11", sources: ["jobs"] }),
);
const us = { ...filters, country: "US", region: "CA", place: "San Diego" };
const abroad = moreSearches(us, "Atendente");
assert.match(
  new URL(abroad[0].url).searchParams.get("q"),
  /San Diego.+California.+United States/,
);
assert(!abroad.some((l) => decodeURIComponent(l.url).includes("Brasil")));
for (const prefix of ["en-us/job", "es-mx/empleo", "pt-br/vaga"]) {
  assert.equal(
    publicJob("https://www.joonow.com/" + prefix + "/designer-abc1234567")
      ?.source,
    "https://www.joonow.com/api/v1/jobs/abc1234567",
  );
}
const recentJob = {
  title: "Atendente",
  company: { name: "Exemplo" },
  url: "https://www.joonow.com/pt-br/vaga/atendente-abc1234567",
  location: { city: "Recife", region: "PE", country: "BR" },
  workModel: "OnSite",
  postedAt: iso(now - 3600000),
};
const apiBody = {
  data: [
    recentJob,
    recentJob,
    { ...recentJob, title: "Não relacionado" },
    { ...recentJob, validThrough: iso(now - 2000) },
    { ...recentJob, postedAt: iso(now - 50 * 86400000) },
    { ...recentJob, postedAt: null },
    { ...recentJob, postedAt: iso(now + 86400000) },
  ],
};
const original = globalThis.fetch,
  requests = [];
const host = "https://dobli.kavri.site";
const request = (payload, origin = host) =>
  new Request(host + "/api/empregos", {
    method: "POST",
    body: JSON.stringify(payload),
    headers: { origin },
  });
const env = {
  DOBLI_JOB_BOARDS: "stone",
  DOBLI_INDEXED_POSTS: "enabled",
  BRAVE_SEARCH_KEY: "server-fixture",
  JOB_SEARCH_LIMIT: { limit: async () => ({ success: true }) },
};
try {
  globalThis.fetch = async (url, options) => {
    requests.push(url);
    assert.equal(options.redirect, "error");
    assert(!options.body);
    if (url.includes("api.search.brave.com")) {
      assert.equal(
        options.headers["X-Subscription-Token"],
        env.BRAVE_SEARCH_KEY,
      );
      return Response.json({
        web: {
          results: [
            {
              title: "Vaga Atendente",
              description: "Estamos contratando",
              url: "https://br.linkedin.com/posts/exemplo-123?ref=query",
            },
            { title: "Vaga Atendente", url: "https://example.com/falso" },
          ],
        },
      });
    }
    if (url.includes("www.joonow.com")) return Response.json(apiBody);
    if (url.includes("greenhouse.io") && url.endsWith("/jobs"))
      return Response.json({
        jobs: [
          {
            id: 1,
            title: "Atendente",
            location: { name: "Recife, Brasil" },
            updated_at: iso(now - 1000),
          },
        ],
      });
    if (url.includes("greenhouse.io"))
      return Response.json({ first_published: iso(now - 45 * 86400000) });
    return new Response("timeout", { status: 429 });
  };
  assert.equal(
    (await editor.fetch(request(filters, "https://outro.com"), env)).status,
    403,
  );
  assert.equal(
    (await editor.fetch(request({ ...filters, days: 31 }), env)).status,
    400,
  );
  assert.equal(requests.length, 0);
  const r = await editor.fetch(
    request({
      ...filters,
      ...data,
      sources: ["jobs", "remote", "boards", "posts"],
    }),
    env,
  );
  assert.equal(r.status, 200);
  const res = await r.json();
  assert.equal(res.posts.items.length, 1);
  assert(!res.posts.items[0].url.includes("ref"));
  assert.equal(res.status.remote.limited, true);
  const ordered = orderResults(res.rows, profile, filters);
  assert.equal(ordered.length, 1);
  assert(
    !requests.some((u) => /queridodiario|gazettes|querido-diario/i.test(u)),
  );
  assert(!ordered.some((r) => r.id === "boards"));
  assert.doesNotMatch(
    JSON.stringify([requests, res]),
    /server-fixture|privado|Lia|SEGREDO|11116666|Cidade privada/,
  );
  const off = await editor.fetch(request(filters), {
    DOBLI_JOB_SOURCES: "jobs",
  });
  const j = await off.json();
  assert.deepEqual(Object.keys(j.status), ["jobs"]);
  assert.equal(j.posts.state, "off");
  requests.length = 0;
  assert.equal(
    (await editor.fetch(request({ ...filters, sources: ["invalida"] }), env))
      .status,
    400,
  );
  const restricted = await editor.fetch(
    request({ ...filters, sources: ["notices"] }),
    env,
  );
  assert.equal(restricted.status, 400);
  assert.equal(requests.length, 0);
  const disabled = await searchPublic(filters, new AbortController().signal, {
    DOBLI_JOB_SOURCES: "notices",
  });
  assert.deepEqual(disabled.status, {});
  assert.equal(requests.length, 0);
  const stateSearch = await searchPublic(
    { ...maranhao, sources: ["jobs"] },
    new AbortController().signal,
  );
  assert.equal(stateSearch.rows.length, 0);
  assert.equal(requests.length, 1);
  assert.equal(new URL(requests[0]).searchParams.get("l"), "MA");
  requests.length = 0;
  const citySearch = await searchPublic(
    { ...maranhao, region: "PE", place: "Recife", sources: ["jobs"] },
    new AbortController().signal,
  );
  assert.equal(citySearch.rows.length, 2);
  assert.equal(new URL(requests[0]).searchParams.get("l"), "Recife, PE");
  requests.length = 0;
  await searchPublic({ ...us }, new AbortController().signal);
  assert.equal(requests.length, 1);
  assert.equal(new URL(requests[0]).searchParams.get("country"), "US");
  globalThis.fetch = async (url) => {
    assert.equal(url, "https://remoteok.com/api");
    return Response.json(
      ["Worldwide", "US Only"].map((location) => ({
        position: "Engineer",
        location,
        date: iso(now - 1000),
        url: "https://remoteOK.com/remote-jobs/example-123",
      })),
    );
  };
  const remote = await searchPublic(
    { ...filters, roles: ["Engineer"], sources: ["remote"] },
    new AbortController().signal,
  );
  assert.deepEqual(
    remote.rows.map((x) => x.location),
    ["Worldwide"],
  );
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(() => searchPublic(filters, ac.signal));
  console.log(
    "OK datas, duplicatas, fonte indisponível, remoção dos diários, posts e proteção dos dados",
  );
} finally {
  globalThis.fetch = original;
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 820 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
    offline: true,
  });
  const p = await context.newPage(),
    err = [],
    outgoing = [];
  p.setDefaultTimeout(7000);
  p.on("pageerror", (e) => {
    err.push(e.message);
    console.log(e.message);
  });
  const hit = (a) =>
    p
      .locator('[data-action="' + a + '"]')
      .first()
      .tap();
  const job = (k) =>
    p
      .locator('[data-find="' + k + '"]')
      .first()
      .tap();
  const set = (name, val) => p.fill('[data-field="' + name + '"]', val);
  const close = () => p.waitForSelector(".findWork", { state: "detached" });
  const shot = async (n) => {
    for (const width of [320, 390, 768]) {
      await p.setViewportSize({ width, height: 820 });
      assert(
        await p
          .locator(".findWork")
          .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        n + width,
      );
    }
    await p.setViewportSize({ width: 390, height: 820 });
    await p.locator(".findWork").evaluate((e) => (e.scrollTop = 0));
    await p.screenshot({ path: "/tmp/find135-" + n + ".png" });
  };
  await p.addInitScript(() => {
    window.open = (url) => {
      window.lastLink = url;
    };
  });
  let slow = false;
  await p.route("**/*", async (r) => {
    const url = r.request().url();
    if (url === host + "/")
      return r.fulfill({
        contentType: "text/html",
        body: readFileSync("build/index.html"),
      });
    outgoing.push({ url, data: r.request().postData() });
    if (url === host + "/api/empregos") {
      if (slow) {
        await new Promise((res) => setTimeout(res, 500));
        return r.abort().catch(() => {});
      }
      const row = {
        id: "jobs",
        title: "Atendente",
        company: "Loja Modelo",
        url: recentJob.url,
        credit: "https://www.joonow.com/pt-br/vagas",
        location: "Recife · PE",
        date: recentJob.postedAt,
        mode: "onsite",
      };
      return r.fulfill({
        json: {
          rows: [row, row, { ...row, date: iso(now - 9000000000) }],
          status: { jobs: { ok: 1, failed: 0 }, boards: { ok: 0, failed: 1 } },
          posts: {
            state: "ok",
            items: [
              {
                title: "Vaga para atendente",
                url: "https://www.linkedin.com/posts/exemplo-123",
                description: "Estamos contratando.",
              },
            ],
          },
        },
      });
    }
    return r.abort();
  });
  await p.goto(host + "/");
  await hit("home");
  assert.equal(await p.locator(".hero").count(), 2);
  await hit("hub");
  await hit("findWork");
  await shot("welcome");
  assert.match(
    await p.innerText(".findWork"),
    /Vamos preparar seu currículo agora mesmo/,
  );
  await job("create");
  await close();
  await p.waitForSelector('[data-screen="choose"]');
  await hit("write");
  await p.fill("#raw", "atendia cliente e organizava produtos");
  await hit("suggest");
  await hit("accept");
  await set("name", data.name);
  await set("role", data.role);
  await hit("details");
  await set("email", data.email);
  await set("city", data.city);
  await set("skills", "Excel");
  await hit("social");
  await hit("models");
  await p.waitForSelector('#preview[aria-busy="false"]', { timeout: 19000 });
  await hit("export");
  await shot("confirm");
  await job("use");
  await shot("roles");
  await p.fill("#manualRole", "Gestor Lia Exemplo");
  await job("add");
  assert(await p.locator("[data-find=filters]").isDisabled());
  await p.fill("#manualRole", "");
  await job("role-0");
  await job("role-1");
  assert.equal(await p.locator(".findRoles [aria-pressed=true]").count(), 1);
  await job("role-1");
  await p.locator("#findAdvanced").check();
  for (let i = 0; i < 5; i++) await job("role-" + i);
  assert.equal(await p.locator(".findRoles [aria-pressed=true]").count(), 5);
  await job("filters");
  const pick = async (type, name) => {
    await job("geo-" + type);
    await p.fill("#findGeoSearch", name);
    await job("area-0");
  };
  await shot("location");
  await pick("region", "maranhao");
  await shot("state");
  await job("period");
  await job("directory");
  await p.waitForSelector("[data-screen=opportunities]");
  assert.equal(await p.locator("dialog[open]").count(), 0);
  assert.equal(await p.locator("main[inert]").count(), 1);
  assert.equal(await p.locator(".oppGroup").count(), 3);
  assert.doesNotMatch(
    await p.innerText(".opportunities"),
    /diário|\bLia\b|privado/i,
  );
  assert.equal(p.url(), host + "/");
  assert.deepEqual(await p.evaluate(() => history.state), {
    dobliPage: "opportunities",
  });
  await shot("directory");
  await p.setViewportSize({ width: 1050, height: 810 });
  await p.screenshot({ path: "/tmp/find135-desktop.png" });
  await p.setViewportSize({ width: 390, height: 820 });
  assert.equal(outgoing.length, 0);
  assert.equal(await p.evaluate(() => window.lastLink), undefined);
  await job("linkedin");
  const stateParams = new URL(await p.evaluate(() => window.lastLink))
    .searchParams;
  assert.match(stateParams.get("keywords"), /Maranhão/);
  assert.doesNotMatch(
    stateParams.get("keywords"),
    /Recife|Lia|privado|Cidade privada/,
  );
  await p.selectOption("#oneRole", "1");
  await job("scope-2");
  assert.equal(
    new URL(await p.evaluate(() => window.lastLink)).searchParams.get(
      "location",
    ),
    "Maranhão, Brasil",
  );
  assert.equal(
    new URL(await p.evaluate(() => window.lastLink)).searchParams.get(
      "keywords",
    ),
    "Auxiliar de atendimento",
  );
  await p.goBack();
  await p.waitForSelector("dialog[open] #findTitle");
  assert.equal(await p.locator("[data-screen=opportunities]").count(), 0);
  assert.equal(await p.locator("main[inert]").count(), 0);
  await job("location");
  await pick("place", "santa ines");
  await shot("city");
  await job("period");
  await job("directory");
  await job("scope-0");
  assert.match(
    new URL(await p.evaluate(() => window.lastLink)).searchParams.get("q"),
    /Santa Inês.+Maranhão.+MA/,
  );
  await job("review");
  await job("direct");
  assert.equal(await p.innerText("#findTitle"), "Oportunidades");
  await p.evaluate(() => window.goBack());
  await job("location");
  await pick("country", "Portugal");
  assert.doesNotMatch(await p.innerText(".findWork"), /Maranhão|Santa Inês/);
  await pick("region", "Lisboa");
  await p.fill("#findPlace", "Lia Exemplo");
  await job("period");
  assert.match(await p.innerText("#placeMessage"), /cidade/);
  await p.fill("#findPlace", "Cascais");
  await job("period");
  await job("directory");
  await job("scope-0");
  const pt = new URL(await p.evaluate(() => window.lastLink)).searchParams;
  assert.equal(pt.get("gl"), "pt");
  assert.match(pt.get("q"), /Cascais.+Lisboa.+Portugal/);
  assert.doesNotMatch(pt.get("q"), /Brasil/);
  await job("back");
  await job("location");
  await pick("country", "Brasil");
  await pick("region", "Pernambuco");
  await pick("place", "Recife");
  await pick("region", "Maranhão");
  assert.doesNotMatch(await p.innerText(".findWork"), /Recife/);
  await pick("region", "Pernambuco");
  await pick("place", "Recife");
  await p.evaluate(() => {
    window.lastLink = undefined;
  });
  await job("period");
  await shot("filters");
  await job("days-3");
  await job("mode-onsite");
  await job("directory");
  await job("period");
  await p.waitForSelector("dialog[open] [data-find=directory]");
  assert.equal(
    await p.getAttribute("[data-find=mode-onsite]", "aria-pressed"),
    "true",
  );
  assert.equal(
    await p.getAttribute("[data-find=days-3]", "aria-pressed"),
    "true",
  );
  assert.match(await p.innerText("[data-find=location]"), /Recife/);
  await job("directory");
  await job("review");
  await p.tap("#findSources summary");
  assert.equal(await p.locator("[name=findSource]:checked").count(), 1);
  await p.locator("input[name=findSource][value=posts]").check();
  await p.tap("#findSources summary");
  await shot("review");
  assert(await p.locator("[data-find=run]").isDisabled());
  assert.deepEqual(outgoing, []);
  await context.setOffline(false);
  await job("run");
  await p.waitForSelector(".findCards article");
  await shot("results");
  assert.match(
    await p.innerText(".findWork"),
    /Sem resposta de Empresas via Greenhouse/,
  );
  assert.equal(await p.locator(".findCards article").count(), 1);
  const sent = JSON.parse(outgoing[0].data);
  assert.equal(sent.roles.length, 5);
  assert.equal(sent.place, "Recife");
  assert.equal(sent.days, 3);
  assert.equal(sent.mode, "onsite");
  assert.equal(sent.country, "BR");
  assert.equal(sent.region, "PE");
  assert.deepEqual(Object.keys(sent).sort(), [
    "country",
    "days",
    "mode",
    "place",
    "region",
    "roles",
    "sources",
  ]);
  assert.deepEqual(sent.sources, ["jobs", "posts"]);
  assert.doesNotMatch(outgoing[0].data, /Lia|privado|Cidade privada|SEGREDO/);
  assert.equal(outgoing.length, 1);
  assert.equal(await p.evaluate(() => window.lastLink), undefined);
  await job("open-0");
  assert.equal(await p.evaluate(() => window.lastLink), recentJob.url);
  await job("direct");
  await shot("posts");
  await job("linkedin");
  assert.match(
    await p.evaluate(() => window.lastLink),
    /linkedin.com\/search\/results\/content/,
  );
  await job("scope-0");
  assert.match(
    decodeURIComponent(await p.evaluate(() => window.lastLink)),
    /linkedin.com\/posts/,
  );
  await job("review");
  assert.equal(outgoing.length, 1);
  await p.tap(".oppResults details:last-of-type summary");
  await job("post-0");
  assert.match(
    await p.evaluate(() => window.lastLink),
    /linkedin.com\/posts\/exemplo/,
  );
  await job("compare-0");
  assert.equal(await p.inputValue("#jobAd"), recentJob.url);
  await p.fill("#jobAd", "Requisitos: Excel e atendimento ao cliente");
  await p.tap('[data-job="analyze"]');
  await p.tap('[data-job="pick"]');
  await p.fill("#jobIntro", "Atuo com atendimento.");
  await p.tap("[data-job=preview]");
  await p.tap("[data-job=accept]");
  await close();
  await p.waitForSelector("[data-screen=details]");
  assert.equal(await p.inputValue("[data-field=bio]"), "Atuo com atendimento.");
  await hit("desk");
  await hit("findWork");
  await job("use");
  await job("role-0");
  await job("filters");
  await job("period");
  await job("directory");
  await job("review");
  await job("close");
  await close();
  assert.equal(outgoing.length, 1);
  await hit("new");
  await hit("write");
  await p.fill("#raw", "Faço unhas");
  await hit("suggest");
  await hit("accept");
  await set("name", "Eva Modelo");
  await set("role", "Manicure");
  await hit("details");
  await hit("desk");
  await hit("findWork");
  assert.equal(await p.locator(".findDoc").count(), 2);
  await job("cv-0");
  await job("use");
  assert.match(await p.innerText(".findRoles"), /Manicure/);
  await job("back");
  await job("back");
  await job("cv-1");
  await job("use");
  assert.doesNotMatch(await p.innerText(".findRoles"), /Manicure/);
  await job("role-0");
  await job("filters");
  await job("period");
  await job("directory");
  await job("review");
  assert.equal(outgoing.length, 1);
  slow = true;
  await job("run");
  await job("stop");
  await p.waitForTimeout(620);
  assert.equal(await p.locator(".findCards").count(), 0);
  assert.equal(await p.innerText(".oppBody h2"), "Conferir a busca");
  assert.equal(outgoing.length, 2);
  await job("close");
  await close();
  assert.deepEqual(err, []);
  console.log(
    "OK celular, criação guiada, currículo salvo, cinco cargos, confirmação, rede, posts e revisão sem candidatura",
  );
  await context.close();
  const local = await browser.newPage({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  local.setDefaultTimeout(8500);
  const directCalls = [];
  local.on("pageerror", (err) => {
    throw err;
  });
  await local.route(/^https?:/, (r) => {
    const req = r.request();
    directCalls.push({
      url: req.url(),
      method: req.method(),
      ref: req.headers().referer,
      body: req.postData(),
    });
    if (!req.url().startsWith("https://www.joonow.com/api/v1/jobs?"))
      return r.abort();
    return r.fulfill({
      json: apiBody,
      headers: { "access-control-allow-origin": "*" },
    });
  });
  const tap = (a) =>
    local
      .locator('[data-action="' + a + '"]')
      .first()
      .tap();
  const find = (k) => local.tap('[data-find="' + k + '"]');
  await local.goto(pathToFileURL("build/index.html").href);
  await tap("home");
  await tap("cv");
  await tap("findWork");
  await find("create");
  await tap("firstJob");
  await local.fill('[data-field="name"]', data.name);
  await local.fill('[data-field="role"]', data.role);
  await tap("details");
  await tap("desk");
  await tap("findWork");
  await find("use");
  assert.match(await local.innerText(".findRoles"), /Jovem aprendiz/);
  await find("role-0");
  await find("filters");
  await find("period");
  await find("days-1");
  await find("directory");
  await local.waitForSelector(".opportunities");
  await find("analyze");
  await local.waitForSelector("#jobAd");
  await local.evaluate(() => window.goBack());
  await local.waitForSelector("#jobAd", { state: "detached" });
  assert.equal(await local.locator(".opportunities").count(), 1);
  await local.keyboard.press("Escape");
  await local.waitForSelector("dialog[open] [data-find=directory]");
  await find("directory");
  await find("review");
  await local.tap("#findSources summary");
  for (const id of ["boards", "remote", "jobs"])
    await local.locator("[name=findSource][value=" + id + "]").uncheck();
  assert(await local.isDisabled("[data-find=run]"));
  await local.locator("[name=findSource][value=jobs]").check();
  assert.equal(directCalls.length, 0);
  await find("run");
  await local.waitForSelector(".findCards article");
  assert.equal(directCalls.length, 1);
  const call = directCalls[0];
  assert(!call.ref && !call.body);
  assert.equal(call.method, "GET");
  const q = new URL(call.url).searchParams;
  assert.equal(q.get("q"), "Atendente");
  assert.equal(q.get("days"), "1");
  assert.doesNotMatch(call.url, /Lia|Exemplo|privado/);
  await find("close");
  await local.waitForSelector(".opportunities", { state: "detached" });
  assert.equal(await local.locator("main[inert]").count(), 0);
  await local.close();
  console.log(
    "OK HTML avulso, primeiro emprego e consulta direta simulada só à fonte escolhida",
  );
} finally {
  await browser.close();
}
