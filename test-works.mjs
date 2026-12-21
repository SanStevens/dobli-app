import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  publicWorks,
  readWorks,
  removeWorkPhoto,
  selectWorks,
  moveItem,
} from "./src/works.mjs";
const item = {
  title: "Primeiro",
  description: "Detalhe",
  photos: [3, 1],
  compare: true,
  show: true,
};
const data = {
  gallery: ["solta", "fim", "privada", "início"],
  workGroups: [item, { ...item, title: "Segundo", photos: [2], show: false }],
};
const visible = (...keys) => publicWorks({ ...data }, keys);
assert.deepEqual(visible().gallery, ["início", "fim"]);
assert.deepEqual(visible("projects").gallery, []);
assert.deepEqual(visible("gallery").gallery, []);
assert.equal(visible("gallery").works[0].compare, false);
assert.deepEqual(publicWorks({ gallery: ["legado"] }, []), {
  gallery: ["legado"],
});
assert.deepEqual(publicWorks({ gallery: ["privada"], workGroups: [] }, []), {
  gallery: [],
});
assert.deepEqual(readWorks([item, item], 4), []);
assert.deepEqual(readWorks([item], 2), []);
assert.deepEqual(selectWorks(data, [1]).gallery, ["privada"]);
assert.equal(removeWorkPhoto(data, 3), false);
assert.equal(removeWorkPhoto(data, 0), true);
assert.deepEqual(visible().gallery, ["início", "fim"]);
assert.deepEqual(moveItem([0, 1], 0, 1), [1, 0]);
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const p = await b.newPage({
  offline: true,
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("request", (r) => {
  if (/^https?:/.test(r.url())) errors.push("network");
});
p.setDefaultTimeout(11000);
const click = (q) => p.locator(q).first().click();
const hit = (a) => click('[data-action="' + a + '"]');
const shot = (key) => p.screenshot({ path: "/tmp/work-" + key + ".png" });
const yes = async () => {
  await click("dialog .primary");
  await p.waitForSelector("dialog", { state: "detached" });
};
const save = () =>
  p.waitForFunction(() =>
    document.querySelector("#saveStatus")?.innerText.includes("Salvo"),
  );
const widths = async () => {
  for (const width of [320, 768, 390]) {
    await p.setViewportSize({ width, height: 844 });
    assert.ok(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(".recordFields,dialog,.workCard"),
        ].every((n) => n.scrollWidth <= n.clientWidth + 1),
      ),
      "largura " + width,
    );
  }
};
const getFile = async (key) => {
  const dl = p.waitForEvent("download");
  await hit(key);
  return readFileSync(await (await dl).path());
};
try {
  const files = await p.evaluate(() =>
    ["#FFE9E2", "#0B7A4E", "#12211B", "#fff8ec"].map((color, j) => {
      const c = document.createElement("canvas");
      c.width = 1650;
      c.height = 1200;
      const ctx = c.getContext("2d");
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < 10; i++) {
        const t = (i / 10) * 2 * Math.PI;
        ctx.fillStyle = ["#FFF8EC", "#FF6B4A", "#0FA36B", "#E3F5EC"][
          (j + i) % 4
        ];
        ctx.beginPath();
        ctx.ellipse(
          825 + 305 * Math.cos(t),
          600 + 305 * Math.sin(t),
          j === 0 ? 140 : 230,
          86,
          t,
          0,
          2 * Math.PI,
        );
        ctx.fill();
      }
      ctx.fillStyle = "#fff8ec";
      ctx.beginPath();
      ctx.arc(825, 600, 90, 0, Math.PI * 2);
      ctx.fill();
      return c.toDataURL("image/png").split(",")[1];
    }),
  );
  const add = async (...ids) => {
    await click("[data-pick]");
    const picker = p.waitForEvent("filechooser");
    await click("dialog.review:not(.projectForm) button.primary");
    await (
      await picker
    ).setFiles(
      ids.map((n) => ({
        name: n + ".png",
        mimeType: "image/png",
        buffer: Buffer.from(files[n], "base64"),
      })),
    );
    await p.waitForSelector(".workOrder img");
    await p.waitForSelector("button[data-pick]:enabled", { state: "attached" });
  };
  await p.goto(pathToFileURL("build/index.html").href);
  await hit("home");
  await hit("portfolio");
  await hit("pictures");
  await hit("work:new:");
  await p.fill("[name=title]", "Coleção Jardim");
  await p.fill(
    "[name=description]",
    "Estudo de formas para uma estampa floral. CPF 000.000.000-00",
  );
  await add(0, 1, 2);
  const urls = () =>
    p.locator(".workOrder img").evaluateAll((els) => els.map((el) => el.src));
  const orig = await urls();
  assert.equal(orig.length, 3);
  assert.ok(
    orig.every(
      (url) => url.length <= 420000 && url.startsWith("data:image/jpeg;"),
    ),
  );
  await click("[data-next='0']");
  assert.deepEqual(await urls(), [orig[1], orig[0], orig[2]]);
  await click("[data-prev='1']");
  await click("label:has(#comparePhotos)");
  await click("label:has(#includeWork)");
  await widths();
  await p
    .locator(".recordFields")
    .evaluate((e) => (e.scrollTop = e.scrollHeight));
  await shot("compare");
  await yes();
  await hit("work:new:");
  await p.fill("[name=title]", "Projeto reservado");
  await add(3);
  const secret = (await urls())[0];
  assert.ok(!(await p.isChecked("#includeWork")));
  await yes();
  await hit("work:up:1");
  assert.match(await p.locator(".workCard").first().innerText(), /reservado/);
  await hit("work:down:0");
  await hit("work:remove:1");
  await yes();
  await hit("undo");
  await widths();
  await shot("list");
  await save();
  await p.reload();
  await p.getByRole("button", { name: "Pular", exact: true }).click();
  await hit("portfolio");
  await click('[data-action^="open:"]');
  await p.waitForSelector(".workCard");
  assert.equal(await p.locator(".workCard").count(), 2);
  await hit("work:edit:0");
  await shot("edit");
  assert.deepEqual(await urls(), orig);
  assert.ok(await p.isChecked("#comparePhotos"));
  await click("[data-drop='0']");
  assert.ok(!(await p.isChecked("#comparePhotos")));
  await click("[data-close]");
  await hit("profile");
  await p.fill("[data-field=name]", "Lia Duarte");
  await p.fill("[data-field=role]", "Designer de estampas");
  await hit("details");
  await hit("checkData");
  await click("dialog [data-key=workGroups]");
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.action),
    "work:edit:0",
  );
  await hit("work:edit:0");
  await p.fill(
    "[name=description]",
    "Estudo de formas para uma estampa floral.",
  );
  await yes();
  await hit("returnReview");
  await p.waitForSelector(".documentReview[open]");
  assert.equal(await p.locator("dialog [data-key=workGroups]").count(), 0);
  await click(".documentReview [data-close]");
  await hit("social");
  await hit("models");
  const preview = () => p.frameLocator("#preview iframe");
  await preview().locator(".splitView").waitFor();
  await hit("visibility");
  await click("label:has([name=gallery])");
  await yes();
  await preview().locator(".workStory").waitFor();
  assert.equal(await preview().locator(".workStory img").count(), 0);
  await hit("visibility");
  await click("label:has([name=gallery])");
  await yes();
  await preview().locator(".splitView").waitFor();
  await hit("export");
  const html = (await getFile("html")).toString();
  assert.ok(!html.includes("000.000.000-00"));
  assert.ok(!html.includes("reservado") && !html.includes(secret));
  assert.ok(orig.every((url) => html.includes(url)));
  const w = await b.newPage({
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  w.setDefaultTimeout(5000);
  w.on("pageerror", (e) => errors.push(e.message));
  await w.setContent(html);
  await w.locator(".splitView input").press("ArrowRight");
  assert.equal(
    await w
      .locator(".splitView")
      .evaluate((n) => n.style.getPropertyValue("--cut")),
    "51%",
  );
  await w.screenshot({ path: "/tmp/work-site.png" });
  await w.click(".workZoom");
  await w.waitForSelector("dialog.viewer[open]");
  await w.close();
  const pdf = await getFile("pdf");
  assert.ok(!pdf.includes(Buffer.from(secret.split(",")[1], "base64")));
  for (const url of orig)
    assert.ok(pdf.includes(Buffer.from(url.split(",")[1], "base64")));
  const doc = await getDocument({
    data: Uint8Array.from(pdf),
    useSystemFonts: true,
  }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++)
    text += (await (await doc.getPage(i)).getTextContent()).items
      .map((o) => o.str)
      .join(" ");
  assert.match(text, /Jardim/);
  assert.match(text, /Antes/);
  assert.match(text, /Depois/);
  assert.doesNotMatch(text, /reservado/);
  await doc.destroy();
  await hit("copyProfile");
  await yes();
  await p.waitForSelector("main[data-screen=personal] .workCard", {
    state: "attached",
  });
  assert.equal(await p.locator(".workCard").count(), 2);
  await hit("saveProfile");
  await yes();
  await p.waitForSelector("main[data-screen=hub]");
  await hit("back");
  await hit("cv");
  await hit("source:profile");
  await p.waitForSelector("input[name=take-work]", { state: "attached" });
  assert.equal(await p.locator("input[name=take-work]").count(), 2);
  await click("label:has(input[name=take-work][value='0'])");
  await hit("applyParts");
  await p.waitForSelector("[data-field=name]");
  await p.fill("[data-field=name]", "Lia Duarte");
  await hit("details");
  await hit("social");
  await hit("pictures");
  assert.equal(await p.locator(".workCard").count(), 1);
  assert.equal(await p.locator(".workManager .photos img").count(), 0);
  await hit("work:new:");
  await p.fill("[name=title]", "Teste de capacidade");
  await add(1, 2, 3, 0, 1, 3, 2, 0, 1);
  assert.equal((await urls()).length, 9);
  assert.ok(await p.isHidden("[data-pick]"));
  await click("[data-drop='2']");
  assert.equal((await urls()).length, 8);
  assert.ok(await p.isVisible("[data-pick]"));
  await click("[data-close]");
  assert.equal(await p.locator(".workCard").count(), 1);
  assert.match(await p.innerText(".workManager"), /3 de 12 fotos/);
  // Recover the portfolio via a file and verify the unpublished project stays private.
  await hit("desk");
  await hit("back");
  await hit("portfolio");
  await hit("library");
  await click('[data-action^="exportLocal:"]');
  const pass = "papiro cobre sete nuvens sobre o rio";
  await p.fill("[name=secret]", pass);
  await p.fill("[name=repeat]", pass);
  const download = p.waitForEvent("download");
  await yes();
  const path = await (await download).path();
  await hit("importLocal");
  await p.locator("dialog input[type=file]").setInputFiles(path);
  await p.fill("[name=secret]", pass);
  await click("dialog.localCopy .primary");
  await click("dialog.review:not(.localCopy) .primary");
  await p.waitForFunction(
    () => document.querySelectorAll('[data-action^="open:"]').length === 2,
  );
  await click('[data-action^="open:"]');
  await preview().locator(".splitView").waitFor();
  await hit("export");
  const restored = (await getFile("html")).toString();
  assert.ok(restored === html, "mesmo HTML depois da recuperação");
  await hit("back");
  await hit("back");
  await hit("pictures");
  assert.equal(await p.locator(".workCard").count(), 2);
  assert.match(await p.innerText(".workManager"), /reservado/);
  console.log(
    "Cópia local do portfólio com projeto privado e HTML idêntico OK",
  );
  assert.deepEqual(errors, []);
  console.log(
    "OK galeria, ordenação, comparação, cancelamento, desfazer, retomada, seleção, HTML, PDF, perfil e cópia sem rede",
  );
} catch (e) {
  console.error((await p.innerText("body")).slice(-630), errors);
  await shot("error");
  throw e;
} finally {
  await b.close();
}
