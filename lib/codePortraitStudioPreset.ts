import {
  codePortraitPalettePresets,
  type CodePortraitPalettePresetId,
} from "@/src/engine/config";

export type MaskPresetId =
  | "subject"
  | "portrait"
  | "stack"
  | "heart"
  | "ring"
  | "bloom"
  | "comet"
  | "builtIn";

export interface StudioState {
  density: number;
  speed: number;
  scale: number;
  palette: CodePortraitPalettePresetId;
  mask: MaskPresetId;
}

export type StudioSearchParams = Record<string, string | string[] | undefined>;

interface StudioRange {
  min: number;
  max: number;
  step: number;
}

export const studioDensityRange: StudioRange = {
  min: 55,
  max: 155,
  step: 5,
};

export const studioSpeedRange: StudioRange = {
  min: 45,
  max: 160,
  step: 5,
};

export const studioScaleRange: StudioRange = {
  min: 80,
  max: 145,
  step: 5,
};

export const studioPaletteKeys = Object.keys(
  codePortraitPalettePresets,
) as CodePortraitPalettePresetId[];

export const studioMaskKeys: MaskPresetId[] = [
  "subject",
  "portrait",
  "stack",
  "heart",
  "ring",
  "bloom",
  "comet",
  "builtIn",
];

export const defaultStudioState: StudioState = {
  density: 100,
  speed: 100,
  scale: 100,
  palette: "balanced",
  mask: "subject",
};

const clamp = (value: number, min: number, max: number): number => {
  return Math.min(Math.max(value, min), max);
};

const roundToStep = (value: number, range: StudioRange): number => {
  const normalized = range.min + Math.round((value - range.min) / range.step) * range.step;
  return clamp(normalized, range.min, range.max);
};

const parseSteppedNumber = (
  value: string | null,
  fallback: number,
  range: StudioRange,
): number => {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return roundToStep(parsed, range);
};

const isPalettePresetId = (value: string | null): value is CodePortraitPalettePresetId => {
  return value !== null && studioPaletteKeys.includes(value as CodePortraitPalettePresetId);
};

const isMaskPresetId = (value: string | null): value is MaskPresetId => {
  return value !== null && studioMaskKeys.includes(value as MaskPresetId);
};

export const areStudioStatesEqual = (left: StudioState, right: StudioState): boolean => {
  return (
    left.density === right.density &&
    left.speed === right.speed &&
    left.scale === right.scale &&
    left.palette === right.palette &&
    left.mask === right.mask
  );
};

export const parseStudioStateFromSearchParams = (
  searchParams: URLSearchParams,
): StudioState => {
  const palette = searchParams.get("palette");
  const mask = searchParams.get("mask");

  return {
    density: parseSteppedNumber(
      searchParams.get("density"),
      defaultStudioState.density,
      studioDensityRange,
    ),
    speed: parseSteppedNumber(searchParams.get("speed"), defaultStudioState.speed, studioSpeedRange),
    scale: parseSteppedNumber(searchParams.get("scale"), defaultStudioState.scale, studioScaleRange),
    palette: isPalettePresetId(palette) ? palette : defaultStudioState.palette,
    mask: isMaskPresetId(mask) ? mask : defaultStudioState.mask,
  };
};

const getSearchParamValue = (
  searchParams: StudioSearchParams,
  key: "density" | "speed" | "scale" | "palette" | "mask",
): string | null => {
  const value = searchParams[key];
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
};

export const parseStudioStateFromSearchParamRecord = (
  searchParams: StudioSearchParams,
): StudioState => {
  return parseStudioStateFromSearchParams(
    new URLSearchParams(
      Object.entries({
        density: getSearchParamValue(searchParams, "density"),
        speed: getSearchParamValue(searchParams, "speed"),
        scale: getSearchParamValue(searchParams, "scale"),
        palette: getSearchParamValue(searchParams, "palette"),
        mask: getSearchParamValue(searchParams, "mask"),
      }).filter((entry): entry is [string, string] => entry[1] !== null),
    ),
  );
};

const syncParam = (
  searchParams: URLSearchParams,
  key: "density" | "speed" | "scale" | "palette" | "mask",
  value: string,
  fallback: string,
): void => {
  if (value === fallback) {
    searchParams.delete(key);
    return;
  }

  searchParams.set(key, value);
};

export const applyStudioStateToSearchParams = (
  searchParams: URLSearchParams,
  studio: StudioState,
): void => {
  syncParam(
    searchParams,
    "density",
    String(roundToStep(studio.density, studioDensityRange)),
    String(defaultStudioState.density),
  );
  syncParam(
    searchParams,
    "speed",
    String(roundToStep(studio.speed, studioSpeedRange)),
    String(defaultStudioState.speed),
  );
  syncParam(
    searchParams,
    "scale",
    String(roundToStep(studio.scale, studioScaleRange)),
    String(defaultStudioState.scale),
  );
  syncParam(searchParams, "palette", studio.palette, defaultStudioState.palette);
  syncParam(searchParams, "mask", studio.mask, defaultStudioState.mask);
};
