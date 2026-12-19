import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { removeCurrent } from "./remove.mjs";
const url = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { autoRefreshToken: false, persistSession: false },
});
Deno.serve((req) => removeCurrent(req, admin.auth));
