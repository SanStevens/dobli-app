import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { checkField, mask, tidy, validEmail } from "./src/smart.mjs";
import { styleSelection } from "./src/emphasis.mjs";
import { formats } from "./src/writing.mjs";
import { reviewItems } from "./src/text.mjs";
import { reportFor } from "./src/document-review.mjs";

for (const [raw, want] of [
  ["11987654321", "(11) 98765-4321"],
  ["1134567890", "(11) 3456-7890"],
  ["5598987654321", "+55 (98) 98765-4321"],
  ["55987654321", "(55) 98765-4321"],
  ["+14155552671", "+1 415 555 2671"],
]) {
  const formatted = mask("contact", raw);
  assert.equal(formatted, want);
  assert.equal(checkField("contact", formatted).valid, true, formatted);
  assert.equal(mask("contact", formatted), formatted);
}
for (const s of ["00987654321", "10987654321", "1198", "telefone"])
  assert(checkField("contact", s).issue);
assert.equal(mask("start", "2026"), "2026");
assert.equal(mask("end", "082025"), "08/2025");
assert.equal(mask("cep", "01001000"), "01001-000");
assert(checkField("end", "09/2024", "11/2024").issue);
assert(checkField("end", "13/2025").issue);
assert.equal(checkField("name", "ana  DA silva").proposal, "Ana da Silva");
assert.equal(checkField("city", "santa ines ma").proposal, "Santa Inês – MA");
assert.equal(
  checkField("networks", "@ana\ninstagram.com/ana").proposal,
  "https://instagram.com/ana",
);
assert(
  checkField("networks", "linkedin.com/in/ana", "www.linkedin.com/in/ana/")
    .issue,
);
assert(checkField("linkedin", "https://linkedin.com.falso.org/in/teste").issue);
assert.equal(
  tidy("  loja   de  roupas  ,  vendas!!  \n\n\n caixas"),
  "Loja de roupas, vendas!\n\nCaixas",
);
assert(validEmail("ana+teste@exemplo.com.br"));
for (const s of [
  "a@b",
  "a..b@example.com",
  "a@example..com",
  " @example.org",
  "m@-example.org",
  "aa@@example.org",
])
  assert(!validEmail(s));
assert(
  reviewItems({ education: "31/02/2024" }).some(
    (x) => x.code === "invalidDate",
  ),
);
assert(
  reportFor({
    data: {
      education: "Técnico em informática",
      courses: "Técnico em informática",
    },
  }).items.some((x) => x.msg.includes("também aparece")),
);
const plain =
  "trabalhei na loja exemplo atendia os clientes organizava os produtos e ficava no caixa";
