import { motionScript } from "./src/motion-script.mjs";
import { behavior } from "./src/interactive.mjs";
import { workBehavior } from "./src/work-interaction.mjs";
const scripts = [behavior, workBehavior]
  .flatMap((code) => [
    code,
    code.replace(
      "const reduce=matchMedia('(prefers-reduced-motion: reduce)')",
      "const reduce={matches:true}",
    ),
  ])
  .concat(motionScript)
  .map(
    (code) =>
      "'sha256-" + createHash("sha256").update(code).digest("base64") + "'",
  )
  .join(" ");
// Optional local publishing service. Serve from a dedicated origin behind HTTPS.
import http from "node:http";
import fs from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
const dir = process.env.DOBLI_DATA || ".sites";
const days = 30 * 86400000;
const id = () => randomBytes(24).toString("hex");
const hash = (s) => createHash("sha256").update(s).digest("hex");
await fs.mkdir(dir, { recursive: true, mode: 0o700 });
async function clean() {
  for (const f of await fs.readdir(dir)) {
    if (!/^[a-f0-9]{48}$/.test(f)) continue;
    const path = dir + "/" + f;
    const st = await fs.stat(path).catch(() => null);
    if (st && Date.now() - st.mtimeMs > days)
      await fs.rm(path, { force: true });
  }
}
await clean();
setInterval(() => clean().catch(console.error), 3600000).unref();
const server = http.createServer(async (req, res) => {
  const send = (status, body = "", mime = "text/plain") => {
    res.writeHead(status, {
      "Content-Type": mime + "; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": `script-src ${scripts}; default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox`,
    });
    res.end(body);
  };
  try {
    const u = new URL(req.url, "http://localhost");
    if (req.method === "GET" && u.pathname === "/remover") {
      const nonce = id();
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
          "default-src 'none'; script-src 'nonce-" +
          nonce +
          "'; connect-src 'self'; frame-ancestors 'none'",
      });
      return res.end(
        `<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dobli</title><h1>Remover portfólio</h1><button>Retirar meu site do ar</button><p></p><script nonce="${nonce}">const [id,token]=location.hash.slice(1).split('/');document.querySelector('button').onclick=async()=>{if(!/^[a-f0-9]{48}$/.test(id)||!/^[a-f0-9]{48}$/.test(token))return;const r=await fetch('/s/'+id,{method:'DELETE',headers:{Authorization:'Bearer '+token}});document.querySelector('p').textContent=r.ok?'Site removido.':'Confira o endereço ou tente novamente.'}</script></html>`,
      );
    }
    if (req.method === "OPTIONS") return send(204);
    if (req.method === "POST" && u.pathname === "/sites") {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 16 * 1024 * 1024) return send(413);
        chunks.push(chunk);
      }
      const html = Buffer.concat(chunks).toString();
      if (!html.startsWith("<!doctype html>")) return send(400);
      const key = id(),
        token = id();
      await fs.writeFile(
        dir + "/" + key,
        JSON.stringify({
          html,
          secret: hash(token),
          expires: Date.now() + days,
        }),
        { mode: 0o600, flag: "wx" },
      );
      return send(201, JSON.stringify({ id: key, token }), "application/json");
    }
    const match = u.pathname.match(/^\/s\/([a-f0-9]{48})$/);
    if (!match) return send(404);
    const path = dir + "/" + match[1];
    const site = JSON.parse(await fs.readFile(path, "utf8"));
    if (site.expires < Date.now()) return send(410);
    if (req.method === "GET") return send(200, site.html, "text/html");
    if (req.method === "DELETE") {
      if (
        hash((req.headers.authorization || "").replace(/^Bearer /, "")) !==
        site.secret
      )
        return send(403);
      await fs.unlink(path);
      return send(204);
    }
    return send(405);
  } catch (e) {
    return send(e.code === "ENOENT" ? 404 : 500);
  }
});
server.listen(Number(process.env.PORT || 8787), "127.0.0.1");
