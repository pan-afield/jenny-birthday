"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

import { playFeedback } from "@/modules/experience/feedback";
import styles from "../birthday-experience.module.css";

const terminalLines = [
  "AUTH_SIGNATURE ........ VERIFIED",
  "MEMORY_STREAM ......... MOUNTED",
  "ORACLE_ENTROPY ........ SECURE",
  "POD_MATRIX ............ ONLINE",
];

export function Initialization({
  muted,
  onComplete,
}: {
  muted: boolean;
  onComplete: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        onComplete: () => {
          playFeedback("ready", muted);
          onComplete();
        },
      });

      if (reduceMotion) {
        timeline.from(root, { opacity: 0, duration: 0.16, ease: "sine.out" });
        timeline.to({}, { duration: 0.35 });
        return;
      }

      timeline
        .from(`.${styles.initCode}`, {
          x: -34,
          opacity: 0,
          duration: 0.62,
          ease: "expo.out",
        }, 0.16)
        .from(`.${styles.initOrbit}`, {
          scale: 0.72,
          rotation: -20,
          opacity: 0,
          duration: 1.05,
          ease: "sine.out",
        }, 0.24)
        .from(`.${styles.terminalLine}`, {
          y: 10,
          opacity: 0,
          duration: 0.26,
          stagger: 0.21,
          ease: "power2.out",
        }, 0.56)
        .from(`.${styles.progressTrace}`, {
          scaleX: 0,
          duration: 1.72,
          transformOrigin: "left center",
          ease: "sine.inOut",
        }, 0.72)
        .from(`.${styles.initPercentage}`, {
          opacity: 0,
          scale: 0.9,
          duration: 0.38,
          ease: "back.out(1.3)",
        }, 1.78)
        .to({}, { duration: 0.44 });
    }, root);

    return () => context.revert();
  }, [muted, onComplete]);

  return (
    <section ref={rootRef} className={`${styles.scene} ${styles.initScene}`}>
      <div className={styles.initCode}>
        <p className={styles.eyebrow}>SYSTEM BOOT / PROJECT_JENNY</p>
        <h2>Initializing private memory field</h2>
        <div className={styles.terminal}>
          {terminalLines.map((line) => (
            <p key={line} className={styles.terminalLine}>
              <span>&gt;</span> {line}
            </p>
          ))}
        </div>
      </div>

      <div className={styles.initOrbit} aria-hidden="true">
        <div className={styles.orbitRing} />
        <div className={styles.orbitRing} />
        <div className={styles.orbitCore}>29</div>
      </div>

      <div className={styles.initProgress}>
        <div className={styles.progressMeta}>
          <span>FIELD SYNCHRONIZATION</span>
          <span className={styles.initPercentage}>100%</span>
        </div>
        <div className={styles.progressTrack}>
          <div className={styles.progressTrace} />
        </div>
      </div>
    </section>
  );
}
