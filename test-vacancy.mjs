import assert from "node:assert/strict";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { analyzeJob, draftForJob, practiceFeedback } from "./src/vacancy.mjs";
import { publicJob, extractJob } from "./publication/job-source.mjs";
import editor from "./publication/editor.mjs";
const text =
  "Vaga: Atendente\nAtividades: Atendimento ao cliente e operação de caixa\nRequisitos: Excel avançado e inglês\nDiferenciais: Power BI\nBenefícios: curso de Python";
const data = {
  skills: "Excel – Básico\nNão sei inglês",
  experience: "Atendia clientes e ajudava no caixa",
  imported: "Power BI",
  contact: "Operação de caixa",
};
const specific = "Requisitos: TOTVS Protheus";
assert.equal(
  analyzeJob(specific, { skills: "TOTVS Protheus – Básico" }).matched[0].term,
  "TOTVS Protheus",
);
assert.equal(analyzeJob(specific, {}).missing.length, 0);
const report = analyzeJob(text, data);
assert.deepEqual(
  report.matched.map((x) => x.term),
  ["Atendimento ao cliente", "Excel"],
);
assert.deepEqual(
  report.missing.map((x) => x.term),
  ["Operação de caixa", "Inglês", "Power BI"],
);
assert.ok(report.matched[1].check);
assert.deepEqual(
  report.lines.map((x) => x.kind),
  ["other", "tasks", "required", "extra"],
);
assert.doesNotMatch(
  draftForJob("", report.choices),
  /avançado|Power BI|Inglês|operação de caixa/i,
);
assert.equal(
  analyzeJob("Requisitos: Java e SQL", { skills: "JavaScript\nMySQL" }).matched
    .length,
  0,
);
assert.equal(analyzeJob("Não exige Excel", data).matched.length, 0);
assert.match(practiceFeedback("Não conheço essa ferramenta."), /honesta/);
assert.throws(() => analyzeJob("x".repeat(12001), {}));
const gh = "https://job-boards.greenhouse.io/exemplo/jobs/123456";
const gupy = "https://teste.gupy.io/jobs/56789";
const body = JSON.stringify({
  title: "Atendente",
  content: "&lt;p&gt;Requisitos: Excel e atendimento ao cliente&lt;/p&gt;",
});
assert.equal(
  extractJob("Greenhouse", body).text,
  "Requisitos: Excel e atendimento ao cliente",
);
assert.match(
  extractJob(
    "Lever",
    JSON.stringify({
      text: "Vaga",
      lists: [
        {
          text: "Atividades",
          content: "<b>Organização de produtos na loja</b>",
        },
      ],
    }),
  ).text,
  /Organização/,
);
for (const provider of ["Gupy", "Vagas.com.br"])
  assert.equal(
    extractJob(
      provider,
      '<script type="application/ld+json">' +
        JSON.stringify({
          "@type": "JobPosting",
          title: "Atendente",
          description: text,
        }) +
        "</script>",
    ).text,
    text,
  );
for (const invalid of [
  "http://teste.gupy.io/jobs/123",
  "https://example.com/",
  gh + "/apply",
  "https://teste.gupy.io.example.com/jobs/321",
  "https://teste.gupy.io:404/jobs/22",
  "https://me@teste.gupy.io/jobs/1",
  "https://teste.gupy.io/jobs/1%2F2",
])
  assert.equal(publicJob(invalid), undefined);
const origin = "https://dobli.kavri.site";
const api = (link, site = origin) =>
  editor.fetch(
    new Request(origin + "/api/vaga", {
      method: "POST",
      headers: { Origin: site },
      body: link,
    }),
    {},
  );
