import { extend } from "./range.mjs";
import { preview } from "../../publication/editor-origin.mjs";
import { validArea, supportedCountry } from "./geography.mjs";
export { trusted, publicPost } from "./destinations.mjs";
// Shared by the app, the native bridge and the worker. No CV fields on the wire.
export const windows = [1, 3, 7, 15, 30];
export const durations = {
  1: "Últimas 24 horas",
  3: "Últimos 3 dias",
  7: "Últimos 7 dias",
  15: "Últimos 15 dias",
  30: "Últimos 30 dias",
};
export const modes = {
  all: "Todas",
  onsite: "Presencial",
  hybrid: "Híbrido",
  remote: "Remoto",
};
export const catalogs = {
  jobs: "Vagas via Joonow",
  boards: "Páginas de empresas",
  remote: "Remote OK",
};
export function availableSources(
  { mode, place, region, reach, country = "BR" },
  web,
) {
  if (country !== "BR") return supportedCountry(country) ? ["jobs"] : [];
  return Object.keys(catalogs)
    .filter((id) => {
      if (id === "remote")
        return (
          ["remote", "all"].includes(mode) &&
          reach !== "none" &&
          (reach === "world" || reach === "br" || (!place && !region))
        );
      return true;
    })
    .concat(web && !preview ? ["posts"] : []);
}
export const fold = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim();
export const validTerm = (s) =>
  typeof s === "string" &&
  s.length <= 62 &&
  /^[\p{L}][\p{L}\p{M} .+#&'()/-]*$/u.test(s) &&
  fold(s).length >= 2 &&
  !/https?|www\.|\.com\b/i.test(s);
export function criteria(value) {
  const { roles, days, place, mode, sources, country, region } = value || {};
  if (
    !Array.isArray(roles) ||
    !roles.length ||
    roles.length > 5 ||
    !roles.every(validTerm) ||
    !windows.includes(days) ||
    typeof place !== "string" ||
    (country === undefined
      ? region !== undefined || (place && !validTerm(place.replace(",", " ")))
      : !validArea(country, region, place)) ||
    !Object.hasOwn(modes, mode) ||
    typeof mode !== "string"
  )
    throw Error("filters");
  const filters = { roles: [...new Set(roles)], days, place, mode };
  if (country !== undefined) Object.assign(filters, { country, region });
  extend(filters, value);
  if (sources !== undefined) {
    const allowed = availableSources(filters, true);
    if (
      !Array.isArray(sources) ||
      sources.length > allowed.length ||
      !sources.every((s) => allowed.includes(s))
    )
      throw Error("sources");
    filters.sources = [...new Set(sources)];
  }
  return filters;
}
export function stamp(date) {
  if (typeof date !== "string") return NaN;
  const day = /^\d{4}-\d\d-\d\d$/.test(date);
  // Exclude an uncertain boundary day when only a civil date is known.
  if (
    !day &&
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(
      date,
    )
  )
    return NaN;
  const dt = Date.parse(day ? date + "T00:00:00-03:00" : date);
  const calendar = date.slice(0, 10);
  const midnight = Date.parse(calendar + "T00:00:00Z");
  if (
    !Number.isFinite(midnight) ||
    new Date(midnight).toISOString().slice(0, 10) !== calendar ||
    date.slice(11, 13) === "24"
  )
    return NaN;
  return dt;
}
export function recent(date, days, now) {
  const t = stamp(date);
  return t <= now && t >= now - days * 86400000;
}
export function matchesTitle(text, role) {
  const hay = " " + fold(text) + " ";
  const words = fold(role)
    .split(" ")
    .filter((s) => !["de", "do", "da", "dos", "das", "em", "e"].includes(s));
  return words.length > 0 && words.every((s) => hay.includes(" " + s + " "));
}
export function matchesLocation(location, place) {
  if (!place) return true;
  const hay = " " + fold(location) + " ";
  return fold(place)
    .split(" ")
    .every((s) => hay.includes(" " + s + " "));
}
