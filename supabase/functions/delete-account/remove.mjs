const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
export async function removeCurrent(req, auth) {
  const reply = (status, code) => Response.json({ code }, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return reply(405, "method");
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply(401, "auth");
  const body = await req.json().catch(() => null);
  if (body?.confirm !== "EXCLUIR") return reply(400, "confirmation");
  try {
    const { data, error } = await auth.getUser(token);
    if (error || !data.user?.email_confirmed_at || data.user.is_anonymous)
      return reply(401, "auth");
    const { data: verified, error: bad } = await auth.getClaims(token);
    const claims = verified?.claims;
    if (
      bad ||
      claims?.sub !== data.user.id ||
      claims.role !== "authenticated" ||
      !claims.session_id
    )
      return reply(401, "auth");
    // Token rotation is not fresh authentication.
    const now = Math.floor(Date.now() / 1000);
    if (
      !claims.amr?.some(
        (a) =>
          ["password", "oauth", "otp"].includes(a.method) &&
          Number.isSafeInteger(a.timestamp) &&
          a.timestamp <= now + 15 &&
          now - a.timestamp < 300,
      )
    )
      return reply(403, "recent_login");
    const deleted = await auth.admin.deleteUser(data.user.id, false);
    if (deleted.error) return reply(502, "delete");
    return reply(200, "removed");
  } catch {
    return reply(503, "unavailable");
  }
}