const saved = globalThis.fetch;
let fetches = 0;
try {
  globalThis.fetch = async (url, opts) => {
    fetches++;
    assert.equal(
      url,
      "https://boards-api.greenhouse.io/v1/boards/exemplo/jobs/123456",
    );
    assert.equal(opts.redirect, "error");
    assert.equal(opts.credentials, "omit");
    assert(!opts.body);
    return new Response(body);
  };
  assert.equal((await api(gh + "?ref=private#fragment")).status, 200);
  assert.equal((await api("https://example.com/")).status, 400);
  assert.equal((await api(gh, "https://example.com")).status, 403);
  const native = await api(gh, "https://dobli.invalid");
  assert.equal(native.status, 200);
  assert.equal(
    native.headers.get("Access-Control-Allow-Origin"),
    "https://dobli.invalid",
  );
  assert.equal(fetches, 2);
  globalThis.fetch = async () => new Response("Login", { status: 403 });
  assert.equal((await api(gh)).status, 422);
} finally {
  globalThis.fetch = saved;
}
console.log(
  "OK áreas, níveis, negações, termos distintos, quatro fontes e consulta isolada",
);
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const errors = [];
try {
  const ctx = await b.newContext({
    viewport: { width: 390, height: 810 },
    hasTouch: true,
    isMobile: true,
    offline: true,
    reducedMotion: "reduce",
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
  let requests = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  const hit = (k) =>
    p
      .locator('[data-action="' + k + '"]')
      .first()
      .tap();
  const job = (k) => p.locator('[data-job="' + k + '"]').tap();
  const field = (k) => p.locator('[data-field="' + k + '"]');
  const close = () => p.waitForSelector(".jobDialog", { state: "detached" });
  const shot = async (name) => {
    await p.locator(".jobDialog").evaluate((d) => (d.scrollTop = 0));
    await p.screenshot({ path: "/tmp/job132-" + name + ".png" });
  };
  const fit = async () => {
    for (const width of [320, 390, 768]) {
      await p.setViewportSize({ width, height: 710 });
      const ok = await p
        .locator(".jobDialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
      assert.ok(ok, "Largura " + width);
    }
    await p.setViewportSize({ width: 390, height: 810 });
  };
  async function details() {
    await hit("home");
    assert.equal(await p.locator(".hero").count(), 2);
    await hit("cv");
    await hit("write");
    await p.fill("#raw", "atendia cliente e ajudava no caixa");
    await hit("suggest");
    await hit("accept");
    await field("name").fill("Bia Teste");
    await hit("details");
    await field("bio").fill("Resumo anterior.");
    await field("skills").fill("Excel – Básico");
    assert.equal(await p.locator("#jobAd").count(), 0);
    assert.equal(await p.locator("[data-action=analyzeJob]").count(), 1);
    await hit("analyzeJob");
  }
  await p.goto(pathToFileURL("build/index.html").href);
  await details();
  await fit();
  await shot("start");
  await p.fill("#jobAd", gh);
  assert.match(await p.innerText("#jobGuide"), /sem conexão/);
  await job("clear");
  await p.fill("#jobAd", text + "\n<img src=x onerror=alert(1)>");
  await job("analyze");
  await fit();
  await shot("report");
  assert.match(await p.innerText(".jobDialog"), /Power BI/);
  await p.locator(".jobMatch summary").last().tap();
  assert.match(await p.innerText(".jobMatch"), /Básico/);
  await job("requirements");
  await fit();
  assert.match(await p.innerText(".jobDialog"), /Diferenciais/);
  assert.equal(await p.locator(".jobDialog img[src=x]").count(), 0);
  await job("back");
  await job("practice");
  await fit();
  await p.fill("#jobPractice", "Eu atendi clientes");
  await job("feedback");
  assert.match(await p.innerText("#jobTip"), /mudou/);
  await shot("training");
  await job("next");
  assert.equal(await p.inputValue("#jobPractice"), "");
  await job("report");
  await job("pick");
  assert.equal(await p.locator(".jobDialog input:checked").count(), 0);
  assert.ok(await p.locator("[data-job=preview]").isDisabled());
  await p.locator(".jobDialog .paperCheck").first().tap();
  await fit();
  await shot("pick");
  await job("preview");
  await fit();
  await shot("preview");
  assert.equal(await field("bio").inputValue(), "Resumo anterior.");
  assert.doesNotMatch(
    await p.inputValue("#jobDraft"),
    /avançado|Power BI|operação de caixa/i,
  );
  await job("keep");
  await close();
  assert.equal(await field("bio").inputValue(), "Resumo anterior.");
  await hit("analyzeJob");
  assert.equal(await p.inputValue("#jobAd"), "");
  await p.fill("#jobAd", text);
  await job("analyze");
  await job("pick");
  await job("reuse");
  await job("preview");
  await job("edit");
  await p.fill("#jobDraft", "Minha versão.");
  await job("accept");
  await close();
  assert.equal(await field("bio").inputValue(), "Minha versão.");
  await hit("undo");
  assert.equal(await field("bio").inputValue(), "Resumo anterior.");
  await hit("redo");
  assert.equal(await field("bio").inputValue(), "Minha versão.");
  assert.deepEqual(requests, []);
  console.log(
    "OK offline, 320/390/768, comparação, treino, privacidade, cancelamento, aprovação e histórico",
  );
  await hit("analyzeJob");
  await p.fill("#jobAd", gh + "?ref=x#abc\n" + gupy);
  await ctx.setOffline(false);
  await p.waitForSelector("[data-job=lookup-0]");
  assert.deepEqual(requests, []);
  await p.route("https://**/*", (r) =>
    r.fulfill({
      status: r.request().url().includes("greenhouse") ? 200 : 403,
      body,
      headers: { "access-control-allow-origin": "*" },
    }),
  );
  await job("lookup-0");
  await p.waitForSelector("#jobFetched");
  assert.match(await p.inputValue("#jobFetched"), /Excel/);
  await job("analyze");
  assert.match(await p.innerText(".jobMatch"), /Excel/);
  await job("back");
  await job("lookup-1");
  await p.waitForSelector("[data-job=lookup-1]");
  assert.match(await p.innerText("#jobStatus"), /Não consegui/);
  assert.deepEqual(requests, [
    "https://boards-api.greenhouse.io/v1/boards/exemplo/jobs/123456",
    gupy,
  ]);
  let release;
  const pause = new Promise((resolve) => {
    release = resolve;
  });
  await p.route("https://teste.gupy.io/**", async (r) => {
    await pause;
    await r.abort().catch(() => {});
  });
  await job("lookup-1");
  await job("stop");
  release();
  assert.equal(await p.inputValue("#jobAd"), gh + "?ref=x#abc\n" + gupy);
  await p.fill("#jobAd", "https://example.com/anuncio");
  assert.equal(await p.locator(".jobOnline").count(), 0);
  await p.evaluate(() => window.goBack());
  await close();
  console.log(
    "OK dois links, confirmação, descrição, falha de leitura, retorno no Android simulado",
  );
  await ctx.setOffline(true);
  await hit("social");
  await hit("models");
  await p.waitForSelector('#preview[aria-busy="false"]', { timeout: 18000 });
  await hit("export");
  const download = p.waitForEvent("download", { timeout: 16000 });
  await hit("pdf");
  const bytes = readFileSync(await (await download).path());
  const doc = await getDocument({
    data: Uint8Array.from(bytes),
    useSystemFonts: true,
  }).promise;
  try {
    let output = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const sheet = await doc.getPage(i);
      output += (await sheet.getTextContent()).items
        .map((it) => it.str)
        .join("");
    }
    const plain = output.replace(/\s/g, "").toLowerCase();
    assert.ok(plain.includes("minhaversão."));
    assert.doesNotMatch(
      plain,
      /powerbi|resumoanterior|gupy\.io|euatendiclientes|avançado|greenhouse/i,
    );
  } finally {
    await doc.destroy();
  }
  console.log(
    "OK PDF offline com resumo aprovado, sem o anúncio, treino ou links",
  );
  await ctx.setOffline(false);
  const calls = [];
  await p.route(origin + "/**", async (r) => {
    if (r.request().url() === origin + "/")
      return r.fulfill({
        contentType: "text/html",
        body: readFileSync("build/index.html"),
      });
    if (r.request().url() === origin + "/api/vaga") {
      calls.push(r.request().postData());
      const site = (await r.request().allHeaders()).origin;
      assert.equal(site, origin);
      globalThis.fetch = async (url) => {
        assert.equal(
          url,
          "https://boards-api.greenhouse.io/v1/boards/exemplo/jobs/123456",
        );
        return new Response(body);
      };
      try {
        const response = await api(r.request().postData(), site);
        return r.fulfill({
          status: response.status,
          json: await response.json(),
        });
      } finally {
        globalThis.fetch = saved;
      }
    }
    return r.abort();
  });
  await p.goto(origin);
  await details();
  await p.fill("#jobAd", gh + "?ignore=true");
  await job("lookup-0");
  await p.waitForSelector("#jobFetched");
  assert.deepEqual(calls, [gh]);
  await job("analyze");
  assert.match(await p.innerText(".jobMatch"), /Excel/);
  await job("close");
  await close();
  assert.deepEqual(errors, []);
  console.log("OK consulta web simulada, somente o link escolhido enviado");
} finally {
  await b.close();
}
