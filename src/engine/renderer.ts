import { TokenAtlas } from "@/src/engine/atlas";
import type {
  Bounds,
  CodePortraitConfig,
  MaskAsset,
  ResolvedItem,
  SceneSnapshot,
  ViewportMetrics,
} from "@/src/engine/types";

const createOffscreenCanvas = (width: number, height: number): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

export class CodePortraitRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly fieldCanvas: HTMLCanvasElement;
  private readonly fieldContext: CanvasRenderingContext2D;
  private readonly backgroundCanvas: HTMLCanvasElement;
  private readonly backgroundContext: CanvasRenderingContext2D;
  private readonly haloCanvas: HTMLCanvasElement;
  private readonly haloContext: CanvasRenderingContext2D;
  private readonly config: CodePortraitConfig;
  private readonly atlas: TokenAtlas;
  private viewport: ViewportMetrics | null = null;
  private haloCacheKey: string | null = null;

  constructor(canvas: HTMLCanvasElement, config: CodePortraitConfig) {
    this.canvas = canvas;
    this.config = config;
    this.atlas = new TokenAtlas(config);

    const context = canvas.getContext("2d");
    const fieldCanvas = createOffscreenCanvas(1, 1);
    const fieldContext = fieldCanvas.getContext("2d");
    const backgroundCanvas = createOffscreenCanvas(1, 1);
    const backgroundContext = backgroundCanvas.getContext("2d");
    const haloCanvas = createOffscreenCanvas(1, 1);
    const haloContext = haloCanvas.getContext("2d");

    if (!context || !fieldContext || !backgroundContext || !haloContext) {
      throw new Error("Canvas 2D context is unavailable");
    }

    this.context = context;
    this.fieldCanvas = fieldCanvas;
    this.fieldContext = fieldContext;
    this.backgroundCanvas = backgroundCanvas;
    this.backgroundContext = backgroundContext;
    this.haloCanvas = haloCanvas;
    this.haloContext = haloContext;
  }

  resize(viewport: ViewportMetrics): void {
    this.viewport = viewport;

    this.canvas.width = viewport.pixelWidth;
    this.canvas.height = viewport.pixelHeight;
    this.canvas.style.width = `${viewport.width}px`;
    this.canvas.style.height = `${viewport.height}px`;

    this.fieldCanvas.width = viewport.pixelWidth;
    this.fieldCanvas.height = viewport.pixelHeight;
    this.backgroundCanvas.width = viewport.pixelWidth;
    this.backgroundCanvas.height = viewport.pixelHeight;
    this.haloCanvas.width = viewport.pixelWidth;
    this.haloCanvas.height = viewport.pixelHeight;

    this.context.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    this.fieldContext.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    this.backgroundContext.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    this.haloContext.setTransform(1, 0, 0, 1, 0, 0);
    this.atlas.resize(Math.min(viewport.dpr, this.config.performance.atlasScale));
    this.haloCacheKey = null;

    this.paintBackground();
    this.drawFrame([], null);
  }

  render(snapshot: SceneSnapshot): void {
    this.drawFrame(snapshot.items, snapshot.mask);
  }

  private resolveCompositeRect(viewport: ViewportMetrics): Bounds {
    const scale = Math.max(0.4, this.config.mask.scale);
    const width = viewport.width * scale;
    const height = viewport.height * scale;

    return {
      x: (viewport.width - width) / 2,
      y: (viewport.height - height) / 2,
      width,
      height,
    };
  }

  private drawFrame(items: ResolvedItem[], mask: MaskAsset | null): void {
    const viewport = this.viewport;
    if (!viewport) {
      return;
    }

    this.context.clearRect(0, 0, viewport.width, viewport.height);
    this.context.drawImage(
      this.backgroundCanvas,
      0,
      0,
      this.backgroundCanvas.width,
      this.backgroundCanvas.height,
      0,
      0,
      viewport.width,
      viewport.height,
    );
    const compositeRect = this.resolveCompositeRect(viewport);

    if (mask) {
      this.ensureHaloCache(mask);
      this.context.drawImage(
        this.haloCanvas,
        0,
        0,
        this.haloCanvas.width,
        this.haloCanvas.height,
        compositeRect.x,
        compositeRect.y,
        compositeRect.width,
        compositeRect.height,
      );
    }

    this.fieldContext.clearRect(0, 0, viewport.width, viewport.height);
    this.drawItems(items);

    if (mask) {
      this.fieldContext.save();
      this.fieldContext.globalCompositeOperation = "destination-in";
      this.fieldContext.drawImage(
        mask.canvas,
        0,
        0,
        mask.canvas.width,
        mask.canvas.height,
        0,
        0,
        viewport.width,
        viewport.height,
      );
      this.fieldContext.restore();

      this.context.drawImage(
        this.fieldCanvas,
        0,
        0,
        this.fieldCanvas.width,
        this.fieldCanvas.height,
        compositeRect.x,
        compositeRect.y,
        compositeRect.width,
        compositeRect.height,
      );

      this.context.save();
      this.context.globalAlpha = this.config.edge.outlineOpacity;
      this.context.drawImage(
        mask.canvas,
        0,
        0,
        mask.canvas.width,
        mask.canvas.height,
        compositeRect.x,
        compositeRect.y,
        compositeRect.width,
        compositeRect.height,
      );
      this.context.restore();
    }
  }

  private ensureHaloCache(mask: MaskAsset): void {
    const viewport = this.viewport;
    if (!viewport || this.haloCacheKey === mask.cacheKey) {
      return;
    }

    this.haloCacheKey = mask.cacheKey;
    this.haloContext.clearRect(0, 0, this.haloCanvas.width, this.haloCanvas.height);

    const tintCanvas = createOffscreenCanvas(this.haloCanvas.width, this.haloCanvas.height);
    const tintContext = tintCanvas.getContext("2d");
    if (!tintContext) {
      return;
    }

    tintContext.drawImage(mask.canvas, 0, 0);
    tintContext.globalCompositeOperation = "source-in";
    tintContext.fillStyle = this.config.edge.tintColor;
    tintContext.fillRect(0, 0, tintCanvas.width, tintCanvas.height);
    tintContext.globalCompositeOperation = "source-over";

    this.haloContext.save();
    this.haloContext.filter = `blur(${Math.round(this.config.edge.haloBlur * viewport.dpr)}px)`;
    this.haloContext.globalAlpha = this.config.edge.haloOpacity;
    this.haloContext.drawImage(tintCanvas, 0, 0);
    this.haloContext.restore();

    const glowCanvas = createOffscreenCanvas(this.haloCanvas.width, this.haloCanvas.height);
    const glowContext = glowCanvas.getContext("2d");
    if (!glowContext) {
      return;
    }

    glowContext.drawImage(mask.canvas, 0, 0);
    glowContext.globalCompositeOperation = "source-in";
    glowContext.fillStyle = this.config.edge.glowColor;
    glowContext.fillRect(0, 0, glowCanvas.width, glowCanvas.height);
    glowContext.globalCompositeOperation = "source-over";

    this.haloContext.save();
    this.haloContext.globalAlpha = this.config.edge.glowOpacity;
    this.haloContext.drawImage(glowCanvas, 0, 0);
    this.haloContext.restore();
  }

  private paintBackground(): void {
    const viewport = this.viewport;
    if (!viewport) {
      return;
    }

    const ctx = this.backgroundContext;
    const gradient = ctx.createLinearGradient(0, 0, 0, viewport.height);
    gradient.addColorStop(0, this.config.background.topGlow);
    gradient.addColorStop(1, this.config.background.bottomGlow);

    ctx.clearRect(0, 0, viewport.width, viewport.height);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, viewport.width, viewport.height);

    const radialA = ctx.createRadialGradient(
      viewport.width * 0.22,
      viewport.height * 0.18,
      0,
      viewport.width * 0.22,
      viewport.height * 0.18,
      viewport.width * 0.44,
    );
    radialA.addColorStop(0, "rgba(255, 255, 255, 0.9)");
    radialA.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = radialA;
    ctx.fillRect(0, 0, viewport.width, viewport.height);

    const radialB = ctx.createRadialGradient(
      viewport.width * 0.74,
      viewport.height * 0.7,
      0,
      viewport.width * 0.74,
      viewport.height * 0.7,
      viewport.width * 0.48,
    );
    radialB.addColorStop(0, this.config.background.haloColor);
    radialB.addColorStop(1, "rgba(87, 111, 147, 0)");
    ctx.fillStyle = radialB;
    ctx.fillRect(0, 0, viewport.width, viewport.height);

    ctx.save();
    ctx.fillStyle = this.config.background.surface;
    ctx.fillRect(20, 20, viewport.width - 40, viewport.height - 40);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = this.config.background.guideColor;
    ctx.lineWidth = 1;

    const horizontalStep = Math.max(42, viewport.height / 14);
    for (let y = horizontalStep; y < viewport.height; y += horizontalStep) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(viewport.width - 28, y);
      ctx.stroke();
    }

    const verticalStep = Math.max(56, viewport.width / 18);
    for (let x = verticalStep; x < viewport.width; x += verticalStep) {
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.lineTo(x, viewport.height - 28);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawItems(items: ResolvedItem[]): void {
    const ctx = this.fieldContext;

    for (const item of items) {
      const sprite = this.atlas.getSprite(item);

      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.rotate(item.rotation);
      ctx.globalAlpha = item.alpha;
      ctx.drawImage(sprite.canvas, -sprite.width / 2, -sprite.height / 2, sprite.width, sprite.height);
      ctx.restore();
    }
  }
}
