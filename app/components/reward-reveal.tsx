"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { Check, MapPin } from "lucide-react";

import type { ClaimSnapshot } from "@/modules/experience/experience-state";
import {
  playFeedback,
  vibrateFeedback,
} from "@/modules/experience/feedback";
import type { Reward } from "@/modules/rewards/rewards";
import styles from "../birthday-experience.module.css";

const revealedClaims = new Set<string>();

function formatClaimTime(value: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "long",
    timeStyle: "medium",
    timeZone: "Asia/Shanghai",
  }).format(new Date(value));
}

export function RewardReveal({
  reward,
  claim,
  muted,
}: {
  reward: Reward;
  claim: ClaimSnapshot;
  muted: boolean;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const feedbackRef = useRef({
    claimKey: claim.claimedAt,
    muted,
    shouldPlay: claim.isNewClaim,
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const feedback = feedbackRef.current;
    if (
      feedback.shouldPlay &&
      !revealedClaims.has(feedback.claimKey)
    ) {
      revealedClaims.add(feedback.claimKey);
      playFeedback("reveal", feedback.muted);
      vibrateFeedback("reveal");
    }
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const context = gsap.context(() => {
      const timeline = gsap.timeline();

      if (reduceMotion) {
        timeline
          .from(`.${styles.rewardImage}`, {
            opacity: 0,
            duration: 0.2,
            ease: "sine.out",
          }, 0.12)
          .from(`.${styles.rewardBand}`, {
            opacity: 0,
            duration: 0.2,
            ease: "sine.out",
          }, 0.24);
        return;
      }

      timeline
        .to(`.${styles.rewardResolve}`, {
          opacity: 0,
          duration: 0.72,
          ease: "sine.inOut",
        }, 0.18)
        .from(`.${styles.rewardImage}`, {
          scale: 1.07,
          opacity: 0,
          duration: 1.42,
          ease: "power2.out",
        }, 0.34)
        .from(`.${styles.rewardRule}`, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 0.72,
          ease: "expo.out",
        }, 1.02)
        .from(`.${styles.rewardEyebrow}`, {
          x: -24,
          opacity: 0,
          duration: 0.46,
          ease: "power3.out",
        }, 1.12)
        .from(`.${styles.rewardTitle}`, {
          y: 24,
          opacity: 0,
          duration: 0.7,
          ease: "expo.out",
        }, 1.2)
        .from(`.${styles.rewardDescription}`, {
          opacity: 0,
          duration: 0.64,
          ease: "sine.out",
        }, 1.5)
        .from(`.${styles.rewardMetaItem}`, {
          y: 12,
          opacity: 0,
          duration: 0.36,
          stagger: 0.1,
          ease: "back.out(1.2)",
        }, 1.68);
    }, root);

    return () => context.revert();
  }, []);

  return (
    <section ref={rootRef} className={styles.rewardScene}>
      <div className={styles.rewardImage}>
        <Image
          src={reward.image}
          alt={reward.description}
          fill
          priority
          sizes="100vw"
          quality={84}
          style={{ objectFit: "cover" }}
        />
      </div>
      <div className={styles.rewardResolve} aria-hidden="true" />

      <div className={styles.rewardBand}>
        <div className={styles.rewardRule} />
        <p className={styles.rewardEyebrow}>
          [SUCCESS] POD FULLY DECRYPTED / ASSET DEPLOYED FOR JENNY
        </p>
        <h1 className={styles.rewardTitle}>{reward.title}</h1>
        <p className={styles.rewardDescription}>{reward.description}</p>
        <div className={styles.rewardMeta}>
          <span className={styles.rewardMetaItem}>
            <MapPin size={15} aria-hidden="true" />
            {claim.podNumber
              ? `POD_${String(claim.podNumber).padStart(2, "0")}`
              : "POD_ARCHIVE"}
          </span>
          <span className={styles.rewardMetaItem}>{formatClaimTime(claim.claimedAt)}</span>
          <span className={styles.rewardMetaItem}>
            <Check size={15} aria-hidden="true" />
            SYSTEM STATUS: COMPLETED / RE-SELECTION DISABLED
          </span>
        </div>
      </div>
    </section>
  );
}
