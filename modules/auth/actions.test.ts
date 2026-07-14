import { beforeEach, describe, expect, it, vi } from "vitest";

const authMocks = vi.hoisted(() => ({
  isTokenMatch: vi.fn(),
  setAuthorizedCookie: vi.fn(),
}));

vi.mock("@/modules/auth/auth", () => authMocks);

import { activateProject } from "./actions";

describe("activateProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("JENNY_ACCESS_TOKEN", "configured-test-token");
    vi.stubEnv("JENNY_SESSION_SECRET", "configured-test-session-secret");
    authMocks.setAuthorizedCookie.mockResolvedValue(undefined);
  });

  it("reports unavailable when server secrets are missing", async () => {
    vi.stubEnv("JENNY_SESSION_SECRET", "");

    await expect(activateProject("candidate")).resolves.toEqual({
      ok: false,
      reason: "UNAVAILABLE",
    });
    expect(authMocks.isTokenMatch).not.toHaveBeenCalled();
  });

  it("rejects an invalid token without setting a cookie", async () => {
    authMocks.isTokenMatch.mockReturnValue(false);

    await expect(activateProject("wrong-token")).resolves.toEqual({
      ok: false,
      reason: "INVALID_TOKEN",
    });
    expect(authMocks.setAuthorizedCookie).not.toHaveBeenCalled();
  });

  it("sets the signed authorization cookie after a valid token", async () => {
    authMocks.isTokenMatch.mockReturnValue(true);

    await expect(activateProject("configured-test-token")).resolves.toEqual({
      ok: true,
    });
    expect(authMocks.setAuthorizedCookie).toHaveBeenCalledOnce();
  });
});
