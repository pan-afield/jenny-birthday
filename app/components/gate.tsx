"use client";

import { useRef, useState } from "react";
import { gsap } from "gsap";
import { Eye, EyeOff, KeyRound } from "lucide-react";

import { activateProject } from "@/modules/auth/actions";
import type { ClaimSnapshot } from "@/modules/experience/experience-state";
import { playFeedback } from "@/modules/experience/feedback";
import { getExperienceErrorMessage } from "@/modules/experience/messages";
import { getJennyStatus } from "@/modules/rewards/actions";
import { GIFT_CODES, getReward } from "@/modules/rewards/rewards";
import { RewardPreview } from "./reward-preview";
import styles from "../birthday-experience.module.css";

const REWARD_PREVIEWS = GIFT_CODES.map(getReward);

type GateProps = {
  error?: string;
  muted: boolean;
  onActivated: (claim: ClaimSnapshot | null) => void;
  onError: (message: string) => void;
};

export function Gate({
  error,
  muted,
  onActivated,
  onError,
}: GateProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [pending, setPending] = useState(false);
  const [previewPaused, setPreviewPaused] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || !token.trim()) return;

    setPending(true);
    let result;

    try {
      result = await activateProject(token);
    } catch {
      setPending(false);
      onError("AUTH_NODE_UNAVAILABLE");
      return;
    }

    if (!result.ok) {
      setPending(false);
      onError(
        result.reason === "INVALID_TOKEN"
          ? "ACCESS_KEY_REJECTED"
          : "AUTH_NODE_UNAVAILABLE",
      );
      return;
    }

    let claim: ClaimSnapshot | null;

    try {
      const status = await getJennyStatus();
      claim = status
        ? {
            gift: status.gift,
            podNumber: status.podNumber,
            claimedAt: status.claimedAt,
            isNewClaim: false,
          }
        : null;
    } catch {
      setPending(false);
      onError("ORACLE_STATUS_UNAVAILABLE");
      return;
    }

    setToken("");
    playFeedback("activate", muted);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    gsap.to(rootRef.current, {
      opacity: 0,
      scale: reduceMotion ? 1 : 0.985,
      duration: reduceMotion ? 0.18 : 0.52,
      ease: "power3.in",
      onComplete: () => onActivated(claim),
    });
  };

  return (
    <section ref={rootRef} className={`${styles.scene} ${styles.gateScene}`}>
      <RewardPreview
        rewards={REWARD_PREVIEWS}
        externallyPaused={previewPaused}
      >
        <div className={styles.gatePanel}>
          <p className={styles.eyebrow}>私人访问入口 / 仅可领取一次</p>
          <h1 className={styles.gateTitle}>五种生日可能，等待一次解密</h1>
          <p className={styles.gateIntro}>
            输入访问密钥进入礼物系统。你可以预览所有奖品类别，最终结果只会揭晓一次。
          </p>

          <form
            className={styles.gateForm}
            onSubmit={submit}
            onFocusCapture={() => setPreviewPaused(true)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setPreviewPaused(false);
              }
            }}
          >
            <label className={styles.inputLabel} htmlFor="access-token">
              ACCESS TOKEN
            </label>
            <div className={styles.tokenControl}>
              <KeyRound aria-hidden="true" size={18} />
              <input
                id="access-token"
                type={showToken ? "text" : "password"}
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder="输入访问密钥……"
                autoComplete="current-password"
                disabled={pending}
              />
              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setShowToken((visible) => !visible)}
                aria-label={showToken ? "隐藏访问密钥" : "显示访问密钥"}
                title={showToken ? "隐藏访问密钥" : "显示访问密钥"}
              >
                {showToken ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button
              type="submit"
              className={styles.activateButton}
              disabled={pending || !token.trim()}
            >
              <span>{pending ? "正在验证密钥" : "验证密钥并进入"}</span>
              <span aria-hidden="true">↗</span>
            </button>
            <div className={styles.gateStatus} aria-live="polite">
              {error ? (
                <span className={styles.errorText}>
                  [ERROR] {getExperienceErrorMessage(error)}
                </span>
              ) : (
                <span>[READY] 等待输入访问密钥</span>
              )}
            </div>
          </form>
        </div>
      </RewardPreview>
    </section>
  );
}
