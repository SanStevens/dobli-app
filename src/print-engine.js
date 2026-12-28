import { schemes } from "./cv-design.mjs";
export const colors = Object.fromEntries(
  Object.entries(schemes).map(([id, s]) => [id, s.accent]),
);
// Keep the original renderer untouched and load its dependencies on demand.
export async function generate(...args) {
  const engine = await import("./pdf");
  return engine.generate(...args);
}
