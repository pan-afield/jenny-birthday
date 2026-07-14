export const PREVIEW_AUTOPLAY_MS = 4_000;
export const PREVIEW_INTERACTION_PAUSE_MS = 8_000;

export function getNextPreviewIndex(
  currentIndex: number,
  itemCount: number,
): number {
  return itemCount > 1 ? (currentIndex + 1) % itemCount : 0;
}

type AutoRotatePolicy = {
  itemCount: number;
  reducedMotion: boolean;
  externallyPaused: boolean;
  interactionPaused: boolean;
};

export function shouldAutoRotate({
  itemCount,
  reducedMotion,
  externallyPaused,
  interactionPaused,
}: AutoRotatePolicy): boolean {
  return (
    itemCount > 1 &&
    !reducedMotion &&
    !externallyPaused &&
    !interactionPaused
  );
}
