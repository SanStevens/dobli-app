import { createStore } from "zustand/vanilla";
import { storageError } from "./storage-error.mjs";
import { storage } from "./storage";

const empty = () => ({
  items: [],
  trash: [],
  profile: null,
  files: [],
  texts: [],
  status: "loading",
  employment: {},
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
  committedPrefs,
  waiting,
  tail = Promise.resolve(),
  pending = 0,
  epoch = 0,
  failed = new Map();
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
  waiting = null;
  update({ ...empty(), scope });
  await tail;
  if (token !== epoch) return;
  prefs = null;
  failed = new Map();
  pending = 0;
  try {
    run = storage(scope);
    const rows = await run({ op: "list" });
    if (token !== epoch) return;
    committedPrefs = prefs = rows.find((x) => x.id === "prefs");
    update({
      items: rows.filter((x) => x.schema === 1 && !x.kind),
      trash: rows
        .filter((x) => x.schema === 1 && x.kind === "trash")
        .sort((a, b) => b.discardedAt - a.discardedAt),
      profile: rows.find((x) => x.kind === "profile") || null,
      files: rows.filter((x) => x.kind === "file"),
      texts: rows.filter((x) => x.kind === "text"),
      employment: prefs?.employment || {},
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
// The disk version stays fixed across failed edits. Keep only the latest
// in-memory draft and the last changed media bundle until the user retries.
export const hasUnsavedDraft = () =>
  Array.from(failed.values()).some((item) => item.draft);
export const failure = (id) => failed.get(id)?.reason;
export const canRetry = (id) => {
  const item = failed.get(id);
  return !!item?.draft && item.reason !== "conflict";
};
export async function settled() {
  const token = epoch;
  while (token === epoch && pending) await tail;
  return token === epoch;
}
function status(fallback = "saved") {
  if (!failed.size) return pending ? "saving" : fallback;
  const reasons = Array.from(failed.values(), (x) => x.reason);
  return reasons.includes("conflict")
    ? "conflict"
    : reasons.includes("quota")
      ? "quota"
      : "error";
}
function change(task, draft = false, retry = false) {
  const token = epoch,
    adapter = run,
    issues = failed;
  if (!adapter || state().status === "loading") return Promise.resolve(false);
  // A fast burst of typing should never build a backlog of whole documents.
  // Only combine adjacent drafts that have not started writing yet.
  if (
    draft &&
    !retry &&
    waiting?.task.id === task.id &&
    waiting.task.record.version === task.expected
  ) {
    waiting.task.images = task.images ?? waiting.task.images;
    waiting.task.record = task.record;
    return waiting.job;
  }
  waiting = null;
  let transient;
  pending++;
  update({ status: status() });
  const job = tail
    .then(async () => {
      if (waiting?.task === task) waiting = null;
      const previous = issues.get(task.id);
      if (retry) {
        if (
          token !== epoch ||
          !previous?.draft ||
          previous.reason === "conflict"
        )
          return false;
        task = previous.draft;
      } else if (previous?.draft) {
        if (draft) {
          previous.draft = {
            ...task,
            expected: previous.draft.expected,
            images: task.images ?? previous.draft.images,
          };
        }
        return false;
      } else if (previous?.reason === "conflict") return false;
      if (task.id === "prefs") task.expected = committedPrefs?.version || 0;
      try {
        await adapter(task);
        if (task.id === "prefs") committedPrefs = task.record;
        issues.delete(task.id);
        return true;
      } catch (error) {
        transient = storageError(error);
        // Explicit actions have not been installed. Never replay them or block
        // unrelated documents after the user cancels or chooses a different file.
        if (draft || transient === "conflict")
          issues.set(task.id, {
            reason: transient,
            draft: draft ? task : null,
          });
        return false;
      }
    })
    .finally(() => {
      if (token !== epoch) return;
      pending--;
      update({ status: status(transient) });
    });
  if (draft && !retry) waiting = { task, job };
  tail = job.then(() => {});
  return job;
}
export function retryDraft(id) {
  return canRetry(id) ? change({ id }, true, true) : Promise.resolve(false);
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
  return change(
    { op: "put", id, record, expected, images },
    !explicit && !record.kind,
  ).then((ok) => {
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
  const draft = failed.get(id)?.draft;
  if (draft?.images) return draft.images;
  const loaded = await run({
    op: "load",
    id,
    expected: draft?.expected ?? expected,
  });
  if (!loaded || token !== epoch) throw Error("media");
  return loaded;
}
export function preference(patch) {
  const {
    favorites,
    recent,
    quiet,
    large,
    contrast,
    speak,
    diagnostics,
    sync,
  } = state();
  const defaults = empty();
  const token = epoch;
  const expected = prefs?.version || 0;
  prefs = {
    ...prefs,
    id: "prefs",
    version: expected + 1,
    favorites,
    recent,
    quiet,
    large,
    contrast,
    speak,
    diagnostics,
    sync,
    ...patch,
  };
  update(patch);
  const record = prefs;
  return change({ op: "put", id: "prefs", record, expected }).then((ok) => {
    if (!ok && token === epoch && prefs === record) {
      prefs = committedPrefs;
      update(
        Object.fromEntries(
          [
            "employment",
            "favorites",
            "recent",
            "quiet",
            "large",
            "contrast",
            "speak",
            "diagnostics",
            "sync",
          ].map((key) => [key, prefs?.[key] ?? defaults[key]]),
        ),
      );
    }
    return ok && token === epoch;
  });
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
