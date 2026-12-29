import { editorOrigin } from "./editor-origin.mjs";
import {
  inArea,
  regionName,
  supportedCountry,
} from "../src/employment/geography.mjs";
import { bounded, publicJob } from "./job-source.mjs";
import {
  criteria,
  availableSources,
  catalogs,
  fold,
  trusted,
  recent,
  stamp,
  matchesTitle,
  matchesLocation,
} from "../src/employment/policy.mjs";

// Only fixed public endpoints are fetched. Source settings never originate in a request.
export const boards = {
  ifoodcarreiras: "iFood",
  stone: "Stone",
  quintoandar: "QuintoAndar",
  gympass: "Wellhub",
  jusbrasil: "Jusbrasil",
};
const trim = (s, n = 120) =>
  typeof s === "string"
    ? s
        .replace(/<[^>]{1,500}>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, n)
    : "";
const modeFor = (s) =>
  /\b(hibrid[oa]|hybrid)\b/.test(fold(s))
    ? "hybrid"
    : /\b(remot[oea]|home office)\b/.test(fold(s))
      ? "remote"
      : /\b(presencial|on site)\b/.test(fold(s))
        ? "onsite"
        : "";
async function json(url, signal) {
  const r = await fetch(url, {
    signal,
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
    headers: { Accept: "application/json" },
  });
  if (r.status === 429) throw Error("limit");
  return JSON.parse(await bounded(r, 3200000));
}
async function jobs(f, signal) {
  const params = new URLSearchParams({
    q: f.role,
    country: f.country || "BR",
    days: String(f.days),
    sort: "date",
    limit: f.roles.length > 1 ? "12" : "20",
  });
  if (f.place || f.region)
    params.set(
      "l",
      [
        f.place,
        f.region &&
          (["BR", "US", "CA"].includes(f.country) ? f.region : regionName(f)),
      ]
        .filter(Boolean)
        .join(", "),
    );
  if (f.mode !== "all")
    params.set(
      "work",
      { remote: "Remote", hybrid: "Hybrid", onsite: "OnSite" }[f.mode],
    );
  const r = await json("https://www.joonow.com/api/v1/jobs?" + params, signal);
  return r.data
    .filter(
      (x) =>
        x.location?.country === (f.country || "BR") &&
        (!f.region || inArea(x.location.region, { ...f, place: "" })) &&
        publicJob(x.url)?.provider === "Joonow" &&
        matchesTitle(x.title, f.role) &&
        (!x.validThrough || !(stamp(x.validThrough) < f.now)),
    )
    .map((x) => ({
      url: x.url,
      title: x.title,
      company: x.company?.name,
      date: x.postedAt,
      location: [x.location.city, x.location.region]
        .filter(Boolean)
        .join(" · "),
      mode:
        {
          Remote: "remote",
          Anywhere: "remote",
          OnSite: "onsite",
          Hybrid: "hybrid",
        }[x.workModel] || "",
      credit: r.attribution?.url?.startsWith("https://www.joonow.com/")
        ? r.attribution.url
        : "https://www.joonow.com/pt-br/vagas",
    }));
}
async function remote(f, signal) {
  const r = await json("https://remoteok.com/api", signal);
  return r
    .filter(
      (x) =>
        x.position &&
        /^https:\/\/(?:www\.)?remoteok\.com\/remote-jobs\//i.test(x.url) &&
        f.roles.some((q) => matchesTitle(x.position, q)) &&
        /\b(worldwide|anywhere|brazil|brasil|latin america|latam|south america)\b/.test(
          fold(x.location),
        ),
    )
    .map((x) => ({
      url: x.url,
      title: x.position,
      company: x.company,
      location: x.location,
      mode: "remote",
      date: x.date,
      tags: x.tags?.join(", "),
      description: trim(x.description, 500),
    }));
}
async function company(f, signal) {
  const base =
    "https://boards-api.greenhouse.io/v1/boards/" + f.board + "/jobs";
  const r = await json(base, signal);
  const hits = r.jobs.filter(
    (x) =>
      f.roles.some((q) => matchesTitle(x.title, q)) &&
      (x.first_published || recent(x.updated_at, f.days, f.now)) &&
      (f.country
        ? inArea(x.location?.name, f)
        : matchesLocation(x.location?.name, f.place)),
  );
  const out = [];
  // updated_at can rule out an old vacancy, but must never count as a publication.
  let lookups = 2;
  for (const row of hits) {
    if (!/^\d{1,16}$/.test(String(row.id))) continue;
    if (!row.first_published && lookups-- <= 0) continue;
    const x = row.first_published
      ? row
      : await json(base + "/" + row.id, signal);
    const location = x.location?.name || row.location?.name || "";
    if (
      !f.region &&
      !/\b(brasil|brazil|br|remoto|sao paulo|rio de janeiro|curitiba|belo horizonte|porto alegre|recife|salvador|fortaleza|sp|rj|mg|pe|rs)\b/.test(
        fold(location),
      )
    )
      continue;
    const canonical =
      "https://job-boards.greenhouse.io/" + f.board + "/jobs/" + row.id;
    out.push({
      url:
        publicJob(x.absolute_url)?.provider === "Greenhouse"
          ? publicJob(x.absolute_url).url
          : canonical,
      title: x.title || row.title,
      company: boards[f.board],
      location,
      mode: modeFor(location + " " + x.title),
      date: x.first_published,
    });
  }
  return out;
}
const adapters = { jobs, remote, boards: company };
export function normalizeListing(row, id, f, now) {
  if (
    !trusted(row?.url) ||
    !trim(row.title) ||
    !recent(row.date, f.days, now) ||
    !Object.hasOwn(catalogs, id)
  )
    return;
  if (f.mode !== "all" && f.mode !== row.mode) return;
  if (
    f.country
      ? !inArea(row.location, f)
      : f.place && !matchesLocation(row.location, f.place)
  )
    return;
  const out = {
    id,
    url: row.url,
    title: trim(row.title, 160),
    company: trim(row.company),
    location: trim(row.location),
    mode: row.mode || "",
    date: row.date,
    description: trim(row.description, 500),
    tags: trim(row.tags),
  };
  if (id === "jobs" && trusted(row.credit)) out.credit = row.credit;
  return out;
}
export async function searchPublic(filters, signal, settings = {}) {
  const f = criteria(filters),
    now = Date.now();
  const allowed = availableSources(f, false);
  const tasks = [],
    rows = [],
    status = {};
  const enabled = String(
    settings.DOBLI_JOB_SOURCES ?? Object.keys(catalogs).join(","),
  )
    .split(",")
    .map((s) => s.trim());
  const add = (id, extra = {}) => {
    if (
      !allowed.includes(id) ||
      !enabled.includes(id) ||
      (f.sources && !f.sources.includes(id))
    )
      return;
    status[id] ??= { ok: 0, failed: 0, limited: false };
    tasks.push(async () => {
      const aborter = new AbortController(),
        abort = () => aborter.abort();
      signal.addEventListener("abort", abort, { once: true });
      const timer = setTimeout(abort, 6200);
      try {
        const batch = await adapters[id](
          { ...f, ...extra, now },
          aborter.signal,
        );
        for (const item of batch) {
          const entry = normalizeListing(item, id, f, now);
          if (entry) rows.push(entry);
        }
        status[id].ok++;
      } catch (e) {
        status[id].failed++;
        if (e.message === "limit") status[id].limited = true;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
      }
    });
  };
  for (const role of f.roles) add("jobs", { role });
  if (["all", "remote"].includes(f.mode) && !f.place) add("remote");
  const available = String(
    settings.DOBLI_JOB_BOARDS ?? Object.keys(boards).join(","),
  )
    .split(",")
    .map((s) => s.trim());
  for (const board of Object.keys(boards))
    if (available.includes(board)) add("boards", { board });
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (tasks.length && !signal.aborted && Date.now() - now < 12500)
        await tasks.shift()();
    }),
  );
  if (signal.aborted) throw Error("cancelled");
  return {
    rows: rows.sort((a, b) => stamp(b.date) - stamp(a.date)).slice(0, 220),
    status,
    partial: tasks.length > 0,
  };
}
export function viaWorker() {
  return (
    location.origin === editorOrigin ||
    (location.origin === "https://dobli.invalid" && !!window.ReactNativeWebView)
  );
}
export async function runSearch(filters, signal) {
  const f = criteria(filters);
  if (!supportedCountry(f.country || "BR")) throw Error("country");
  if (!viaWorker()) return searchPublic(f, signal);
  const response = await fetch(editorOrigin + "/api/empregos", {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(f),
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    redirect: "error",
    signal,
  });
  const r = JSON.parse(await bounded(response, 1200000));
  const now = Date.now();
  return {
    ...r,
    rows: r.rows.map((x) => normalizeListing(x, x.id, f, now)).filter(Boolean),
  };
}
