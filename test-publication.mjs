import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { serve } from "./publication/worker.mjs";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--no-sandbox"],
});
const email = "privado@example.org";
async function test(kind, online) {
  const label = (online ? "stage" : "local") + "-" + kind;
  const web = kind === "perfil",
    width = online ? 390 : 320;
  const p = await browser.newPage({
    viewport: { width, height: online ? 844 : 665 },
    hasTouch: true,
    reducedMotion: online ? "no-preference" : "reduce",
  });
  p.setDefaultTimeout(9000);
  const errors = [],
    sent = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let row;
  const hit = (a) =>
    p
      .locator('[data-action="' + a + '"]')
      .first()
      .click();
  const step = (a) =>
    p.locator('.publication [data-action="' + a + '"]').click();
  const phase = (s) =>
    p.waitForSelector('.publication[data-phase="' + s + '"]');
  const shot = async (s) => {
    assert(
      await p
        .locator(".publication .pubScroll")
        .evaluate((x) => x.scrollWidth <= x.clientWidth + 1),
    );
    await p.screenshot({ path: "/tmp/d12-" + label + "-" + s + ".png" });
  };
  await p.route(/^https?:/, async (r) => {
    const req = r.request(),
      path = new URL(req.url()).pathname.split("/").pop();
    const ok = (json) => r.fulfill({ json });
    if (!online) {
      errors.push(path);
      return r.abort();
    }
    if (path === "dobli_publication_pilot") return ok(true);
    if (path === "settings") return ok({});
    if (path === "token")
      return ok({
        access_token: "mock",
        refresh_token: "mock2",
        expires_in: 3600,
        token_type: "bearer",
        user: { email, id: "alpha", email_confirmed_at: "2026-12-01" },
      });
    if (path === "dobli_backups") return ok([]);
    if (path === "dobli_my_publications") return ok(row ? [row] : []);
    if (path === "dobli_publish" || path === "dobli_withdraw") {
      const q = req.postDataJSON();
      sent.push(q);
      assert.equal(q.p_revision, row?.revision || null);
      if (path === "dobli_publish") {
        assert.equal(q.p_days, 7);
        assert.equal(q.p_slug, "ana-arte");
        assert.equal(q.p_kind, kind);
        assert.match(q.p_document, /^[a-f0-9]{32}$/);
        assert.deepEqual(Object.keys(q).sort(), [
          "p_access",
          "p_content",
          "p_days",
          "p_document",
          "p_kind",
          "p_password",
          "p_revision",
          "p_slug",
        ]);
        assert.equal(
          q.p_access,
          web ? (sent.length === 1 ? "set" : "keep") : "open",
        );
        assert.equal(
          q.p_password,
          web && sent.length === 1 ? "exemplo-teste-123" : null,
        );
        assert(!q.p_content.includes("exemplo-teste-123"));
        row = {
          protected: web,
          kind,
          slug: q.p_slug,
          valid_days: q.p_days,
          document_key: q.p_document,
          revision: "rev" + sent.length,
          status: "live",
          changed_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 7 * 864e5).toISOString(),
        };
      } else
        row = { ...row, status: "removed", revision: "rev3", expires_at: null };
      return ok(row.revision);
    }
    errors.push(path);
    return r.abort();
  });
  async function accessStep() {
    await phase("access");
    if (web && !sent.length) {
      await p.check(".publication [name=access][value=set]");
      await step("checkAccess");
      assert.match(await p.innerText(".publication [role=alert]"), /12/);
      await p.fill("#pubPass", "exemplo-teste-123");
      await p.fill("#pubAgain", "exemplo-teste-123");
      assert.equal(await p.innerText(".publication [role=alert]"), "");
      await shot("access");
    } else if (web)
      assert(await p.isChecked(".publication [name=access][value=keep]"));
    await step("checkAccess");
  }
  try {
    await p.goto(
      pathToFileURL(online ? "build/online/index.html" : "build/index.html")
        .href,
    );
    await hit("home");
    if (online) {
      await hit("hub");
      await hit("cloud");
      await p.fill("#mail", email);
      await p.fill("#pass", "mock");
      await hit("auth:login");
      await p.waitForSelector("[data-action=myPublications]");
      await hit("back");
      await hit("back");
    }
    await hit(web ? "portfolio" : "cv");
    await hit("write");
    await hit("example");
    await hit("suggest");
    await hit("accept");
    await p.fill("[data-field=name]", "Ana Araújo");
    await hit("role:Atendente de loja");
    await hit("details");
    await p.fill("[data-field=email]", email);
    await p.fill("[data-field=bio]", "Meu percurso profissional");
    await hit("social");
    await hit("models");
    await p.waitForSelector(web ? "#preview iframe" : "#preview canvas");
    await hit("export");
    await hit(web ? "publish" : "online");
    await hit("prepareOnline");
    await phase("address");
    assert.equal(await p.inputValue("#pubSlug"), "ana-araujo");
    await shot("slug");
    await p.fill("#pubSlug", "admin");
    await step("fields");
    await phase("address");
    assert.match(await p.innerText(".publication [role=alert]"), /outro/);
    await p.fill("#pubSlug", "ana-arte");
    await p.locator(".publication [name=days][value='7']").check();
    await step("fields");
    await phase("fields");
    assert.equal(await p.isChecked(".publication [name=email]"), false);
    await shot("fields");
    await step("preview");
    if (online) await accessStep();
    await p.waitForSelector(".publication [data-action=approve]:enabled");
    await shot("preview");
    if (!web) {
      await step("zoomPdf");
      assert(
        await p
          .locator(".pubPreview")
          .evaluate((x) => x.scrollWidth > x.clientWidth * 2),
      );
      await step("zoomPdf");
    }
    if (web) {
      const html = await p.getAttribute(".pubPreview iframe", "srcdoc");
      assert(!html.includes("privado"));
      assert(html.includes("Ana Araújo"));
    }
    await step("edit");
    await phase("fields");
    await step("preview");
    if (online) await accessStep();
    await p.waitForSelector(".publication [data-action=approve]:enabled");
    assert.equal(sent.length, 0);
    await step("approve");
    if (!online) {
      await p.waitForSelector(".publication", { state: "detached" });
      assert.match(await p.innerText(".proposed"), /ana-arte/);
      assert.equal(await p.locator("#qr").count(), 0);
      await hit("back");
      assert.equal(
        await p.innerText(".displayLink"),
        kind + ".kavri.site/ana-arte",
      );
      await p.waitForFunction(() =>
        document.querySelector("#saveStatus").textContent.includes("Salvo"),
      );
      await p.reload();
      await hit("home");
      await p.locator(".resume button").tap();
      await hit(web ? "publish" : "online");
      await hit("prepareOnline");
      await phase("address");
      assert.equal(await p.inputValue("#pubSlug"), "ana-arte");
      assert.equal(
        await p.isChecked(".publication [name=days][value='7']"),
        true,
      );
      await step("close");
      assert.equal(sent.length, 0);
    } else {
      const confirm = () =>
        p.locator("dialog:not(.publication) button.primary").click();
      await p.locator("dialog:not(.publication) button:last-child").click();
      assert.equal(sent.length, 0);
      await step("approve");
      await confirm();
      await phase("detail");
      await p.waitForSelector(".pubQR[src]");
      assert.equal(sent.length, 1);
      await shot("qr");
      const qr = await p.locator(".pubQR").boundingBox();
      const effect = await p.locator(".pubLead").boundingBox();
      assert(effect.y + effect.height <= qr.y);
      assert(
        await p
          .locator(".pubQR")
          .evaluate((el) => el.complete && el.naturalWidth > 0),
      );
      const out = sent[0].p_content;
      if (web) {
        assert(!out.includes("privado"));
        assert.match(out, /^<!doctype html>/i);
      } else assert.equal(atob(out).slice(0, 5), "%PDF-");
      const response = await serve(
        new Request("https://" + kind + ".kavri.site/ana-arte"),
        { DOBLI_PUBLIC_KEY: "sb_publishable_test" },
        async () => Response.json(out),
      );
      assert.equal(response.status, 200);
      if (web) {
        const visitor = await browser.newPage();
        const issues = [];
        visitor.on("console", (m) => {
          if (m.type() === "error") issues.push(m.text().slice(0, 120));
        });
        await visitor.route("**/*", (r) =>
          r.fulfill({
            status: 200,
            headers: Object.fromEntries(response.headers),
            body: out,
          }),
        );
        await visitor.goto("https://perfil.kavri.site/ana-arte");
        assert.match(await visitor.innerText("body"), /Ana Araújo/);
        assert.deepEqual(issues, []);
        await visitor.close();
      }
      await step("close");
      await p.waitForSelector(".publication", { state: "detached" });
      assert.match(await p.innerText(".proposed"), /ana-arte/);
      await hit("back");
      assert.equal(
        await p.innerText(".displayLink"),
        kind + ".kavri.site/ana-arte",
      );
      await hit("prepareOnline");
      await phase("detail");
      await step("address");
      assert.equal(await p.inputValue("#pubSlug"), "ana-arte");
      assert(await p.locator("#pubSlug").evaluate((n) => n.readOnly));
      await step("fields");
      await step("preview");
      if (online) await accessStep();
      await step("approve");
      await confirm();
      await phase("detail");
      assert.equal(sent.length, 2);
      await step("withdraw");
      await p.locator("dialog:not(.publication) button:last-child").click();
      assert.equal(sent.length, 2);
      await step("withdraw");
      await confirm();
      await p.waitForSelector(
        '.publication[data-phase=detail] h2:has-text("Fora do ar")',
      );
      assert.equal(sent.length, 3);
      assert.equal(await p.locator(".pubQR").count(), 0);
      await step("close");
      await p.waitForSelector(".publication", { state: "detached" });
      assert.match(await p.innerText(".linkMeta"), /Fora do ar/);
    }
    assert.deepEqual(errors, []);
    console.log(label, "OK");
  } catch (e) {
    console.error(label, errors, (await p.innerText("body")).slice(-420));
    await p.screenshot({ path: "/tmp/d12-err.png" });
    throw e;
  } finally {
    await p.close();
  }
}
try {
  for (const online of [false, true])
    for (const kind of ["cv", "perfil"]) await test(kind, online);
} finally {
  await browser.close();
}
