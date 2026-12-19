import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Env } from "../config/env";
import type { Database } from "./database.types";

export type Db = SupabaseClient<Database>;

// the api is stateless: no session storage and no token refresh on the server.

const statelessAuth = { persistSession: false, autoRefreshToken: false};

/**
 * Bypasses row-level security. Use only for trusted work such as background
 * jobs and admin tools, never to serve a request on behalf of a user.
 */

export function createAdminClient(env: Env): Db{
    return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY,{
        auth: statelessAuth,
    });
}

/**
 * Runs queries as the signed-in user, so row-level security applies.
 * The caller's access token is forwarded to PostgREST on every request.
 */
export function createUserClient(env: Env, accessToken: string): Db{
    return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
        auth: statelessAuth,
        global: { headers: { Authorization: `Bearer ${accessToken}` } },
    });
}
