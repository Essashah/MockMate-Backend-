import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const validEnv = {
  CORS_ORIGINS: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
};

describe("parseEnv", () => {
  it("parses a valid environment and applies defaults", () => {
    const env = parseEnv(validEnv);

    expect(env.PORT).toBe(4000);
    expect(env.NODE_ENV).toBe("development");
    expect(env.SUPABASE_URL).toBe("https://example.supabase.co");
  });

  it("coerces PORT from a string to a number", () => {
    expect(parseEnv({ ...validEnv, PORT: "8080" }).PORT).toBe(8080);
  });

  it("splits CORS_ORIGINS and trims whitespace", () => {
    const env = parseEnv({
      ...validEnv,
      CORS_ORIGINS: "http://localhost:3000, https://mockmate.pk ,",
    });

    expect(env.CORS_ORIGINS).toEqual(["http://localhost:3000", "https://mockmate.pk"]);
  });

  it("treats empty strings as unset", () => {
    const env = parseEnv({ ...validEnv, PORT: "", ANTHROPIC_API_KEY: "" });

    expect(env.PORT).toBe(4000);
    expect(env.ANTHROPIC_API_KEY).toBeUndefined();
  });

  it("throws when a required variable is missing", () => {
    expect(() => parseEnv({ ...validEnv, SUPABASE_URL: undefined })).toThrow(/SUPABASE_URL/);
  });

  it("rejects swapped Supabase keys", () => {
    expect(() =>
      parseEnv({
        ...validEnv,
        SUPABASE_PUBLISHABLE_KEY: "sb_secret_test",
        SUPABASE_SECRET_KEY: "sb_publishable_test",
      }),
    ).toThrow(/SUPABASE_PUBLISHABLE_KEY/);
  });

  it("does not include secret values in the error message", () => {
    expect.assertions(1);
    try {
      parseEnv({ ...validEnv, SUPABASE_SECRET_KEY: "wrong-prefix-value" });
    } catch (error) {
      expect((error as Error).message).not.toContain("wrong-prefix-value");
    }
  });
});