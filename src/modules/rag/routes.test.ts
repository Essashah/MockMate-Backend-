import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { parseEnv } from "../../config/env";
import type { Db } from "../../lib/supabase";
import type { UserRole } from "../../middleware/auth";
import { createTestJwt } from "../../test/jwt";
import { EMBEDDING_DIMENSIONS } from "./embed";

const env = parseEnv({
  CORS_ORIGINS: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
});

const HIT = {
  id: "44444444-4444-4444-8444-444444444444",
  source_id: "55555555-5555-4555-8555-555555555555",
  title: "Sample notes",
  attribution: "Access for free at example.org",
  section: "Acceleration",
  content: "Acceleration is the change in velocity divided by the time taken.",
  similarity: 0.91,
};

function fakeSearchDb() {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { id: "11111111-1111-4111-8111-111111111111" }, error: null }),
        }),
      }),
    }),
    rpc: async () => ({ data: [HIT], error: null }),
  } as unknown as Db;
}

async function fakeEmbed() {
  return [Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0.01)];
}

let jwt: Awaited<ReturnType<typeof createTestJwt>>;

beforeAll(async () => {
  jwt = await createTestJwt();
});

function buildApp(role: UserRole, embed: typeof fakeEmbed | undefined = fakeEmbed) {
  return createApp(env, {} as Db, {
    jwt: jwt.jwtOptions,
    userDb: () => fakeSearchDb(),
    loadRole: async () => role,
    embed,
  });
}

async function authed(app: ReturnType<typeof buildApp>, path: string) {
  return app.request(path, { headers: { Authorization: `Bearer ${await jwt.sign()}` } });
}

describe("GET /v1/sources/search", () => {
  it("requires a token", async () => {
    const res = await buildApp("teacher").request("/v1/sources/search?q=acceleration");
    expect(res.status).toBe(401);
  });

  it("rejects a student", async () => {
    const res = await authed(buildApp("student"), "/v1/sources/search?q=acceleration");
    expect(res.status).toBe(403);
  });

  it("returns hits for a teacher", async () => {
    const res = await authed(buildApp("teacher"), "/v1/sources/search?q=acceleration&subject=5054");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      hits: [
        {
          id: HIT.id,
          sourceId: HIT.source_id,
          title: HIT.title,
          attribution: HIT.attribution,
          section: HIT.section,
          content: HIT.content,
          similarity: HIT.similarity,
        },
      ],
    });
  });

  it("returns 503 when embeddings are not configured", async () => {
    const app = createApp(env, {} as Db, {
      jwt: jwt.jwtOptions,
      userDb: () => fakeSearchDb(),
      loadRole: async () => "teacher",
    });
    const res = await app.request("/v1/sources/search?q=acceleration", {
      headers: { Authorization: `Bearer ${await jwt.sign()}` },
    });
    expect(res.status).toBe(503);
  });
});
