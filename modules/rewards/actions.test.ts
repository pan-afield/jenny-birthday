import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  upsert: vi.fn(),
  updateMany: vi.fn(),
  findUnique: vi.fn(),
}));

const authMocks = vi.hoisted(() => ({
  assertAuthorized: vi.fn(),
}));

const cryptoMocks = vi.hoisted(() => ({
  randomInt: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    userState: dbMocks,
  },
}));

vi.mock("@/modules/auth/auth", () => authMocks);

vi.mock("node:crypto", () => ({
  randomInt: cryptoMocks.randomInt,
}));

import { decryptPod, getJennyStatus } from "./actions";

const claimTime = new Date("2026-06-24T12:00:00.000Z");

function state(
  overrides: Partial<{
    id: string;
    username: string;
    isClaimed: boolean;
    claimedGift: string | null;
    claimedAt: Date | null;
    podNumber: number | null;
  }> = {},
) {
  return {
    id: "state-1",
    username: "Jenny",
    isClaimed: false,
    claimedGift: null,
    claimedAt: null,
    podNumber: null,
    ...overrides,
  };
}

describe("birthday draw actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    authMocks.assertAuthorized.mockResolvedValue(undefined);
    cryptoMocks.randomInt.mockReturnValue(2);
  });

  it("rejects an invalid POD before touching the database", async () => {
    await expect(decryptPod(0)).rejects.toThrow("Invalid Pod Number");

    expect(authMocks.assertAuthorized).toHaveBeenCalledOnce();
    expect(dbMocks.upsert).not.toHaveBeenCalled();
  });

  it("returns an existing persisted claim without drawing again", async () => {
    dbMocks.upsert.mockResolvedValue(
      state({
        isClaimed: true,
        claimedGift: "LUXURY_SPA",
        claimedAt: claimTime,
        podNumber: 4,
      }),
    );

    await expect(decryptPod(2)).resolves.toEqual({
      ok: true,
      isNewClaim: false,
      gift: "LUXURY_SPA",
      podNumber: 4,
      claimedAt: claimTime.toISOString(),
    });
    expect(cryptoMocks.randomInt).not.toHaveBeenCalled();
    expect(dbMocks.updateMany).not.toHaveBeenCalled();
  });

  it("persists and returns the winner after a successful conditional claim", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(claimTime);
    dbMocks.upsert.mockResolvedValue(state());
    dbMocks.updateMany.mockResolvedValue({ count: 1 });

    await expect(decryptPod(3)).resolves.toEqual({
      ok: true,
      isNewClaim: true,
      gift: "JELLYCAT",
      podNumber: 3,
      claimedAt: claimTime.toISOString(),
    });
    expect(dbMocks.updateMany).toHaveBeenCalledWith({
      where: { id: "state-1", isClaimed: false },
      data: {
        isClaimed: true,
        claimedGift: "JELLYCAT",
        claimedAt: claimTime,
        podNumber: 3,
      },
    });
  });

  it("returns the persisted winner when another request wins the race", async () => {
    dbMocks.upsert.mockResolvedValue(state());
    dbMocks.updateMany.mockResolvedValue({ count: 0 });
    dbMocks.findUnique.mockResolvedValue(
      state({
        isClaimed: true,
        claimedGift: "WILD_CAMPING",
        claimedAt: claimTime,
        podNumber: 5,
      }),
    );

    await expect(decryptPod(1)).resolves.toEqual({
      ok: true,
      isNewClaim: false,
      gift: "WILD_CAMPING",
      podNumber: 5,
      claimedAt: claimTime.toISOString(),
    });
    expect(dbMocks.findUnique).toHaveBeenCalledWith({
      where: { username: "Jenny" },
    });
  });

  it("returns a normalized status for authorized requests", async () => {
    dbMocks.findUnique.mockResolvedValue(
      state({
        isClaimed: true,
        claimedGift: "BOTANICAL_TREE",
        claimedAt: claimTime,
        podNumber: null,
      }),
    );

    await expect(getJennyStatus()).resolves.toEqual({
      ok: true,
      isNewClaim: false,
      gift: "BOTANICAL_TREE",
      podNumber: null,
      claimedAt: claimTime.toISOString(),
    });
    expect(authMocks.assertAuthorized).toHaveBeenCalledOnce();
  });
});
