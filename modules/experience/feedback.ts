export type FeedbackCue = "activate" | "ready" | "confirm" | "reveal";

const frequencies: Record<FeedbackCue, [number, number]> = {
  activate: [220, 440],
  ready: [330, 660],
  confirm: [180, 300],
  reveal: [260, 780],
};

let audioContext: AudioContext | null = null;

export function playFeedback(cue: FeedbackCue, muted: boolean): void {
  if (muted || typeof window === "undefined") {
    return;
  }

  const AudioContextConstructor =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioContextConstructor) {
    return;
  }

  audioContext ??= new AudioContextConstructor();
  const context = audioContext;
  const [startFrequency, endFrequency] = frequencies[cue];
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  const duration = cue === "reveal" ? 0.48 : 0.2;

  oscillator.type = cue === "confirm" ? "square" : "sine";
  oscillator.frequency.setValueAtTime(startFrequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
}

export function vibrateFeedback(cue: "confirm" | "reveal"): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) {
    return;
  }

  navigator.vibrate(cue === "reveal" ? [24, 50, 42] : 18);
}
