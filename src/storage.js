import { protect } from "./vault";
// Both adapters commit the document and its changed pictures atomically.
function browserStorage(scope) {
  const db = new Promise((resolve, reject) => {
    const req = indexedDB.open(
      scope ? "dobli-editor-" + scope : "dobli-editor",
      1,
    );
    req.onupgradeneeded = () => {
      for (const k of ["docs", "media"]) req.result.createObjectStore(k);
    };
    req.onblocked = req.onerror = () => reject(Error("open"));
    req.onsuccess = () => resolve(req.result);
  });
  return async ({ op, id, record, images, expected }) => {
    const connection = await db;
    return new Promise((resolve, reject) => {
      const tx = connection.transaction(
        ["docs", "media"],
        op === "list" || op === "load" ? "readonly" : "readwrite",
      );
      const docs = tx.objectStore("docs"),
        media = tx.objectStore("media");
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error || Error("save"));
      if (op === "clear") {
        docs.clear();
        media.clear();
        return;
      }
      const req = op === "list" ? docs.getAll() : docs.get(id);
      req.onsuccess = () => {
        if (op === "list") {
          result = req.result;
          return;
        }
        if ((req.result?.version ?? 0) !== expected) {
          reject(Error("conflict"));
          tx.abort();
          return;
        }
        if (op === "load") {
          const im = media.get(id);
          im.onsuccess = () => (result = im.result);
          return;
        }
        if (op === "delete") {
          docs.delete(id);
          media.delete(id);
          return;
        }
        try {
          docs.put(record, id);
          if (images) media.put(images, id);
        } catch (error) {
          // A synchronous media failure must not commit just the text.
          reject(error);
          tx.abort();
        }
      };
    });
  };
}
let seq = 0;
function nativeStorage(scope) {
  const pending = new Map();
  window.dobliReply = (id, error, value) => {
    pending.get(id)?.(error, value);
    pending.delete(id);
  };
  return (data) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject(Error("timeout"));
      }, 20000);
      pending.set(id, (error, value) => {
        clearTimeout(timeout);
        error ? reject(Error(error)) : resolve(value);
      });
      window.ReactNativeWebView.postMessage(
        JSON.stringify({ action: "storage", id, data: { ...data, scope } }),
      );
    });
}
export function storage(scope = "") {
  const run = protect(
    window.ReactNativeWebView ? nativeStorage(scope) : browserStorage(scope),
    scope,
  );
  let tail = Promise.resolve();
  return (task) => {
    const job = tail.then(() => run(task));
    tail = job.catch(() => {});
    return job;
  };
}
