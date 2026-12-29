import { cities } from "estados-cidades";
import { regions } from "./regions.mjs";
import { countryName, normalized } from "./geography.mjs";
import { delta } from "./cities.mjs";
// Keep historical addresses untouched. Update the job picker independently.
const sort = (a, b) => a.name.localeCompare(b.name, "pt-BR");
let countries;
export function choicesFor(type, geo) {
  if (type === "country")
    return (countries ??= Object.keys(regions)
      .map((id) => ({ id, name: countryName(id) }))
      .sort(sort));
  if (type === "region")
    return Object.entries(regions[geo.country][1])
      .map(([id, name]) => ({ id, name }))
      .sort(sort);
  if (geo.country !== "BR" || !geo.region) return [];
  const { add = [], remove = [] } = delta[geo.region] || {};
  const list = cities(geo.region)
    .filter((city) => !remove.includes(city))
    .concat(add);
  return [...new Set(list)].map((name) => ({ name, id: name })).sort(sort);
}
export function updateArea(geo, type, id) {
  if (geo[type] === id) return;
  geo[type] = id;
  if (type === "country") geo.region = "";
  if (type !== "place") geo.place = "";
}
export function filterChoices(items, query) {
  const key = normalized(query);
  if (!key) return items;
  const strong = [],
    other = [];
  for (const x of items) {
    const name = normalized(x.name);
    if (name.startsWith(key) || normalized(x.id) === key) strong.push(x);
    else if (name.includes(key)) other.push(x);
  }
  return [...strong, ...other];
}
