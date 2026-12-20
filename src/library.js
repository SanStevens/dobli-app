import { createStore } from "zustand/vanilla";
import { storage } from "./storage";

const empty = () => ({
  items: [],
  trash: [],
  profile: null,
  files: [],
  texts: [],
  status: "loading",
  favorites: [],
  recent: [],
  quiet: false,
  large: false,
  contrast: false,
  speak: false,
  diagnostics: false,
  sync: {},
  scope: "",
});
export const shelf = createStore(empty);
let run,
  prefs,
  tail = Promise.resolve(),
  pending = 0,
  epoch = 0,
  failed = new Set();
const update = (state) => shelf.setState(state);
export const state = shelf.getState;
export const all = () => state().items;
const records = () =>
  [...all(), ...state().files, ...state().texts, state().profile].filter(
    Boolean,
  );
export const find = (id) => records().find((x) => x.id === id);
export const sorted = (kind) =>
  all()
    .filter((x) => x.portfolio === kind)
    .sort((a, b) => b.updated - a.updated);
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
export const generation = () => epoch;
export async function init(scope = "") {
  const token = ++epoch;
  update({ ...empty(), scope });
  await tail;
  if (token !== epoch) return;
  prefs = null;
  failed = new Set();
  pending = 0;
  try {
    run = storage(scope);
    const rows = await run({ op: "list" });
    if (token !== epoch) return;
    prefs = rows.find((x) => x.id === "prefs");
    update({
      items: rows.filter((x) => x.schema === 1 && !x.kind),
      trash: rows
        .filter((x) => x.schema === 1 && x.kind === "trash")
        .sort((a, b) => b.discardedAt - a.discardedAt),
      profile: rows.find((x) => x.kind === "profile") || null,
      files: rows.filter((x) => x.kind === "file"),
      texts: rows.filter((x) => x.kind === "text"),
      favorites: prefs?.favorites || [],
      recent: prefs?.recent || [],
      quiet: !!prefs?.quiet,
      large: !!prefs?.large,
      contrast: !!prefs?.contrast,
      speak: !!prefs?.speak,
      diagnostics: prefs?.diagnostics === true,
      sync: scope ? prefs?.sync || {} : {},
      status: "ready",
    });
  } catch {
    if (token === epoch) update({ status: "error" });
  }
}
function change(task) {
  const token = epoch,
    adapter = run;
  if (!adapter || state().status === "loading") return Promise.resolve(false);
  pending++;
  update({ status: "saving" });
  const job = tail
    .then(async () => {
      if (failed.has(task.id)) return false;
      try {
        await adapter(task);
        return true;
      } catch (e) {
        failed.add(task.id);
        if (token === epoch)
          update({ status: e.message === "conflict" ? "conflict" : "error" });
        return false;
      }
    })
    .finally(() => {
      if (token !== epoch) return;
      pending--;
      update({
        status: failed.size
          ? state().status === "conflict"
            ? "conflict"
            : "error"
          : pending
            ? "saving"
            : "saved",
      });
    });
  tail = job.then(() => {});
  return job;
}
const size = (x) => new Blob([JSON.stringify(x)]).size;
function install(record) {
  const { kind, id } = record;
  if (kind === "profile") update({ profile: record });
  else {
    const group =
      kind === "file" ? "files" : kind === "text" ? "texts" : "items";
    update({ [group]: [record, ...state()[group].filter((x) => x.id !== id)] });
  }
}
export function keep(snapshot, images, explicit = false) {
  const { id } = snapshot,
    old = find(id),
    expected = old?.version || 0,
    token = epoch;
  if (!old && discarded(id)) return Promise.resolve(false);
  const record = {
    ...snapshot,
    schema: 1,
    version: expected + 1,
    updated: Date.now(),
    mediaBytes: images ? size(images) : old?.mediaBytes || 0,
  };
  // Draft keystrokes are optimistic. Explicit saves appear only after commit.
  if (!explicit && !record.kind) install(record);
  return change({ op: "put", id, record, expected, images }).then((ok) => {
    if (ok && token === epoch && (explicit || record.kind)) install(record);
    return ok && token === epoch;
  });
}
export const discarded = (id) => state().trash.find((x) => x.id === id);

// The same encrypted media and archived photos stay attached to the row.
// Commit the version check before changing either visible collection.
export async function moveDraft(id, action) {
  const token = epoch;
  const moving = action === "trash";
  const get = () => (moving ? all().find((x) => x.id === id) : discarded(id));
  const old = get();
  if (!old || !["trash", "restore", "purge"].includes(action)) return false;
  if (state().sync[id]) {
    const sync = { ...state().sync };
    delete sync[id];
    if (!(await preference({ sync })) || token !== epoch || get() !== old)
      return false;
  }
  const record = { ...old, version: old.version + 1 };
  if (moving) {
    record.kind = "trash";
    record.discardedAt = Date.now();
  } else {
    delete record.kind;
    delete record.discardedAt;
  }
  const task = { op: "delete", id, expected: old.version };
  if (action !== "purge") Object.assign(task, { op: "put", record });
  if (!(await change(task)) || token !== epoch) return false;
  const trash = state().trash.filter((x) => x.id !== id);
  const items = all().filter((x) => x.id !== id);
  if (moving) trash.unshift(record);
  if (action === "restore") items.unshift(record);
  update({ items, trash });
  return true;
}
export async function forget(id) {
  if (state().sync[id]) {
    const sync = { ...state().sync };
    delete sync[id];
    const record = find(id);
    if (!(await preference({ sync })) || record !== find(id)) return false;
  }
  const expected = find(id).version,
    token = epoch;
  if (!(await change({ op: "delete", id, expected })) || token !== epoch)
    return false;
  const keepOther = (x) => x.id !== id;
  update({
    items: all().filter(keepOther),
    files: state().files.filter(keepOther),
    texts: state().texts.filter(keepOther),
    profile: id === "profile" ? null : state().profile,
  });
  return true;
}
export async function pictures(id) {
  const { archives, ...images } = await bundle(id);
  return images;
}
export async function bundle(id) {
  const token = epoch,
    { version: expected, hasImages, versions } = find(id);
  if (!hasImages && !versions?.some((x) => x.mediaId)) return { gallery: [] };
  await tail;
  if (token !== epoch) throw Error("scope");
  const loaded = await run({ op: "load", id, expected });
  if (!loaded || token !== epoch) throw Error("media");
  return loaded;
}
export function preference(patch) {
  const { favorites, recent, quiet } = state();
  const expected = prefs?.version || 0;
  prefs = {
    ...prefs,
    id: "prefs",
    version: expected + 1,
    favorites,
    recent,
    quiet,
    ...patch,
  };
  update(patch);
  return change({ op: "put", id: "prefs", record: prefs, expected });
}
export function favorite(key) {
  const old = state().favorites;
  return preference({
    favorites: old.includes(key) ? old.filter((x) => x !== key) : [key, ...old],
  });
}
export function remember(key) {
  if (state().recent[0] !== key)
    return preference({
      recent: [key, ...state().recent.filter((x) => x !== key)].slice(0, 24),
    });
}
export async function clear() {
  const scope = state().scope;
  if (!(await change({ op: "clear" }))) throw Error("clear");
  await init(scope);
}
export function usage() {
  const sum = (rows) =>
    rows.reduce((total, x) => total + size(x) + (x.mediaBytes || 0), 0);
  return {
    docs: sum(all()),
    trash: sum(state().trash),
    files: sum(state().files),
    profile: sum([
      ...state().texts,
      ...(state().profile ? [state().profile] : []),
    ]),
    total: sum(records()) + sum(state().trash),
  };
}
