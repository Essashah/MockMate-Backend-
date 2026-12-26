import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import type { MiddlewareHandler } from "hono";
import { AppError, errorResponseSchema } from "../../lib/errors";
import type { Db } from "../../lib/supabase";
import type { AuthUser, AuthVariables } from "../../middleware/auth";
import type { Embedder } from "./embed";
import { searchSources } from "./search";

const hitSchema = z
  .object({
    id: z.uuid(),
    sourceId: z.uuid(),
    title: z.string(),
    attribution: z.string(),
    section: z.string().nullable(),
    content: z.string(),
    similarity: z.number(),
  })
  .openapi("SourceHit");

const searchResponseSchema = z.object({ hits: z.array(hitSchema) }).openapi("SourceSearch");

const errorContent = { "application/json": { schema: errorResponseSchema } };
const security = [{ Bearer: [] }];

const searchRoute = createRoute({
  method: "get",
  path: "/sources/search",
  tags: ["sources"],
  summary: "Search open-licensed source chunks",
  security,
  request: {
    query: z.object({
      q: z.string().trim().min(3).max(400).openapi({ example: "define acceleration" }),
      subject: z.string().trim().min(1).max(20).optional().openapi({ example: "5054" }),
      limit: z.coerce.number().int().min(1).max(20).default(5),
    }),
  },
  responses: {
    200: {
      description: "Nearest source chunks",
      content: { "application/json": { schema: searchResponseSchema } },
    },
    401: { description: "Missing or invalid token", content: errorContent },
    403: { description: "Caller is not staff", content: errorContent },
    404: { description: "Unknown subject code", content: errorContent },
    503: { description: "Embeddings are not configured", content: errorContent },
  },
});

type RagRoutesDeps = {
  authenticate: MiddlewareHandler<AuthVariables>;
  requireStaff: MiddlewareHandler<AuthVariables>;
  userDb: (user: AuthUser) => Db;
  embed?: Embedder;
};

export function createRagRoutes({ authenticate, requireStaff, userDb, embed }: RagRoutesDeps) {
  const routes = new OpenAPIHono<AuthVariables>();

  routes.use("/sources", authenticate, requireStaff);
  routes.use("/sources/*", authenticate, requireStaff);

  routes.openapi(searchRoute, async (c) => {
    if (!embed) {
      throw new AppError(503, "embeddings_unavailable", "Source search is not configured.");
    }

    const { q, subject, limit } = c.req.valid("query");
    const db = userDb(c.get("user"));
    const subjectId = subject ? await subjectIdForCode(db, subject) : undefined;
    const hits = await searchSources(db, embed, q, { matchCount: limit, subjectId });

    return c.json({ hits }, 200);
  });

  return routes;
}

async function subjectIdForCode(db: Db, code: string): Promise<string> {
  const { data, error } = await db.from("subjects").select("id").eq("code", code).maybeSingle();
  if (error) throw new Error(`Failed to look up subject: ${error.message}`);
  if (!data) throw new AppError(404, "subject_not_found", "Subject not found.");
  return data.id;
}