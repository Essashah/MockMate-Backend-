import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import type { JwtOptions } from "../middleware/auth";

export const TEST_ISSUER = "https://example.supabase.co/auth/v1";
export const TEST_USER_ID = "7d1c2d0e-0000-4000-8000-000000000001";
export const TEST_EMAIL = "student@example.com";

type PrivateKey = Awaited<ReturnType<typeof generateKeyPair>>["privateKey"];
type SignOptions = { issuer?: string; audience?: string; expiresIn?: string };

function signWith(privateKey: PrivateKey, options: SignOptions = {}) {
  return new SignJWT({ email: TEST_EMAIL })
    .setProtectedHeader({ alg: "ES256", kid: "test-key" })
    .setSubject(TEST_USER_ID)
    .setIssuer(options.issuer ?? TEST_ISSUER)
    .setAudience(options.audience ?? "authenticated")
    .setIssuedAt()
    .setExpirationTime(options.expiresIn ?? "5m")
    .sign(privateKey);
}

/**
 * A throwaway signing setup for tests: `jwtOptions` trusts one key pair,
 * `sign` uses it, and `signForged` uses a different key the API does not trust.
 */
export async function createTestJwt() {
  const trusted = await generateKeyPair("ES256");
  const attacker = await generateKeyPair("ES256");
  const publicJwk = { ...(await exportJWK(trusted.publicKey)), kid: "test-key", alg: "ES256" };

  const jwtOptions: JwtOptions = {
    issuer: TEST_ISSUER,
    keys: createLocalJWKSet({ keys: [publicJwk] }),
  };

  return {
    jwtOptions,
    sign: (options?: SignOptions) => signWith(trusted.privateKey, options),
    signForged: (options?: SignOptions) => signWith(attacker.privateKey, options),
  };
}
