import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { parseEnv } from "./config/env";
import { createAdminClient } from "./lib/supabase";

const env = parseEnv(process.env);
const app = createApp(env, createAdminClient(env));

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`);
});

// Let in-flight requests finish when the host stops the process (deploys, scale-down).
function shutdown() {
  server.close(() => process.exit(0));
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
