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
    if (
      env.SEARCH_LIMIT &&
      !(
        await env.SEARCH_LIMIT.limit({
          key: req.headers.get("CF-Connecting-IP") || "guest",
        })
      ).success
    )
      return reply({}, 429);
    if (req.headers.get("Accept") === "application/x-ndjson") {
      const control = new AbortController();
      const stop = () => control.abort();
      req.signal.addEventListener("abort", stop, { once: true });
      const headers = reply({}, 200).headers;
      headers.set("Content-Type", "application/x-ndjson; charset=utf-8");
      return new Response(
        new ReadableStream({
          async start(controller) {
            const write = (msg) => {
              if (!control.signal.aborted)
                controller.enqueue(
                  new TextEncoder().encode(JSON.stringify(msg) + "\n"),
                );
            };
            try {
              const [{ status, partial }, posts] = await Promise.all([
                searchPublic(f, control.signal, env, (rows) => write({ rows })),
                indexedPosts(f, control.signal, env, req),
              ]);
              write({ status, partial, posts });
            } finally {
              req.signal.removeEventListener("abort", stop);
              if (!control.signal.aborted) controller.close();
            }
          },
          cancel: stop,
        }),
        { headers },
      );
    }
    const [results, posts] = await Promise.all([
      searchPublic(f, req.signal, env),
      indexedPosts(f, req.signal, env, req),
    ]);
    return reply({ ...results, posts }, 200);
  } catch {
    return reply({}, 400);
  }
}
