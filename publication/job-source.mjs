import { editorOrigin } from "./editor-origin.mjs";
// Construct public URLs from allowed identifiers. No arbitrary proxy or redirects.
export function publicJob(value) {
  if (typeof value !== "string" || value.length > 2048 || /[\s\\]/.test(value))
    return;
  let u;
  try {
    u = new URL(value);
  } catch {
    return;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return;
  const { hostname: host, pathname: path } = u;
  let m;
  if (
    host === "www.joonow.com" &&
    (m = path.match(
      /^\/(?:pt-br\/vaga|en(?:-[a-z]{2})?\/job|es(?:-[a-z]{2})?\/empleo)\/[a-zA-Z0-9_%-]+-([a-zA-Z0-9]{6,48})\/?$/,
    ))
  )
    return {
      provider: "Joonow",
      url: u.origin + path,
      source: "https://www.joonow.com/api/v1/jobs/" + m[1],
    };
  if (
    /^[a-z0-9][a-z0-9-]{0,61}\.gupy\.io$/.test(host) &&
    /^\/jobs\/\d{1,14}\/?$/.test(path)
  )
    return { provider: "Gupy", url: u.origin + path, source: u.origin + path };
  if (
    ["www.vagas.com.br", "vagas.com.br"].includes(host) &&
    /^\/vagas\/v\d{1,14}\/[a-z0-9_-]{1,180}\/?$/i.test(path)
  ) {
    const source = "https://www.vagas.com.br" + path;
    return { provider: "Vagas.com.br", url: source, source };
  }
  if (
    ["boards.greenhouse.io", "job-boards.greenhouse.io"].includes(host) &&
    (m = path.match(/^\/([a-zA-Z0-9_-]{1,80})\/jobs\/(\d{1,16})\/?$/))
  ) {
    return {
      provider: "Greenhouse",
      url: u.origin + path,
      source:
        "https://boards-api.greenhouse.io/v1/boards/" + m[1] + "/jobs/" + m[2],
    };
  }
  if (
    ["jobs.lever.co", "jobs.eu.lever.co"].includes(host) &&
    (m = path.match(
      /^\/([a-zA-Z0-9_-]{1,80})\/([0-9a-f-]{36})(?:\/apply)?\/?$/i,
    ))
  ) {
    return {
      provider: "Lever",
      url: u.origin + "/" + m[1] + "/" + m[2],
      source:
        "https://" +
        host.replace("jobs.", "api.") +
        "/v0/postings/" +
        m[1] +
        "/" +
        m[2],
    };
  }
}

const entities = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
  aacute: "á",
  atilde: "ã",
  ccedil: "ç",
  eacute: "é",
  iacute: "í",
  oacute: "ó",
  otilde: "õ",
  uacute: "ú",
  acirc: "â",
  ecirc: "ê",
  ocirc: "ô",
};
function decode(s) {
  return s.replace(
    /&(#[xX][a-fA-F0-9]{1,6}|#\d{1,7}|[a-z]{2,7});/g,
    (m, code) => {
      if (code[0] !== "#")
        return Object.hasOwn(entities, code) ? entities[code] : m;
      const n = /^#x/i.test(code)
        ? parseInt(code.slice(2), 16)
        : Number(code.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
    },
  );
}
function plain(value) {
  if (typeof value !== "string") return "";
  return decode(
    decode(value)
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/?(?:br|p|div|li|h[1-6]|ul|ol|section)\b[^>]*>/gi, "\n")
      .replace(/<[^>]{1,1000}>/g, " "),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n[ \n]*/g, "\n")
    .trim();
}
function unpack(html) {
  for (const part of html.split(/<script\b/i).slice(1)) {
    const end = part.indexOf(">"),
      attrs = part.slice(0, end);
    if (end < 0 || !/(application\/ld\+json|__NEXT_DATA__)/i.test(attrs))
      continue;
    let obj;
    try {
      obj = JSON.parse(part.slice(end + 1).split(/<\/script>/i)[0]);
    } catch {
      continue;
    }
    const page = obj?.props?.pageProps;
    const job = page?.job || page?.jobData;
    if (job?.description)
      return [
        job.name,
        job.description,
        job.responsibilities && "Responsabilidades",
        job.responsibilities,
        job.prerequisites && "Requisitos",
        job.prerequisites,
      ];
    const records = Array.isArray(obj) ? obj : obj?.["@graph"] || [obj];
    if (!Array.isArray(records)) continue;
    for (const item of records) {
      if ([item?.["@type"]].flat().includes("JobPosting") && item.description)
        return [
          item.title,
          item.description,
          item.responsibilities && "Atividades",
          item.responsibilities,
          item.qualifications && "Requisitos",
          item.qualifications,
          item.skills,
        ];
    }
  }
  return [];
}
export function extractJob(provider, body) {
  let parts;
  if (provider === "Joonow") {
    const obj = JSON.parse(body),
      job = obj.data || obj;
    parts = [
      job.title,
      job.descriptionText || job.description || job.descriptionHtml,
    ];
  } else if (provider === "Greenhouse") {
    const obj = JSON.parse(body);
    parts = [obj.title, obj.content];
  } else if (provider === "Lever") {
    const obj = JSON.parse(body);
    parts = [
      obj.text,
      obj.descriptionPlain || obj.description,
      ...(obj.lists || []).flatMap((x) => [x.text, x.content]),
      obj.additionalPlain,
    ];
  } else parts = unpack(body);
  const [title, ...items] = parts.map(plain);
  const text = items.filter(Boolean).join("\n");
  if (text.length < 25 || text.length > 12000) throw new Error("description");
  return { title: (title || provider).slice(0, 150), text };
}
export async function bounded(response, max) {
  if (
    !response.ok ||
    !response.body ||
    Number(response.headers.get("Content-Length")) > max
  )
    throw new Error("unavailable");
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let size = 0,
    body = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new Error("size");
    }
    body += decoder.decode(value, { stream: true });
  }
  return body + decoder.decode();
}
export async function readPublicJob(link, signal, web = false) {
  const job = publicJob(link);
  if (!job) throw new Error("link");
  const reply = await fetch(
    web ? editorOrigin + "/api/vaga" : job.source,
    {
      ...(web
        ? {
            method: "POST",
            headers: { "Content-Type": "text/plain" },
            body: job.url,
          }
        : {}),
      cache: "no-store",
      referrerPolicy: "no-referrer",
      credentials: "omit",
      redirect: "error",
      signal,
    },
  );
  const body = await bounded(reply, web ? 100000 : 1800000);
  const result = web ? JSON.parse(body) : extractJob(job.provider, body);
  if (
    typeof result.text !== "string" ||
    !result.text.trim() ||
    result.text.length > 12000
  )
    throw new Error("data");
  return result;
}
export async function jobEndpoint(req) {
  const origin = req.headers.get("Origin");
  const mobile = origin === "https://dobli.invalid";
  const reply = (payload, status) =>
    Response.json(payload, {
      status,
      headers: {
        ...(mobile
          ? { "Access-Control-Allow-Origin": "https://dobli.invalid" }
          : {}),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  if (
    req.method !== "POST" ||
    (!mobile && origin !== editorOrigin)
  )
    return reply({}, 403);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    if (!req.body) return reply({}, 400);
    const address = await bounded(new Response(req.body), 2048);
    const job = publicJob(address);
    if (!job) return reply({}, 400);
    return reply(await readPublicJob(job.url, controller.signal), 200);
  } catch {
    return reply({}, 422);
  } finally {
    clearTimeout(timer);
  }
}
