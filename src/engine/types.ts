export type LayerId = 0 | 1 | 2;
export type RenderItemKind = "text" | "rect";
export type RectStyle = "fill" | "stroke";
export type TokenTone = "neutral" | "accent";

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  dpr: number;
  pixelWidth: number;
  pixelHeight: number;
  areaScale: number;
}

export interface LayerConfig {
  weight: number;
  size: [number, number];
  alphaMultiplier: number;
  speedMultiplier: number;
  amplitudeMultiplier: number;
  rotationMultiplier: number;
}

export interface CompositionRegion {
  id: string;
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  weight: number;
  accentBias: number;
  textWeight: number;
  rectWeight: number;
}

export interface TokenSpec {
  kind: RenderItemKind;
  tone: TokenTone;
  weight: number;
  text?: string;
  rectStyle?: RectStyle;
}

export interface CodePortraitConfig {
  baseWidth: number;
  baseHeight: number;
  fontFamily: string;
  seed: number;
  background: {
    base: string;
    topGlow: string;
    bottomGlow: string;
    guideColor: string;
    haloColor: string;
    surface: string;
  };
  palette: {
    neutrals: string[];
    accents: string[];
  };
  density: {
    baseTextCount: number;
    baseRectCount: number;
    minTextCount: number;
    maxTextCount: number;
    minRectCount: number;
    maxRectCount: number;
  };
  motion: {
    amplitude: [number, number];
    speed: [number, number];
    noiseStrength: [number, number];
    noiseScale: [number, number];
    rotation: [number, number];
    alpha: [number, number];
    alphaPulse: [number, number];
    reducedMotionMode: "still" | "pulse";
  };
  mask: {
    preferredSrc: string;
    fallbackSrc: string;
    containPadding: number;
    scale: number;
    boundsPadding: number;
    alphaThreshold: number;
  };
  edge: {
    haloBlur: number;
    haloOpacity: number;
    outlineOpacity: number;
    tintColor: string;
    glowColor: string;
    glowOpacity: number;
  };
  composition: {
    regionBlend: number;
    regions: CompositionRegion[];
  };
  performance: {
    maxDpr: number;
    atlasScale: number;
    atlasPadding: number;
    workerItemThreshold: number;
  };
  layers: Record<LayerId, LayerConfig>;
}

export interface MaskAsset {
  canvas: HTMLCanvasElement;
  bounds: Bounds;
  displayRect: Bounds;
  source: string;
  usedFallback: boolean;
  cacheKey: string;
}

export interface DriftItem {
  id: string;
  kind: RenderItemKind;
  tone: TokenTone;
  layer: LayerId;
  seed: number;
  text?: string;
  rectStyle?: RectStyle;
  regionId?: string;
  baseX: number;
  baseY: number;
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
  noiseScale: number;
  noiseStrength: number;
  rotationAmp: number;
  alpha: number;
  alphaPulse: number;
  size: number;
  color: string;
  fontFamily?: string;
  weight?: number;
  width?: number;
  height?: number;
}

export interface ResolvedItem {
  id: string;
  kind: RenderItemKind;
  layer: LayerId;
  text?: string;
  rectStyle?: RectStyle;
  x: number;
  y: number;
  rotation: number;
  alpha: number;
  size: number;
  color: string;
  fontFamily?: string;
  weight?: number;
  width?: number;
  height?: number;
}

export interface SceneSnapshot {
  items: ResolvedItem[];
  mask: MaskAsset;
  viewport: ViewportMetrics;
}
