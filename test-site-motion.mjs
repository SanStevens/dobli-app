import { build } from "esbuild";
import { packedCatalog } from "./catalog-build.mjs";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const bundle = await build({
  stdin: {
    contents: `
 import {design,website,still} from "./src/catalog";
 import {cleanFormats,formattedSite,formatFor,saveFormat,printBytes} from "./src/format";
 import {openPDF} from "./src/read";
 window.api={design,website,still,formattedSite,cleanFormats,formatFor,saveFormat,printBytes,openPDF};
 `,
    resolveDir: process.cwd(),
  },
  write: false,
  minify: true,
  bundle: true,
  loader: {
    ".gz": "binary",
    ".woff2": "dataurl",
    ".png": "dataurl",
    ".ttf": "binary",
    ".css": "text",
  },
  define: {
    CATALOG_DATA: JSON.stringify(packedCatalog()),
    TEST_MODE: "false",
    PUBLISH_URL: '""',
    OCR_WORKER: '""',
  },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const failures = [];
async function tab(opts = {}) {
  const p = await browser.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
    ...opts,
  });
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => failures.push(e.message));
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) failures.push(r.url());
  });
  return p;
}
let p;
try {
  const engine = await tab();
  await engine.addScriptTag({ content: bundle.outputFiles[0].text });
  await engine.evaluate(() => {
    const posters = ["#FF6B4A", "#E3F5EC", "#0FA36B", "#12211B"].map(
      (color, i) => {
        const c = document.createElement("canvas");
        c.width = 540;
        c.height = 480;
        const g = c.getContext("2d");
        g.fillStyle = color;
        g.fillRect(0, 0, 540, 480);
        g.translate(270, 240);
        for (let j = 0; j < 9; j++) {
          g.rotate((2 * Math.PI) / 9);
          g.fillStyle = ["#FFF8EC", "#0FA36B", "#FF6B4A", "#12211B"][
            (i + j) % 4
          ];
          g.beginPath();
          g.ellipse(120, 0, 98, 35, 0, 0, 2 * Math.PI);
          g.fill();
        }
        return c.toDataURL("image/jpeg", 0.8);
      },
    );
    window.sample = {
      name: "Lia Duarte",
      role: "Designer de estampas",
      bio: "Crio estampas inspiradas nas plantas do meu bairro.",
      gallery: posters,
      experience: "Estúdio Jardim",
      skills: "Ilustração, desenho",
      projects: "Folhas\nFlores\nLinhas\nRamos",
      email: "lia@example.com",
    };
    window.groups = [
      {
        title: "Flores",
        description: "Desenho de estampa",
        count: 3,
        compare: true,
      },
      {
        title: "Folhas",
        description: "Ateliê de arte",
        count: 1,
        compare: false,
      },
    ];
    window.make = (id, mode, grouped = false, quiet = false) => {
      const { design, website, formattedSite, still } = api;
      const style = design(true, id);
      const data = grouped ? { ...sample, works: groups } : sample;
      if (formattedSite(data, style, {}) !== website(data, style))
        throw Error("Modelo original alterado");
      const output = formattedSite(data, style, { movement: mode });
      return quiet ? still(output) : output;
    };
  });
  assert.ok(
    await engine.evaluate(async () => {
      const {
        design,
        cleanFormats,
        formatFor,
        saveFormat,
        printBytes,
        openPDF,
      } = api;
      const style = design(true, 6),
        fmt = cleanFormats(saveFormat({}, style, { movement: "cinema" }));
      if (
        formatFor(fmt, style).movement !== "cinema" ||
        formatFor(fmt, { ...style, version: 2 }).movement ||
        cleanFormats({ movement: "auto" }).movement
      )
        return false;
      const pages = async (prefs) => {
        const doc = await openPDF(
          await printBytes(sample, style.print, true, prefs),
        );
        let r = [];
        for (let i = 1; i <= doc.numPages; i++) {
          const sheet = await doc.getPage(i);
          r.push(
            (await sheet.getTextContent()).items.map((x) => [
              x.str,
              x.transform,
            ]),
          );
        }
        await doc.destroy();
        return JSON.stringify(r);
      };
      return (await pages({})) === (await pages({ movement: "cinema" }));
    }),
  );
  const get = (...args) => engine.evaluate((a) => make(...a), args);
  const load = async (target, ...args) => {
    await target.goto("about:blank");
    await target.setContent(await get(...args));
    return target.evaluate(() => document.body.dataset.motion);
  };
  const forceCapability = (target, cores) =>
    target.addInitScript((n) => {
      Object.defineProperty(navigator, "hardwareConcurrency", { get: () => n });
      Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
    }, cores);
  p = await tab();
  await forceCapability(p, 8);
  const families = new Set();
  for (let i = 0; i < 26; i++) {
    const mode = await load(p, i, "cinema", i % 2 === 1);
    assert.equal(mode, "cinema", i + " cinema");
    families.add(await p.getAttribute("[data-dobli-motion]", "data-family"));
    if (i === 5) await p.click(".desk [data-open=fotos]");
    if (i === 11) await p.click("[data-panel=fotos]");
    const photo = p.locator(".workZoom,.grid .zoom,.gallery img").first();
    await photo.click();
    await p.waitForSelector(".viewer[open]");
    await p.keyboard.press("ArrowRight");
    assert.match(await p.innerText(".viewer output"), /^2 \/ /);
    await p.keyboard.press("Escape");
    await p.waitForSelector(".viewer[open]", { state: "detached" });
    assert.equal(await load(p, i, "soft", i % 2 === 0), "soft", i + " soft");
    for (const width of [320, 390, 1200]) {
      await p.setViewportSize({ width, height: 844 });
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (overflow > 2) failures.push([i, width, overflow]);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    if (i % 5 === 0) console.log("Modelo", i);
  }
  assert.equal(families.size, 9);
  await load(p, 0, "cinema", true);
  await p.waitForFunction(() =>
    document.getAnimations().some((a) => a.effect.target.matches?.("main h1")),
  );
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.waitForSelector("body[data-motion=off]");
  await p.click(".workZoom");
  await p.click("[data-next]");
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  await p.keyboard.press("Escape");
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.waitForSelector("body[data-motion=cinema]");
  assert.equal(await load(p, 0, "cinema", true, true), "off");
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  const light = await tab();
  await forceCapability(light, 2);
  assert.equal(await load(light, 0, "cinema"), "light");
  await light.close();
  console.log(
    "26 modelos, ajustes por edição, PDF, reduzir movimento e modo leve OK",
  );
  const touch = await tab({ hasTouch: true, isMobile: true });
  await forceCapability(touch, 8);
  await load(touch, 3, "cinema");
  await touch.locator(".gallery img").first().tap();
  const cdp = await touch.context().newCDPSession(touch);
  const drag = async (dx, dy) => {
    const box = await touch.locator(".viewer .screen").boundingBox();
    const point = (dx, dy) => ({
      x: box.x + box.width / 2 + dx,
      y: box.y + box.height / 2 + dy,
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point(0, 0)],
    });
    for (let j = 1; j <= 5; j++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [point((j * dx) / 5, (j * dy) / 5)],
      });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  await drag(-123, 4);
  await touch.waitForFunction(
    () => document.querySelector(".viewer output").textContent === "2 / 4",
  );
  await drag(16, 8);
  assert.equal(await touch.innerText(".viewer output"), "2 / 4");
  await drag(119, 1);
  await touch.waitForFunction(
    () => document.querySelector(".viewer output").textContent === "1 / 4",
  );
  await drag(2, 130);
  await touch.waitForSelector("dialog.viewer[open]", { state: "detached" });
  await touch.close();
  console.log("Gestos por toque, limiar, avançar, voltar e fechar OK");
  await p.close();
  p = await tab();
  await forceCapability(p, 8);
  await p.goto(pathToFileURL("build/index.html").href);
  const hit = (k) =>
    p
      .locator('[data-action="' + k + '"]')
      .first()
      .click();
  const ready = () => p.waitForSelector(".studio [data-apply]:enabled");
  const choice = (mode) => p.click('[data-motion-choice="' + mode + '"]');
  const studio = () => p.frameLocator(".studio .stage iframe");
  const main = () => p.frameLocator("#preview iframe");
  const pick = async (mode) => {
    await choice(mode);
    await ready();
    await studio()
      .locator('body[data-motion="' + mode + '"]')
      .waitFor();
  };
  await hit("home");
  await hit("portfolio");
  await hit("write");
  await p.fill("#raw", "Crio estampas inspiradas nas plantas do meu bairro.");
  await hit("suggest");
  await hit("original");
  await p.fill("[data-field=name]", "Lia Duarte");
  await p.fill("[data-field=role]", "Designer de estampas");
  await hit("details");
  await p.fill("[data-field=projects]", "Estampa Jardim\nEstudo de cores");
  await hit("social");
  await hit("models");
  await p.selectOption("#chooseSite", "0");
  await main().locator("h1").waitFor();
  await hit("customize");
  await ready();
  await pick("cinema");
  for (const width of [320, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    await ready();
    assert.ok(
      await p.evaluate(() =>
        [
          document.querySelector(".studio"),
          ...document.querySelectorAll(".motionButtons button"),
        ].every((n) => n.scrollWidth <= n.clientWidth + 1),
      ),
    );
  }
  await p.locator(".studio").evaluate((n) => (n.scrollTop = 0));
  await p.waitForFunction(
    () =>
      document.querySelector(".studio .stage").getAttribute("aria-busy") ===
      "false",
  );
  await studio().locator("body[data-motion=cinema]").waitFor();
  await studio()
    .locator("body")
    .evaluate(async (n) => {
      await n.ownerDocument.fonts.ready;
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      await Promise.allSettled(
        n.ownerDocument
          .getAnimations()
          .filter(
            (a) =>
              a.timeline === n.ownerDocument.timeline &&
              a.effect.getTiming().iterations !== Infinity,
          )
          .map((a) => a.finished),
      );
    });
  await p.screenshot({ path: "/tmp/cinema-studio.png" });
  await p.click("[data-replay]");
  await studio().locator("body[data-motion=cinema]").waitFor();
  await p.click(".studio [data-close]");
  assert.equal(await main().locator("[data-dobli-motion]").count(), 0);
  await hit("customize");
  await ready();
  await pick("soft");
  await pick("cinema");
  await p.check(".studio [name=still]");
  await ready();
  assert.equal(await studio().locator("[data-dobli-motion]").count(), 0);
  await p.uncheck(".studio [name=still]");
  await ready();
  await p.click(".studio [data-apply]");
  await main().locator("body[data-motion=cinema]").waitFor();
  await hit("undo");
  await main().locator("h1").waitFor();
  assert.equal(await main().locator("[data-dobli-motion]").count(), 0);
  await hit("redo");
  await main().locator("body[data-motion=cinema]").waitFor();
  await p.waitForFunction(() =>
    document.querySelector("#saveStatus")?.innerText.includes("Salvo"),
  );
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("portfolio");
  await p.locator('[data-action^="open:"]').first().click();
  await main().locator("body[data-motion=cinema]").waitFor();
  const frameHTML = await p.getAttribute("#preview iframe", "srcdoc");
  await hit("export");
  const dl = p.waitForEvent("download");
  await hit("html");
  const html = readFileSync(await (await dl).path(), "utf8");
  assert.equal(frameHTML === html, true);
  assert.deepEqual(failures, []);
  console.log(
    "Prévia, cancelar, desativar, aplicar, desfazer, refazer, retomada e exportação offline idêntica OK",
  );
} catch (e) {
  console.error(failures, (await p?.innerText("body"))?.slice(0, 340));
  await p?.screenshot({ path: "/tmp/cinema-error.png" });
  throw e;
} finally {
  await browser.close();
}
