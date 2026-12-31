// Optional, server-only public web index. Never send browser cookies or request
// member pages. Index freshness is not proof of the post's publication date.
import { areaLabel } from "../src/employment/geography.mjs";
import { bounded } from "./job-source.mjs";
import { publicPost, fold, matchesTitle } from "../src/employment/policy.mjs";
export async function indexedPosts(f, signal, env, request) {
  if (
    !f.sources?.includes("posts") ||
    env.DOBLI_INDEXED_POSTS !== "enabled" ||
    !env.BRAVE_SEARCH_KEY ||
    !env.JOB_SEARCH_LIMIT?.limit
  )
    return { state: "off", items: [] };
  try {
    const allowed = await env.JOB_SEARCH_LIMIT.limit({
      key: request.headers.get("CF-Connecting-IP") || "shared",
    });
    if (!allowed.success) return { state: "limited", items: [] };
    const date = (ms) => new Date(ms).toISOString().slice(0, 10);
    const now = Date.now();
    const freshness = [3, 15].includes(f.days)
      ? date(now - f.days * 86400000) + "to" + date(now)
      : { 1: "pd", 7: "pw", 30: "pm" }[f.days];
    const mode = {
      all: "",
      remote: "remoto",
      onsite: "presencial",
      hybrid: "híbrido",
    }[f.mode];
    const roles = f.roles.map((role) => '"' + role + '"').join(" OR ");
    const q = [
      "site:linkedin.com/posts/",
      "(" + roles + ")",
      "(vaga OR contratando OR oportunidade)",
      areaLabel(f),
      mode,
    ]
      .filter(Boolean)
      .join(" ");
    const params = new URLSearchParams({
      q,
      country: "BR",
      search_lang: "pt-br",
      freshness,
      count: "20",
      result_filter: "web",
    });
    const stop = new AbortController(),
      abort = () => stop.abort();
    signal.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, 6500);
    try {
      const r = await fetch(
        "https://api.search.brave.com/res/v1/web/search?" + params,
        {
          headers: {
            "X-Subscription-Token": env.BRAVE_SEARCH_KEY,
            Accept: "application/json",
          },
          redirect: "error",
          signal: stop.signal,
        },
      );
      const response = JSON.parse(await bounded(r, 800000)),
        items = new Map();
      for (const row of response.web?.results || []) {
        if (!publicPost(row.url)) continue;
        const u = new URL(row.url),
          url = u.origin + u.pathname;
        const plain = (v) =>
          String(v || "")
            .replace(/<[^>]{1,250}>/g, "")
            .trim()
            .slice(0, 225);
        const title = plain(row.title),
          description = plain(row.description);
        const words = fold(title + " " + description);
        if (
          !/\b(vagas?|contratando|oportunidades?|contratacao|seletivo|hiring)\b/.test(
            words,
          )
        )
          continue;
        if (!f.roles.some((role) => matchesTitle(words, role))) continue;
        items.set(url, { title, description, url });
      }
      return { state: "ok", items: [...items.values()] };
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    }
  } catch {
    return { state: "failed", items: [] };
  }
}
