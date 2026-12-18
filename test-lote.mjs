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
    return Array.from({ length: 10 }, (_, i) => window.dobli.site(d, 16 + i));
  });
  for (const [i, s] of sites.entries()) {
    fs.writeFileSync(dir + "/" + i + ".html", s);
    const p = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.setContent(s);
    await p.evaluate(() => document.fonts.ready);
    const shot = (k) =>
      p.screenshot({ path: dir + "/" + i + "-" + k + ".jpg", quality: 83 });
    await shot("desktop");
    const check = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + i + " " + p.viewportSize().width,
      );
    await check();
    await p.locator("header nav a").last().hover();
    await shot("hover");
    for (const a of await p.locator("header nav a").all()) {
      await a.click();
      assert.ok(
        await a.evaluate((a) => {
          let r = document.querySelector(a.hash).getBoundingClientRect();
          return r.top < innerHeight && r.bottom > 0;
        }),
      );
    }
    await p.locator("#projetos").evaluate((el) => el.scrollIntoView());
    await shot("work");
    await p.locator(".zoom").first().click();
    await p.locator("dialog img").waitFor();
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.locator(".viewer output").innerText(), "2 / 4");
    await p.keyboard.press("Escape");
    if (i === 0) {
      await p.locator("[data-resume]").first().click();
      await p.locator("dialog .resume").waitFor();
      await p.locator("[data-close]").click();
    }
    for (const width of [320, 390, 768, 1024]) {
      await p.setViewportSize({ width, height: 844 });
      await p.evaluate(() => scrollTo(0, 0));
      await check();
      if (width === 390) {
        await shot("mobile");
        await p.click("[data-menu]");
        await shot("menu");
        await p.click('header a[href="#projetos"]');
        assert.equal(await p.locator("header nav").isVisible(), false);
      }
    }
    assert.deepEqual(errors, []);
    console.log("OK", i + 1);
    await p.close();
  }
} finally {
  await browser.close();
  execFileSync(process.execPath, ["build.mjs"]);
}
