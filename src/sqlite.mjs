export function sqliteAdapter(openDatabaseAsync) {
  const connections = new Map();
  async function init(scope) {
    const db = await openDatabaseAsync(
      scope ? "dobli-" + scope + ".db" : "dobli.db",
    );
    await db.execAsync(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS docs(id TEXT PRIMARY KEY, version INTEGER NOT NULL, record TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS media(id TEXT, part INTEGER, value TEXT, PRIMARY KEY(id,part));
 PRAGMA user_version=1;`);
    return db;
  }
  return async function localRequest({
    scope = "",
    op,
    id,
    expected,
    record,
    images,
  }) {
    if (scope && !/^[a-zA-Z0-9_-]{1,80}$/.test(scope)) throw Error("scope");
    if (!connections.has(scope)) {
      connections.set(
        scope,
        init(scope).catch((error) => {
          connections.delete(scope);
          throw error;
        }),
      );
    }
    const db = await connections.get(scope);
    if (op === "clear")
      return db.withExclusiveTransactionAsync(async (tx) => {
        await tx.runAsync("DELETE FROM media");
        await tx.runAsync("DELETE FROM docs");
      });
    if (op === "list")
      return (await db.getAllAsync("SELECT record FROM docs")).map((row) =>
        JSON.parse(row.record),
      );
    if (!id || !["load", "put", "delete"].includes(op)) throw Error("request");
    let result = null;
    await db.withExclusiveTransactionAsync(async (tx) => {
      const old = await tx.getFirstAsync(
        "SELECT version FROM docs WHERE id=?",
        id,
      );
      if ((old?.version ?? 0) !== expected) throw Error("conflict");
      if (op === "load") {
        const parts = await tx.getAllAsync(
          "SELECT value FROM media WHERE id=? ORDER BY part",
          id,
        );
        if (parts.length)
          result = JSON.parse(parts.map((x) => x.value).join(""));
        return;
      }
      if (images || op === "delete")
        await tx.runAsync("DELETE FROM media WHERE id=?", id);
      if (op === "delete") {
        await tx.runAsync("DELETE FROM docs WHERE id=?", id);
        return;
      }
      await tx.runAsync(
        "INSERT OR REPLACE INTO docs VALUES(?,?,?)",
        id,
        record.version,
        JSON.stringify(record),
      );
      if (images) {
        const data = JSON.stringify(images);
        for (let i = 0; i < data.length; i += 256000)
          await tx.runAsync(
            "INSERT INTO media VALUES(?,?,?)",
            id,
            i,
            data.slice(i, i + 256000),
          );
      }
    });
    return result;
  };
}
