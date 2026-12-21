import { storageError } from "./src/storage-error.mjs";
import { DatabaseSync } from "node:sqlite";
import { sqliteAdapter } from "./src/sqlite.mjs";
import assert from "node:assert/strict";
const db = new DatabaseSync(":memory:");
const databases = new Map([["dobli.db", db]]);
const open = async (name) => {
  if (!databases.has(name)) databases.set(name, new DatabaseSync(":memory:"));
  return connection(databases.get(name));
};
const connection = (db) => ({
  execAsync: (sql) => db.exec(sql),
  getAllAsync: (sql, ...args) => db.prepare(sql).all(...args),
  getFirstAsync: (sql, ...args) => db.prepare(sql).get(...args),
  runAsync: (sql, ...args) => db.prepare(sql).run(...args),
  async withExclusiveTransactionAsync(fn) {
    db.exec("BEGIN");
    try {
      await fn(this);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  },
});
const id = "test",
  images = { gallery: ["a".repeat(2800000)] };
const request = sqliteAdapter(open);
await request({
  id,
  op: "put",
  record: { id, version: 1 },
  expected: 0,
  images,
});
await request({ id, op: "put", record: { id, version: 2 }, expected: 1 });
const read = sqliteAdapter(open);
assert.deepEqual(await read({ op: "load", id, expected: 2 }), images);
await assert.rejects(read({ op: "delete", id, expected: 1 }), /conflict/);
assert.deepEqual(await read({ op: "list" }), [{ id, version: 2 }]);
await read({ op: "delete", id, expected: 2 });
assert.equal(db.prepare("SELECT COUNT(*) n FROM media").get().n, 0);
assert.deepEqual(await read({ op: "list" }), []);
for (const scope of ["", "alpha", "beta"]) {
  await read({
    scope,
    id,
    op: "put",
    expected: 0,
    record: { id, version: 1, scope },
    images: { gallery: [scope] },
  });
}
await read({ scope: "alpha", op: "clear" });
assert.deepEqual(await read({ scope: "alpha", op: "list" }), []);
for (const scope of ["", "beta"]) {
  assert.deepEqual(await read({ scope, op: "list" }), [
    { id, version: 1, scope },
  ]);
  assert.deepEqual(await read({ scope, op: "load", expected: 1, id }), {
    gallery: [scope],
  });
}
// Raise a disk error after replacing the row and the first media chunk.
const full = sqliteAdapter(async (name) => {
  const adapter = await open(name);
  const run = adapter.runAsync;
  adapter.runAsync = (sql, ...args) => {
    if (sql.startsWith("INSERT INTO media") && args[1] === 256000)
      throw Error("SQLITE_FULL: database or disk is full");
    return run(sql, ...args);
  };
  return adapter;
});
await assert.rejects(
  full({ id, op: "put", expected: 1, record: { id, version: 2 }, images }),
  (error) => storageError(error) === "quota",
);
assert.deepEqual(await read({ op: "list" }), [{ id, version: 1, scope: "" }]);
assert.deepEqual(await read({ op: "load", id, expected: 1 }), {
  gallery: [""],
});
assert.equal(storageError(new Error("conflict")), "conflict");
assert.equal(storageError(new Error("SQLITE_BUSY")), "error");
let attempts = 0;
const reopen = sqliteAdapter(async (name) => {
  if (++attempts === 1) throw Error("SQLITE_FULL");
  return open(name);
});
await assert.rejects(reopen({ op: "list" }), /SQLITE_FULL/);
assert.equal((await reopen({ op: "list" })).length, 1);
console.log("OK SQLite sem espaço durante mídia e reabertura após falha");
for (const conn of databases.values()) conn.close();
console.log("OK SQLite, mídia, versionamento, conflito e remoção");
