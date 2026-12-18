import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
execFileSync(process.execPath, ["build.mjs"], {
  env: { ...process.env, TEST_MODE: "1" },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ["--no-sandbox"],
});
try {
  const dir = "build/lote";
  fs.mkdirSync(dir, { recursive: true });
  const editor = await browser.newPage();
  await editor.goto(pathToFileURL(process.cwd() + "/build/index.html").href);
  const sites = await editor.evaluate(() => {
    function poster(n) {
      const c = document.createElement("canvas");
      c.width = 680;
      c.height = 600;
      const g = c.getContext("2d"),
        pal = ["#0FA36B", "#FF6B4A", "#FFF8EC", "#12211B", "#E3F5EC"];
      g.fillStyle = pal[n % 5];
      g.fillRect(0, 0, 680, 600);
      for (let j = 0; j < 5; j++) {
        g.fillStyle = pal[(n + j + 1) % 5];
        g.beginPath();
        g.arc(
          330 + Math.cos(n + j) * 150,
          278 + Math.sin(n + j) * 130,
          210 - 26 * j,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
      g.fillStyle = "#fff8ec";
      g.font = "bold 32px sans-serif";
      g.fillText(n ? "Estudo " + n : "LM", 30, 558);
      return c.toDataURL("image/jpeg", 0.82);
    }
    const d = {
      name: "Lia Martins",
      city: "Fortaleza, CE",
      role: "Designer de marcas",
      bio: "Crio identidades visuais para pequenos negócios, do primeiro esboço à embalagem.",
      experience:
        "Estúdio independente · 2024 a 2026\nDesigner assistente · 2022 a 2024",
      education: "Design gráfico · 2022",
      skills: "Identidade visual, Direção de arte, Embalagem, Ilustração",
      projects: "Café da Serra\nFeira do Mar\nAteliê das Flores\nCasa de Papel",
      photo: poster(0),
      gallery: [1, 2, 3, 4].map(poster),
      email: "lia@example.com",
    };
    return Array.from({ length: 26 }, (_, i) => window.dobli.site(d, i));
  });
  fs.writeFileSync("build/showroom.json", JSON.stringify(sites));
  for (const [id, html] of sites.entries()) {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(3200);
    await p.setContent(html);
    await p.evaluate(() => document.fonts.ready);
    if (id === 5) await p.click('[data-open="fotos"]');
    if (id === 11) await p.click('[data-panel="fotos"]');
    const im = p.locator(".gallery img,.grid .zoom").first();
    await im.click();
    await p.locator("dialog.viewer[open]").waitFor();
    await p.click("[data-next]");
    assert.equal(await p.locator(".viewer output").innerText(), "2 / 4");
    await p.keyboard.press("ArrowLeft");
    assert.equal(await p.locator(".viewer output").innerText(), "1 / 4");
    await p.click("[data-exit]");
    assert.equal(await p.locator("dialog[open]").count(), 0);
    if (id === 5) await p.click("#fotos [data-control=close]");
    if (id === 5) await p.click('.desk [data-open="sobre"]');
    if (id === 11) await p.click('[data-panel="sobre"]');
    await p.locator(".spotlight").first().click();
    await p.locator("dialog.viewer[open]").waitFor();
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
    for (const width of [320, 390, 768, 1440]) {
      await p.setViewportSize({ width, height: 844 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "width " + width + " id " + id,
      );
    }
    assert.deepEqual(errors, []);
    console.log(id, "OK");
    await p.close();
  }
} finally {
  await browser.close();
  execFileSync(process.execPath, ["build.mjs"]);
}
