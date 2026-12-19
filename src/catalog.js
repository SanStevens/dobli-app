import models from "./models.json";
import { themes } from "./site";
// IDs are permanent. Append a new theme rather than reusing an old slot.
const prints = [
  2, 11, 14, 24, 5, 15, 7, 20, 16, 18, 7, 10, 24, 46, 4, 14, 7, 4, 1, 11, 14,
  24, 8, 46, 2, 12,
];
export const catalog = [
  ...models.map((m) => ({
    key: "cv-" + m.id,
    id: m.id,
    version: 1,
    portfolio: false,
    name: m.name,
    print: m,
  })),
  ...themes.map((name, id) => ({
    key: "site-" + id,
    id,
    version: 1,
    portfolio: true,
    name,
    print: models[prints[id]],
  })),
];
const index = new Map(catalog.map((x) => [x.key, x]));
if (index.size !== catalog.length || catalog.some((x) => !x.print))
  throw Error("Confira o catálogo");
export const design = (portfolio, id) =>
  index.get((portfolio ? "site-" : "cv-") + id);
