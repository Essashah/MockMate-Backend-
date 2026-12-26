import { OpenAPIHono, z } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import type { Env } from "./config/env";
import { AppError, errorBody } from "./lib/errors";
import { createUserClient, type Db } from "./lib/supabase";
import {
  createAuthMiddleware,
  createRoleGuard,
  supabaseJwtOptions,
  supabaseRoleLoader,
  type AuthUser,
  type JwtOptions,
  type RoleLoader,
} from "./middleware/auth";
import { createHealthRoutes } from "./modules/health/routes";
import { createProfileRoutes } from "./modules/profile/routes";
import { createGeminiEmbedder, type Embedder } from "./modules/rag/embed";
import { createRagRoutes } from "./modules/rag/routes";
import { createSyllabusRoutes } from "./modules/syllabus/routes";

// Overridable so tests can use local signing keys and a fake database.
export type AppOptions = {
  jwt?: JwtOptions;
  userDb?: (user: AuthUser) => Db;
  loadRole?: RoleLoader;
  embed?: Embedder;
};

export function createApp(env: Env, adminDb: Db, options: AppOptions = {}) {
  const authenticate = createAuthMiddleware(options.jwt ?? supabaseJwtOptions(env));
  const userDb = options.userDb ?? ((user: AuthUser) => createUserClient(env, user.accessToken));
  const loadRole = options.loadRole ?? supabaseRoleLoader(env);
  const requireStaff = createRoleGuard(loadRole)("teacher", "admin");
  const embed =
    options.embed ?? (env.GEMINI_API_KEY ? createGeminiEmbedder(env.GEMINI_API_KEY) : undefined);

  const app = new OpenAPIHono({
    // Runs when a request fails its route's Zod schema.
    defaultHook: (result, c) => {
      if (!result.success) {
        return c.json(errorBody("validation_error", z.prettifyError(result.error)), 400);
      }
    },
  });

  app.use(requestId());
  app.use(secureHeaders());
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      allowHeaders: ["Authorization", "Content-Type"],
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      exposeHeaders: ["X-Request-Id"],
      maxAge: 600,
    }),
  );

  app.route("/v1", createHealthRoutes(adminDb));
  app.route("/v1", createProfileRoutes({ authenticate, userDb }));
  app.route("/v1", createSyllabusRoutes({ authenticate, userDb }));
  app.route("/v1", createRagRoutes({ authenticate, requireStaff, userDb, embed }));

  // The frontend generates its typed API client from this document.
  app.openAPIRegistry.registerComponent("securitySchemes", "Bearer", {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
    description: "Supabase access token",
  });
  app.doc31("/openapi.json", {
    openapi: "3.1.0",
    info: { title: "MockMate API", version: "0.1.0" },
  });

  app.notFound((c) => c.json(errorBody("not_found", "Route not found."), 404));

  app.onError((err, c) => {
    if (err instanceof AppError) {
      return c.json(errorBody(err.code, err.message), err.status);
    }
    if (err instanceof HTTPException) {
      return c.json(errorBody("http_error", err.message), err.status as 400);
    }

    // Log the detail server-side only. Clients get a generic message so internals never leak.
    console.error(
      JSON.stringify({
        level: "error",
        requestId: c.get("requestId"),
        message: err.message,
        stack: err.stack,
      }),
    );
    return c.json(errorBody("internal_error", "Something went wrong."), 500);
  });

  return app;
}
