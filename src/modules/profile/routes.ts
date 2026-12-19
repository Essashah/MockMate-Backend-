import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import type { MiddlewareHandler } from "hono";
import { AppError, errorResponseSchema } from "../../lib/errors";
import type { Db } from "../../lib/supabase";
import type { AuthUser, AuthVariables } from "../../middleware/auth";
import { getProfile, updateProfile, type ProfileChanges, type ProfileRow } from "./service";

const profileSchema = z
  .object({
    id: z.uuid(),
    email: z.string().nullable(),
    fullName: z.string().nullable(),
    school: z.string().nullable(),
    role: z.enum(["student", "teacher", "admin"]),
    isPaid: z.boolean(),
  })
  .openapi("Profile");

// Strict so that unknown keys such as `role` or `isPaid` are rejected, not silently ignored.
const updateProfileSchema = z
  .strictObject({
    fullName: z.string().trim().min(1).max(100).optional(),
    school: z.string().trim().max(100).nullable().optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: "Provide at least one field to update." })
  .openapi("UpdateProfile");

const errorContent = { "application/json": { schema: errorResponseSchema } };
const security = [{ Bearer: [] }];

const getMeRoute = createRoute({
  method: "get",
  path: "/me",
  tags: ["profile"],
  summary: "Get the signed-in user's profile",
  security,
  responses: {
    200: { description: "The profile", content: { "application/json": { schema: profileSchema } } },
    401: { description: "Missing or invalid token", content: errorContent },
    404: { description: "No profile exists for this user", content: errorContent },
  },
});

const updateMeRoute = createRoute({
  method: "patch",
  path: "/me",
  tags: ["profile"],
  summary: "Update the signed-in user's name or school",
  security,
  request: {
    body: { required: true, content: { "application/json": { schema: updateProfileSchema } } },
  },
  responses: {
    200: { description: "The updated profile", content: { "application/json": { schema: profileSchema } } },
    400: { description: "Invalid body", content: errorContent },
    401: { description: "Missing or invalid token", content: errorContent },
    404: { description: "No profile exists for this user", content: errorContent },
  },
});

function toResponse(row: ProfileRow, email: string | undefined) {
  return {
    id: row.id,
    email: email ?? null,
    fullName: row.full_name,
    school: row.school,
    role: row.role,
    isPaid: row.is_paid,
  };
}

function profileNotFound() {
  return new AppError(404, "profile_not_found", "Profile not found.");
}

type ProfileRoutesDeps = {
  authenticate: MiddlewareHandler<AuthVariables>;
  userDb: (user: AuthUser) => Db;
};

export function createProfileRoutes({ authenticate, userDb }: ProfileRoutesDeps) {
  const routes = new OpenAPIHono<AuthVariables>();

  // Scoped to /me so unknown /v1 paths still return 404 instead of 401.
  routes.use("/me", authenticate);

  routes.openapi(getMeRoute, async (c) => {
    const user = c.get("user");
    const row = await getProfile(userDb(user), user.id);
    if (!row) throw profileNotFound();

    return c.json(toResponse(row, user.email), 200);
  });

  routes.openapi(updateMeRoute, async (c) => {
    const user = c.get("user");
    const body = c.req.valid("json");

    const changes: ProfileChanges = {
      ...(body.fullName !== undefined && { full_name: body.fullName }),
      // An empty school means "clear it".
      ...(body.school !== undefined && { school: body.school || null }),
    };
    const row = await updateProfile(userDb(user), user.id, changes);
    if (!row) throw profileNotFound();

    return c.json(toResponse(row, user.email), 200);
  });

  return routes;
}
