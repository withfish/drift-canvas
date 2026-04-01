"use client";

import { startTransition, useDeferredValue, useEffect, useMemo, useState } from "react";
import styles from "@/components/home/CodePortraitStudio.module.css";
import {
  applyStudioStateToSearchParams,
  studioDensityRange,
  studioMaskKeys,
  studioPaletteKeys,
  studioScaleRange,
  studioSpeedRange,
  type MaskPresetId,
  type StudioState,
} from "@/lib/codePortraitStudioPreset";
import { getAppCopy } from "@/lib/i18n/copy";
import { useAppLanguage } from "@/lib/i18n/language";
import { codePortraitPalettePresets, defaultCodePortraitConfig } from "@/src/engine/config";
import {
  BUILT_IN_BLOOM_MASK_SOURCE,
  BUILT_IN_COMET_MASK_SOURCE,
  BUILT_IN_HEART_MASK_SOURCE,
  BUILT_IN_MASK_SOURCE,
  BUILT_IN_RING_MASK_SOURCE,
} from "@/src/engine/mask";
import { CodePortraitCanvas } from "@/src/components/CodePortraitCanvas";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

const MASK_SOURCES: Record<MaskPresetId, string> = {
  subject: "/masks/subject-mask.png",
  portrait: "/masks/fallback-mask.svg",
  stack: "/masks/stack-mask.svg",
  heart: BUILT_IN_HEART_MASK_SOURCE,
  ring: BUILT_IN_RING_MASK_SOURCE,
  bloom: BUILT_IN_BLOOM_MASK_SOURCE,
  comet: BUILT_IN_COMET_MASK_SOURCE,
  builtIn: BUILT_IN_MASK_SOURCE,
};

export const CodePortraitStudio = ({
  className,
  initialStudio,
}: {
  className?: string;
  initialStudio: StudioState;
}) => {
  const [language] = useAppLanguage();
  const copy = getAppCopy(language).home;
  const reducedMotion = useReducedMotion();
  const [studio, setStudio] = useState<StudioState>(initialStudio);

  const deferredStudio = useDeferredValue(studio);

  useEffect(() => {
    const url = new URL(window.location.href);
    applyStudioStateToSearchParams(url.searchParams, studio);

    const nextSearch = url.searchParams.toString();
    const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ""}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [studio]);

  const configOverrides = useMemo(() => {
    const densityFactor = deferredStudio.density / 100;
    const speedFactor = deferredStudio.speed / 100;
    const scaleFactor = deferredStudio.scale / 100;
    const palettePreset = codePortraitPalettePresets[deferredStudio.palette];

    return {
      palette: {
        neutrals: [...palettePreset.neutrals],
        accents: [...palettePreset.accents],
      },
      background: {
        ...palettePreset.background,
      },
      density: {
        baseTextCount: Math.round(defaultCodePortraitConfig.density.baseTextCount * densityFactor),
        baseRectCount: Math.round(defaultCodePortraitConfig.density.baseRectCount * densityFactor),
        minTextCount: Math.max(
          180,
          Math.round(defaultCodePortraitConfig.density.minTextCount * Math.max(0.72, densityFactor)),
        ),
        maxTextCount: Math.round(defaultCodePortraitConfig.density.maxTextCount * densityFactor),
        minRectCount: Math.max(
          18,
          Math.round(defaultCodePortraitConfig.density.minRectCount * Math.max(0.72, densityFactor)),
        ),
        maxRectCount: Math.round(defaultCodePortraitConfig.density.maxRectCount * densityFactor),
      },
      motion: {
        speed: defaultCodePortraitConfig.motion.speed.map((value) =>
          Number((value * speedFactor).toFixed(3)),
        ) as [number, number],
        amplitude: defaultCodePortraitConfig.motion.amplitude.map((value) =>
          Math.round(value * (0.92 + speedFactor * 0.14)),
        ) as [number, number],
        noiseStrength: defaultCodePortraitConfig.motion.noiseStrength.map((value) =>
          Number((value * (0.88 + speedFactor * 0.18)).toFixed(3)),
        ) as [number, number],
      },
      mask: {
        scale: Number(scaleFactor.toFixed(2)),
      },
      seed:
        defaultCodePortraitConfig.seed +
        studioPaletteKeys.indexOf(deferredStudio.palette) * 17 +
        studioMaskKeys.indexOf(deferredStudio.mask) * 31,
    };
  }, [deferredStudio]);

  const updateStudio = <K extends keyof StudioState>(key: K, value: StudioState[K]): void => {
    startTransition(() => {
      setStudio((current) => ({
        ...current,
        [key]: value,
      }));
    });
  };

  const shellClassName = className ? `${styles.shell} ${className}` : styles.shell;

  return (
    <section className={shellClassName}>
      <CodePortraitCanvas
        ariaLabel="Interactive code portrait preview"
        config={configOverrides}
        maskSrc={MASK_SOURCES[deferredStudio.mask]}
      />

      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2>{copy.studioTitle}</h2>
          <p>{copy.studioDescription}</p>
        </div>

        <div className={styles.ranges}>
          <label className={styles.control}>
            <span className={styles.controlRow}>
              <span>{copy.controls.density}</span>
              <span className={styles.value}>{studio.density}%</span>
            </span>
            <input
              className={styles.slider}
              type="range"
              min={String(studioDensityRange.min)}
              max={String(studioDensityRange.max)}
              step={String(studioDensityRange.step)}
              value={studio.density}
              onChange={(event) => updateStudio("density", Number(event.target.value))}
            />
          </label>

          <label className={styles.control}>
            <span className={styles.controlRow}>
              <span>{copy.controls.speed}</span>
              <span className={styles.value}>{studio.speed}%</span>
            </span>
            <input
              className={styles.slider}
              type="range"
              min={String(studioSpeedRange.min)}
              max={String(studioSpeedRange.max)}
              step={String(studioSpeedRange.step)}
              value={studio.speed}
              onChange={(event) => updateStudio("speed", Number(event.target.value))}
            />
          </label>

          <label className={styles.control}>
            <span className={styles.controlRow}>
              <span>{copy.controls.scale}</span>
              <span className={styles.value}>{studio.scale}%</span>
            </span>
            <input
              className={styles.slider}
              type="range"
              min={String(studioScaleRange.min)}
              max={String(studioScaleRange.max)}
              step={String(studioScaleRange.step)}
              value={studio.scale}
              onChange={(event) => updateStudio("scale", Number(event.target.value))}
            />
          </label>
        </div>

        <div className={styles.groups}>
          <div className={styles.group}>
            <span className={styles.groupLabel}>{copy.controls.palette}</span>
            <div className={styles.chips}>
              {studioPaletteKeys.map((palette) => {
                const active = studio.palette === palette;
                return (
                  <button
                    key={palette}
                    type="button"
                    className={`${styles.chip}${active ? ` ${styles.chipActive}` : ""}`}
                    aria-pressed={active}
                    onClick={() => updateStudio("palette", palette)}
                  >
                    {copy.controls.palettes[palette]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel}>{copy.controls.mask}</span>
            <div className={styles.chips}>
              {studioMaskKeys.map((mask) => {
                const active = studio.mask === mask;
                return (
                  <button
                    key={mask}
                    type="button"
                    className={`${styles.chip}${active ? ` ${styles.chipActive}` : ""}`}
                    aria-pressed={active}
                    onClick={() => updateStudio("mask", mask)}
                  >
                    {copy.controls.masks[mask]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {reducedMotion ? <p className={styles.hint}>{copy.controls.reducedMotionHint}</p> : null}
      </div>
    </section>
  );
};
