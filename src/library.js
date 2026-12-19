import { createStore } from "zustand/vanilla";
import { storage } from "./storage";

export const shelf = createStore(() => ({
  items: [],
  status: "loading",
  favorites: [],
}));
let run,
  pending = 0,
  prefs,
  failure;
const update = (state) => shelf.setState(state);
export const all = () => shelf.getState().items;
export const find = (id) => all().find((x) => x.id === id);
export const sorted = (kind) =>
  all()
    .filter((x) => x.portfolio === kind)
    .sort((a, b) => b.updated - a.updated);
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
export async function init() {
  try {
    run = storage();
    const rows = await run({ op: "list" });
    prefs = rows.find((x) => x.id === "prefs");
    update({
      items: rows.filter((x) => x.schema === 1),
      favorites: prefs?.favorites || [],
      status: "ready",
    });
  } catch {
    failure = "error";
    update({ status: failure });
  }
}
async function change(task) {
  if (failure) return false;
  pending++;
  update({ status: "saving" });
  try {
    await run(task);
    return true;
  } catch (e) {
    failure = e.message === "conflict" ? "conflict" : "error";
    return false;
  } finally {
    pending--;
    update({ status: failure || (pending ? "saving" : "saved") });
  }
}
export function keep(snapshot, images) {
  const { id } = snapshot,
    expected = find(id)?.version || 0;
  const record = {
    ...snapshot,
    schema: 1,
    version: expected + 1,
    updated: Date.now(),
  };
  update({ items: [record, ...all().filter((x) => x.id !== id)] });
  return change({ op: "put", id, record, expected, images });
}
export async function forget(id) {
  const expected = find(id).version;
  if (!(await change({ op: "delete", id, expected }))) return false;
  update({ items: all().filter((x) => x.id !== id) });
  return true;
}
export async function pictures(id) {
  const { version: expected, hasImages } = find(id);
  if (!hasImages) return { gallery: [] };
  const loaded = await run({ op: "load", id, expected });
  if (!loaded) throw Error("media");
  return loaded;
}
export function favorite(key) {
  const old = shelf.getState().favorites;
  const favorites = old.includes(key)
    ? old.filter((x) => x !== key)
    : [key, ...old];
  const expected = prefs?.version || 0;
  prefs = { id: "prefs", version: expected + 1, favorites };
  update({ favorites });
  return change({ op: "put", id: "prefs", record: prefs, expected });
}
