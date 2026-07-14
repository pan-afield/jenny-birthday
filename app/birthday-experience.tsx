"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

import {
  createInitialExperienceState,
  experienceReducer,
  type ClaimSnapshot,
} from "@/modules/experience/experience-state";
import { ConfirmDialog } from "./components/confirm-dialog";
import { DataField, type DataFieldMode } from "./components/data-field";
import { DecryptSequence } from "./components/decrypt-sequence";
import { Gate } from "./components/gate";
import { Initialization } from "./components/initialization";
import { PodMatrix } from "./components/pod-matrix";
import { RewardReveal } from "./components/reward-reveal";
import styles from "./birthday-experience.module.css";

const MUTE_STORAGE_KEY = "jenny-project-muted";

type BirthdayExperienceProps = {
  initialAuthorized: boolean;
  initialClaim: ClaimSnapshot | null;
  initialError?: string;
};

export function BirthdayExperience({
  initialAuthorized,
  initialClaim,
  initialError,
}: BirthdayExperienceProps) {
  const [state, dispatch] = useReducer(
    experienceReducer,
    {
      authorized: initialAuthorized,
      claim: initialClaim,
      error: initialError,
    },
    createInitialExperienceState,
  );
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMuted(window.localStorage.getItem(MUTE_STORAGE_KEY) === "true");
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const toggleMuted = () => {
    setMuted((current) => {
      const next = !current;
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(next));
      return next;
    });
  };

  const handleDrawSuccess = useCallback((claim: ClaimSnapshot) => {
    dispatch({ type: "DRAW_SUCCEEDED", claim });
  }, []);
  const handleDrawError = useCallback((message: string) => {
    dispatch({ type: "DRAW_FAILED", message });
  }, []);

  const fieldMode: DataFieldMode =
    state.scene === "confirm" ? "pods" : state.scene;

  return (
    <main className={styles.experience} data-scene={state.scene}>
      <DataField mode={fieldMode} />

      <header className={styles.systemHeader}>
        <div className={styles.systemBrand}>
          <span className={styles.brandMark} aria-hidden="true" />
          <span>PROJECT_JENNY</span>
          <span className={styles.dim}>v29.0</span>
        </div>
        <div className={styles.systemTools}>
          <span className={styles.connection}>
            <i aria-hidden="true" /> SECURE LINK
          </span>
          <button
            type="button"
            className={styles.iconButton}
            onClick={toggleMuted}
            aria-label={muted ? "Enable system sound" : "Mute system sound"}
            title={muted ? "Enable system sound" : "Mute system sound"}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
        </div>
      </header>

      <div className={styles.sceneHost}>
        {state.scene === "gate" && (
          <Gate
            error={state.error}
            muted={muted}
            onActivated={(claim) =>
              dispatch({ type: "ACTIVATION_SUCCEEDED", claim })
            }
            onError={(message) =>
              dispatch({ type: "ACTIVATION_FAILED", message })
            }
          />
        )}

        {state.scene === "initialize" && (
          <Initialization
            muted={muted}
            onComplete={() =>
              dispatch({ type: "INITIALIZATION_COMPLETE" })
            }
          />
        )}

        {(state.scene === "pods" || state.scene === "confirm") && (
          <PodMatrix
            disabled={state.scene === "confirm"}
            error={state.scene === "pods" ? state.error : undefined}
            onSelect={(podNumber) =>
              dispatch({ type: "POD_SELECTED", podNumber })
            }
          />
        )}

        {state.scene === "confirm" && (
          <ConfirmDialog
            podNumber={state.selectedPod}
            onCancel={() => dispatch({ type: "DRAW_CANCELLED" })}
            onConfirm={() => dispatch({ type: "DRAW_CONFIRMED" })}
          />
        )}

        {state.scene === "decrypt" && (
          <DecryptSequence
            podNumber={state.selectedPod}
            muted={muted}
            onSuccess={handleDrawSuccess}
            onError={handleDrawError}
          />
        )}

        {state.scene === "reward" && (
          <RewardReveal
            reward={state.reward}
            claim={state.claim}
            muted={muted}
          />
        )}
      </div>

      <footer className={styles.systemFooter}>
        <span>JNY / PRIVATE MEMORY PROTOCOL</span>
        <span className={styles.dim}>SESSION ENCRYPTED · 2026</span>
      </footer>
    </main>
  );
}
