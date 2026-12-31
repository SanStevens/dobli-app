import assert from "node:assert/strict";
import { criteria, fold } from "./src/employment/policy.mjs";
import {
  suggestLocation,
  nearest,
  zone,
  towns,
  cityOf,
  distance,
} from "./src/employment/range.mjs";
import { points } from "./src/employment/points.mjs";
import { refine, enrich, sequence, risk } from "./src/employment/refine.mjs";
import { runSearch, searchPublic } from "./publication/job-search.mjs";
import { searchEndpoint } from "./publication/search-route.mjs";
import { related } from "./src/employment/profile.mjs";
import { linkedInPosts, moreSearches } from "./src/employment/search-links.mjs";
const area = suggestLocation("Santa Inês - MA");
assert.equal(area.region, "MA");
assert(!suggestLocation("Santa Inês"));
assert(!suggestLocation("Santa Inês - SP"));
assert.equal(Object.keys(points).flatMap((u) => towns(u)).length, 5571);
for (const [region, d] of Object.entries(points)) {
  assert.equal(towns(region).length * 8, d.length);
  for (const t of towns(region))
    assert(t.lat >= -34 && t.lat <= 6 && t.lon >= -75 && t.lon <= -32);
}
const f = criteria({
  ...area,
  radius: 25,
  days: 15,
  mode: "all",
  roles: ["Atendente"],
  sources: ["jobs"],
});
assert(related("manicure").includes("Nail designer"));
assert(related("Programador").includes("Software Developer"));
assert(nearest(f).some((t) => t.place === "Pindaré-Mirim"));
assert(nearest(f).every((t) => distance(t, cityOf(area)) <= 25));
assert.equal(zone("Santa Inês · BA", "onsite", f), undefined);
assert.equal(zone("Santa Inês", "onsite", f), "unknown");
assert.equal(zone("Pindaré-Mirim · MA", "onsite", f), "near");
assert.equal(zone("Recife · PE", "remote", { ...f, reach: "br" }), "remote");
assert(!zone("Santa Inês · MA", "remote", { ...f, reach: "none" }));
const other = { region: "PE", place: "Recife" };
const multi = { ...f, radius: undefined, extra: [other] };
assert.equal(zone("Recife · PE", "onsite", criteria(multi)), "near");
for (const invalid of [
  { radius: 20 },
  { extra: [other] },
  { radius: undefined, extra: [other, other] },
  { reach: "none", mode: "remote" },
  { reach: "world", mode: "onsite" },
  { radius: undefined, extra: [{ region: "PE", place: "Rua Exemplo" }] },
])
  assert.throws(() => criteria({ ...f, ...invalid }));
assert(!linkedInPosts(f, "Atendente").includes("undefined"));
assert(!moreSearches(f, "Atendente").some((x) => x.url.includes("undefined")));
const row = {
  salary: { currency: "BRL", period: "Month", min: 2300, max: 2300 },
  title: "Atendente",
  description: "Ensino médio, CLT, R$ 2.300,00. Excel e inglês",
  tags: "",
  url: "https://www.joonow.com/pt-br/vaga/atendente-abc1234567",
  location: "Pindaré-Mirim · MA",
  found: ["Excel"],
  mode: "onsite",
};
assert.deepEqual(
  refine(row, { contract: 1, min: 2000, max: 3000, education: 2 }),
  [],
);
assert.equal(refine(row, { min: 2400 }), undefined);
assert.deepEqual(refine(row, { shift: 1 }), ["Jornada"]);
assert.equal(refine(row, { shift: 1, strict: true }), undefined);
assert(risk({ ...row, description: "Envie um Pix para participar" }));
assert.equal(sequence([row], "unseen", new Set([row.url])).length, 0);
assert(enrich(row, new Set(["Excel"]), f).km < 25);
const original = globalThis.fetch;
try {
  let requests = [];
  globalThis.location = { origin: "https://dobli.kavri.site" };
  globalThis.fetch = async (url, opts) => {
    if (url.endsWith("/api/empregos")) {
      const req = new Request(url, {
        ...opts,
        headers: { ...opts.headers, Origin: location.origin },
      });
      return searchEndpoint(req, {});
    }
    requests.push(url);
    return Response.json({
      data: [
        {
          ...row,
          company: { name: "Empresa" },
          postedAt: new Date(Date.now() - 60000).toISOString(),
          location: { city: "Pindaré-Mirim", region: "MA", country: "BR" },
          workModel: "OnSite",
        },
      ],
    });
  };
  const partial = [];
  const result = await runSearch(f, new AbortController().signal, (b) =>
    partial.push(...b),
  );
  assert.equal(requests.length, 1);
  assert.equal(partial.length, 1);
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].group, "near");
  assert(!requests[0].includes("Santa"));
  requests = [];
  await searchPublic(
    {
      ...f,
      roles: ["Analista", "Vendedor", "Motorista", "Atendente", "Técnico"],
      radius: 100,
    },
    new AbortController().signal,
  );
  assert(requests.length <= 15);
  const limited = await searchEndpoint(
    new Request(location.origin + "/api/empregos", {
      method: "POST",
      headers: { Origin: location.origin },
      body: JSON.stringify(f),
    }),
    { SEARCH_LIMIT: { limit: async () => ({ success: false }) } },
  );
  assert.equal(limited.status, 429);
  console.log(
    "OK coordenadas, distância, homônimos, múltiplas UFs, filtros, resultados progressivos e limite.",
  );
} finally {
  globalThis.fetch = original;
}
