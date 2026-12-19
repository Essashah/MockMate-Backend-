import { OpenAPIHono, z } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import type { Env } from "./config/env";
import { AppError, errorBody } from "./lib/errors";
import type { Db } from "./lib/supabase";
import { createHealthRoutes } from "./modules/health/routes";

export function createApp(env: Env, adminDb: Db) {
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
