import { describe, expect, it } from "vitest";

import {
  createInitialExperienceState,
  experienceReducer,
  type ClaimSnapshot,
} from "./experience-state";

const claim: ClaimSnapshot = {
  gift: "XINJIANG_FLIGHT",
  podNumber: 2,
  claimedAt: "2026-06-24T12:00:00.000Z",
  isNewClaim: true,
};

describe("experience state", () => {
  it("moves from Gate through Initialize to Pods", () => {
    const gate = createInitialExperienceState({ authorized: false });
    const initialize = experienceReducer(gate, {
      type: "ACTIVATION_SUCCEEDED",
    });
    const pods = experienceReducer(initialize, {
      type: "INITIALIZATION_COMPLETE",
    });

    expect(gate).toEqual({ scene: "gate" });
    expect(initialize).toEqual({ scene: "initialize" });
    expect(pods).toEqual({ scene: "pods" });
  });

  it("moves directly from Gate to a persisted Reward after activation", () => {
    const gate = createInitialExperienceState({ authorized: false });

    expect(
      experienceReducer(gate, {
        type: "ACTIVATION_SUCCEEDED",
        claim: { ...claim, isNewClaim: false },
      }),
    ).toMatchObject({
      scene: "reward",
      reward: { code: "XINJIANG_FLIGHT" },
      claim: { isNewClaim: false },
    });
  });

  it("moves from Pods through Confirm and Decrypt to Reward", () => {
    const pods = createInitialExperienceState({ authorized: true });
    const confirm = experienceReducer(pods, {
      type: "POD_SELECTED",
      podNumber: 2,
    });
    const decrypt = experienceReducer(confirm, { type: "DRAW_CONFIRMED" });
    const reward = experienceReducer(decrypt, {
      type: "DRAW_SUCCEEDED",
      claim,
    });

    expect(confirm).toEqual({ scene: "confirm", selectedPod: 2 });
    expect(decrypt).toEqual({ scene: "decrypt", selectedPod: 2 });
    expect(reward).toMatchObject({
      scene: "reward",
      reward: {
        code: "XINJIANG_FLIGHT",
        image: "/rewards/xinjiang-flight.webp",
      },
      claim,
    });
  });

  it("returns to Pods when confirmation is cancelled", () => {
    const confirm = experienceReducer(
      createInitialExperienceState({ authorized: true }),
      { type: "POD_SELECTED", podNumber: 4 },
    );

    expect(experienceReducer(confirm, { type: "DRAW_CANCELLED" })).toEqual({
      scene: "pods",
    });
  });

  it("returns to Pods with a recoverable draw error", () => {
    const decrypt = {
      scene: "decrypt" as const,
      selectedPod: 3,
    };

    expect(
      experienceReducer(decrypt, {
        type: "DRAW_FAILED",
        message: "ORACLE_LINK_INTERRUPTED",
      }),
    ).toEqual({
      scene: "pods",
      error: "ORACLE_LINK_INTERRUPTED",
    });
  });

  it("creates a direct Reward state for a returning authorized user", () => {
    const state = createInitialExperienceState({
      authorized: true,
      claim: { ...claim, isNewClaim: false },
    });

    expect(state).toMatchObject({
      scene: "reward",
      reward: { code: "XINJIANG_FLIGHT" },
      claim: { isNewClaim: false },
    });
  });

  it("does not construct a Reward state from an unknown gift", () => {
    const decrypt = {
      scene: "decrypt" as const,
      selectedPod: 1,
    };

    expect(
      experienceReducer(decrypt, {
        type: "DRAW_SUCCEEDED",
        claim: { ...claim, gift: "UNKNOWN" },
      }),
    ).toEqual({
      scene: "pods",
      error: "REWARD_DATA_INVALID",
    });
  });
});
