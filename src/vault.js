// Keep device keys separate from the document store. Browsers persist a
// non-exportable CryptoKey, native builds keep the key in Expo SecureStore.
const bytes = new TextEncoder();
const algorithm = { name: "AES-GCM", length: 256 };
const device = globalThis.window?.ReactNativeWebView;
let db,
  next = 0;
const calls = new Map();
if (device)
  window.dobliSecureReply = (id, value, failed) => {
    calls.get(id)?.(value, failed);
    calls.delete(id);
  };
function nativeSecret(op, key, value) {
  return new Promise((resolve, reject) => {
    const id = ++next;
    const timer = setTimeout(() => {
      calls.delete(id);
      reject(Error("secure storage"));
    }, 10000);
    calls.set(id, (v, bad) => {
      clearTimeout(timer);
      bad ? reject(Error("secure storage")) : resolve(v);
    });
    device.postMessage(
      JSON.stringify({ action: "secure", id, data: { op, key, value } }),
    );
  });
}
function store() {
  return (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("dobli-device", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("vault");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch((error) => {
    db = undefined;
    throw error;
  }));
}
async function slot(op, key, value) {
  if (device) return nativeSecret(op, key, value);
  const conn = await store();
  return new Promise((resolve, reject) => {
    const tx = conn.transaction(
      "vault",
      op === "read" ? "readonly" : "readwrite",
    );
    const s = tx.objectStore("vault");
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error);
    if (op === "remove") s.delete(key);
    else if (op === "set") s.put(value, key);
    else {
      const find = s.get(key);
      find.onsuccess = () => {
        result = find.result;
        if (op === "ensure" && !result) {
          try {
            s.add((result = value), key);
          } catch (error) {
            reject(error);
            tx.abort();
          }
        }
      };
    }
  });
}
function encode(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 16384)
    s += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(s);
}
function decode(s) {
  const raw = atob(s),
    out = new Uint8Array(raw.length);
  for (let i = 0; i < out.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
async function getKey(name) {
  const old = await slot("read", name);
  if (device) {
    const raw =
      old ||
      (await slot(
        "ensure",
        name,
        encode(crypto.getRandomValues(new Uint8Array(32))),
      ));
    return crypto.subtle.importKey("raw", decode(raw), algorithm, false, [
      "encrypt",
      "decrypt",
    ]);
  }
  return (
    old ||
    slot(
      "ensure",
      name,
      await crypto.subtle.generateKey(algorithm, false, ["encrypt", "decrypt"]),
    )
  );
}
export function cipher(scope) {
  const keyName = "dobli.v1." + scope;
  let key;
  const get = () =>
    (key ??= getKey(keyName).catch((error) => {
      key = undefined;
      throw error;
    }));
  const spec = (iv, tag) => ({
    name: "AES-GCM",
    iv,
    additionalData: bytes.encode(JSON.stringify([keyName, tag])),
  });
  return {
    async seal(data, tag) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = await crypto.subtle.encrypt(
        spec(iv, tag),
        await get(),
        bytes.encode(JSON.stringify(data)),
      );
      return { sealed: 1, iv: encode(iv), body: encode(new Uint8Array(body)) };
    },
    async open(data, tag) {
      if (data?.sealed !== 1) throw Error("Formato protegido inválido");
      const raw = await crypto.subtle.decrypt(
        spec(decode(data.iv), tag),
        await get(),
        decode(data.body),
      );
      return JSON.parse(new TextDecoder().decode(raw));
    },
  };
}
const auth = cipher("login");
export async function rememberSession(refresh) {
  if (!refresh) return slot("remove", "dobli.session");
  return slot(
    "set",
    "dobli.session",
    JSON.stringify(await auth.seal(refresh, "refresh")),
  );
}
export async function savedSession() {
  const v = await slot("read", "dobli.session");
  return v ? auth.open(JSON.parse(v), "refresh") : null;
}
export function protect(raw, scope) {
  const c = cipher("space." + scope);
  async function put(task) {
    const { id, record, images } = task,
      version = record.version;
    return raw({
      ...task,
      record: { id, version, ...(await c.seal(record, [id, version])) },
      images: images ? await c.seal(images, [id, "media"]) : undefined,
    });
  }
  return async (task) => {
    if (task.op === "put") return put(task);
    if (task.op === "load") {
      const v = await raw(task);
      return v ? c.open(v, [task.id, "media"]) : null;
    }
    if (task.op !== "list") return raw(task);
    // Upgrade one row and its media in the same compare-and-swap transaction.
    for (let attempt = 0; ; attempt++) {
      const result = [];
      try {
        for (const row of await raw(task)) {
          const { id, version } = row;
          if (row.sealed) result.push(await c.open(row, [id, version]));
          else {
            const images = await raw({ op: "load", id, expected: version });
            const record = { ...row, version: version + 1 };
            await put({ op: "put", id, expected: version, record, images });
            result.push(record);
          }
        }
        return result;
      } catch (e) {
        if (attempt > 0 || e.message !== "conflict") throw e;
      }
    }
  };
}
