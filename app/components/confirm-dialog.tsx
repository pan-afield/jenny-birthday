"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ShieldCheck, X } from "lucide-react";

import styles from "../birthday-experience.module.css";

export function ConfirmDialog({
  podNumber,
  onCancel,
  onConfirm,
}: {
  podNumber: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    cancelRef.current?.focus();

    return () => {
      dialog.close();
      window.requestAnimationFrame(() => {
        document
          .querySelector<HTMLButtonElement>(`[data-pod="${podNumber}"]`)
          ?.focus();
      });
    };
  }, [podNumber]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-description"
    >
      <motion.div
        className={styles.dialogSurface}
        initial={
          shouldReduceMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.96, y: 16 }
        }
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0.15 : 0.3,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <button
          type="button"
          className={`${styles.iconButton} ${styles.dialogClose}`}
          onClick={onCancel}
          aria-label="Close confirmation"
          title="Close confirmation"
        >
          <X size={18} />
        </button>
        <ShieldCheck className={styles.dialogIcon} size={28} aria-hidden="true" />
        <p className={styles.eyebrow}>IRREVERSIBLE ORACLE REQUEST</p>
        <h2 id="confirm-title">
          Decrypt POD_{String(podNumber).padStart(2, "0")}?
        </h2>
        <p id="confirm-description" className={styles.dialogCopy}>
          此操作将使用唯一一次解密权限，结果写入系统后永久锁定。
        </p>
        <div className={styles.dialogActions}>
          <button
            ref={cancelRef}
            type="button"
            className={styles.secondaryButton}
            onClick={onCancel}
          >
            CANCEL
          </button>
          <button
            type="button"
            className={styles.confirmButton}
            onClick={onConfirm}
          >
            CONFIRM DECRYPTION
          </button>
        </div>
      </motion.div>
    </dialog>
  );
}
