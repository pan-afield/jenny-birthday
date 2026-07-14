"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { motion, useReducedMotion } from "framer-motion";
import { Box, LockKeyhole } from "lucide-react";

import { getExperienceErrorMessage } from "@/modules/experience/messages";
import styles from "../birthday-experience.module.css";

const pods = [1, 2, 3, 4, 5] as const;

export function PodMatrix({
  disabled,
  error,
  onSelect,
}: {
  disabled: boolean;
  error?: string;
  onSelect: (podNumber: number) => void;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const context = gsap.context(() => {
      const timeline = gsap.timeline();
      timeline
        .from(`.${styles.matrixHeader}`, {
          x: -30,
          opacity: 0,
          duration: reduceMotion ? 0.18 : 0.68,
          ease: "expo.out",
        }, 0.14)
        .from(`.${styles.matrixRule}`, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: reduceMotion ? 0.16 : 0.78,
          ease: "sine.inOut",
        }, 0.22)
        .from(`.${styles.pod}`, {
          y: reduceMotion ? 0 : 34,
          opacity: 0,
          duration: reduceMotion ? 0.2 : 0.52,
          stagger: 0.075,
          ease: "power3.out",
          clearProps: "transform,opacity",
        }, 0.34);
    }, root);

    return () => context.revert();
  }, []);

  return (
    <section ref={rootRef} className={`${styles.scene} ${styles.matrixScene}`}>
      <header className={styles.matrixHeader}>
        <div>
          <p className={styles.eyebrow}>礼物盲盒 / 单次领取</p>
          <h1>选择你的生日盲盒</h1>
        </div>
        <div className={styles.matrixCounter}>
          <span>可选盲盒</span>
          <strong>05</strong>
        </div>
      </header>
      <div className={styles.matrixRule} />

      <div className={styles.podGrid} aria-label="生日礼物盲盒">
        {pods.map((podNumber) => {
          const podLabel = `POD_${String(podNumber).padStart(2, "0")}`;
          return (
            <motion.button
              key={podNumber}
              type="button"
              className={styles.pod}
              data-pod={podNumber}
              disabled={disabled}
              onClick={() => onSelect(podNumber)}
              whileHover={
                disabled || shouldReduceMotion ? undefined : { y: -8 }
              }
              whileTap={
                disabled || shouldReduceMotion ? undefined : { scale: 0.985 }
              }
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
              aria-label={`选择 ${podLabel}`}
            >
              <span className={styles.podSignal} aria-hidden="true" />
              <span className={styles.podTopline}>
                <span>{podLabel}</span>
                <LockKeyhole size={14} aria-hidden="true" />
              </span>
              <span className={styles.podCore} aria-hidden="true">
                <span className={styles.podCoreRing} />
                <Box size={30} strokeWidth={1.2} />
              </span>
              <span className={styles.podFooter}>
                <span>礼物已加密</span>
                <span>0{podNumber}.29</span>
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className={styles.matrixStatus} aria-live="polite">
        {error ? (
          <span className={styles.errorText}>
            [ERROR] {getExperienceErrorMessage(error)}
          </span>
        ) : (
          <span>[READY] 请选择一个生日盲盒</span>
        )}
        <span>确认后不可更改</span>
      </div>
    </section>
  );
}
