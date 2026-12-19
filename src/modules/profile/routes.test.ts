import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { parseEnv } from "../../config/env";
import type { Db } from "../../lib/supabase";
import { TEST_EMAIL, TEST_USER_ID, createTestJwt } from "../../test/jwt";
import type { ProfileRow } from "./service";

const env = parseEnv({
  CORS_ORIGINS: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
});

const studentRow: ProfileRow = {
  id: TEST_USER_ID,
  full_name: "Ayesha Khan",
  school: "Beaconhouse",
  role: "student",
  is_paid: false,
};

// In-memory stand-in for the two queries the profile service makes.
function fakeProfileDb(initial: ProfileRow | null) {
  let row = initial;
  const updates: unknown[] = [];

  const db = {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }),
      update: (changes: Partial<ProfileRow>) => {
        updates.push(changes);
        return {
          eq: () => ({
            select: () => ({
              maybeSingle: async () => {
                row = row && { ...row, ...changes };
                return { data: row, error: null };
              },
            }),
          }),
        };
      },
    }),
  } as unknown as Db;

  return { db, updates };
}

let jwt: Awaited<ReturnType<typeof createTestJwt>>;

beforeAll(async () => {
  jwt = await createTestJwt();
});

async function buildApp(row: ProfileRow | null = studentRow) {
  const fake = fakeProfileDb(row);
  const app = createApp(env, {} as Db, { jwt: jwt.jwtOptions, userDb: () => fake.db });
  const token = await jwt.sign();

  const call = (method: string, body?: unknown) =>
    app.request("/v1/me", {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  return { app, call, updates: fake.updates };
}

describe("GET /v1/me", () => {
  it("requires a token", async () => {
    const { app } = await buildApp();

    const res = await app.request("/v1/me");

    expect(res.status).toBe(401);
  });

  it("returns the profile with the email from the token", async () => {
    const { call } = await buildApp();

    const res = await call("GET");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      id: TEST_USER_ID,
      email: TEST_EMAIL,
      fullName: "Ayesha Khan",
      school: "Beaconhouse",
      role: "student",
      isPaid: false,
    });
  });

  it("returns 404 when the profile row does not exist", async () => {
    const { call } = await buildApp(null);

    const res = await call("GET");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "profile_not_found", message: "Profile not found." },
    });
  });
});

describe("PATCH /v1/me", () => {
  it("updates name and school using database column names", async () => {
    const { call, updates } = await buildApp();

    const res = await call("PATCH", { fullName: "  Ayesha K.  ", school: "LGS" });

    expect(res.status).toBe(200);
    expect(updates).toEqual([{ full_name: "Ayesha K.", school: "LGS" }]);
    expect(await res.json()).toMatchObject({ fullName: "Ayesha K.", school: "LGS" });
  });

  it("changes only the fields that were sent", async () => {
    const { call, updates } = await buildApp();

    await call("PATCH", { school: "LGS" });

    expect(updates).toEqual([{ school: "LGS" }]);
  });

  it("clears the school when it is empty or null", async () => {
    const { call, updates } = await buildApp();

    await call("PATCH", { school: "" });
    await call("PATCH", { school: null });

    expect(updates).toEqual([{ school: null }, { school: null }]);
  });

  it("rejects attempts to change role or isPaid and writes nothing", async () => {
    const { call, updates } = await buildApp();

    const role = await call("PATCH", { role: "admin" });
    const paid = await call("PATCH", { fullName: "Ayesha", isPaid: true });

    expect(role.status).toBe(400);
    expect(paid.status).toBe(400);
    expect(updates).toEqual([]);
  });

  it("rejects an empty body and a blank name", async () => {
    const { call, updates } = await buildApp();

    const empty = await call("PATCH", {});
    const blank = await call("PATCH", { fullName: "   " });

    expect(empty.status).toBe(400);
    expect(blank.status).toBe(400);
    expect(updates).toEqual([]);
  });

  it("returns 404 when the profile row does not exist", async () => {
    const { call } = await buildApp(null);

    const res = await call("PATCH", { fullName: "Ayesha" });

    expect(res.status).toBe(404);
  });
});
