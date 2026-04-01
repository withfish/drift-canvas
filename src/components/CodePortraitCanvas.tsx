"use client";

import { useEffect, useMemo, useRef } from "react";
import styles from "@/src/components/CodePortraitCanvas.module.css";
import {
  createViewportMetrics,
  mergeCodePortraitConfig,
  type DeepPartial,
} from "@/src/engine/config";
import { CodePortraitScene } from "@/src/engine/scene";
import type { CodePortraitConfig } from "@/src/engine/types";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface CodePortraitCanvasProps {
  className?: string;
  maskSrc?: string;
  fallbackMaskSrc?: string;
  config?: DeepPartial<CodePortraitConfig>;
  ariaLabel?: string;
}

export const CodePortraitCanvas = ({
  className,
  maskSrc,
  fallbackMaskSrc,
  config,
  ariaLabel = "Code portrait animation",
}: CodePortraitCanvasProps) => {
  const reducedMotion = useReducedMotion();
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<CodePortraitScene | null>(null);
  const reducedMotionRef = useRef(reducedMotion);

  const resolvedConfig = useMemo(() => mergeCodePortraitConfig(config), [config]);

  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) {
      return;
    }
    const scene = new CodePortraitScene({
      canvas,
      config: resolvedConfig,
      reducedMotion: reducedMotionRef.current,
      maskSrc,
      fallbackMaskSrc,
    });

    sceneRef.current = scene;

    const syncViewport = async (width: number, height: number): Promise<void> => {
      if (width <= 0 || height <= 0) {
        return;
      }

      await scene.resize(
        createViewportMetrics(
          width,
          height,
          window.devicePixelRatio || 1,
          resolvedConfig.performance.maxDpr,
        ),
      );
      scene.start();
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) {
        return;
      }

      void syncViewport(entry.contentRect.width, entry.contentRect.height);
    });

    observer.observe(shell);
    void syncViewport(shell.clientWidth, shell.clientHeight);

    return () => {
      observer.disconnect();
      scene.destroy();
      if (sceneRef.current === scene) {
        sceneRef.current = null;
      }
    };
  }, [fallbackMaskSrc, maskSrc, resolvedConfig]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    sceneRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const shellClassName = `${styles.shell}${reducedMotion ? ` ${styles.reduced}` : ""}${
    className ? ` ${className}` : ""
  }`;

  return (
    <div ref={shellRef} className={shellClassName}>
      <canvas ref={canvasRef} className={styles.canvas} aria-label={ariaLabel} />
    </div>
  );
};
