import { describe, expect, it } from "vitest";
import {
  applyStudioStateToSearchParams,
  defaultStudioState,
  parseStudioStateFromSearchParams,
} from "@/lib/codePortraitStudioPreset";

describe("code portrait studio preset url sync", () => {
  it("parses valid preset values and clamps stepped numeric params", () => {
    const state = parseStudioStateFromSearchParams(
      new URLSearchParams("density=123&speed=52&scale=139&palette=warm&mask=heart"),
    );

    expect(state).toEqual({
      density: 125,
      speed: 50,
      scale: 140,
      palette: "warm",
      mask: "heart",
    });
  });

  it("falls back safely for invalid values", () => {
    const state = parseStudioStateFromSearchParams(
      new URLSearchParams("density=nope&speed=999&palette=unknown&mask=ghost"),
    );

    expect(state).toEqual({
      ...defaultStudioState,
      speed: 160,
    });
  });

  it("writes only non-default preset params and preserves unrelated query keys", () => {
    const searchParams = new URLSearchParams("lang=zh&density=155");

    applyStudioStateToSearchParams(searchParams, {
      density: 100,
      speed: 85,
      scale: 130,
      palette: "cool",
      mask: "stack",
    });

    expect(searchParams.toString()).toBe("lang=zh&speed=85&scale=130&palette=cool&mask=stack");
  });
});
