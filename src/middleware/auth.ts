import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { createMiddleware } from "hono/factory";
import type { Env } from "../config/env";
import type { Database } from "../lib/database.types";
import { AppError } from "../lib/errors";
import { createUserClient } from "../lib/supabase";

export type UserRole = Database["public"]["Enums"]["user_role"];

export type AuthUser = {
  id: string;
  email: string | undefined;
  /** Kept so services can run queries as this user and keep row-level security in force. */
  accessToken: string;
};

export type AuthVariables = { Variables: { user: AuthUser } };

export type JwtOptions = {
  issuer: string;
  keys: JWTVerifyGetKey;
};

/** Verification settings for this project's Supabase Auth. */
export function supabaseJwtOptions(env: Env): JwtOptions {
  const authUrl = `${env.SUPABASE_URL}/auth/v1`;
  return {
    issuer: authUrl,
    // jose caches the keys and refetches only when it sees an unknown key id.
    keys: createRemoteJWKSet(new URL(`${authUrl}/.well-known/jwks.json`)),
  };
}

function readBearerToken(header: string | undefined): string | undefined {
  const [scheme, token, ...rest] = header?.split(" ") ?? [];
  return scheme?.toLowerCase() === "bearer" && token && rest.length === 0 ? token : undefined;
}

/** Rejects the request with 401 unless it carries a valid Supabase access token. */
export function createAuthMiddleware({ issuer, keys }: JwtOptions) {
  return createMiddleware<AuthVariables>(async (c, next) => {
    const token = readBearerToken(c.req.header("Authorization"));
    if (!token) {
      throw new AppError(401, "unauthorized", "Missing bearer token.");
    }

    let payload;
    try {
      ({ payload } = await jwtVerify(token, keys, {
        issuer,
        audience: "authenticated",
        // Pin the algorithms so a token can never pick a weaker one.
        algorithms: ["ES256", "RS256"],
      }));
    } catch {
      throw new AppError(401, "invalid_token", "Invalid or expired token.");
    }

    if (!payload.sub) {
      throw new AppError(401, "invalid_token", "Invalid or expired token.");
    }

    c.set("user", {
      id: payload.sub,
      email: typeof payload.email === "string" ? payload.email : undefined,
      accessToken: token,
    });
    await next();
  });
}

export type RoleLoader = (user: AuthUser) => Promise<UserRole | null>;

/** Reads the caller's role from `profiles`, as the caller, so row-level security applies. */
export function supabaseRoleLoader(env: Env): RoleLoader {
  return async (user) => {
    const { data, error } = await createUserClient(env, user.accessToken)
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load role: ${error.message}`);
    }
    return data?.role ?? null;
  };
}

/**
 * Builds a guard that allows only the given roles. Use after the auth middleware.
 * The role lives in `profiles`, not in the token, so it is checked on every call
 * and a demoted user loses access immediately.
 */
export function createRoleGuard(loadRole: RoleLoader) {
  return (...allowed: UserRole[]) =>
    createMiddleware<AuthVariables>(async (c, next) => {
      const role = await loadRole(c.get("user"));
      if (!role || !allowed.includes(role)) {
        throw new AppError(403, "forbidden", "You do not have access to this resource.");
      }
      await next();
    });
}