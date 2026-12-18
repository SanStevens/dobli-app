import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const proc = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: 17897, DOBLI_DATA: "build/test-sites" },
});
const origin = "http://127.0.0.1:17897";
try {
  await new Promise((r) => setTimeout(r, 500));
  const html = "<!doctype html><title>Teste</title>";
  const { id, token } = await (
    await fetch(origin + "/sites", { method: "POST", body: html })
  ).json();
  const url = origin + "/s/" + id;
  assert.equal(await (await fetch(url)).text(), html);
  assert.equal((await fetch(url, { method: "DELETE" })).status, 403);
  assert.equal(
    (
      await fetch(url, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + token },
      })
    ).status,
    204,
  );
  assert.equal((await fetch(url)).status, 404);
  console.log("Publicação local e remoção validadas");
} finally {
  proc.kill();
}
