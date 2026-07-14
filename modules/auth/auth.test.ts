import { describe, expect, it } from "vitest";

import {
  createSessionToken,
  isTokenMatch,
  verifySessionToken,
} from "./auth";

const SECRET = "test-session-secret-with-enough-entropy";

describe("isTokenMatch", () => {
  it("accepts the configured token", () => {
    expect(isTokenMatch("configured-test-token", "configured-test-token")).toBe(
      true,
    );
  });

  it("rejects different tokens without requiring equal lengths", () => {
    expect(isTokenMatch("wrong", "configured-test-token")).toBe(false);
    expect(isTokenMatch("configured-test-token-extra", "configured-test-token")).toBe(
      false,
    );
  });
});

describe("signed session token", () => {
  it("creates a signed token with only version and expiry in its payload", () => {
    const token = createSessionToken(SECRET, 2_000);
    const [encodedPayload, signature] = token.split(".");
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    );

    expect(payload).toEqual({ version: 1, expiresAt: 2_000 });
    expect(signature).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("verifies a valid unexpired token", () => {
    const token = createSessionToken(SECRET, 2_000);

    expect(verifySessionToken(token, SECRET, 1_999)).toBe(true);
  });

  it("rejects a tampered signature", () => {
    const token = createSessionToken(SECRET, 2_000);
    const [payload] = token.split(".");

    expect(verifySessionToken(`${payload}.invalid`, SECRET, 1_000)).toBe(false);
  });

  it("rejects an expired token", () => {
    const token = createSessionToken(SECRET, 2_000);

    expect(verifySessionToken(token, SECRET, 2_000)).toBe(false);
  });

  it("rejects malformed tokens", () => {
    expect(verifySessionToken("not-a-session", SECRET, 1_000)).toBe(false);
  });
});
