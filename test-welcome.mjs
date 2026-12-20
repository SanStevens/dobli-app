import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const url = pathToFileURL(process.argv[2] || "build/index.html").href;
const errors = [];
const titles = [
  "Oi! Eu sou o Dobli.",
  "Escreve do seu jeito.",
  "Mostra pra todo mundo.",
];
async function run(reducedMotion, width) {
  const p = await browser.newPage({
    offline: true,
    viewport: { width, height: width === 320 ? 640 : 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion,
  });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (err) => errors.push(err.message));
  const button = (name) => p.getByRole("button", { name, exact: true });
  const step = async (i) => {
    await p.waitForSelector('main[data-screen="intro' + i + '"]');
    assert.equal(await p.locator("h1").innerText(), titles[i]);
    for (const label of ["Pular", "Continuar"])
      assert.equal(await button(label).count(), 1);
    assert.equal(await p.locator(".hero").count(), 0);
  };
  const home = async () => {
    await p.waitForSelector('main[data-screen="home"]');
    assert.equal(await p.locator(".hero").count(), 2);
  };
  await p.goto(url);
  for (let i = 0; i < 3; i++) {
    await step(i);
    // Wait in real time, across the end of multiple mascot animation cycles.
    await p.waitForTimeout(10000);
    await step(i);
    console.log(width, titles[i], "10 s sem avançar");
    await button("Continuar").tap();
  }
  await home();
  await p.locator('[data-action="cv"]').tap();
  await p.locator('[data-action="write"]').tap();
  await p.fill("#raw", "Trabalhei na loja");
  await p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
  for (let i = 0; i < 3; i++) {
    await p.reload();
    await step(0);
    await p.waitForTimeout(1400);
    for (let j = 0; j < i; j++) {
      await button("Continuar").tap();
      await step(j + 1);
    }
    if (i === 2) {
      await p.evaluate(() => window.goBack());
      await step(1);
      await button("Continuar").tap();
      await step(2);
    }
    await button("Pular").tap();
    await home();
    assert.equal(await p.locator(".resume button").count(), 1);
  }
  await p.locator(".resume button").tap();
  assert.equal(await p.inputValue("#raw"), "Trabalhei na loja");
  console.log(
    width,
    "Pular nas três etapas, Voltar, reabertura com rascunho e retomada OK",
  );
  await p.close();
}
try {
  await Promise.all([run("reduce", 320), run("no-preference", 390)]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
