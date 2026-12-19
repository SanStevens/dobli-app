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
for (const conn of databases.values()) conn.close();
console.log("OK SQLite, mídia, versionamento, conflito e remoção");
