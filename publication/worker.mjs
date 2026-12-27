// Public reader only. Never bind the editor, agency host or an admin credential here.
import { behavior } from "../src/interactive.mjs";
import { workBehavior } from "../src/work-interaction.mjs";
import { motionScript } from "../src/motion-script.mjs";
import { validSlug, hostFor } from "./address.mjs";

import { gate } from "./gate.mjs";
let scriptPolicy;
async function policy() {
  const scripts = [behavior, workBehavior]
    .flatMap((code) => [
      code,
      code.replace(
        "const reduce=matchMedia('(prefers-reduced-motion: reduce)')",
        "const reduce={matches:true}",
      ),
    ])
    .concat(motionScript);
  const hashes = await Promise.all(
    scripts.map(async (code) => {
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(code),
      );
      return (
        "'sha256-" + btoa(String.fromCharCode(...new Uint8Array(hash))) + "'"
      );
    }),
  );
  return (
    "default-src 'none'; script-src " +
    hashes.join(" ") +
    "; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox"
  );
}
export async function serve(request, env, fetcher = fetch) {
  const { hostname, pathname, protocol, origin, search } = new URL(request.url);
  const kind =
    hostname === hostFor("cv")
      ? "cv"
      : hostname === hostFor("perfil")
        ? "perfil"
        : null;
  const slug = pathname.slice(1);
  const headers = {
    "Cache-Control": "private, no-store, max-age=0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Content-Type": "text/plain; charset=utf-8",
  };
  const reply = (status, text) =>
    new Response(request.method === "HEAD" ? null : text, { status, headers });
  const missing = () => reply(404, "Esse endereço não está disponível.");
  if (!kind || search || protocol !== "https:" || !validSlug(slug))
    return missing();
  if (!["GET", "HEAD", "POST"].includes(request.method))
    return reply(405, "Método indisponível.");
  try {
    const payload = { p_kind: kind, p_slug: slug };
    if (request.method === "POST") {
      if (
        request.headers.get("Origin") !== origin ||
        request.headers.get("Content-Type")?.split(";")[0] !==
          "application/x-www-form-urlencoded"
      )
        return reply(403, "Abra o link original e tente de novo.");
      const reader = request.body?.getReader();
      if (!reader) return missing();
      let length = 0,
        bytes = new Uint8Array(512);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (length + value.length > 512) {
          await reader.cancel();
          return reply(413, "Confira a senha.");
        }
        bytes.set(value, length);
        length += value.length;
      }
      payload.p_password =
        new URLSearchParams(
          new TextDecoder().decode(bytes.subarray(0, length)),
        ).get("senha") || "";
    }
    if (!env.DOBLI_PUBLIC_KEY?.startsWith("sb_publishable_")) throw Error();
    const response = await fetcher(
      "https://bqyfkginaeyrnwtrlbwu.supabase.co/rest/v1/rpc/dobli_read_publication",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: env.DOBLI_PUBLIC_KEY,
        },
        body: JSON.stringify(payload),
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok) throw Error();
    const value = response.status === 204 ? null : await response.json();
    if (!value) return missing();
    if (["locked", "denied", "limited"].includes(value)) {
      headers["Content-Type"] = "text/html; charset=utf-8";
      headers["Content-Security-Policy"] =
        "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
      // Preserve a same-origin POST Origin header on the password form.
      headers["Referrer-Policy"] = "same-origin";
      if (value === "limited") headers["Retry-After"] = "600";
      return reply(
        value === "locked" ? 200 : value === "denied" ? 403 : 429,
        gate(kind, value),
      );
    }
    if (kind === "cv") {
      const data = atob(value);
      if (!data.startsWith("%PDF-")) throw Error();
      const bytes = new Uint8Array(data.length);
      for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
      headers["Content-Type"] = "application/pdf";
      headers["Content-Disposition"] = 'inline; filename="curriculo.pdf"';
      return reply(200, bytes);
    }
    if (!/^<!doctype html>/i.test(value)) throw Error();
    headers["Content-Security-Policy"] = scriptPolicy ??= await policy();
    headers["Content-Type"] = "text/html; charset=utf-8";
    return reply(200, value);
  } catch {
    return reply(503, "Não foi possível abrir agora. Tente novamente.");
  }
}
export default { fetch: (req, env) => serve(req, env) };
