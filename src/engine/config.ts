import type { Bounds, CodePortraitConfig, ViewportMetrics } from "@/src/engine/types";

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[]
    ? T[K]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

export const defaultCodePortraitConfig: CodePortraitConfig = {
  baseWidth: 1280,
  baseHeight: 720,
  fontFamily:
    '"JetBrains Mono", "Fira Code", "Source Code Pro", "SFMono-Regular", ui-monospace, monospace',
  seed: 73,
  background: {
    base: "#f7f7f4",
    topGlow: "rgba(255, 255, 255, 0.96)",
    bottomGlow: "rgba(237, 239, 243, 0.92)",
    guideColor: "rgba(49, 59, 72, 0.08)",
    haloColor: "rgba(87, 111, 147, 0.08)",
    surface: "rgba(255, 255, 255, 0.55)",
  },
  palette: {
    neutrals: ["#7f858c", "#8f959b", "#a1a7ad", "#b2b6bb", "#c0c4c8"],
    accents: ["#4a7dff", "#0e9aa7", "#2ba84a", "#9c4dff", "#f39c12", "#e4572e", "#d65db1"],
  },
  density: {
    baseTextCount: 1120,
    baseRectCount: 108,
    minTextCount: 420,
    maxTextCount: 1600,
    minRectCount: 36,
    maxRectCount: 180,
  },
  motion: {
    amplitude: [2, 14],
    speed: [0.08, 0.35],
    noiseStrength: [0.12, 0.82],
    noiseScale: [0.3, 0.72],
    rotation: [0.004, 0.028],
    alpha: [0.24, 0.95],
    alphaPulse: [0.012, 0.085],
    reducedMotionMode: "still",
  },
  mask: {
    preferredSrc: "/masks/subject-mask.png",
    fallbackSrc: "/masks/fallback-mask.svg",
    containPadding: 0.04,
    scale: 1,
    boundsPadding: 0.09,
    alphaThreshold: 32,
  },
  edge: {
    haloBlur: 22,
    haloOpacity: 0.22,
    outlineOpacity: 0.1,
    tintColor: "rgba(116, 131, 156, 0.9)",
    glowColor: "rgba(255, 255, 255, 0.92)",
    glowOpacity: 0.2,
  },
  composition: {
    regionBlend: 0.78,
    regions: [
      {
        id: "crown",
        x: 0.5,
        y: 0.22,
        radiusX: 0.18,
        radiusY: 0.14,
        weight: 1.05,
        accentBias: 1.14,
        textWeight: 1.1,
        rectWeight: 0.72,
      },
      {
        id: "core",
        x: 0.5,
        y: 0.5,
        radiusX: 0.26,
        radiusY: 0.24,
        weight: 1.45,
        accentBias: 0.96,
        textWeight: 1.22,
        rectWeight: 0.9,
      },
      {
        id: "left-base",
        x: 0.34,
        y: 0.78,
        radiusX: 0.2,
        radiusY: 0.15,
        weight: 0.92,
        accentBias: 0.82,
        textWeight: 0.86,
        rectWeight: 1.24,
      },
      {
        id: "right-base",
        x: 0.66,
        y: 0.78,
        radiusX: 0.2,
        radiusY: 0.15,
        weight: 0.92,
        accentBias: 1.08,
        textWeight: 0.86,
        rectWeight: 1.24,
      },
    ],
  },
  performance: {
    maxDpr: 2,
    atlasScale: 2,
    atlasPadding: 6,
    workerItemThreshold: 420,
  },
  layers: {
    0: {
      weight: 0.42,
      size: [9, 14],
      alphaMultiplier: 0.76,
      speedMultiplier: 0.72,
      amplitudeMultiplier: 0.78,
      rotationMultiplier: 0.22,
    },
    1: {
      weight: 0.38,
      size: [12, 18],
      alphaMultiplier: 0.9,
      speedMultiplier: 0.94,
      amplitudeMultiplier: 1,
      rotationMultiplier: 0.56,
    },
    2: {
      weight: 0.2,
      size: [15, 22],
      alphaMultiplier: 1,
      speedMultiplier: 1.08,
      amplitudeMultiplier: 1.18,
      rotationMultiplier: 1,
    },
  },
};

const mergeBounds = (base: Bounds, override?: DeepPartial<Bounds>): Bounds => {
  return {
    x: override?.x ?? base.x,
    y: override?.y ?? base.y,
    width: override?.width ?? base.width,
    height: override?.height ?? base.height,
  };
};

