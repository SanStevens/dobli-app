import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { serve } from "./publication/worker.mjs";

import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
const db = new PGlite({ extensions: { pgcrypto } });
const alpha = "10000000-0000-4000-8000-000000000001",
  beta = "20000000-0000-4000-8000-000000000002",
  doc = "d".repeat(32);
async function as(role, owner = "") {
  await db.exec("reset role;set role " + role);
  await db.query("select set_config('app.owner',$1,false)", [owner]);
}
const run = async (sql, args = []) => (await db.query(sql, args)).rows;
const render = async (kind, slug) =>
  (
    await run("select public.dobli_read_publication($1,$2) body", [kind, slug])
  )[0].body;
const put = async (
  kind,
  rev,
  days,
  body,
  slug = "ana-maria",
  mode = "open",
  password = null,
) =>
  (
    await run("select public.dobli_publish($1,$2,$3,$4,$5,$6,$7,$8) revision", [
      doc,
      kind,
      slug,
      rev,
      days,
      body,
      mode,
      password,
    ])
  )[0].revision;
const takeDown = (rev) =>
  run("select public.dobli_withdraw('perfil','ana-maria',$1)", [rev]);
const list = () => run("select * from public.dobli_my_publications()");
const mock = async (_, q) => {
  const body = JSON.parse(q.body);
  assert.deepEqual(Object.keys(body).sort(), ["p_kind", "p_slug"]);
  return Response.json(await render(body.p_kind, body.p_slug));
};
const visit = (host, path = "/ana-maria") =>
  serve(
    new Request("https://" + host + ".kavri.site" + path),
    { DOBLI_PUBLIC_KEY: "sb_publishable_test" },
    mock,
  );
