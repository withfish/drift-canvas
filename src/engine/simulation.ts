import { defaultCodePortraitConfig, expandBounds } from "@/src/engine/config";
import { clamp, createSeededRandom, lerp, sampleSignedNoise } from "@/src/engine/noise";
import {
  createRectTokenCatalog,
  createTextTokenCatalog,
  pickWeightedToken,
} from "@/src/engine/tokenPool";
import type {
  CodePortraitConfig,
  CompositionRegion,
  DriftItem,
  LayerId,
  MaskAsset,
  ResolvedItem,
  SceneSnapshot,
  ViewportMetrics,
} from "@/src/engine/types";

interface CreateDriftItemsOptions {
  config: CodePortraitConfig;
  viewport: ViewportMetrics;
  bounds: MaskAsset["bounds"];
  seed: number;
}

const sampleRange = (
  random: () => number,
  [min, max]: readonly [number, number],
): number => {
  return lerp(min, max, random());
};

const pickLayer = (random: () => number, config: CodePortraitConfig): LayerId => {
  const totalWeight = config.layers[0].weight + config.layers[1].weight + config.layers[2].weight;
  const target = random() * totalWeight;

  let accumulated = 0;
  for (const layer of [0, 1, 2] as const) {
    accumulated += config.layers[layer].weight;
    if (target <= accumulated) {
      return layer;
    }
  }

  return 2;
};

const pickColor = (
  random: () => number,
  config: CodePortraitConfig,
  accentPreferred: boolean,
): string => {
  if (accentPreferred) {
    const index = Math.floor(random() * config.palette.accents.length);
    return config.palette.accents[index] ?? config.palette.accents[0];
  }

  const index = Math.floor(random() * config.palette.neutrals.length);
  return config.palette.neutrals[index] ?? config.palette.neutrals[0];
};

const pickAxisPosition = (random: () => number, start: number, size: number): number => {
  const blended = (random() + random() + random()) / 3;
  return start + blended * size;
};

const sampleCentered = (random: () => number): number => {
  return (random() + random() + random() + random()) / 4 - 0.5;
};

const pickRegion = (
  random: () => number,
  config: CodePortraitConfig,
  kind: DriftItem["kind"],
): CompositionRegion => {
  const totalWeight = config.composition.regions.reduce((sum, region) => {
    return sum + region.weight * (kind === "text" ? region.textWeight : region.rectWeight);
  }, 0);
  const target = random() * totalWeight;

  let accumulated = 0;
  for (const region of config.composition.regions) {
    accumulated += region.weight * (kind === "text" ? region.textWeight : region.rectWeight);
    if (target <= accumulated) {
      return region;
    }
  }

  return config.composition.regions[config.composition.regions.length - 1]!;
};

const sampleRegionPosition = (
  random: () => number,
  start: number,
  size: number,
  anchor: number,
  radius: number,
  blend: number,
): number => {
  const uniform = pickAxisPosition(random, start, size);
  const biased = start + anchor * size + sampleCentered(random) * radius * size * 2;
  return lerp(uniform, biased, blend);
};

export const resolveItemCounts = (
  config: CodePortraitConfig,
  viewport: ViewportMetrics,
): {
  textCount: number;
  rectCount: number;
} => {
  const areaFactor = clamp(Math.pow(viewport.areaScale, 0.9), 0.42, 1.45);

  return {
    textCount: clamp(
      Math.round(config.density.baseTextCount * areaFactor),
      config.density.minTextCount,
      config.density.maxTextCount,
    ),
    rectCount: clamp(
      Math.round(config.density.baseRectCount * areaFactor),
      config.density.minRectCount,
      config.density.maxRectCount,
    ),
  };
};

