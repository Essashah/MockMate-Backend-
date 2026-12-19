import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../app";
import { parseEnv } from "../../config/env";
import type { Db } from "../../lib/supabase";
import { createTestJwt } from "../../test/jwt";

const env = parseEnv({
  CORS_ORIGINS: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
});

const SUBJECT_ID = "11111111-1111-4111-8111-111111111111";
const TOPIC_ID = "22222222-2222-4222-8222-222222222222";
const POINT_ID = "33333333-3333-4333-8333-333333333333";

const subjectRow = { id: SUBJECT_ID, code: "4024", name: "Mathematics" };
const subjectWithTopicsRow = {
  ...subjectRow,
  topics: [
    {
      id: TOPIC_ID,
      code: "T1",
      name: "Number",
      sort_order: 1,
      syllabus_points: [{ id: POINT_ID, code: "1.1", statement: "Identify natural numbers", sort_order: 1 }],
    },
  ],
};

// One chainable stand-in for every query shape the syllabus service builds.
function fakeSyllabusDb(result: unknown) {
  const chain = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    maybeSingle: async () => ({ data: result, error: null }),
    then: (resolve: (value: unknown) => void) => resolve({ data: result, error: null }),
  };
  return { from: () => chain } as unknown as Db;
}

let jwt: Awaited<ReturnType<typeof createTestJwt>>;

beforeAll(async () => {
  jwt = await createTestJwt();
});

function buildApp(result: unknown) {
  return createApp(env, {} as Db, { jwt: jwt.jwtOptions, userDb: () => fakeSyllabusDb(result) });
}

async function authed(app: ReturnType<typeof buildApp>, path: string) {
  return app.request(path, { headers: { Authorization: `Bearer ${await jwt.sign()}` } });
}

describe("GET /v1/subjects", () => {
  it("requires a token", async () => {
    const res = await buildApp([]).request("/v1/subjects");

    expect(res.status).toBe(401);
  });

  it("lists subjects", async () => {
    const res = await authed(buildApp([subjectRow]), "/v1/subjects");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ subjects: [subjectRow] });
  });
});

describe("GET /v1/subjects/:code/topics", () => {
  it("requires a token", async () => {
    const res = await buildApp(null).request("/v1/subjects/4024/topics");

    expect(res.status).toBe(401);
  });

  it("returns topics with syllabus points in camelCase", async () => {
    const res = await authed(buildApp(subjectWithTopicsRow), "/v1/subjects/4024/topics");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      subject: subjectRow,
      topics: [
        {
          id: TOPIC_ID,
          code: "T1",
          name: "Number",
          sortOrder: 1,
          syllabusPoints: [
            { id: POINT_ID, code: "1.1", statement: "Identify natural numbers", sortOrder: 1 },
          ],
        },
      ],
    });
  });

  it("returns 404 for an unknown subject code", async () => {
    const res = await authed(buildApp(null), "/v1/subjects/9999/topics");

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "subject_not_found", message: "Subject not found." },
    });
  });
});

describe("GET /openapi.json", () => {
  it("is public and documents every endpoint with the bearer scheme", async () => {
    const res = await buildApp(null).request("/openapi.json");
    const spec = (await res.json()) as {
      openapi: string;
      paths: Record<string, unknown>;
      components: { securitySchemes: Record<string, unknown> };
    };

    expect(res.status).toBe(200);
    expect(spec.openapi).toBe("3.1.0");
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining(["/v1/health", "/v1/me", "/v1/subjects", "/v1/subjects/{code}/topics"]),
    );
    expect(spec.components.securitySchemes).toHaveProperty("Bearer");
  });
});
