"use server";

import { randomInt } from "node:crypto";

import { prisma } from "@/lib/db";
import { assertAuthorized } from "@/modules/auth/auth";
import { GIFT_CODES, isGiftCode, type GiftCode } from "./rewards";

const JENNY_USERNAME = "Jenny";

type PersistedState = {
  isClaimed: boolean;
  claimedGift: string | null;
  claimedAt: Date | null;
  podNumber: number | null;
};

export type DrawResult = {
  ok: true;
  isNewClaim: boolean;
  gift: GiftCode;
  podNumber: number | null;
  claimedAt: string;
};

function normalizeClaim(
  state: PersistedState,
  isNewClaim: boolean,
): DrawResult | null {
  if (!state.isClaimed) {
    return null;
  }

  if (!isGiftCode(state.claimedGift) || !state.claimedAt) {
    throw new Error("Persisted reward state is invalid");
  }

  return {
    ok: true,
    isNewClaim,
    gift: state.claimedGift,
    podNumber: state.podNumber,
    claimedAt: state.claimedAt.toISOString(),
  };
}

export async function decryptPod(podNumber: number): Promise<DrawResult> {
  await assertAuthorized();

  if (!Number.isInteger(podNumber) || podNumber < 1 || podNumber > 5) {
    throw new Error("Invalid Pod Number");
  }

  const userState = await prisma.userState.upsert({
    where: { username: JENNY_USERNAME },
    create: { username: JENNY_USERNAME },
    update: {},
  });

  const existingClaim = normalizeClaim(userState, false);
  if (existingClaim) {
    return existingClaim;
  }

  const candidate = GIFT_CODES[randomInt(0, GIFT_CODES.length)];
  const claimedAt = new Date();
  const claim = await prisma.userState.updateMany({
    where: { id: userState.id, isClaimed: false },
    data: {
      isClaimed: true,
      claimedGift: candidate,
      claimedAt,
      podNumber,
    },
  });

  if (claim.count === 1) {
    return {
      ok: true,
      isNewClaim: true,
      gift: candidate,
      podNumber,
      claimedAt: claimedAt.toISOString(),
    };
  }

  const persistedWinner = await prisma.userState.findUnique({
    where: { username: JENNY_USERNAME },
  });
  const resolvedClaim = persistedWinner
    ? normalizeClaim(persistedWinner, false)
    : null;

  if (!resolvedClaim) {
    throw new Error("Reward claim could not be resolved");
  }

  return resolvedClaim;
}

export async function getJennyStatus(): Promise<DrawResult | null> {
  await assertAuthorized();

  const userState = await prisma.userState.findUnique({
    where: { username: JENNY_USERNAME },
  });

  return userState ? normalizeClaim(userState, false) : null;
}