export const mergeCodePortraitConfig = (
  overrides: DeepPartial<CodePortraitConfig> = {},
): CodePortraitConfig => {
  return {
    ...defaultCodePortraitConfig,
    baseWidth: overrides.baseWidth ?? defaultCodePortraitConfig.baseWidth,
    baseHeight: overrides.baseHeight ?? defaultCodePortraitConfig.baseHeight,
    fontFamily: overrides.fontFamily ?? defaultCodePortraitConfig.fontFamily,
    seed: overrides.seed ?? defaultCodePortraitConfig.seed,
    background: {
      ...defaultCodePortraitConfig.background,
      ...overrides.background,
    },
    palette: {
      neutrals: overrides.palette?.neutrals
        ? [...overrides.palette.neutrals]
        : [...defaultCodePortraitConfig.palette.neutrals],
      accents: overrides.palette?.accents
        ? [...overrides.palette.accents]
        : [...defaultCodePortraitConfig.palette.accents],
    },
    density: {
      ...defaultCodePortraitConfig.density,
      ...overrides.density,
    },
    motion: {
      ...defaultCodePortraitConfig.motion,
      ...overrides.motion,
    },
    mask: {
      ...defaultCodePortraitConfig.mask,
      ...overrides.mask,
    },
    edge: {
      ...defaultCodePortraitConfig.edge,
      ...overrides.edge,
    },
    composition: {
      ...defaultCodePortraitConfig.composition,
      ...overrides.composition,
      regions: overrides.composition?.regions
        ? [...overrides.composition.regions]
        : [...defaultCodePortraitConfig.composition.regions],
    },
    performance: {
      ...defaultCodePortraitConfig.performance,
      ...overrides.performance,
    },
    layers: {
      0: {
        ...defaultCodePortraitConfig.layers[0],
        ...overrides.layers?.[0],
      },
      1: {
        ...defaultCodePortraitConfig.layers[1],
        ...overrides.layers?.[1],
      },
      2: {
        ...defaultCodePortraitConfig.layers[2],
        ...overrides.layers?.[2],
      },
    },
  };
};

export const createViewportMetrics = (
  width: number,
  height: number,
  deviceDpr: number,
  maxDpr = defaultCodePortraitConfig.performance.maxDpr,
): ViewportMetrics => {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const dpr = Math.min(Math.max(1, deviceDpr), maxDpr);

  return {
    width: safeWidth,
    height: safeHeight,
    dpr,
    pixelWidth: Math.max(1, Math.round(safeWidth * dpr)),
    pixelHeight: Math.max(1, Math.round(safeHeight * dpr)),
    areaScale:
      (safeWidth * safeHeight) /
      (defaultCodePortraitConfig.baseWidth * defaultCodePortraitConfig.baseHeight),
  };
};

export const expandBounds = (bounds: Bounds, padding: number, viewport: ViewportMetrics): Bounds => {
  const next = {
    x: bounds.x - padding,
    y: bounds.y - padding,
    width: bounds.width + padding * 2,
    height: bounds.height + padding * 2,
  };

  return mergeBounds(next, {
    x: Math.max(0, next.x),
    y: Math.max(0, next.y),
    width: Math.min(viewport.width - Math.max(0, next.x), next.width),
    height: Math.min(viewport.height - Math.max(0, next.y), next.height),
  });
};

export const codePortraitPalettePresets = {
  balanced: {
    neutrals: ["#7f858c", "#8f959b", "#a1a7ad", "#b2b6bb", "#c0c4c8"],
    accents: ["#4a7dff", "#0e9aa7", "#2ba84a", "#9c4dff", "#f39c12", "#e4572e", "#d65db1"],
    background: {},
  },
  cool: {
    neutrals: ["#6f7882", "#86929d", "#96a6b2", "#adb8c3", "#cad3db"],
    accents: ["#4677ff", "#19a7ce", "#4f6dff", "#54c6eb", "#7f8cff", "#5bb8d6", "#60a5fa"],
    background: {
      haloColor: "rgba(89, 121, 177, 0.1)",
    },
  },
  warm: {
    neutrals: ["#7f7b77", "#918a82", "#a69d93", "#bdb3a7", "#d1c8be"],
    accents: ["#c96c3a", "#e89b3d", "#c64d7b", "#a95dff", "#0e9aa7", "#f15c3f", "#d98b2b"],
    background: {
      haloColor: "rgba(181, 130, 86, 0.1)",
    },
  },
  mono: {
    neutrals: ["#71767d", "#8a9097", "#a5aab1", "#bec3c8", "#d8dde1"],
    accents: ["#737a82", "#8a9097", "#a5aab1", "#bec3c8", "#d8dde1", "#60666d", "#90969d"],
    background: {
      haloColor: "rgba(111, 122, 133, 0.08)",
    },
  },
} as const;

export type CodePortraitPalettePresetId = keyof typeof codePortraitPalettePresets;
