import { createClient } from "@supabase/supabase-js";
let client;
function db() {
  return (client ??= createClient(
    "https://bqyfkginaeyrnwtrlbwu.supabase.co",
    "sb_publishable_A5AOrfwmASxYI44Eqn5vjA_Ksu5gJdF",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  ));
}
export async function login(create, email, password) {
  const auth = db().auth;
  const { data, error } = await (create
    ? auth.signUp({ email, password })
    : auth.signInWithPassword({ email, password }));
  if (error) throw error;
  return data.session?.user.email;
}
export async function logout() {
  await db().auth.signOut({ scope: "local" });
  client = null;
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
