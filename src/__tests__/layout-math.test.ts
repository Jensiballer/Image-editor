import { describe, expect, it } from "vitest";
import {
  alignOffsets,
  aspectRatio,
  aspectRatioLabel,
  computeContainLayout,
  computeCoverLayout,
  coverCropRect,
  gcd,
  parseHexColor,
  ratiosMatch,
} from "@/lib/utils/layout-math";

describe("layout-math", () => {
  it("computes gcd and aspect labels", () => {
    expect(gcd(1920, 1080)).toBe(120);
    expect(aspectRatioLabel(1920, 1080)).toBe("16:9");
    expect(aspectRatio(1920, 1080)).toBeCloseTo(16 / 9);
    expect(ratiosMatch(1920, 1080, 1280, 720)).toBe(true);
    expect(ratiosMatch(1920, 1080, 1080, 1920)).toBe(false);
  });

  it("computes contain layout centered", () => {
    const layout = computeContainLayout(1000, 500, 1920, 1080, "center");
    expect(layout.scaledWidth).toBeLessThanOrEqual(1920);
    expect(layout.scaledHeight).toBeLessThanOrEqual(1080);
    expect(layout.offsetX).toBeGreaterThanOrEqual(0);
    expect(layout.offsetY).toBeGreaterThanOrEqual(0);
    expect(layout.scaledWidth + layout.offsetX * 2).toBeCloseTo(1920, -1);
  });

  it("computes cover crop for portrait target", () => {
    const crop = coverCropRect(1920, 1080, 1080, 1920, "center");
    expect(crop.width).toBeGreaterThan(0);
    expect(crop.height).toBeGreaterThan(0);
    expect(crop.width).toBeLessThanOrEqual(1920);
    expect(crop.height).toBeLessThanOrEqual(1080);
  });

  it("aligns offsets for edges", () => {
    expect(alignOffsets(100, 50, 200, 100, "left")).toEqual({
      offsetX: 0,
      offsetY: 25,
    });
    expect(alignOffsets(100, 50, 200, 100, "right").offsetX).toBe(100);
    expect(alignOffsets(100, 50, 200, 100, "top").offsetY).toBe(0);
  });

  it("parses hex colors", () => {
    expect(parseHexColor("#0f172a")).toEqual({
      r: 15,
      g: 23,
      b: 42,
      alpha: 1,
    });
    expect(parseHexColor("#fff")).toEqual({
      r: 255,
      g: 255,
      b: 255,
      alpha: 1,
    });
  });

  it("cover layout scale is at least contain scale", () => {
    const contain = computeContainLayout(800, 600, 1920, 1080);
    const cover = computeCoverLayout(800, 600, 1920, 1080);
    expect(cover.scale).toBeGreaterThanOrEqual(contain.scale);
  });
});
