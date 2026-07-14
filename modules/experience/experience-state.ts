import {
  getReward,
  isGiftCode,
  type Reward,
} from "@/modules/rewards/rewards";

export type ClaimSnapshot = {
  gift: string;
  podNumber: number | null;
  claimedAt: string;
  isNewClaim: boolean;
};

export type ExperienceState =
  | { scene: "gate"; error?: string }
  | { scene: "initialize" }
  | { scene: "pods"; error?: string }
  | { scene: "confirm"; selectedPod: number }
  | { scene: "decrypt"; selectedPod: number }
  | { scene: "reward"; reward: Reward; claim: ClaimSnapshot };

export type ExperienceEvent =
  | { type: "ACTIVATION_SUCCEEDED"; claim?: ClaimSnapshot | null }
  | { type: "ACTIVATION_FAILED"; message: string }
  | { type: "INITIALIZATION_COMPLETE" }
  | { type: "POD_SELECTED"; podNumber: number }
  | { type: "DRAW_CANCELLED" }
  | { type: "DRAW_CONFIRMED" }
  | { type: "DRAW_SUCCEEDED"; claim: ClaimSnapshot }
  | { type: "DRAW_FAILED"; message: string };

type InitialExperience = {
  authorized: boolean;
  claim?: ClaimSnapshot | null;
  error?: string;
};

function createRewardState(claim: ClaimSnapshot): ExperienceState {
  if (!isGiftCode(claim.gift)) {
    return { scene: "pods", error: "REWARD_DATA_INVALID" };
  }

  return {
    scene: "reward",
    reward: getReward(claim.gift),
    claim,
  };
}

export function createInitialExperienceState({
  authorized,
  claim,
  error,
}: InitialExperience): ExperienceState {
  if (!authorized) {
    return error ? { scene: "gate", error } : { scene: "gate" };
  }

  if (claim) {
    return createRewardState(claim);
  }

  return error ? { scene: "pods", error } : { scene: "pods" };
}

export function experienceReducer(
  state: ExperienceState,
  event: ExperienceEvent,
): ExperienceState {
  switch (state.scene) {
    case "gate":
      if (event.type === "ACTIVATION_SUCCEEDED") {
        return event.claim
          ? createRewardState(event.claim)
          : { scene: "initialize" };
      }
      if (event.type === "ACTIVATION_FAILED") {
        return { scene: "gate", error: event.message };
      }
      return state;

    case "initialize":
      return event.type === "INITIALIZATION_COMPLETE"
        ? { scene: "pods" }
        : state;

    case "pods":
      if (
        event.type === "POD_SELECTED" &&
        Number.isInteger(event.podNumber) &&
        event.podNumber >= 1 &&
        event.podNumber <= 5
      ) {
        return { scene: "confirm", selectedPod: event.podNumber };
      }
      return state;

    case "confirm":
      if (event.type === "DRAW_CANCELLED") {
        return { scene: "pods" };
      }
      if (event.type === "DRAW_CONFIRMED") {
        return { scene: "decrypt", selectedPod: state.selectedPod };
      }
      return state;

    case "decrypt":
      if (event.type === "DRAW_SUCCEEDED") {
        return createRewardState(event.claim);
      }
      if (event.type === "DRAW_FAILED") {
        return { scene: "pods", error: event.message };
      }
      return state;

    case "reward":
      return state;
  }
}
