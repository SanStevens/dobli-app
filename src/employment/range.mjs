import { points } from "./points.mjs";
import { choicesFor } from "./locations.mjs";
import { inArea, normalized, areaLabel } from "./geography.mjs";
const states = new Map();
export function towns(region) {
  if (!Object.hasOwn(points, region)) return [];
  if (!states.has(region)) {
    const packed = points[region],
      read = (i) => parseInt(packed.slice(i, i + 4), 36) / 1000 - 80;
    const names = choicesFor("place", { country: "BR", region })
      .map((x) => x.name)
      .sort();
    states.set(
      region,
      names.map((place, i) => ({
        region,
        place,
        key: normalized(place),
        lat: read(i * 8),
        lon: read(i * 8 + 4),
      })),
    );
  }
  return states.get(region);
}
export const cityOf = (f) =>
  f &&
  typeof f.region === "string" &&
  typeof f.place === "string" &&
  towns(f.region).find((t) => t.key === normalized(f.place));
export const pair = ({ region, place }) => ({ region, place });
export function suggestLocation(value) {
  const m = String(value || "")
    .trim()
    .match(/^(.+?)\s*(?:[-–—,·/]|\s)\s*([a-z]{2})$/i);
  const city = m && cityOf({ place: m[1], region: m[2].toUpperCase() });
  return city ? { country: "BR", ...pair(city) } : null;
}
const rad = Math.PI / 180;
export function distance(a, b) {
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((a.lon - b.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export function nearest(f) {
  const center = cityOf(f);
  if (!center || !f.radius) return [];
  return Object.keys(points)
    .flatMap((region) =>
      towns(region).filter(
        (t) =>
          t !== center &&
          Math.abs(t.lat - center.lat) <= f.radius / 110 &&
          distance(t, center) <= f.radius,
      ),
    )
    .sort((a, b) => distance(a, center) - distance(b, center));
}
export function extend(f, v) {
  if (v.reach !== undefined) {
    if (
      f.country !== "BR" ||
      !["br", "world", "none"].includes(v.reach) ||
      ["onsite", "hybrid"].includes(f.mode) ||
      (f.mode === "remote" && v.reach === "none")
    )
      throw Error("reach");
    f.reach = v.reach;
  }
  if (v.radius !== undefined || v.extra !== undefined) {
    const base = cityOf(f);
    if (f.country !== "BR" || !base) throw Error("center");
    if (v.radius !== undefined) {
      if (![10, 25, 50, 100].includes(v.radius) || v.extra !== undefined)
        throw Error("radius");
      f.radius = v.radius;
    } else {
      if (!Array.isArray(v.extra) || !v.extra.length || v.extra.length > 4)
        throw Error("cities");
      const cities = v.extra.map(cityOf);
      if (
        cities.some((x) => !x) ||
        new Set([base, ...cities]).size !== cities.length + 1
      )
        throw Error("cities");
      f.extra = cities.map(pair);
    }
  }
}
export const reachLabels = {
  local: "Só na região escolhida",
  br: "Remotas no Brasil",
  world: "Brasil e remotas internacionais",
  none: "Sem vagas remotas",
};
export function areaSummary(f) {
  return [
    areaLabel(f),
    f.radius && "Até " + f.radius + " km",
    ...(f.extra || []).map((t) => t.place + " · " + t.region),
    f.reach && reachLabels[f.reach],
  ]
    .filter(Boolean)
    .join(" • ");
}
const ranges = new WeakMap();
export function nearby(f) {
  if (!ranges.has(f)) ranges.set(f, f.radius ? nearest(f) : f.extra || []);
  return ranges.get(f);
}
export function zone(location, mode, f) {
  if (f.reach === "none" && mode === "remote") return;
  if (mode === "remote" && ["br", "world"].includes(f.reach)) return "remote";
  if (!f.region && !f.place) return "area";
  if (inArea(location, f)) return f.place ? "city" : "area";
  if (nearby(f).some((t) => inArea(location, { country: "BR", ...pair(t) })))
    return "near";
  if (
    f.country === "BR" &&
    f.place &&
    [f, ...nearby(f)].some((t) => normalized(t.place) === normalized(location))
  )
    return "unknown";
}
export function linkChoices(f) {
  const { country, region, place, mode } = f;
  const scopes = [{ country, region, place, mode }];
  for (const t of nearby(f)) scopes.push({ country, mode, ...pair(t) });
  if (["world", "br"].includes(f.reach))
    scopes.push({ country: "BR", region: "", place: "", mode: "remote" });
  return scopes;
}
