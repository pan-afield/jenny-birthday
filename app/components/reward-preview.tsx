"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import {
  getNextPreviewIndex,
  PREVIEW_AUTOPLAY_MS,
  PREVIEW_INTERACTION_PAUSE_MS,
  shouldAutoRotate,
} from "@/modules/experience/reward-preview";
import type { Reward } from "@/modules/rewards/rewards";
import styles from "../birthday-experience.module.css";

type RewardPreviewProps = {
  children: ReactNode;
  externallyPaused: boolean;
  rewards: readonly Reward[];
};

export function RewardPreview({
  children,
  externallyPaused,
  rewards,
}: RewardPreviewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const interactionTimerRef = useRef<number | null>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const currentReward = rewards[currentIndex];
  const autoRotate = shouldAutoRotate({
    itemCount: rewards.length,
    reducedMotion,
    externallyPaused,
    interactionPaused,
  });

  useEffect(() => {
    if (!autoRotate) {
      return;
    }

    const timer = window.setTimeout(() => {
      setCurrentIndex((index) => getNextPreviewIndex(index, rewards.length));
    }, PREVIEW_AUTOPLAY_MS);

    return () => window.clearTimeout(timer);
  }, [autoRotate, currentIndex, rewards.length]);

  useEffect(
    () => () => {
      if (interactionTimerRef.current !== null) {
        window.clearTimeout(interactionTimerRef.current);
      }
    },
    [],
  );

  if (!currentReward) {
    return <>{children}</>;
  }

  const selectReward = (index: number) => {
    setCurrentIndex(index);
    setInteractionPaused(true);

    if (interactionTimerRef.current !== null) {
      window.clearTimeout(interactionTimerRef.current);
    }

    interactionTimerRef.current = window.setTimeout(() => {
      setInteractionPaused(false);
      interactionTimerRef.current = null;
    }, PREVIEW_INTERACTION_PAUSE_MS);
  };

  return (
    <div className={styles.gatePreview}>
      <div className={styles.gatePreviewMedia} aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.div
            key={currentReward.code}
            className={styles.gatePreviewImage}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.72 }}
          >
            <Image
              src={currentReward.image}
              alt=""
              fill
              sizes="100vw"
              quality={84}
              preload={currentIndex === 0}
            />
          </motion.div>
        </AnimatePresence>
        <div className={styles.gatePreviewVeil} />
      </div>

      <div className={styles.gatePreviewDetails}>
        <div className={styles.gatePreviewProgress} aria-hidden="true">
          {rewards.map((reward, index) => (
            <i
              key={reward.code}
              data-active={index === currentIndex ? "true" : undefined}
            />
          ))}
        </div>
        <p className={styles.gatePreviewCounter}>
          REWARD CATEGORY {String(currentIndex + 1).padStart(2, "0")} /{" "}
          {String(rewards.length).padStart(2, "0")}
        </p>
        <p className={styles.gatePreviewCategory}>
          {currentReward.previewCategory}
        </p>
        <p className={styles.gatePreviewClue}>{currentReward.previewClue}</p>
      </div>

      <div className={styles.gatePreviewFormSlot}>{children}</div>

      <div
        className={styles.gatePreviewThumbnails}
        role="group"
        aria-label="奖品类别预览"
      >
        {rewards.map((reward, index) => {
          const selected = index === currentIndex;

          return (
            <button
              key={reward.code}
              type="button"
              className={styles.gatePreviewThumbnail}
              aria-label={`预览奖品类别 ${index + 1}：${reward.previewCategory}`}
              aria-pressed={selected}
              onClick={() => selectReward(index)}
              title={reward.previewCategory}
            >
              <Image
                src={reward.image}
                alt=""
                fill
                sizes="(max-width: 760px) 20vw, 64px"
                quality={84}
              />
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
