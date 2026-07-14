"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

import type { ClaimSnapshot } from "@/modules/experience/experience-state";
import {
  playFeedback,
  vibrateFeedback,
} from "@/modules/experience/feedback";
import { createSingleFlight } from "@/modules/experience/single-flight";
import { decryptPod } from "@/modules/rewards/actions";
import styles from "../birthday-experience.module.css";

const lines = [
  "ESTABLISHING ORACLE LINK",
  "COLLAPSING PROBABILITY FIELD",
  "WRITING PERMANENT MEMORY",
  "RESOLVING DECRYPTED ASSET",
];

type DrawResponse = Awaited<ReturnType<typeof decryptPod>>;

const requestDraw = createSingleFlight<number, DrawResponse>(async (podNumber) => {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const minimumSequence = new Promise<void>((resolve) => {
    window.setTimeout(resolve, reducedMotion ? 420 : 2_250);
  });
  const [result] = await Promise.all([decryptPod(podNumber), minimumSequence]);
  return result;
});

export function DecryptSequence({
  podNumber,
  muted,
  onSuccess,
  onError,
}: {
  podNumber: number;
  muted: boolean;
  onSuccess: (claim: ClaimSnapshot) => void;
  onError: (message: string) => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const context = gsap.context(() => {
      const timeline = gsap.timeline();
      timeline
        .from(`.${styles.decryptPod}`, {
          scale: reduceMotion ? 1 : 0.72,
          opacity: 0,
          duration: reduceMotion ? 0.18 : 0.92,
          ease: "sine.out",
        }, 0.16)
        .from(`.${styles.decryptTitle}`, {
          x: reduceMotion ? 0 : -28,
          opacity: 0,
          duration: reduceMotion ? 0.18 : 0.58,
          ease: "expo.out",
        }, 0.3)
        .from(`.${styles.decryptLine}`, {
          y: 10,
          opacity: 0,
          duration: reduceMotion ? 0.14 : 0.3,
          stagger: reduceMotion ? 0.04 : 0.34,
          ease: "power2.out",
        }, 0.58)
        .from(`.${styles.decryptProgress}`, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: reduceMotion ? 0.2 : 1.72,
          ease: "sine.inOut",
        }, 0.72);
    }, root);

    return () => context.revert();
  }, []);

  useEffect(() => {
    let active = true;
    const draw = requestDraw(podNumber);

    if (draw.started) {
      playFeedback("confirm", muted);
      vibrateFeedback("confirm");
    }

    draw.promise
      .then((result) => {
        if (!active) return;
        onSuccess({
          gift: result.gift,
          podNumber: result.podNumber,
          claimedAt: result.claimedAt,
          isNewClaim: result.isNewClaim,
        });
      })
      .catch(() => {
        if (active) onError("ORACLE_LINK_INTERRUPTED / RETRY AVAILABLE");
      });

    return () => {
      active = false;
    };
  }, [muted, onError, onSuccess, podNumber]);

  return (
    <section ref={rootRef} className={`${styles.scene} ${styles.decryptScene}`}>
      <div className={styles.decryptCopy}>
        <p className={styles.eyebrow}>THE ORACLE / ACTIVE REQUEST</p>
        <h1 className={styles.decryptTitle}>Decrypting permanent memory</h1>
        <div className={styles.decryptTerminal}>
          {lines.map((line, index) => (
            <p key={line} className={styles.decryptLine}>
              <span>0{index + 1}</span>
              <span>{line}</span>
            </p>
          ))}
        </div>
        <div className={styles.decryptTrack}>
          <div className={styles.decryptProgress} />
        </div>
      </div>

      <div className={styles.decryptPod} aria-hidden="true">
        <span>SELECTED NODE</span>
        <strong>POD_{String(podNumber).padStart(2, "0")}</strong>
        <div className={styles.decryptRings}>
          <i />
          <i />
          <i />
        </div>
      </div>
    </section>
  );
}
