import type { Bounds, CodePortraitConfig, MaskAsset, ViewportMetrics } from "@/src/engine/types";

export const BUILT_IN_MASK_SOURCE = "built-in:fallback-mask";
export const BUILT_IN_HEART_MASK_SOURCE = "built-in:heart-mask";
export const BUILT_IN_RING_MASK_SOURCE = "built-in:ring-mask";
export const BUILT_IN_BLOOM_MASK_SOURCE = "built-in:bloom-mask";
export const BUILT_IN_COMET_MASK_SOURCE = "built-in:comet-mask";

export const builtInMaskSources = [
  BUILT_IN_MASK_SOURCE,
  BUILT_IN_HEART_MASK_SOURCE,
  BUILT_IN_RING_MASK_SOURCE,
  BUILT_IN_BLOOM_MASK_SOURCE,
  BUILT_IN_COMET_MASK_SOURCE,
] as const;

export const isBuiltInMaskSource = (source: string): source is (typeof builtInMaskSources)[number] => {
  return builtInMaskSources.includes(source as (typeof builtInMaskSources)[number]);
};

interface LoadMaskAssetOptions {
  config: CodePortraitConfig;
  viewport: ViewportMetrics;
  maskSrc?: string;
  fallbackMaskSrc?: string;
}

const createOffscreenCanvas = (width: number, height: number): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const measureCanvasAlphaBounds = (
  canvas: HTMLCanvasElement,
  alphaThreshold: number,
  fallbackRect: Bounds,
): Bounds => {
  const context = canvas.getContext("2d");
  if (!context) {
    return fallbackRect;
  }

  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha < alphaThreshold) {
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < 0 || maxY < 0) {
    return fallbackRect;
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  };
};

const computeContainRect = (
  sourceWidth: number,
  sourceHeight: number,
  viewport: ViewportMetrics,
  paddingRatio: number,
): Bounds => {
  const availableWidth = viewport.width * (1 - paddingRatio * 2);
  const availableHeight = viewport.height * (1 - paddingRatio * 2);
  const containScale = Math.min(availableWidth / sourceWidth, availableHeight / sourceHeight);
  const width = sourceWidth * containScale;
  const height = sourceHeight * containScale;

  return {
    x: (viewport.width - width) / 2,
    y: (viewport.height - height) / 2,
    width,
    height,
  };
};

const measureAlphaBounds = (
  canvas: HTMLCanvasElement,
  viewport: ViewportMetrics,
  alphaThreshold: number,
  fallbackRect: Bounds,
): Bounds => {
  const pixelBounds = measureCanvasAlphaBounds(canvas, alphaThreshold, {
    x: fallbackRect.x * viewport.dpr,
    y: fallbackRect.y * viewport.dpr,
    width: fallbackRect.width * viewport.dpr,
    height: fallbackRect.height * viewport.dpr,
  });

  return {
    x: pixelBounds.x / viewport.dpr,
    y: pixelBounds.y / viewport.dpr,
    width: pixelBounds.width / viewport.dpr,
    height: pixelBounds.height / viewport.dpr,
  };
};

