import { chromium } from "playwright-core";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const profile = mkdtempSync(join(tmpdir(), "dobli-"));
const url = pathToFileURL(process.argv[2] || "build/index.html").href;
async function use(run, address = url) {
  const browser = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM,
    args: ["--no-sandbox"],
    reducedMotion: "reduce",
    offline: true,
  });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(8000);
    await p.goto(address);
    await p.getByRole("button", { name: "Pular", exact: true }).click();
    await run(p);
  } finally {
    await browser.close();
  }
}
const saved = (p) =>
  p.waitForFunction(
    () =>
      document.querySelector("#saveStatus")?.textContent ===
      "Salvo neste aparelho",
  );
try {
  await use(
    async (p) => {
      await p.click("[data-action=cv]");
      await p.click("[data-action=write]");
      await p.locator("#raw").pressSequentially("Atendimento e vendas");
      await saved(p);
    },
    process.env.DOBLI_PREVIOUS
      ? pathToFileURL(process.env.DOBLI_PREVIOUS).href
      : url,
  );
  await use(async (p) => {
    await p.click("[data-action=cv]");
    await p.click('[data-action^="open:"]');
    assert.equal(await p.inputValue("#raw"), "Atendimento e vendas");
    await saved(p);
    const tab = await p.context().newPage();
    await tab.goto(url);
    await tab.getByRole("button", { name: "Pular", exact: true }).click();
    await tab.click("[data-action=cv]");
    await tab.click('[data-action^="open:"]');
    await tab.fill("#raw", "Nova versão");
    await saved(tab);
    await p.fill("#raw", "Versão em conflito");
    await p.waitForSelector("#saveStatus.warning");
  });
  await use(async (p) => {
    await p.click("[data-action=cv]");
    await p.click('[data-action^="open:"]');
    assert.equal(await p.inputValue("#raw"), "Nova versão");
  });
  console.log("OK reinício de processo offline e conflito entre abas");
} finally {
  rmSync(profile, { recursive: true, force: true });
}