export const createDriftItems = ({
  config,
  viewport,
  bounds,
  seed,
}: CreateDriftItemsOptions): DriftItem[] => {
  const random = createSeededRandom(seed);
  const textCatalog = createTextTokenCatalog();
  const neutralTextCatalog = textCatalog.filter((item) => item.tone === "neutral");
  const accentTextCatalog = textCatalog.filter((item) => item.tone === "accent");
  const rectCatalog = createRectTokenCatalog();
  const counts = resolveItemCounts(config, viewport);
  const spawnBounds = expandBounds(
    bounds,
    Math.min(bounds.width, bounds.height) * config.mask.boundsPadding,
    viewport,
  );
  const items: DriftItem[] = [];

  for (let index = 0; index < counts.textCount; index += 1) {
    const layer = pickLayer(random, config);
    const layerConfig = config.layers[layer];
    const region = pickRegion(random, config, "text");
    const accentChance = clamp(0.16 * region.accentBias + 0.08, 0.08, 0.64);
    const preferredCatalog = random() < accentChance ? accentTextCatalog : neutralTextCatalog;
    const token = pickWeightedToken(random(), preferredCatalog);
    const accentPreferred = token.tone === "accent" || random() < accentChance * 0.32;
    const size = Math.round(sampleRange(random, layerConfig.size));
    const baseX = sampleRegionPosition(
      random,
      spawnBounds.x,
      spawnBounds.width,
      region.x,
      region.radiusX,
      config.composition.regionBlend,
    );
    const baseY = sampleRegionPosition(
      random,
      spawnBounds.y,
      spawnBounds.height,
      region.y,
      region.radiusY,
      config.composition.regionBlend,
    );

    items.push({
      id: `text-${index}`,
      kind: "text",
      tone: token.tone,
      layer,
      seed: random() * 10_000,
      text: token.text,
      regionId: region.id,
      baseX: clamp(baseX, spawnBounds.x, spawnBounds.x + spawnBounds.width),
      baseY: clamp(baseY, spawnBounds.y, spawnBounds.y + spawnBounds.height),
      ampX: sampleRange(random, config.motion.amplitude) * layerConfig.amplitudeMultiplier,
      ampY: sampleRange(random, config.motion.amplitude) * layerConfig.amplitudeMultiplier * 0.9,
      speed: sampleRange(random, config.motion.speed) * layerConfig.speedMultiplier,
      phase: random() * Math.PI * 2,
      noiseScale: sampleRange(random, config.motion.noiseScale),
      noiseStrength:
        sampleRange(random, config.motion.noiseStrength) * layerConfig.amplitudeMultiplier,
      rotationAmp:
        sampleRange(random, config.motion.rotation) * layerConfig.rotationMultiplier,
      alpha:
        sampleRange(random, config.motion.alpha) * layerConfig.alphaMultiplier,
      alphaPulse: sampleRange(random, config.motion.alphaPulse),
      size,
      color: pickColor(random, config, accentPreferred),
      fontFamily: config.fontFamily,
      weight: layer === 2 ? 600 : 500,
    });
  }

  for (let index = 0; index < counts.rectCount; index += 1) {
    const layer = pickLayer(random, config);
    const layerConfig = config.layers[layer];
    const region = pickRegion(random, config, "rect");
    const token = pickWeightedToken(random(), rectCatalog);
    const accentPreferred = token.tone === "accent" || random() < clamp(region.accentBias * 0.18, 0.08, 0.38);
    const baseSize = Math.round(sampleRange(random, layerConfig.size));
    const baseX = sampleRegionPosition(
      random,
      spawnBounds.x,
      spawnBounds.width,
      region.x,
      region.radiusX,
      config.composition.regionBlend,
    );
    const baseY = sampleRegionPosition(
      random,
      spawnBounds.y,
      spawnBounds.height,
      region.y,
      region.radiusY,
      config.composition.regionBlend,
    );

    items.push({
      id: `rect-${index}`,
      kind: "rect",
      tone: token.tone,
      layer,
      seed: random() * 10_000,
      rectStyle: token.rectStyle,
      regionId: region.id,
      baseX: clamp(baseX, spawnBounds.x, spawnBounds.x + spawnBounds.width),
      baseY: clamp(baseY, spawnBounds.y, spawnBounds.y + spawnBounds.height),
      ampX: sampleRange(random, config.motion.amplitude) * layerConfig.amplitudeMultiplier,
      ampY: sampleRange(random, config.motion.amplitude) * layerConfig.amplitudeMultiplier,
      speed: sampleRange(random, config.motion.speed) * layerConfig.speedMultiplier,
      phase: random() * Math.PI * 2,
      noiseScale: sampleRange(random, config.motion.noiseScale),
      noiseStrength:
        sampleRange(random, config.motion.noiseStrength) * layerConfig.amplitudeMultiplier * 0.8,
      rotationAmp:
        sampleRange(random, config.motion.rotation) * layerConfig.rotationMultiplier * 1.6,
      alpha:
        sampleRange(random, config.motion.alpha) * layerConfig.alphaMultiplier,
      alphaPulse: sampleRange(random, config.motion.alphaPulse) * 0.72,
      size: baseSize,
      color: pickColor(random, config, accentPreferred),
      width: Math.round(baseSize * lerp(0.85, 1.8, random())),
      height: Math.round(baseSize * lerp(0.18, 0.52, random())),
    });
  }

  return items.sort((left, right) => left.layer - right.layer);
};

