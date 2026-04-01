import { loadMaskAsset } from "@/src/engine/mask";
import { CodePortraitRenderer } from "@/src/engine/renderer";
import { createDriftItems, createSceneSnapshot, resolveItemCounts } from "@/src/engine/simulation";
import type { CodePortraitConfig, DriftItem, ViewportMetrics } from "@/src/engine/types";

interface CodePortraitSceneOptions {
  canvas: HTMLCanvasElement;
  config: CodePortraitConfig;
  reducedMotion: boolean;
  maskSrc?: string;
  fallbackMaskSrc?: string;
}

interface GenerateItemsWorkerRequest {
  type: "generate-items";
  id: number;
  payload: {
    config: CodePortraitConfig;
    viewport: ViewportMetrics;
    bounds: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    seed: number;
  };
}

interface GenerateItemsWorkerResponse {
  type: "generate-items";
  id: number;
  items: DriftItem[];
}

interface PendingWorkerRequest {
  resolve: (items: DriftItem[]) => void;
  fallback: () => DriftItem[];
  timeoutHandle: number | null;
}

export class CodePortraitScene {
  private static readonly workerTimeoutMs = 180;
  private readonly renderer: CodePortraitRenderer;
  private readonly config: CodePortraitConfig;
  private readonly maskSrc?: string;
  private readonly fallbackMaskSrc?: string;
  private viewport: ViewportMetrics | null = null;
  private mask: Awaited<ReturnType<typeof loadMaskAsset>> | null = null;
  private items: DriftItem[] = [];
  private reducedMotion: boolean;
  private frameHandle: number | null = null;
  private startedAt: number | null = null;
  private resizeToken = 0;
  private worker: Worker | null = null;
  private workerRequestId = 0;
  private readonly pendingWorkerRequests = new Map<number, PendingWorkerRequest>();

  constructor({
    canvas,
    config,
    reducedMotion,
    maskSrc,
    fallbackMaskSrc,
  }: CodePortraitSceneOptions) {
    this.renderer = new CodePortraitRenderer(canvas, config);
    this.config = config;
    this.reducedMotion = reducedMotion;
    this.maskSrc = maskSrc;
    this.fallbackMaskSrc = fallbackMaskSrc;
    this.worker = this.createWorker();
  }

  async resize(viewport: ViewportMetrics): Promise<void> {
    this.viewport = viewport;
    this.renderer.resize(viewport);

    const token = ++this.resizeToken;
    const mask = await loadMaskAsset({
      config: this.config,
      viewport,
      maskSrc: this.maskSrc,
      fallbackMaskSrc: this.fallbackMaskSrc,
    });

    if (token !== this.resizeToken) {
      return;
    }

    this.mask = mask;
    this.items = await this.generateItems(viewport, mask.bounds);
    this.render(performance.now());
  }

  setReducedMotion(reducedMotion: boolean): void {
    if (reducedMotion === this.reducedMotion) {
      return;
    }

    this.reducedMotion = reducedMotion;
    if (reducedMotion) {
      this.stopLoop();
      this.render(performance.now());
      return;
    }

    this.start();
  }

  start(): void {
    if (!this.viewport || !this.mask) {
      return;
    }

    if (this.reducedMotion && this.config.motion.reducedMotionMode === "still") {
      this.render(performance.now());
      return;
    }

    if (this.frameHandle !== null) {
      return;
    }

    if (this.startedAt === null) {
      this.startedAt = performance.now();
    }

    this.frameHandle = requestAnimationFrame(this.tick);
  }

  destroy(): void {
    this.stopLoop();
    this.mask = null;
    this.items = [];
    this.pendingWorkerRequests.clear();
    this.worker?.terminate();
    this.worker = null;
  }

  private readonly tick = (timestamp: number): void => {
    this.frameHandle = null;
    this.render(timestamp);

    if (this.reducedMotion && this.config.motion.reducedMotionMode === "still") {
      return;
    }

    this.frameHandle = requestAnimationFrame(this.tick);
  };

  private render(timestamp: number): void {
    if (!this.viewport || !this.mask) {
      return;
    }

    if (this.startedAt === null) {
      this.startedAt = timestamp;
    }

    const snapshot = createSceneSnapshot(
      this.items,
      this.mask,
      this.viewport,
      (timestamp - this.startedAt) / 1000,
      this.reducedMotion,
      this.config,
    );

    this.renderer.render(snapshot);
  }

  private stopLoop(): void {
    if (this.frameHandle !== null) {
      cancelAnimationFrame(this.frameHandle);
      this.frameHandle = null;
    }
  }

  private createWorker(): Worker | null {
    if (typeof Worker !== "function") {
      return null;
    }

    try {
      const worker = new Worker(new URL("./scene.worker.ts", import.meta.url), {
        type: "module",
      });

      worker.onmessage = (event: MessageEvent<GenerateItemsWorkerResponse>): void => {
        if (event.data.type !== "generate-items") {
          return;
        }

        const pending = this.pendingWorkerRequests.get(event.data.id);
        if (!pending) {
          return;
        }

        this.pendingWorkerRequests.delete(event.data.id);
        if (pending.timeoutHandle !== null) {
          window.clearTimeout(pending.timeoutHandle);
        }
        pending.resolve(event.data.items);
      };

      worker.onerror = () => {
        this.worker?.terminate();
        this.worker = null;
        const pending = [...this.pendingWorkerRequests.values()];
        this.pendingWorkerRequests.clear();
        pending.forEach((request) => {
          if (request.timeoutHandle !== null) {
            window.clearTimeout(request.timeoutHandle);
          }
          request.resolve(request.fallback());
        });
      };

      return worker;
    } catch {
      return null;
    }
  }

  private async generateItems(
    viewport: ViewportMetrics,
    bounds: {
      x: number;
      y: number;
      width: number;
      height: number;
    },
  ): Promise<DriftItem[]> {
    const counts = resolveItemCounts(this.config, viewport);
    const totalCount = counts.textCount + counts.rectCount;

    if (!this.worker || totalCount < this.config.performance.workerItemThreshold) {
      return createDriftItems({
        config: this.config,
        viewport,
        bounds,
        seed: this.config.seed,
      });
    }

    const requestId = ++this.workerRequestId;
    const request: GenerateItemsWorkerRequest = {
      type: "generate-items",
      id: requestId,
      payload: {
        config: this.config,
        viewport,
        bounds,
        seed: this.config.seed,
      },
    };
    const fallback = () =>
      createDriftItems({
        config: this.config,
        viewport,
        bounds,
        seed: this.config.seed,
      });

    return new Promise((resolve) => {
      const timeoutHandle = window.setTimeout(() => {
        const pending = this.pendingWorkerRequests.get(requestId);
        if (!pending) {
          return;
        }

        this.pendingWorkerRequests.delete(requestId);
        this.worker?.terminate();
        this.worker = null;
        resolve(pending.fallback());
      }, CodePortraitScene.workerTimeoutMs);

      this.pendingWorkerRequests.set(requestId, { resolve, fallback, timeoutHandle });

      try {
        this.worker?.postMessage(request);
      } catch {
        window.clearTimeout(timeoutHandle);
        this.pendingWorkerRequests.delete(requestId);
        resolve(fallback());
      }
    });
  }
}
