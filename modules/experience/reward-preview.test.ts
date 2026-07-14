import { describe, expect, it } from "vitest";

import {
  getNextPreviewIndex,
  PREVIEW_AUTOPLAY_MS,
  PREVIEW_INTERACTION_PAUSE_MS,
  shouldAutoRotate,
} from "./reward-preview";

describe("reward preview rotation", () => {
  it("uses the approved timing values", () => {
    expect(PREVIEW_AUTOPLAY_MS).toBe(4_000);
    expect(PREVIEW_INTERACTION_PAUSE_MS).toBe(8_000);
  });

  it("advances and wraps preview indexes", () => {
    expect(getNextPreviewIndex(1, 5)).toBe(2);
    expect(getNextPreviewIndex(4, 5)).toBe(0);
    expect(getNextPreviewIndex(0, 1)).toBe(0);
  });

  it("rotates only when motion and pause policies allow it", () => {
    const available = {
      itemCount: 5,
      reducedMotion: false,
      externallyPaused: false,
      interactionPaused: false,
    };

    expect(shouldAutoRotate(available)).toBe(true);
    expect(shouldAutoRotate({ ...available, itemCount: 1 })).toBe(false);
    expect(shouldAutoRotate({ ...available, reducedMotion: true })).toBe(false);
    expect(shouldAutoRotate({ ...available, externallyPaused: true })).toBe(
      false,
    );
    expect(shouldAutoRotate({ ...available, interactionPaused: true })).toBe(
      false,
    );
  });
});
