import { regions } from "./regions.mjs";
// Country codes are stable identifiers. Region codes are scoped to the country.
const labels = new Map();
export function countryName(code = "BR", locale = "pt-BR") {
  if (!labels.has(locale))
    labels.set(
      locale,
      typeof Intl.DisplayNames === "function"
        ? new Intl.DisplayNames([locale], { type: "region" })
        : null,
    );
  return (
    labels.get(locale)?.of(code) ||
    (code === "BR" ? "Brasil" : regions[code][0])
  );
}
export const regionName = (f) =>
  f.region ? regions[f.country || "BR"][1][f.region] : "";
export const areaLabel = (f) =>
  [f.place, regionName(f), countryName(f.country)].filter(Boolean).join(", ");
export const supportedCountry = (code) =>
  [
    "BR",
    "US",
    "CA",
    "MX",
    "AR",
    "CL",
    "CO",
    "PE",
    "UY",
    "EC",
    "BO",
    "PY",
  ].includes(code);
export function validArea(country, region, place) {
  return (
    typeof country === "string" &&
    Object.hasOwn(regions, country) &&
    typeof region === "string" &&
    (!region || Object.hasOwn(regions[country][1], region)) &&
    typeof place === "string" &&
    (!place ||
      ((country !== "BR" || !!region) &&
        place.length <= 70 &&
        /^[\p{L}][\p{L}\p{M} '\-’]+$/u.test(place) &&
        place.trim() === place &&
        !/https?|www\b/i.test(place)))
  );
}
export const normalized = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[-\s]+/g, " ")
    .trim();
// A city name alone cannot establish a state. Match whole components, including
// UF abbreviations, to distinguish e.g. Mato Grosso from Mato Grosso do Sul.
export function inArea(location, filters) {
  const { place, region, country = "BR" } = filters;
  if (!region && !place) return true;
  const parts = String(location || "")
    .split(/\s*(?:[·,;|/()]|\s+[–-]\s+)\s*/u)
    .map((x) => normalized(x.replace(/\.$/, "")))
    .filter(Boolean);
  if (region && country === "BR") {
    const codes = parts.filter((p) =>
      Object.hasOwn(regions.BR[1], p.toUpperCase()),
    );
    if (codes.length && !codes.includes(normalized(region))) return false;
  }
  if (region) {
    const idx = parts
      .reverse()
      .findIndex(
        (x) =>
          x === normalized(regionName(filters)) ||
          x === normalized(region) ||
          x === normalized(country + "-" + region),
      );
    if (idx < 0) return false;
    parts.splice(idx, 1);
  }
  return !place || parts.includes(normalized(place));
}
