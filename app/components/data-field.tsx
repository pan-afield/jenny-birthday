"use client";

import { useEffect, useRef } from "react";

import styles from "../birthday-experience.module.css";

export type DataFieldMode =
  | "gate"
  | "initialize"
  | "pods"
  | "decrypt"
  | "reward";

const intensityByMode: Record<DataFieldMode, number> = {
  gate: 0.2,
  initialize: 0.78,
  pods: 0.42,
  decrypt: 1,
  reward: 0.08,
};

type Point = {
  x: number;
  y: number;
  phase: number;
  speed: number;
};

function createPoints(count: number): Point[] {
  let seed = 29_062_024;
  const next = () => {
    seed = (seed * 1_664_525 + 1_013_904_223) >>> 0;
    return seed / 4_294_967_296;
  };

  return Array.from({ length: count }, () => ({
    x: next(),
    y: next(),
    phase: next() * Math.PI * 2,
    speed: 0.35 + next() * 0.55,
  }));
}

export function DataField({ mode }: { mode: DataFieldMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetIntensity = useRef(intensityByMode[mode]);

  useEffect(() => {
    targetIntensity.current = intensityByMode[mode];
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const points = createPoints(74);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame = 0;
    let width = 0;
    let height = 0;
    let currentIntensity = targetIntensity.current;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * ratio));
      canvas.height = Math.max(1, Math.floor(height * ratio));
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (time = 0) => {
      currentIntensity += (targetIntensity.current - currentIntensity) * 0.035;
      context.clearRect(0, 0, width, height);

      const positions = points.map((point) => {
        const movement = reduceMotion ? 0 : time * 0.00008 * point.speed;
        return {
          x:
            point.x * width +
            Math.sin(point.phase + movement * 7) * 22 * currentIntensity,
          y:
            point.y * height +
            Math.cos(point.phase + movement * 5) * 28 * currentIntensity,
        };
      });

      context.lineWidth = 0.7;
      for (let index = 0; index < positions.length; index += 1) {
        const point = positions[index];
        const nextPoint = positions[(index * 13 + 17) % positions.length];
        const distance = Math.hypot(
          point.x - nextPoint.x,
          point.y - nextPoint.y,
        );

        if (distance < Math.min(width, height) * 0.34) {
          const alpha = (1 - distance / (Math.min(width, height) * 0.34)) * 0.16;
          context.strokeStyle = `rgba(56, 189, 248, ${alpha * currentIntensity})`;
          context.beginPath();
          context.moveTo(point.x, point.y);
          context.quadraticCurveTo(
            (point.x + nextPoint.x) / 2 + Math.sin(index) * 18,
            (point.y + nextPoint.y) / 2 + Math.cos(index) * 18,
            nextPoint.x,
            nextPoint.y,
          );
          context.stroke();
        }
      }

      positions.forEach((point, index) => {
        const pulse = reduceMotion
          ? 1
          : 0.65 + Math.sin(time * 0.0015 + index) * 0.35;
        context.fillStyle =
          index % 5 === 0
            ? `rgba(52, 211, 153, ${0.5 * pulse * currentIntensity})`
            : `rgba(125, 211, 252, ${0.4 * pulse * currentIntensity})`;
        context.beginPath();
        context.arc(point.x, point.y, index % 7 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
        context.fill();
      });

      if (!reduceMotion) {
        frame = window.requestAnimationFrame(draw);
      }
    };

    resize();
    draw();
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className={styles.dataField} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.dataCanvas} />
    </div>
  );
}
