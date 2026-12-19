import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app";
import { parseEnv } from "./config/env";
import { AppError } from "./lib/errors";
import type { Db } from "./lib/supabase";

const env = parseEnv({
  CORS_ORIGINS: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
});

// Minimal stand-in for the one query the health route makes.
function fakeDb(error: { message: string } | null): Db {
  const query = { limit: async () => ({ error }) };
  return { from: () => ({ select: () => query }) } as unknown as Db;
}

function buildApp(dbError: { message: string } | null = null) {
  return createApp(env, fakeDb(dbError));
}

describe("createApp", () => {
  it("answers GET /v1/health with a request id", async () => {
    const res = await buildApp().request("/v1/health");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("returns 503 from /v1/health when the database fails", async () => {
    const res = await buildApp({ message: "connection refused" }).request("/v1/health");

    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: { code: "database_unavailable", message: "The database is unreachable." },
    });
  });

  it("returns the standard error shape for unknown routes", async () => {
    const res = await buildApp().request("/v1/nope");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "not_found", message: "Route not found." },
    });
  });

  it("allows configured CORS origins only", async () => {
    const preflight = (origin: string) =>
      buildApp().request("/v1/health", {
        method: "OPTIONS",
        headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
      });

    const allowed = await preflight("http://localhost:3000");
    const blocked = await preflight("http://evil.example");

    expect(allowed.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
    expect(blocked.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("maps AppError to its status and code", async () => {
    const app = buildApp();
    app.get("/boom", () => {
      throw new AppError(403, "forbidden", "Not allowed.");
    });

    const res = await app.request("/boom");

    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "forbidden", message: "Not allowed." } });
  });

  it("hides internal error details on unexpected failures", async () => {
    const app = buildApp();
    app.get("/boom", () => {
      throw new Error("secret database password leaked");
    });
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await app.request("/boom");
    const body = JSON.stringify(await res.json());

    expect(res.status).toBe(500);
    expect(body).not.toContain("secret database password");
    expect(logged).toHaveBeenCalledOnce();
    logged.mockRestore();
  });
});
