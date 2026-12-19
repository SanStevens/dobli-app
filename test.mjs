import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import assert from "node:assert/strict";
execFileSync(process.execPath, ["build.mjs"], {
  env: { ...process.env, TEST_MODE: "1" },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", (err) => console.error(err.message));
  page.on("console", (m) => {
    if (["error", "log"].includes(m.type()))
      console.log(m.text().slice(0, 250));
  });
  await page.goto(pathToFileURL(process.cwd() + "/build/index.html").href);
  await page.waitForSelector("button", { timeout: 7000 });
  await page.click("[data-action=home]");
  await page.waitForTimeout(400);
  await page.screenshot({ path: "build/home.png" });
  await page.evaluate(async (custom) => {
    const { generate, printBytes, models, openPDF, raster, site, read } =
      window.dobli;
    const img = document.createElement("canvas");
    img.width = 380;
    img.height = 380;
    const ctx = img.getContext("2d");
    ctx.fillStyle = "#9ddbc8";
    ctx.fillRect(0, 0, 380, 380);
    ctx.fillStyle = "#132a2a";
    ctx.font = "bold 90px Arial";
    ctx.fillText("AS", 115, 210);
    const photo = img.toDataURL("image/jpeg");
    const data = {
      name: "Ana Souza",
      role: "Atendente de loja",
      photo,
      contact: "(85) 00000-0000",
      city: "Fortaleza, CE",
      email: "ana@example.com",
      skills:
        "Organização: 4/5\nAtendimento ao cliente: 5/5\nTrabalho em equipe",
      education: "Ensino médio completo\nCurso de atendimento ao cliente",
      experience:
        "Loja do Centro · 2022 a 2024\nAtendimento ao cliente e operação de caixa em loja de varejo.\n\nLoja da Praça · 2020 a 2022\nOrganização de prateleiras e auxílio ao público.",
      languages: "Português: 5/5",
      bio: "Experiência em atendimento e vendas no comércio de Fortaleza.",
      projects: "Organização da vitrine da loja para a campanha de fim de ano.",
      gallery: [photo],
      networks: "https://example.com",
    };
    window.sample = data;
    const long = {
      ...data,
      name: "Francisca Maria de Albuquerque e Silva ".repeat(3),
      role: "Assistente de gestão e planejamento de operações comerciais",
      experience:
        (
          "Atendimento ao público e organização de estoque. ".repeat(18) + "\n"
        ).repeat(9) + "TERMINOU",
      networks: "https://example.com/" + "x".repeat(245),
      skills: data.skills.repeat(9),
    };
    let pages = 0;
    for (let m of models) {
      for (const d of [data, long]) {
        let bytes = custom
          ? await printBytes(d, m, false, {
              color: "ocean",
              density: "compact",
              font: m.id % 2 ? "lora" : "inter",
              order: ["education", "experience", "bio", "projects"],
            })
          : await generate(d, m);
        let doc = await openPDF(bytes.slice()),
          text = "";
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i),
            items = (await page.getTextContent()).items;
          const boxes = [];
          for (const v of items) {
            if (!v.str.trim()) continue;
            const [x, y] = v.transform.slice(4);
            if (x < 0 || y < 14 || y + v.height > 843 || x + v.width > 596)
              throw Error(m.name + " fora da página: " + v.str);
            if (
              boxes.some(
                (b) =>
                  Math.min(b.right, x + v.width) - Math.max(b.x, x) > 1 &&
                  Math.min(b.top, y + v.height) - Math.max(b.y, y) > 1,
              )
            )
              throw Error(m.name + " sobreposição: " + v.str);
            boxes.push({ x, y, right: x + v.width, top: y + v.height });
            text += v.str;
          }
          pages++;
        }
        if (d === long && !text.includes("TERMINOU"))
          throw Error("Texto perdido " + m.name);
        if (d === data) {
          window.samples ??= [];
          let bin = "";
          for (let start = 0; start < bytes.length; start += 8192)
            bin += String.fromCharCode(...bytes.subarray(start, start + 8192));
          window.samples.push(btoa(bin));
          if (doc.numPages > 1) throw Error("Página inesperada " + m.name);
          const c = await raster(doc, 1, 0.48);
          window.thumbnails ??= [];
          window.thumbnails.push(c.toDataURL("image/jpeg", 0.8));
        }
        await doc.destroy();
      }
      if (m.id % 10 === 0) console.log("Modelo " + m.id);
    }
    console.log("Páginas A4 validadas: " + pages);
    for (let n = 0; n < 26; n++) {
      const html = site({ ...data, bio: "<script>alert(1)</script>" }, n);
      if (html.includes("<script>") || !html.includes(data.name))
        throw Error("Site " + n);
    }
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = 180;
    const cx = c.getContext("2d");
    cx.fillStyle = "white";
    cx.fillRect(0, 0, 800, 180);
    cx.font = "48px Arial";
    cx.fillStyle = "black";
    cx.fillText("Ana Souza Atendimento", 40, 95);
    const blob = await new Promise((resolve) => c.toBlob(resolve));
    const result = await read(
      new File([blob], "cv.png", { type: "image/png" }),
      () => {},
    );
    console.log("OCR: " + result);
    if (!result.includes("Souza")) throw Error("Falha de OCR");
  }, process.env.DOBLI_CUSTOM === "1");
  for (const [i, src] of (
    await page.evaluate(() => window.thumbnails)
  ).entries())
    fs.writeFileSync(
      "build/cv" + String(i).padStart(2, "0") + ".jpg",
      Buffer.from(src.split(",")[1], "base64"),
    );
  for (const [i, src] of (await page.evaluate(() => window.samples)).entries())
    fs.writeFileSync("build/model-" + i + ".pdf", Buffer.from(src, "base64"));
  for (const w of [320, 390, 1280]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (let n = 0; n < 26; n++) {
      const html = await page.evaluate(
        (n) => window.dobli.site(window.sample, n),
        n,
      );
      const t = await browser.newPage({ viewport: { width: w, height: 800 } });
      await t.setContent(html);
      assert.ok(
        await t.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "site " + n + " em " + w,
      );
      await t.close();
    }
  }
  console.log("78 combinações de tela e site validadas.");
} finally {
  await browser.close();
  execFileSync(process.execPath, ["build.mjs"]);
}
