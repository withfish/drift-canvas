import { describe, expect, it } from "vitest";
import { createViewportMetrics, defaultCodePortraitConfig } from "@/src/engine/config";
import { createDriftItems, resolveDriftItems, resolveItemCounts } from "@/src/engine/simulation";

describe("scene item generation", () => {
  it("creates text and rect items within the configured budget", () => {
    const viewport = createViewportMetrics(1280, 720, 1);
    const counts = resolveItemCounts(defaultCodePortraitConfig, viewport);
    const items = createDriftItems({
      config: defaultCodePortraitConfig,
      viewport,
      bounds: {
        x: 240,
        y: 96,
        width: 800,
        height: 520,
      },
      seed: defaultCodePortraitConfig.seed,
    });

    expect(items).toHaveLength(counts.textCount + counts.rectCount);
    expect(items.some((item) => item.kind === "text")).toBe(true);
    expect(items.some((item) => item.kind === "rect")).toBe(true);
    expect(items.some((item) => item.regionId === "core")).toBe(true);
    expect(items.every((item) => item.baseX >= 0 && item.baseX <= viewport.width)).toBe(true);
    expect(items.every((item) => item.baseY >= 0 && item.baseY <= viewport.height)).toBe(true);
  });

  it("biases more items toward the core composition region", () => {
    const viewport = createViewportMetrics(1280, 720, 1);
    const items = createDriftItems({
      config: defaultCodePortraitConfig,
      viewport,
      bounds: {
        x: 240,
        y: 96,
        width: 800,
        height: 520,
      },
      seed: defaultCodePortraitConfig.seed,
    });

    const counts = items.reduce<Record<string, number>>((accumulator, item) => {
      const key = item.regionId ?? "unknown";
      accumulator[key] = (accumulator[key] ?? 0) + 1;
      return accumulator;
    }, {});

    expect(counts.core ?? 0).toBeGreaterThan(counts.crown ?? 0);
    expect(counts.core ?? 0).toBeGreaterThan(counts["left-base"] ?? 0);
    expect(counts.core ?? 0).toBeGreaterThan(counts["right-base"] ?? 0);
  });

  it("freezes translation and rotation when reduced motion is active", () => {
    const viewport = createViewportMetrics(960, 540, 1);
    const items = createDriftItems({
      config: defaultCodePortraitConfig,
      viewport,
      bounds: {
        x: 180,
        y: 72,
        width: 620,
        height: 396,
      },
      seed: defaultCodePortraitConfig.seed,
    }).slice(0, 8);

    const resolved = resolveDriftItems(items, 12, true, defaultCodePortraitConfig);

    resolved.forEach((item, index) => {
      expect(item.x).toBe(items[index]?.baseX);
      expect(item.y).toBe(items[index]?.baseY);
      expect(item.rotation).toBe(0);
    });
  });
});
