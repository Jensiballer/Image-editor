import { describe, expect, it } from "vitest";
import {
  alignOffsets,
  aspectRatio,
  aspectRatioLabel,
  computeContainLayout,
  computeCoverLayout,
  coverCropRect,
  formatBytes,
  gcd,
  parseHexColor,
  ratiosMatch,
} from "@/lib/utils/layout-math";

describe("aspect ratio helpers", () => {
  it("computes gcd and simplified labels", () => {
    expect(gcd(1920, 1080)).toBe(120);
    expect(aspectRatioLabel(1920, 1080)).toBe("16:9");
    expect(aspectRatioLabel(1080, 1920)).toBe("9:16");
    expect(aspectRatioLabel(1000, 1000)).toBe("1:1");
    expect(aspectRatioLabel(0, 10)).toBe("—");
    expect(aspectRatio(1920, 1080)).toBeCloseTo(16 / 9);
  });

  it("compares ratios with epsilon tolerance", () => {
    expect(ratiosMatch(1920, 1080, 1280, 720)).toBe(true);
    expect(ratiosMatch(1920, 1080, 1080, 1920)).toBe(false);
    expect(ratiosMatch(100, 100, 101, 100, 0.02)).toBe(true);
  });
});

describe("contain / cover layout math", () => {
  it("fits landscape source into landscape target without overflow", () => {
    const layout = computeContainLayout(1000, 500, 1920, 1080, "center");
    expect(layout.scaledWidth).toBeLessThanOrEqual(1920);
    expect(layout.scaledHeight).toBeLessThanOrEqual(1080);
    expect(layout.offsetX).toBeGreaterThanOrEqual(0);
    expect(layout.offsetY).toBeGreaterThanOrEqual(0);
    expect(layout.scaledWidth + layout.offsetX * 2).toBeCloseTo(1920, -1);
  });

  it("letterboxes a portrait source into a landscape canvas", () => {
    const layout = computeContainLayout(600, 1200, 1920, 1080, "center");
    expect(layout.scaledHeight).toBe(1080);
    expect(layout.scaledWidth).toBeLessThan(1920);
    expect(layout.offsetX).toBeGreaterThan(0);
    expect(layout.offsetY).toBe(0);
  });

  it("pillarboxes a landscape source into a portrait canvas", () => {
    const layout = computeContainLayout(1600, 900, 1080, 1920, "center");
    expect(layout.scaledWidth).toBe(1080);
    expect(layout.scaledHeight).toBeLessThan(1920);
    expect(layout.offsetY).toBeGreaterThan(0);
  });

  it("computes cover crop for portrait target from landscape source", () => {
    const crop = coverCropRect(1920, 1080, 1080, 1920, "center");
    expect(crop.width).toBeGreaterThan(0);
    expect(crop.height).toBeGreaterThan(0);
    expect(crop.width).toBeLessThanOrEqual(1920);
    expect(crop.height).toBeLessThanOrEqual(1080);
    expect(crop.width / crop.height).toBeCloseTo(1080 / 1920, 1);
  });

  it("uses a larger scale for cover than contain", () => {
    const contain = computeContainLayout(800, 600, 1920, 1080);
    const cover = computeCoverLayout(800, 600, 1920, 1080);
    expect(cover.scale).toBeGreaterThanOrEqual(contain.scale);
  });

  it("aligns content to each edge", () => {
    expect(alignOffsets(100, 50, 200, 100, "left")).toEqual({
      offsetX: 0,
      offsetY: 25,
    });
    expect(alignOffsets(100, 50, 200, 100, "right").offsetX).toBe(100);
    expect(alignOffsets(100, 50, 200, 100, "top").offsetY).toBe(0);
    expect(alignOffsets(100, 50, 200, 100, "bottom").offsetY).toBe(50);
    expect(alignOffsets(100, 50, 200, 100, "center")).toEqual({
      offsetX: 50,
      offsetY: 25,
    });
  });

  it("applies alignment in contain layout", () => {
    const left = computeContainLayout(400, 400, 1000, 500, "left");
    const right = computeContainLayout(400, 400, 1000, 500, "right");
    expect(left.offsetX).toBe(0);
    expect(right.offsetX).toBe(1000 - right.scaledWidth);
  });
});

describe("color and byte helpers", () => {
  it("parses hex colors including shorthand", () => {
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
    expect(parseHexColor("not-a-color")).toEqual({
      r: 15,
      g: 23,
      b: 42,
      alpha: 1,
    });
  });

  it("formats byte sizes", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.00 MB");
  });
});
