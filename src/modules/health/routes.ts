import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import { errorBody, errorResponseSchema } from "../../lib/errors";
import type { Db } from "../../lib/supabase";

const healthRoute = createRoute({
  method: "get",
  path: "/health",
  tags: ["health"],
  summary: "Check that the API and the database are reachable",
  responses: {
    200: {
      description: "Healthy",
      content: { "application/json": { schema: z.object({ status: z.literal("ok") }) } },
    },
    503: {
      description: "The database is unreachable",
      content: { "application/json": { schema: errorResponseSchema } },
    },
  },
});

// Takes the admin client because this is an infrastructure probe with no user.
export function createHealthRoutes(db: Db) {
  return new OpenAPIHono().openapi(healthRoute, async (c) => {
    const { error } = await db.from("subjects").select("id", { head: true, count: "exact" }).limit(1);

    if (error) {
      return c.json(errorBody("database_unavailable", "The database is unreachable."), 503);
    }
    return c.json({ status: "ok" as const }, 200);
  });
}
