import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import type { MiddlewareHandler } from "hono";
import { AppError, errorResponseSchema } from "../../lib/errors";
import type { Db } from "../../lib/supabase";
import type { AuthUser, AuthVariables } from "../../middleware/auth";
import { getSubjectWithTopics, listSubjects } from "./service";

const subjectSchema = z
  .object({
    id: z.uuid(),
    code: z.string().openapi({ example: "4024" }),
    name: z.string().openapi({ example: "Mathematics (Syllabus D)" }),
  })
  .openapi("Subject");

const syllabusPointSchema = z
  .object({
    id: z.uuid(),
    code: z.string(),
    statement: z.string(),
    sortOrder: z.number().int(),
  })
  .openapi("SyllabusPoint");

const topicSchema = z
  .object({
    id: z.uuid(),
    code: z.string(),
    name: z.string(),
    sortOrder: z.number().int(),
    syllabusPoints: z.array(syllabusPointSchema),
  })
  .openapi("Topic");

const subjectListSchema = z.object({ subjects: z.array(subjectSchema) }).openapi("SubjectList");

const subjectTopicsSchema = z
  .object({ subject: subjectSchema, topics: z.array(topicSchema) })
  .openapi("SubjectTopics");

const errorContent = { "application/json": { schema: errorResponseSchema } };
const security = [{ Bearer: [] }];

const listSubjectsRoute = createRoute({
  method: "get",
  path: "/subjects",
  tags: ["syllabus"],
  summary: "List subjects",
  security,
  responses: {
    200: { description: "All subjects", content: { "application/json": { schema: subjectListSchema } } },
    401: { description: "Missing or invalid token", content: errorContent },
  },
});

const listTopicsRoute = createRoute({
  method: "get",
  path: "/subjects/{code}/topics",
  tags: ["syllabus"],
  summary: "List a subject's topics with their syllabus points",
  security,
  request: {
    params: z.object({
      code: z.string().min(1).max(20).openapi({ param: { name: "code", in: "path" }, example: "4024" }),
    }),
  },
  responses: {
    200: {
      description: "The subject and its topics, in syllabus order",
      content: { "application/json": { schema: subjectTopicsSchema } },
    },
    401: { description: "Missing or invalid token", content: errorContent },
    404: { description: "No subject has this code", content: errorContent },
  },
});

type SyllabusRoutesDeps = {
  authenticate: MiddlewareHandler<AuthVariables>;
  userDb: (user: AuthUser) => Db;
};

export function createSyllabusRoutes({ authenticate, userDb }: SyllabusRoutesDeps) {
  const routes = new OpenAPIHono<AuthVariables>();

  // Scoped to /subjects so unknown /v1 paths still return 404 instead of 401.
  routes.use("/subjects", authenticate);
  routes.use("/subjects/*", authenticate);

  routes.openapi(listSubjectsRoute, async (c) => {
    const subjects = await listSubjects(userDb(c.get("user")));

    return c.json({ subjects }, 200);
  });

  routes.openapi(listTopicsRoute, async (c) => {
    const { code } = c.req.valid("param");
    const subject = await getSubjectWithTopics(userDb(c.get("user")), code);
    if (!subject) {
      throw new AppError(404, "subject_not_found", "Subject not found.");
    }

    const { topics, ...subjectFields } = subject;
    return c.json(
      {
        subject: subjectFields,
        topics: topics.map((topic) => ({
          id: topic.id,
          code: topic.code,
          name: topic.name,
          sortOrder: topic.sort_order,
          syllabusPoints: topic.syllabus_points.map((point) => ({
            id: point.id,
            code: point.code,
            statement: point.statement,
            sortOrder: point.sort_order,
          })),
        })),
      },
      200,
    );
  });

  return routes;
}
