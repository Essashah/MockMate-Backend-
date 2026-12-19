import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app";
import { parseEnv } from "../config/env";
import type { Db } from "../lib/supabase";
import { createAuthMiddleware, createRoleGuard, type UserRole } from "./auth";

const ISSUER = "https://example.supabase.co/auth/v1";
const USER_ID = "7d1c2d0e-0000-4000-8000-000000000001";

const env = parseEnv({
  CORS_ORIGINS: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
});

type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
let trusted: Keys;
let attacker: Keys;
let app: ReturnType<typeof createApp>;

async function sign(
  keys: Keys,
  overrides: { issuer?: string; audience?: string; expiresIn?: string } = {},
) {
  return new SignJWT({ email: "student@example.com" })
    .setProtectedHeader({ alg: "ES256", kid: "test-key" })
    .setSubject(USER_ID)
    .setIssuer(overrides.issuer ?? ISSUER)
    .setAudience(overrides.audience ?? "authenticated")
    .setIssuedAt()
    .setExpirationTime(overrides.expiresIn ?? "5m")
    .sign(keys.privateKey);
}

function get(path: string, token?: string) {
  return app.request(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
}

async function errorCode(res: Response) {
  const body = (await res.json()) as { error: { code: string } };
  return body.error.code;
}

beforeAll(async () => {
  trusted = await generateKeyPair("ES256");
  attacker = await generateKeyPair("ES256");

  const publicJwk = { ...(await exportJWK(trusted.publicKey)), kid: "test-key", alg: "ES256" };
  const authenticate = createAuthMiddleware({
    issuer: ISSUER,
    keys: createLocalJWKSet({ keys: [publicJwk] }),
  });
  const requireRole = createRoleGuard(async (user) =>
    user.email === "student@example.com" ? ("student" as UserRole) : null,
  );

  app = createApp(env, {} as Db);
  app.get("/whoami", authenticate, (c) => c.json({ id: c.get("user").id, email: c.get("user").email }));
  app.get("/staff", authenticate, requireRole("teacher", "admin"), (c) => c.json({ ok: true }));
  app.get("/students", authenticate, requireRole("student"), (c) => c.json({ ok: true }));
});

describe("auth middleware", () => {
  it("accepts a valid token and exposes the user", async () => {
    const res = await get("/whoami", await sign(trusted));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: USER_ID, email: "student@example.com" });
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
    const res = await get("/whoami", await sign(trusted, { expiresIn: "-1m" }));

    expect(res.status).toBe(401);
  });

  it("rejects a token signed by another key", async () => {
    const res = await get("/whoami", await sign(attacker));

    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe("invalid_token");
  });

  it("rejects a token from the wrong issuer", async () => {
    const res = await get("/whoami", await sign(trusted, { issuer: "https://evil.example/auth/v1" }));

    expect(res.status).toBe(401);
  });

  it("rejects a token for the wrong audience", async () => {
    const res = await get("/whoami", await sign(trusted, { audience: "anon" }));

    expect(res.status).toBe(401);
  });
});

describe("role guard", () => {
  it("allows a listed role", async () => {
    const res = await get("/students", await sign(trusted));

    expect(res.status).toBe(200);
  });

  it("returns 403 for an unlisted role", async () => {
    const res = await get("/staff", await sign(trusted));

    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe("forbidden");
  });
});