const resolveReducedMotionPulse = (
  reducedMotion: boolean,
  config: CodePortraitConfig,
): number => {
  if (!reducedMotion) {
    return 1;
  }

  return config.motion.reducedMotionMode === "pulse" ? 0.18 : 0;
};

export const resolveDriftItems = (
  items: DriftItem[],
  elapsedSeconds: number,
  reducedMotion: boolean,
  config: CodePortraitConfig = defaultCodePortraitConfig,
): ResolvedItem[] => {
  const motionMultiplier = reducedMotion ? 0 : 1;
  const pulseMultiplier = resolveReducedMotionPulse(reducedMotion, config);

  return items.map<ResolvedItem>((item) => {
    const waveX = Math.sin(elapsedSeconds * item.speed + item.phase);
    const waveY = Math.cos(elapsedSeconds * item.speed * 0.83 + item.phase * 1.17);
    const noise = sampleSignedNoise(item.seed, elapsedSeconds * item.noiseScale);
    const noiseSecondary = sampleSignedNoise(item.seed * 1.37, elapsedSeconds * item.noiseScale * 0.8);
    const alphaWave = Math.sin(elapsedSeconds * item.speed * 0.42 + item.phase * 0.7);

    return {
      id: item.id,
      kind: item.kind,
      layer: item.layer,
      text: item.text,
      rectStyle: item.rectStyle,
      x: item.baseX + waveX * item.ampX * motionMultiplier + noise * item.noiseStrength * motionMultiplier,
      y:
        item.baseY +
        waveY * item.ampY * motionMultiplier +
        noiseSecondary * item.noiseStrength * 0.7 * motionMultiplier,
      rotation:
        motionMultiplier === 0
          ? 0
          : Math.sin(elapsedSeconds * item.speed * 0.58 + item.phase) *
            item.rotationAmp *
            motionMultiplier,
      alpha: clamp(
        item.alpha + alphaWave * item.alphaPulse * (motionMultiplier + pulseMultiplier),
        0.08,
        1,
      ),
      size: item.size,
      color: item.color,
      fontFamily: item.fontFamily,
      weight: item.weight,
      width: item.width,
      height: item.height,
    };
  });
};

export const createSceneSnapshot = (
  items: DriftItem[],
  mask: MaskAsset,
  viewport: ViewportMetrics,
  elapsedSeconds: number,
  reducedMotion: boolean,
  config: CodePortraitConfig,
): SceneSnapshot => {
  return {
    items: resolveDriftItems(items, elapsedSeconds, reducedMotion, config),
    mask,
    viewport,
  };
};
