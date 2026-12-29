import { editorOrigin } from "./editor-origin.mjs";
import { criteria } from "../src/employment/policy.mjs";
import { bounded } from "./job-source.mjs";
import { searchPublic } from "./job-search.mjs";
import { indexedPosts } from "./indexed-posts.mjs";
export async function searchEndpoint(req, env) {
  const origin = req.headers.get("Origin");
  const reply = (data, status) =>
    Response.json(data, {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...(origin === "https://dobli.invalid"
          ? { "Access-Control-Allow-Origin": origin }
          : {}),
      },
    });
  if (
    req.method !== "POST" ||
    ![editorOrigin, "https://dobli.invalid"].includes(origin)
  )
    return reply({}, 403);
  try {
    const f = criteria(JSON.parse(await bounded(new Response(req.body), 2500)));
    const [results, posts] = await Promise.all([
      searchPublic(f, req.signal, env),
      indexedPosts(f, req.signal, env, req),
    ]);
    return reply({ ...results, posts }, 200);
  } catch {
    return reply({}, 400);
  }
}
