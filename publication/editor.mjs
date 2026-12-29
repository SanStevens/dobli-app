// Only serve the standalone editor on its own origin. The admin bundle is excluded.
import { jobEndpoint } from "./job-source.mjs";
export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.origin === "https://dobli.kavri.site" && u.pathname === "/api/vaga")
      return jobEndpoint(request);
    if (
      u.hostname !== "dobli.kavri.site" ||
      u.protocol !== "https:" ||
      !["/", "/index.html"].includes(u.pathname)
    )
      return new Response("Página indisponível.", { status: 404 });
    if (!["GET", "HEAD"].includes(request.method))
      return new Response(null, { status: 405 });
    const parts = await Promise.all(
      [0, 1, 2, 3].map((i) =>
        env.ASSETS.fetch(
          new Request(u.origin + "/dobli-" + i + ".bin", {
            method: request.method,
          }),
        ),
      ),
    );
    if (parts.some((r) => r.status !== 200))
      return new Response("O Dobli está em atualização. Tente de novo.", {
        status: 503,
      });
    const headers = new Headers({ "Content-Type": "text/html; charset=utf-8" });
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Frame-Options", "DENY");
    headers.set(
      "Content-Security-Policy",
      "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'",
    );
    headers.set("Cache-Control", "no-cache");
    headers.set("X-Robots-Tag", "noindex, nofollow");
    headers.set("X-Dobli-Version", "5.13.2");
    if (request.method === "HEAD") return new Response(null, { headers });
    const stream = new TransformStream();
    const send = async () => {
      for (const [i, r] of parts.entries())
        await r.body.pipeTo(stream.writable, {
          preventClose: i < parts.length - 1,
        });
    };
    send().catch(() => stream.writable.abort().catch(() => {}));
    return new Response(stream.readable, { headers });
  },
};