try {
  await db.exec(`create schema extensions;create extension pgcrypto schema extensions;create role authenticated;create role anon;create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
 insert into auth.users values ('${alpha}','a@example.test',now()),('${beta}','b@example.test',now());
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.owner',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 `);
  const base = await readFile(
    "supabase/migrations/20261219010000_confirmed_backups.sql",
    "utf8",
  );
  await db.exec(base.split("create policy")[0]);
  await db.exec(
    await readFile(
      "supabase/migrations/20261221190000_publications.sql",
      "utf8",
    ),
  );
  const h = "<!doctype html><title>Meu site</title>",
    pdf = btoa("%PDF-1.7\n%%EOF");
  await db.exec(
    `insert into dobli_private.publication_pilots values ('${alpha}'),('${beta}')`,
  );
  await as("authenticated", alpha);
  const first = await put("perfil", null, 30, h);
  await put("cv", null, 0, pdf);
  assert.equal((await list()).length, 2);
  assert.ok(!("content" in (await list())[0]));
  await assert.rejects(put("cv", null, 30, pdf, "admin"));
  await assert.rejects(put("cv", null, 31, pdf));
  await assert.rejects(put("perfil", first, 0, "texto"));
  await as("authenticated", beta);
  assert.deepEqual(await list(), []);
  await assert.rejects(put("perfil", first, 7, h));
  await assert.rejects(put("perfil", null, 7, h));
  await assert.rejects(takeDown(first));
  await as("anon");
  await assert.rejects(list());
  await assert.rejects(put("cv", null, 7, pdf));
  await assert.rejects(run("select * from dobli_private.publications"));
  assert.equal((await visit("dobli")).status, 404);
  assert.equal((await visit("cv", "/admin")).status, 404);
  const resp = await visit("perfil");
  assert.equal(resp.status, 200);
  assert.equal(await resp.text(), h);
  assert.match(
    resp.headers.get("Content-Security-Policy"),
    /script-src 'sha256-/,
  );
  assert.match(resp.headers.get("Cache-Control"), /no-store/);
  const cv = await visit("cv");
  assert.equal(cv.headers.get("content-type"), "application/pdf");
  assert.equal(await cv.text(), atob(pdf));
  const unlock = async (password) =>
    (
      await run(
        "select public.dobli_read_publication('perfil','ana-maria',$1) body",
        [password],
      )
    )[0].body;
  await as("authenticated", alpha);
  await assert.rejects(put("perfil", first, 7, h, "ana-maria", "set", "curta"));
  await assert.rejects(put("perfil", first, 7, h, "ana-maria", "keep"));
  const pass = "exemplo-ficticio-123";
  let lockedRev = await put("perfil", first, 7, h, "ana-maria", "set", pass);
  assert.equal((await list()).find((r) => r.kind === "perfil").protected, true);
  assert.ok(!("pass_hash" in (await list())[0]));
  await as("anon");
  assert.equal(await render("perfil", "ana-maria"), "locked");
  const gate = await visit("perfil");
  assert.match(await gate.text(), /Senha do link/);
  assert.equal(await unlock("errada"), "denied");
  assert.equal(await unlock(pass), h);
  for (let i = 0; i < 5; i++)
    assert.equal(await unlock("falha"), i < 4 ? "denied" : "limited");
  assert.equal(await unlock(pass), "limited");
  await db.exec(
    "reset role;update dobli_private.link_attempts set started=now()-interval '11 minutes'",
  );
  await as("anon");
  assert.equal(await unlock(pass), h);
  await as("authenticated", alpha);
  const kept = await put("perfil", lockedRev, 7, h, "ana-maria", "keep");
  assert.equal(await unlock(pass), h);
  lockedRev = await put("perfil", kept, 7, h, "ana-maria", "set", pass + "abc");
  assert.equal(await unlock(pass), "denied");
  assert.equal(await unlock(pass + "abc"), h);
  console.log(
    "Senha obrigatória, rotação, manutenção e bloqueio temporário OK",
  );
  const second = await put("perfil", lockedRev, 7, h + "Nova versão");
  assert.equal((await list()).find((r) => r.kind === "perfil").valid_days, 7);
  await assert.rejects(put("perfil", first, 7, h));
  await assert.rejects(takeDown(first));
  assert.equal(await render("perfil", "ana-maria"), h + "Nova versão");
  await takeDown(second);
  assert.equal((await visit("perfil")).status, 404);
  assert.equal(
    (await list()).find((r) => r.kind === "perfil").status,
    "removed",
  );
  await db.exec(
    "reset role; update dobli_private.publications set expires_at=now()-interval '1 day' where kind='cv';",
  );
  assert.equal((await visit("cv")).status, 404);
  await db.exec("delete from auth.users where id='" + alpha + "'");
  assert.equal(
    (
      await run(
        "select 1 from dobli_private.publications where content is not null or document_key is not null",
      )
    ).length,
    0,
  );
  await as("authenticated", beta);
  await assert.rejects(put("perfil", null, 30, h));
  await db.exec("reset role;delete from dobli_private.publication_pilots");
  await as("authenticated", beta);
  await assert.rejects(put("cv", null, 7, pdf, "fora-do-piloto"), /pilot_only/);
  await db.exec(
    "reset role;insert into dobli_private.publication_pilots values ('" +
      beta +
      "')",
  );
  await as("authenticated", beta);
  const insertDoc = async (i) =>
    run("select public.dobli_publish($1,'cv',$2,null,7,$3,'open',null)", [
      i.toString(16).padStart(32, "0"),
      "teste-" + i,
      pdf,
    ]);
  for (let i = 0; i < 8; i++) await insertDoc(i);
  await assert.rejects(insertDoc(8), /file_limit/);
  for (let i = 8; i < 24; i++) {
    const first = (await list()).find((r) => r.status === "live");
    await run("select public.dobli_withdraw('cv',$1,$2)", [
      first.slug,
      first.revision,
    ]);
    await insertDoc(i);
  }
  await assert.rejects(insertDoc(24), /address_limit/);
  console.log("Acesso ao piloto, limites de 8 documentos e 24 endereços OK");
  await db.exec("reset role;update auth.users set email_confirmed_at=null");
  await as("authenticated", beta);
  await assert.rejects(put("cv", null, 7, pdf, "novo-perfil"));
  console.log(
    "Postgres local e leitor público · contas, validade, conflitos, remoção e endereço reservado OK",
  );
} finally {
  await db.close();
}