assert.equal(
  formats(plain).list,
  "Loja Exemplo\n• Atendimento ao cliente\n• Organização de produtos\n• Operação de caixa",
);
assert(!formats("nunca " + plain));
assert.equal(
  styleSelection("venda\ncaixa", 0, 11, "number")[2],
  "1. venda\n2. caixa",
);
console.log("OK máscaras, sugestões, datas, repetições e texto local");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
try {
  for (const kind of ["cv", "portfolio"]) {
    const p = await browser.newPage({
      viewport: { width: kind === "cv" ? 360 : 320, height: 750 },
      offline: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    p.on("request", (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    const hit = (a) =>
      p
        .locator('[data-action="' + a + '"]')
        .first()
        .tap();
    const field = (k) => p.locator('[data-field="' + k + '"]');
    const help = (key, title) =>
      p.locator('[data-for="' + key + '"] button[title="' + title + '"]').tap();
    const op = (name) =>
      p
        .locator(".typeSheet [data-do=" + name + "]")
        .first()
        .tap();
    const shot = async (name) => {
      assert.deepEqual(
        await p.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll(
              ".typeSheet,.typeScroll,.fieldHelp:not([hidden])",
            ),
          ]
            .filter((e) => e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.className),
        ),
        [],
      );
      if (process.env.SHOTS)
        await p.screenshot({
          path: "/tmp/dobli-" + kind + "-" + name + ".png",
        });
    };
    await p.goto(pathToFileURL("build/index.html").href);
    await hit("home");
    await hit(kind);
    await hit("firstJob");
    await field("name").fill("ana da silva");
    await help("name", "Ver sugestão");
    await shot("nome");
    await p.getByText("Manter original", { exact: true }).last().tap();
    assert.equal(await field("name").inputValue(), "ana da silva");
    await help("name", "Ver sugestão");
    await op("edit");
    await p.fill(".typeSheet textarea", "Ana da Silva");
    await op("apply");
    await field("name").press("Enter");
    assert(await field("role").evaluate((e) => e === document.activeElement));
    await field("role").fill("Designer");
    await hit("details");
    await hit("record:experience:new:");
    const start = p.locator(".recordForm [name=start]");
    await start.pressSequentially("032024");
    assert.equal(await start.inputValue(), "03/2024");
    await p.fill(".recordForm [name=end]", "022024");
    await p.locator(".recordForm [name=description]").fill(plain);
    assert.match(await p.innerText(".recordForm [data-for=end]"), /antes/);
    await help("description", "Formatar");
    await op("list");
    await op("apply");
    assert.equal(
      await p.inputValue(".recordForm [name=description]"),
      formats(plain).list,
    );
    await p.click(".recordForm [data-close]");
    await field("email").fill("ana@gmial.com");
    await help("email", "Ver sugestão");
    await op("apply");
    assert.equal(await field("email").inputValue(), "ana@gmail.com");
    await field("email").fill("ana@example.org");
    const contact = field("contact");
    await contact.pressSequentially("11987654321");
    assert.equal(await contact.inputValue(), "(11) 98765-4321");
    await contact.evaluate((e) => e.setSelectionRange(11, 11));
    await contact.press("Backspace");
    assert.equal((await contact.inputValue()).replace(/\D/g, ""), "1198764321");
    await contact.fill("11987654321");
    await help("contact", "Limpar campo");
    await help("contact", "Desfazer limpeza");
    assert.equal(await contact.inputValue(), "(11) 98765-4321");
    await field("city").fill("santa ines ma");
    await shot("dados");
    await help("city", "Ver sugestão");
    await op("apply");
    await field("bio").fill("Atendimento\nVendas");
    await help("bio", "Formatar");
    const select = (s, e) =>
      p
        .locator(".typeSheet textarea")
        .evaluate((a, [s, e]) => a.setSelectionRange(s, e), [s, e]);
    await op("spacing");
    assert.equal(
      await p.inputValue(".typeSheet textarea"),
      "Atendimento\n\nVendas",
    );
    await op("undo");
    await select(0, 11);
    await op("bold");
    await op("undo");
    await op("redo");
    await select(16, 22);
    await op("italic");
    await shot("formatar");
    assert.equal(await p.innerText(".typeSample b"), "Atendimento");
    assert.equal(await p.innerText(".typeSample i"), "Vendas");
    await op("apply");
    await hit("social");
    await field("linkedin").fill("linkedin.com/in/ana");
    await help("linkedin", "Ver sugestão");
    await op("apply");
    await hit("models");
    await p.waitForSelector('#preview[aria-busy="false"]');
    if (kind === "portfolio") {
      await hit("visibility");
      await p.uncheck("dialog [name=email]");
      await p.locator("dialog .primary").tap();
      await p.waitForSelector('#preview[aria-busy="false"]');
    }
    await hit("export");
    for (const action of kind === "cv" ? ["pdf"] : ["html", "pdf"]) {
      const download = p.waitForEvent("download");
      await hit(action);
      const bytes = readFileSync(await (await download).path());
      if (action === "html") {
        const html = bytes.toString();
        assert(html.includes('href="tel:+5511987654321"'));
        assert(
          !html.includes("ana@example.org") &&
            !html.includes("ana%40example.org"),
        );
        assert(html.includes('font-weight:700">Atendimento</b>'));
        continue;
      }
      const doc = await getDocument({
        data: Uint8Array.from(bytes),
        useSystemFonts: true,
      }).promise;
      let content = "",
        uris = [];
      try {
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          content += (await page.getTextContent()).items
            .map((x) => x.str)
            .join("");
          uris.push(...(await page.getAnnotations()).map((x) => x.unsafeUrl));
        }
      } finally {
        await doc.destroy();
      }
      assert(
        content.includes("Atendimento") &&
          content.includes("Vendas") &&
          !content.includes("*"),
        content,
      );
      assert.equal(content.includes("ana@example.org"), kind === "cv");
      assert(uris.includes("tel:+5511987654321"), JSON.stringify(uris));
      assert(uris.includes("https://linkedin.com/in/ana"));
      assert.equal(uris.includes("mailto:ana@example.org"), kind === "cv");
    }
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      kind,
      "OK digitação, aceite, edição, recusa, links, privacidade e exportação offline",
    );
  }
} finally {
  await browser.close();
}