const applyBoundsPadding = (
  bounds: Bounds,
  viewport: ViewportMetrics,
  paddingRatio: number,
): Bounds => {
  const padding = Math.min(bounds.width, bounds.height) * paddingRatio;
  const x = Math.max(0, bounds.x - padding);
  const y = Math.max(0, bounds.y - padding);
  const width = Math.min(viewport.width - x, bounds.width + padding * 2);
  const height = Math.min(viewport.height - y, bounds.height + padding * 2);

  return {
    x,
    y,
    width,
    height,
  };
};

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load mask: ${src}`));
    image.src = src;
  });
};

const drawFallbackPortrait = (context: CanvasRenderingContext2D, rect: Bounds): void => {
  const centerX = rect.x + rect.width * 0.5;
  const topY = rect.y + rect.height * 0.08;
  const bottomY = rect.y + rect.height * 0.92;
  const shoulderWidth = rect.width * 0.92;
  const headRadiusX = rect.width * 0.23;
  const headRadiusY = rect.height * 0.24;

  context.beginPath();
  context.moveTo(centerX, topY);
  context.bezierCurveTo(
    centerX + rect.width * 0.3,
    topY,
    centerX + rect.width * 0.44,
    rect.y + rect.height * 0.18,
    centerX + rect.width * 0.42,
    rect.y + rect.height * 0.34,
  );
  context.bezierCurveTo(
    centerX + headRadiusX,
    rect.y + rect.height * 0.62,
    centerX + shoulderWidth * 0.52,
    rect.y + rect.height * 0.62,
    centerX + shoulderWidth * 0.48,
    bottomY,
  );
  context.lineTo(centerX - shoulderWidth * 0.48, bottomY);
  context.bezierCurveTo(
    centerX - shoulderWidth * 0.52,
    rect.y + rect.height * 0.62,
    centerX - headRadiusX,
    rect.y + rect.height * 0.62,
    centerX - rect.width * 0.42,
    rect.y + rect.height * 0.34,
  );
  context.bezierCurveTo(
    centerX - rect.width * 0.44,
    rect.y + rect.height * 0.18,
    centerX - rect.width * 0.3,
    topY,
    centerX,
    topY,
  );
  context.closePath();
  context.fill();

  context.beginPath();
  context.ellipse(centerX, rect.y + rect.height * 0.34, headRadiusX, headRadiusY, 0, 0, Math.PI * 2);
  context.fill();
};

const drawHeartMask = (context: CanvasRenderingContext2D, rect: Bounds): void => {
  const centerX = rect.x + rect.width * 0.5;
  const bottomY = rect.y + rect.height * 0.94;
  const lobeRadius = Math.min(rect.width, rect.height) * 0.18;

  context.beginPath();
  context.arc(centerX - rect.width * 0.16, rect.y + rect.height * 0.28, lobeRadius, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.arc(centerX + rect.width * 0.16, rect.y + rect.height * 0.28, lobeRadius, 0, Math.PI * 2);
  context.fill();

  context.beginPath();
  context.moveTo(rect.x + rect.width * 0.18, rect.y + rect.height * 0.34);
  context.quadraticCurveTo(rect.x + rect.width * 0.18, rect.y + rect.height * 0.68, centerX, bottomY);
  context.quadraticCurveTo(
    rect.x + rect.width * 0.82,
    rect.y + rect.height * 0.68,
    rect.x + rect.width * 0.82,
    rect.y + rect.height * 0.34,
  );
  context.lineTo(centerX, rect.y + rect.height * 0.4);
  context.closePath();
  context.fill();
};

const drawRingMask = (context: CanvasRenderingContext2D, rect: Bounds): void => {
  const centerX = rect.x + rect.width * 0.5;
  const centerY = rect.y + rect.height * 0.5;
  const outerRadius = Math.min(rect.width, rect.height) * 0.48;
  const innerRadius = outerRadius * 0.54;

  context.beginPath();
  context.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.globalCompositeOperation = "destination-out";
  context.beginPath();
  context.arc(centerX, centerY, innerRadius, 0, Math.PI * 2);
  context.fill();
  context.restore();
};

const drawBloomMask = (context: CanvasRenderingContext2D, rect: Bounds): void => {
  const centerX = rect.x + rect.width * 0.5;
  const centerY = rect.y + rect.height * 0.52;
  const petalRadius = Math.min(rect.width, rect.height) * 0.19;
  const orbitRadiusX = rect.width * 0.24;
  const orbitRadiusY = rect.height * 0.22;

  for (let index = 0; index < 6; index += 1) {
    const angle = (-Math.PI / 2) + (index / 6) * Math.PI * 2;
    context.beginPath();
    context.ellipse(
      centerX + Math.cos(angle) * orbitRadiusX,
      centerY + Math.sin(angle) * orbitRadiusY,
      petalRadius * 0.92,
      petalRadius * 1.22,
      angle,
      0,
      Math.PI * 2,
    );
    context.fill();
  }

  context.beginPath();
  context.arc(centerX, centerY, petalRadius * 0.92, 0, Math.PI * 2);
  context.fill();
};

const drawCometMask = (context: CanvasRenderingContext2D, rect: Bounds): void => {
  const centerX = rect.x + rect.width * 0.62;
  const centerY = rect.y + rect.height * 0.34;

  context.beginPath();
  context.ellipse(
    centerX,
    centerY,
    rect.width * 0.22,
    rect.height * 0.18,
    -0.42,
    0,
    Math.PI * 2,
  );
  context.fill();

  context.beginPath();
  context.moveTo(rect.x + rect.width * 0.08, rect.y + rect.height * 0.82);
  context.quadraticCurveTo(
    rect.x + rect.width * 0.28,
    rect.y + rect.height * 0.58,
    rect.x + rect.width * 0.54,
    rect.y + rect.height * 0.44,
  );
  context.quadraticCurveTo(
    rect.x + rect.width * 0.38,
    rect.y + rect.height * 0.7,
    rect.x + rect.width * 0.18,
    rect.y + rect.height * 0.94,
  );
  context.lineTo(rect.x + rect.width * 0.03, rect.y + rect.height * 0.96);
  context.quadraticCurveTo(
    rect.x + rect.width * 0.12,
    rect.y + rect.height * 0.86,
    rect.x + rect.width * 0.08,
    rect.y + rect.height * 0.82,
  );
  context.closePath();
  context.fill();

  context.beginPath();
  context.moveTo(rect.x + rect.width * 0.22, rect.y + rect.height * 0.72);
  context.quadraticCurveTo(
    rect.x + rect.width * 0.38,
    rect.y + rect.height * 0.58,
    rect.x + rect.width * 0.52,
    rect.y + rect.height * 0.5,
  );
  context.quadraticCurveTo(
    rect.x + rect.width * 0.34,
    rect.y + rect.height * 0.72,
    rect.x + rect.width * 0.16,
    rect.y + rect.height * 0.88,
  );
  context.closePath();
  context.fill();
};

const drawBuiltInMaskShape = (
  context: CanvasRenderingContext2D,
  rect: Bounds,
  source: string,
): void => {
  switch (source) {
    case BUILT_IN_HEART_MASK_SOURCE:
      drawHeartMask(context, rect);
      break;
    case BUILT_IN_RING_MASK_SOURCE:
      drawRingMask(context, rect);
      break;
    case BUILT_IN_BLOOM_MASK_SOURCE:
      drawBloomMask(context, rect);
      break;
    case BUILT_IN_COMET_MASK_SOURCE:
      drawCometMask(context, rect);
      break;
    case BUILT_IN_MASK_SOURCE:
    default:
      drawFallbackPortrait(context, rect);
      break;
  }
};

const createProceduralFallbackMask = (
  viewport: ViewportMetrics,
  config: CodePortraitConfig,
  source: string,
  usedFallback: boolean,
): MaskAsset => {
  const canvas = createOffscreenCanvas(viewport.pixelWidth, viewport.pixelHeight);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to get 2D context for fallback mask");
  }

  const displayRect = computeContainRect(
    680,
    760,
    viewport,
    config.mask.containPadding,
  );

  context.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  context.clearRect(0, 0, viewport.width, viewport.height);
  context.fillStyle = "#111";
  drawBuiltInMaskShape(context, displayRect, source);

  const measuredBounds = measureAlphaBounds(
    canvas,
    viewport,
    config.mask.alphaThreshold,
    displayRect,
  );

  return {
    canvas,
    displayRect,
    bounds: applyBoundsPadding(measuredBounds, viewport, config.mask.boundsPadding),
    source,
    usedFallback,
    cacheKey: `${source}:${viewport.pixelWidth}x${viewport.pixelHeight}`,
  };
};

const createImageMask = (
  image: HTMLImageElement,
  viewport: ViewportMetrics,
  config: CodePortraitConfig,
  source: string,
  usedFallback: boolean,
): MaskAsset => {
  const canvas = createOffscreenCanvas(viewport.pixelWidth, viewport.pixelHeight);
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to get 2D context for image mask");
  }

  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  const sourceCanvas = createOffscreenCanvas(sourceWidth, sourceHeight);
  const sourceContext = sourceCanvas.getContext("2d");

  if (!sourceContext) {
    throw new Error("Unable to get 2D context for source mask");
  }

  sourceContext.clearRect(0, 0, sourceWidth, sourceHeight);
  sourceContext.drawImage(image, 0, 0, sourceWidth, sourceHeight);

  const sourceBounds = measureCanvasAlphaBounds(sourceCanvas, config.mask.alphaThreshold, {
    x: 0,
    y: 0,
    width: sourceWidth,
    height: sourceHeight,
  });

  const displayRect = computeContainRect(
    sourceBounds.width,
    sourceBounds.height,
    viewport,
    config.mask.containPadding,
  );

  context.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  context.clearRect(0, 0, viewport.width, viewport.height);
  context.drawImage(
    image,
    sourceBounds.x,
    sourceBounds.y,
    sourceBounds.width,
    sourceBounds.height,
    displayRect.x,
    displayRect.y,
    displayRect.width,
    displayRect.height,
  );

  const measuredBounds = measureAlphaBounds(
    canvas,
    viewport,
    config.mask.alphaThreshold,
    displayRect,
  );

  return {
    canvas,
    displayRect,
    bounds: applyBoundsPadding(measuredBounds, viewport, config.mask.boundsPadding),
    source,
    usedFallback,
    cacheKey: `${source}:${viewport.pixelWidth}x${viewport.pixelHeight}`,
  };
};

export const resolveMaskSourceChain = (
  preferredSrc: string,
  fallbackSrc: string,
): string[] => {
  const ordered = [preferredSrc, fallbackSrc, BUILT_IN_MASK_SOURCE];
  return ordered.filter((item, index) => item.length > 0 && ordered.indexOf(item) === index);
};

export const loadMaskAsset = async ({
  config,
  viewport,
  maskSrc,
  fallbackMaskSrc,
}: LoadMaskAssetOptions): Promise<MaskAsset> => {
  const preferredSrc = maskSrc ?? config.mask.preferredSrc;
  const fallbackSrc = fallbackMaskSrc ?? config.mask.fallbackSrc;
  const sourceChain = resolveMaskSourceChain(preferredSrc, fallbackSrc);

  for (const source of sourceChain) {
    if (isBuiltInMaskSource(source)) {
      return createProceduralFallbackMask(viewport, config, source, source !== preferredSrc);
    }

    try {
      const image = await loadImage(source);
      return createImageMask(
        image,
        viewport,
        config,
        source,
        source !== preferredSrc,
      );
    } catch {
      continue;
    }
  }

  return createProceduralFallbackMask(viewport, config, BUILT_IN_MASK_SOURCE, true);
};
