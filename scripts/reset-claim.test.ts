import { describe, expect, it } from "vitest";

import {
  assertLocalDatabaseUrl,
  describeResetResult,
} from "./reset-claim.mjs";

describe("assertLocalDatabaseUrl", () => {
  it.each([
    "postgresql://postgres:postgres@localhost:51214/template1",
    "postgresql://postgres:postgres@127.0.0.1:51214/template1",
    "postgresql://postgres:postgres@[::1]:51214/template1",
  ])("allows a loopback database URL: %s", (databaseUrl) => {
    expect(assertLocalDatabaseUrl(databaseUrl)).toBe(databaseUrl);
  });

  it.each([
    undefined,
    "not-a-url",
    "postgresql://postgres:secret@db.example.com:5432/app",
  ])("rejects a missing, invalid, or remote URL", (databaseUrl) => {
    expect(() => assertLocalDatabaseUrl(databaseUrl)).toThrow(
      /local database/i,
    );
  });
});

describe("describeResetResult", () => {
  it("reports a reset when Jenny was updated", () => {
    expect(describeResetResult(1)).toBe("Jenny's claim has been reset.");
  });

  it("reports a no-op when Jenny does not exist", () => {
    expect(describeResetResult(0)).toBe(
      "No Jenny claim record was found; nothing was changed.",
    );
  });
});
