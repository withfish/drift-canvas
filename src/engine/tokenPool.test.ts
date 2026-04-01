import { describe, expect, it } from "vitest";
import { createRectTokenCatalog, createTextTokenCatalog, createTextTokenPool } from "@/src/engine/tokenPool";

describe("tokenPool", () => {
  it("creates a non-empty text pool with multiple token families", () => {
    const pool = createTextTokenPool();

    expect(pool.length).toBeGreaterThan(20);
    expect(pool).toContain("const");
    expect(pool).toContain("=>");
    expect(pool).toContain("ptr");
    expect(pool).toContain("tokenPool");
  });

  it("exposes both text and rectangle catalog entries", () => {
    const textCatalog = createTextTokenCatalog();
    const rectCatalog = createRectTokenCatalog();

    expect(textCatalog.every((item) => item.kind === "text")).toBe(true);
    expect(rectCatalog.every((item) => item.kind === "rect")).toBe(true);
    expect(rectCatalog.some((item) => item.rectStyle === "stroke")).toBe(true);
  });
});
