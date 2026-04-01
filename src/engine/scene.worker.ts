import { createDriftItems } from "@/src/engine/simulation";
import type { CodePortraitConfig, DriftItem, ViewportMetrics } from "@/src/engine/types";

interface GenerateItemsRequest {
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

interface GenerateItemsResponse {
  type: "generate-items";
  id: number;
  items: DriftItem[];
}

interface SceneWorkerScope {
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<GenerateItemsRequest>) => void,
  ) => void;
  postMessage: (message: GenerateItemsResponse) => void;
}

const workerScope = globalThis as typeof globalThis & SceneWorkerScope;

workerScope.addEventListener("message", (event: MessageEvent<GenerateItemsRequest>): void => {
  const message = event.data;
  if (message.type !== "generate-items") {
    return;
  }

  const items = createDriftItems({
    config: message.payload.config,
    viewport: message.payload.viewport,
    bounds: message.payload.bounds,
    seed: message.payload.seed,
  });

  const response: GenerateItemsResponse = {
    type: "generate-items",
    id: message.id,
    items,
  };

  workerScope.postMessage(response);
});

export {};
