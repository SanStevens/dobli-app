import assert from "node:assert/strict";
import fs from "node:fs";
import editor from "./publication/editor.mjs";
import reader from "./build/worker/reader.mjs";
import { chromium } from "playwright-core";
const html = fs.readFileSync("build/online/index.html");
const chunks = new Map();
let offset = 0;
for (const [path, { size }] of Object.entries(
  JSON.parse(fs.readFileSync("build/worker/manifest.json")),
)) {
  chunks.set(path, html.subarray(offset, offset + size));
  offset += size;
}
const app = await editor.fetch(new Request("https://dobli.kavri.site/"), {
  ASSETS: { fetch: (r) => new Response(chunks.get(new URL(r.url).pathname)) },
});
assert.equal(app.status, 200);
assert.equal(app.headers.get("X-Dobli-Version"), "5.13.2");
assert.deepEqual(Buffer.from(await app.arrayBuffer()), html);
assert.equal(
  (await editor.fetch(new Request("https://dobli.kavri.site/admin.html"), {}))
    .status,
  404,
);
console.log("Editor montado com bytes idênticos, painel excluído OK");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 360, height: 720 },
    hasTouch: true,
    isMobile: true,
  });
  p.setDefaultTimeout(4500);
  const password = "teste-privado-123";
  globalThis.fetch = async (_, options) => {
    const value = JSON.parse(options.body).p_password;
    return Response.json(
      !value
        ? "locked"
        : value === password
          ? "<!doctype html><h1>Acesso confirmado</h1>"
          : "denied",
    );
  };
  const url = "https://perfil.kavri.site/ana-exemplo";
  await p.route("**/*", async (route) => {
    const req = route.request();
    if (req.url() !== url) return route.abort();
    const res = await reader.fetch(
      new Request(req.url(), {
        headers: await req.allHeaders(),
        method: req.method(),
        body: req.postData() || undefined,
      }),
      { DOBLI_PUBLIC_KEY: "sb_publishable_test" },
    );
    await route.fulfill({
      status: res.status,
      headers: Object.fromEntries(res.headers),
      body: await res.text(),
    });
  });
  await p.goto(url);
  await p.screenshot({ path: "/tmp/dobli-gate.png" });
  assert.equal(
    await p.locator("img").evaluate((el) => el.naturalWidth > 0),
    true,
  );
  await p.fill("#pw", "errada");
  await p.click("button");
  await p.waitForSelector("[role=alert]");
  await p.fill("#pw", password);
  await p.click("button");
  await p.waitForSelector("h1:has-text('Acesso confirmado')");
  assert.equal(p.url(), url);
  console.log(
    "Formulário do visitante, senha errada, senha válida, URL sem senha OK",
  );
} finally {
  await browser.close();
}
