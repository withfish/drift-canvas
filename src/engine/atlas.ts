import type { CodePortraitConfig, ResolvedItem } from "@/src/engine/types";

interface TokenSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

const createCanvas = (width: number, height: number): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

export class TokenAtlas {
  private readonly config: CodePortraitConfig;
  private readonly scratchCanvas = createCanvas(2, 2);
  private readonly scratchContext: CanvasRenderingContext2D;
  private readonly cache = new Map<string, TokenSprite>();
  private scale = 1;

  constructor(config: CodePortraitConfig) {
    const scratchContext = this.scratchCanvas.getContext("2d");
    if (!scratchContext) {
      throw new Error("Unable to create token atlas context");
    }

    this.scratchContext = scratchContext;
    this.config = config;
  }

  resize(nextScale: number): void {
    if (this.scale === nextScale) {
      return;
    }

    this.scale = nextScale;
    this.cache.clear();
  }

  getSprite(item: ResolvedItem): TokenSprite {
    const key = this.createKey(item);
    const cached = this.cache.get(key);
    if (cached) {
      return cached;
    }

    const sprite = item.kind === "text" ? this.createTextSprite(item) : this.createRectSprite(item);
    this.cache.set(key, sprite);
    return sprite;
  }

  private createKey(item: ResolvedItem): string {
    return [
      item.kind,
      item.text ?? "",
      item.rectStyle ?? "",
      item.size,
      item.color,
      item.weight ?? "",
      item.width ?? "",
      item.height ?? "",
      item.fontFamily ?? this.config.fontFamily,
      this.scale,
    ].join("|");
  }

  private createTextSprite(item: ResolvedItem): TokenSprite {
    const size = Math.max(8, Math.round(item.size));
    const padding = this.config.performance.atlasPadding;
    const context = this.scratchContext;

    context.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    context.font = `${item.weight ?? 500} ${size}px ${item.fontFamily ?? this.config.fontFamily}`;
    const metrics = context.measureText(item.text ?? "");

    const textWidth = Math.ceil(
      Math.max(metrics.width, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight || metrics.width),
    );
    const textHeight = Math.ceil(
      Math.max(
        size,
        metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent || size,
      ),
    );

    const logicalWidth = textWidth + padding * 2;
    const logicalHeight = textHeight + padding * 2;
    const canvas = createCanvas(logicalWidth * this.scale, logicalHeight * this.scale);
    const spriteContext = canvas.getContext("2d");

    if (!spriteContext) {
      throw new Error("Unable to create text sprite context");
    }

    spriteContext.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    spriteContext.textAlign = "center";
    spriteContext.textBaseline = "middle";
    spriteContext.font = `${item.weight ?? 500} ${size}px ${item.fontFamily ?? this.config.fontFamily}`;
    spriteContext.fillStyle = item.color;
    spriteContext.fillText(item.text ?? "", logicalWidth / 2, logicalHeight / 2);

    return {
      canvas,
      width: logicalWidth,
      height: logicalHeight,
    };
  }

  private createRectSprite(item: ResolvedItem): TokenSprite {
    const width = Math.ceil(item.width ?? item.size * 0.9);
    const height = Math.ceil(item.height ?? item.size * 0.48);
    const padding = this.config.performance.atlasPadding;
    const logicalWidth = width + padding * 2;
    const logicalHeight = height + padding * 2;
    const canvas = createCanvas(logicalWidth * this.scale, logicalHeight * this.scale);
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Unable to create rect sprite context");
    }

    context.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    const drawX = (logicalWidth - width) / 2;
    const drawY = (logicalHeight - height) / 2;

    if (item.rectStyle === "stroke") {
      context.strokeStyle = item.color;
      context.lineWidth = Math.max(1.1, item.size * 0.08);
      context.strokeRect(drawX, drawY, width, height);
    } else {
      context.fillStyle = item.color;
      context.fillRect(drawX, drawY, width, height);
    }

    return {
      canvas,
      width: logicalWidth,
      height: logicalHeight,
    };
  }
}
