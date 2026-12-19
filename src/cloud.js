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
      autoRefreshToken: false,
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
  await result(db().auth.updateUser({ password }));
  await result(db().auth.signOut({ scope: "global" }));
  client = null;
}
export async function social(provider, user) {
  return confirmed(await external(db().auth, provider, user));
}
export async function logout() {
  const previous = client;
  client = null;
  await previous?.auth.signOut({ scope: "local" });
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
