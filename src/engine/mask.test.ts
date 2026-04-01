import { describe, expect, it } from "vitest";
import {
  BUILT_IN_HEART_MASK_SOURCE,
  BUILT_IN_MASK_SOURCE,
  BUILT_IN_RING_MASK_SOURCE,
  isBuiltInMaskSource,
  resolveMaskSourceChain,
} from "@/src/engine/mask";

describe("mask fallback chain", () => {
  it("tries subject mask, then fallback svg, then built-in mask", () => {
    expect(
      resolveMaskSourceChain("/masks/subject-mask.png", "/masks/fallback-mask.svg"),
    ).toEqual([
      "/masks/subject-mask.png",
      "/masks/fallback-mask.svg",
      BUILT_IN_MASK_SOURCE,
    ]);
  });

  it("deduplicates repeated sources", () => {
    expect(
      resolveMaskSourceChain("/masks/fallback-mask.svg", "/masks/fallback-mask.svg"),
    ).toEqual(["/masks/fallback-mask.svg", BUILT_IN_MASK_SOURCE]);
  });

  it("recognizes the procedural creative shape presets", () => {
    expect(isBuiltInMaskSource(BUILT_IN_MASK_SOURCE)).toBe(true);
    expect(isBuiltInMaskSource(BUILT_IN_HEART_MASK_SOURCE)).toBe(true);
    expect(isBuiltInMaskSource(BUILT_IN_RING_MASK_SOURCE)).toBe(true);
    expect(isBuiltInMaskSource("/masks/subject-mask.png")).toBe(false);
  });
});
