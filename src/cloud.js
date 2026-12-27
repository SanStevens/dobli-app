import { savedSession, rememberSession } from "./vault";
import { createClient } from "@supabase/supabase-js";
import { external } from "./oauth";
let client;
const endpoint = "https://bqyfkginaeyrnwtrlbwu.supabase.co";
const key = "sb_publishable_A5AOrfwmASxYI44Eqn5vjA_Ksu5gJdF";
function db() {
  return (client ??= createClient(endpoint, key, {
    auth: {
      persistSession: false,
      flowType: "pkce",
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }));
}

export async function settings() {
  const r = await fetch(endpoint + "/auth/v1/settings", {
    headers: { apikey: key },
    credentials: "omit",
  });
  if (!r.ok) throw Error("settings");
  return r.json();
}
export function confirmed(user) {
  if (!user?.email || !user.email_confirmed_at) throw Error("unconfirmed");
  return user;
}
export async function login(create, email, password) {
  const auth = db().auth;
  const data = await result(
    create
      ? auth.signUp({ email, password })
      : auth.signInWithPassword({ email, password }),
  );
  if (create && !data.session) return null;
  return confirmed(data.user);
}
export const resend = (email) =>
  result(db().auth.resend({ type: "signup", email }));
export const recover = (email) =>
  result(db().auth.resetPasswordForEmail(email));
export async function verify(email, token, recovery) {
  const data = await result(
    db().auth.verifyOtp({
      email,
      token,
      type: recovery ? "recovery" : "email",
    }),
  );
  if (!data.session) throw Error("otp");
  return confirmed(data.user);
}
export async function changePassword(password) {
  const recovering = db();
  await result(recovering.auth.updateUser({ password }));
  if (client === recovering) client = null;
  try {
    await result(recovering.auth.signOut({ scope: "global" }));
    return true;
  } catch {
    return false;
  } finally {
    await recovering.auth.stopAutoRefresh().catch(() => {});
  }
}
export async function social(provider, user) {
  return confirmed(await external(db().auth, provider, user));
}
export async function logout(clearDevice = true) {
  const previous = client;
  client = null;
  try {
    if (clearDevice) await persist(false);
  } finally {
    await previous?.auth.stopAutoRefresh();
    await previous?.auth.signOut({ scope: "local" });
  }
}
async function result(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
const table = () => db().from("dobli_backups");
export const backups = () =>
  result(
    table()
      .select("id,title,created_at")
      .order("created_at", { ascending: false }),
  );
export const upload = (title, payload) =>
  result(table().insert({ title, payload }));
export const erase = (id) =>
  result(table().delete().eq("id", id).select("id").single());
export const download = async (id) =>
  (await result(table().select("payload").eq("id", id).single())).payload;

let enrollment = null,
  writes = Promise.resolve();
function saveToken(token) {
  const save = writes.then(() => rememberSession(token));
  writes = save.catch(() => {});
  return save;
}
export const remembering = () => !!enrollment;
export async function persist(enabled) {
  enrollment?.unsubscribe();
  enrollment = null;
  if (!enabled) return saveToken(null);
  const auth = db().auth;
  const { session } = await result(auth.getSession());
  if (!session?.refresh_token) throw Error("session");
  confirmed(session.user);
  await saveToken(session.refresh_token);
  const subscription = auth.onAuthStateChange((event, session) => {
    if (enrollment !== subscription) return;
    if (event === "TOKEN_REFRESHED" || event === "SIGNED_IN")
      saveToken(session.refresh_token).catch(() => {});
    if (event === "SIGNED_OUT") saveToken(null).catch(() => {});
  }).data.subscription;
  enrollment = subscription;
}
export async function resume() {
  const token = await savedSession();
  if (!token) return;
  if (!navigator.onLine) throw Error("offline");
  const previous = db();
  let timer;
  try {
    const session = await Promise.race([
      result(previous.auth.refreshSession({ refresh_token: token })),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error("offline")), 6500);
      }),
    ]);
    const user = confirmed(session.user);
    await persist(true);
    return user;
  } catch (err) {
    if (err.status === 400 || err.status === 401) await saveToken(null);
    previous.auth.stopAutoRefresh();
    client = null;
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
export async function removeAccount() {
  const { data, error } = await db().functions.invoke("delete-account", {
    body: { confirm: "EXCLUIR" },
  });
  if (error) {
    const info = await error.context?.json?.().catch(() => null);
    throw Error(info?.code || "unavailable");
  }
  if (data?.code !== "removed") throw Error("unavailable");
}

export function syncRemote(owner) {
  if (!owner) throw Error("login");
  const api = db(),
    cols = "item_key,label,revision,updated_at";
  const table = () => api.from("dobli_sync");
  const match = (q, id, rev) =>
    q.eq("owner_id", owner).eq("item_key", id).eq("revision", rev);
  return {
    async list() {
      let rows = [],
        part;
      do {
        part = await result(
          table()
            .select(cols)
            .eq("owner_id", owner)
            .order("item_key")
            .range(rows.length, rows.length + 99),
        );
        rows.push(...part);
      } while (part.length === 100);
      return rows;
    },
    check: (id, rev) => result(match(table().select(cols), id, rev).single()),
    fetch: (id, rev) =>
      result(match(table().select(cols + ",payload"), id, rev).single()),
    save: (id, rev, label, payload) =>
      result(
        (rev
          ? match(table().update({ label, payload }), id, rev)
          : table().insert({ item_key: id, label, payload })
        )
          .select(cols)
          .single(),
      ),
    remove: (id, rev) =>
      result(match(table().delete(), id, rev).select("item_key").single()),
  };
}
export const editions = (after) =>
  result(
    db()
      .from("dobli_catalog")
      .select("*")
      .gt("edition", after)
      .order("edition")
      .limit(100),
  );
export const canPublish = () => result(db().rpc("dobli_can_publish"));
export const publishEdition = (data) =>
  result(db().rpc("dobli_publish_model", data));

// Only compiled into the explicitly enabled web build. User session and RLS apply.
export async function publicationRequest(method, data = {}) {
  if (
    !PUBLICATION_ENABLED ||
    !["publication_pilot", "my_publications", "publish", "withdraw"].includes(
      method,
    )
  )
    throw Error("offline");
  return result(
    db()
      .rpc("dobli_" + method, data)
      .abortSignal(AbortSignal.timeout(25000)),
  );
}
