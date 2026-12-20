import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { statSync } from "node:fs";

const file = process.argv[2] || "build/index.html",
  url = pathToFileURL(file).href;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const median = (a) =>
  Math.round([...a].sort((a, b) => a - b)[Math.floor(a.length / 2)]);
const metrics = { fileBytes: statSync(file).size };
const errors = [];
try {
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push("network");
  });
  const cdp = await context.newCDPSession(p);
  const heap = async () => {
    await cdp.send("HeapProfiler.collectGarbage");
    return Math.round((await cdp.send("Runtime.getHeapUsage")).usedSize / 1024);
  };
  const act = (a) =>
    p
      .locator('[data-action^="' + a + '"]')
      .first()
      .click();
  await p.addInitScript(() => {
    if (top !== self) return;
    const ob = new MutationObserver(() => {
      if (
        document.querySelector(
          'main[data-screen="home"],main[data-screen="intro0"]',
        )
      ) {
        window.startMs = performance.now();
        ob.disconnect();
      }
    });
    ob.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-screen"],
    });
  });
  const startups = [];
  for (let i = 0; i < 5; i++) {
    await p.goto(url);
    await p.waitForFunction(() => window.startMs > 0);
    startups.push(await p.evaluate(() => window.startMs));
  }
  metrics.startMs = median(startups);
  metrics.startHeapKiB = await heap();
  metrics.galleryBytes = await p.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 1000;
    const ctx = canvas.getContext("2d");
    let seed = 512;
    const rand = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const jpeg = () => {
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = "hsl(" + Math.floor(rand() * 360) + ",50%,52%)";
        ctx.fillRect(
          Math.floor(rand() * 1400),
          Math.floor(rand() * 1000),
          10 + rand() * 95,
          10 + rand() * 90,
        );
      }
      return canvas.toDataURL("image/jpeg", 0.86);
    };
    const gallery = Array.from({ length: 12 }, jpeg);
    if (gallery.some((x) => x.length > 420000)) throw Error("fixture");
    canvas.width = canvas.height = 0;
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open("dobli-editor");
      r.onsuccess = () => ok(r.result);
      r.onerror = no;
    });
    const tx = db.transaction(["docs", "media"], "readwrite");
    for (const portfolio of [true, false]) {
      const id = (portfolio ? "a" : "b").repeat(32);
      const fields = {
        name: "Lia Teste",
        role: "Designer",
        bio: "Desenho estampas botânicas.",
        skills: "Arte, design",
      };
      if (portfolio)
        fields.workGroups = Array.from({ length: 4 }, (_, n) => ({
          title: "Estudo " + (n + 1),
          description: "Coleção de estampas",
          photos: [n * 3, n * 3 + 1, n * 3 + 2],
          show: true,
          compare: n === 0,
        }));
      else
        fields.experience = Array.from(
          { length: 195 },
          (_, n) =>
            "Atividade " +
            (n + 1) +
            " de criação e desenvolvimento de estampas.",
        ).join("\n");
      const doc = {
        id,
        schema: 1,
        version: 1,
        portfolio,
        step: "models",
        chosen: false,
        model: 0,
        theme: 0,
        fields,
        updated: 1,
        hasImages: portfolio,
        raw: "",
        proposal: "",
        hidden: [],
        history: [],
      };
      tx.objectStore("docs").put(doc, id);
      if (portfolio) tx.objectStore("media").put({ gallery }, id);
    }
    await new Promise((ok, no) => {
      tx.oncomplete = ok;
      tx.onabort = no;
    });
    db.close();
    return gallery.reduce((n, x) => n + x.length, 0);
  });
  await p.reload();
  // Historical builds could go straight to home when this fixture existed.
  await p.waitForSelector('main[data-screen="home"],main[data-screen="intro0"]');
  if (await p.locator('main[data-screen="intro0"]').count())
    await p.getByRole("button", { name: "Pular", exact: true }).click();
  await act("portfolio");

  await act("open:");
  await p
    .frameLocator("#preview iframe")
    .locator("h1")
    .first()
    .waitFor({ state: "attached" });
  await p.waitForFunction(
    () => document.querySelectorAll(".siteThumb iframe").length >= 2,
  );
  const swaps = await p.evaluate(async () => {
    const times = [];
    for (const i of [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
      22, 23, 24, 25, 0,
    ]) {
      const t = performance.now();
      const outcome = await new Promise((resolve) => {
        const preview = document.querySelector("#preview");
        const timeout = setTimeout(() => resolve("timeout"), 15000);
        const observer = new MutationObserver(() => {
          const frame = preview.querySelector("iframe");
          if (frame) {
            observer.disconnect();
            frame.addEventListener(
              "load",
              () => {
                clearTimeout(timeout);
                resolve("loaded");
              },
              { once: true },
            );
          }
        });
        observer.observe(preview, { childList: true });
        const input = document.querySelector("#chooseSite");
        input.value = String(i);
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
      if (outcome !== "loaded")
        throw Error("Prévia não carregou no modelo " + i);
      times.push(performance.now() - t);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    }
    return times;
  });
  metrics.switchMs = median(swaps);
  await p.waitForFunction(
    () => document.querySelectorAll(".siteThumb iframe").length >= 2,
  );
  const html = await p
    .locator("#preview iframe")
    .evaluate(async (frame) => frame.srcdoc || (await fetch(frame.src)).text());
  const stats = await p.evaluate(() => {
    const cards = Array.from(document.querySelectorAll(".siteThumb iframe"));
    return {
      thumbCount: cards.length,
      thumbChars: cards.reduce((n, x) => n + x.srcdoc.length, 0),
    };
  });
  stats.previewChars = html.length;
  Object.assign(metrics, stats);
  metrics.galleryHeapKiB = await heap();
  assert(stats.previewChars >= metrics.galleryBytes);
  assert.equal(
    await p.frameLocator("#preview iframe").locator(".workStory").count(),
    4,
  );

  const previewURL = await p.locator("#preview iframe").getAttribute("src");
  await act("zoom");
  await p
    .frameLocator("dialog iframe")
    .locator(".workDeck")
    .waitFor({ state: "attached" });
  await p.locator("dialog button").first().click();
  await p.waitForSelector("dialog", { state: "detached" });
  const download = p.waitForEvent("download");
  await act("export");
  if (previewURL?.startsWith("blob:")) {
    assert(
      await p.evaluate(async (url) => {
        try {
          await fetch(url);
          return false;
        } catch {
          return true;
        }
      }, previewURL),
      "preview handle released",
    );
  }
  await act("html");
  const { readFile } = await import("node:fs/promises");
  assert.ok(
    html === (await readFile(await (await download).path(), "utf8")),
    "prévia e HTML",
  );
  await act("desk");
  await act("back");
  await act("cv");
  await act("open:");
  await p.waitForSelector("#preview canvas", { timeout: 45000 });
  await p.waitForFunction(
    () =>
      document.querySelectorAll("#preview canvas,#preview .pageSlot").length >=
      4,
  );
  await p.waitForFunction(
    () => document.querySelectorAll(".rail img.sample").length >= 2,
  );
  const pages = async () =>
    p.evaluate(() => ({
      pages: document.querySelectorAll(
        "#preview canvas,#preview .pageSlot:not(:has(canvas))",
      ).length,
      pixels: [...document.querySelectorAll("#preview canvas")].reduce(
        (n, c) => n + c.width * c.height,
        0,
      ),
    }));
  const initial = await pages();
  metrics.pdfPages = initial.pages;
  metrics.canvasPixels = initial.pixels;
  await p
    .locator("#preview")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  await p.waitForFunction(() => {
    const box = document.querySelector("#preview");

    return [...box.querySelectorAll("canvas")].some(
      (x) =>
        Math.abs(
          x.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom,
        ) < 6,
    );
  });
  await p.locator("#preview").evaluate((el) => (el.scrollTop = 0));
  await p.waitForFunction(() => {
    const box = document.querySelector("#preview");
    return [...box.querySelectorAll("canvas")].some(
      (x) =>
        Math.abs(
          x.getBoundingClientRect().top - box.getBoundingClientRect().top,
        ) < 6,
    );
  });
  if (!process.argv[2]) {
    assert.equal(metrics.pdfPages, 5);
    assert(metrics.canvasPixels <= 3 * 953 * 1348, "limited rendered pages");
    assert(
      metrics.thumbChars / metrics.thumbCount < 200000,
      "lightweight previews",
    );
    await act("zoom");
    const zoom = p.locator(".zoomSheets");
    await zoom.locator(".pageSlot:first-child canvas").waitFor();
    await zoom.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await zoom.locator(".pageSlot:last-child canvas").waitFor();
    assert.equal(await zoom.locator(".pageSlot:first-child canvas").count(), 0);
    await p.locator("dialog button").first().click();
    await p.waitForSelector("dialog", { state: "detached" });
    for (const width of [320, 820, 390]) {
      await p.setViewportSize({ width, height: 844 });
      await p.locator("#preview .pageSlot:first-child canvas").waitFor();
      assert(
        await p
          .locator("#preview")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    }
    // A burst of interactions must leave only the final model and page visible.
    await p.evaluate(() => {
      for (const id of [1, 4, 7, 15, 2]) {
        const select = document.querySelector("#cvName");
        select.value = String(id);
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await p.waitForSelector("#preview canvas");
    assert.equal(await p.inputValue("#cvName"), "2");
    await p.screenshot({ path: "build/performance-cv.png" });
    await act("desk");
    assert.equal(await p.locator("#preview canvas").count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(metrics, null, 2));
} finally {
  await browser.close();
}
