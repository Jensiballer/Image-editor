import { describe, expect, it } from "vitest";
import { fitWithinProviderLimits } from "@/lib/ai/huggingface-provider";

describe("fitWithinProviderLimits", () => {
  it("keeps values already in range", () => {
    expect(fitWithinProviderLimits(1280, 720)).toEqual({
      width: 1280,
      height: 720,
    });
  });

  it("scales down 4K while preserving aspect roughly", () => {
    const size = fitWithinProviderLimits(3840, 2160);
    expect(size.width).toBeLessThanOrEqual(1536);
    expect(size.height).toBeLessThanOrEqual(1536);
    expect(size.width).toBeGreaterThanOrEqual(720);
    expect(size.height).toBeGreaterThanOrEqual(720);
    expect(size.width / size.height).toBeCloseTo(3840 / 2160, 1);
  });

  it("scales up tiny targets to the 720 minimum", () => {
    const size = fitWithinProviderLimits(200, 100);
    expect(size.width).toBeGreaterThanOrEqual(720);
    expect(size.height).toBeGreaterThanOrEqual(720);
  });
});
