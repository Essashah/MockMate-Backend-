import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app";
import { parseEnv } from "../config/env";
import type { Db } from "../lib/supabase";
import { TEST_EMAIL, TEST_USER_ID, createTestJwt } from "../test/jwt";
import { createAuthMiddleware, createRoleGuard, type UserRole } from "./auth";

const env = parseEnv({
  CORS_ORIGINS: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
});

let jwt: Awaited<ReturnType<typeof createTestJwt>>;
let app: ReturnType<typeof createApp>;

function get(path: string, token?: string) {
  return app.request(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
}

async function errorCode(res: Response) {
  const body = (await res.json()) as { error: { code: string } };
  return body.error.code;
}

beforeAll(async () => {
  jwt = await createTestJwt();

  const authenticate = createAuthMiddleware(jwt.jwtOptions);
  const requireRole = createRoleGuard(async (user) =>
    user.email === TEST_EMAIL ? ("student" as UserRole) : null,
  );

  app = createApp(env, {} as Db, { jwt: jwt.jwtOptions });
  app.get("/whoami", authenticate, (c) => c.json({ id: c.get("user").id, email: c.get("user").email }));
  app.get("/staff", authenticate, requireRole("teacher", "admin"), (c) => c.json({ ok: true }));
  app.get("/students", authenticate, requireRole("student"), (c) => c.json({ ok: true }));
});

describe("auth middleware", () => {
  it("accepts a valid token and exposes the user", async () => {
    const res = await get("/whoami", await jwt.sign());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: TEST_USER_ID, email: TEST_EMAIL });
  });

  it("rejects a missing token", async () => {
    const res = await get("/whoami");

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: "unauthorized", message: "Missing bearer token." },
    });
  });

  it("rejects a non-Bearer scheme and garbage tokens", async () => {
    const basic = await app.request("/whoami", { headers: { Authorization: "Basic abc" } });
    const garbage = await get("/whoami", "not-a-jwt");

    expect(basic.status).toBe(401);
    expect(garbage.status).toBe(401);
  });

  it("rejects an expired token", async () => {
    const res = await get("/whoami", await jwt.sign({ expiresIn: "-1m" }));

    expect(res.status).toBe(401);
  });

  it("rejects a token signed by another key", async () => {
    const res = await get("/whoami", await jwt.signForged());

    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe("invalid_token");
  });

  it("rejects a token from the wrong issuer", async () => {
    const res = await get("/whoami", await jwt.sign({ issuer: "https://evil.example/auth/v1" }));

    expect(res.status).toBe(401);
  });

  it("rejects a token for the wrong audience", async () => {
    const res = await get("/whoami", await jwt.sign({ audience: "anon" }));

    expect(res.status).toBe(401);
  });
});

describe("role guard", () => {
  it("allows a listed role", async () => {
    const res = await get("/students", await jwt.sign());

    expect(res.status).toBe(200);
  });

  it("returns 403 for an unlisted role", async () => {
    const res = await get("/staff", await jwt.sign());

    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe("forbidden");
  });
});
