import { afterEach, describe, expect, it, vi } from "vitest";
import { getAiRuntimeConfig } from "@/lib/ai/config";
import { isRetryableError, withRetries } from "@/lib/ai/http";
import {
  bufferToDataUri,
  extractFirstImageUrl,
} from "@/lib/ai/image-transport";
import {
  AiProviderError,
  AiProviderTimeoutError,
} from "@/lib/ai/types";
import { getOutpaintProvider } from "@/lib/ai";

describe("bufferToDataUri", () => {
  it("encodes buffers as data URIs", () => {
    const uri = bufferToDataUri(Buffer.from("hello"), "image/png");
    expect(uri.startsWith("data:image/png;base64,")).toBe(true);
    expect(Buffer.from(uri.split(",")[1] ?? "", "base64").toString()).toBe(
      "hello",
    );
  });
});

describe("extractFirstImageUrl", () => {
  it("reads Fal-style images arrays", () => {
    expect(
      extractFirstImageUrl({
        images: [{ url: "https://cdn.example/out.png" }],
      }),
    ).toBe("https://cdn.example/out.png");
  });

  it("reads Replicate output arrays and strings", () => {
    expect(
      extractFirstImageUrl({ output: ["https://cdn.example/a.png"] }),
    ).toBe("https://cdn.example/a.png");
    expect(extractFirstImageUrl({ output: "https://cdn.example/b.png" })).toBe(
      "https://cdn.example/b.png",
    );
  });

  it("returns null when missing", () => {
    expect(extractFirstImageUrl({})).toBeNull();
    expect(extractFirstImageUrl(null)).toBeNull();
  });
});

describe("retry helpers", () => {
  it("retries retryable failures then succeeds", async () => {
    let attempts = 0;
    const result = await withRetries(
      async () => {
        attempts += 1;
        if (attempts < 3) {
          throw new AiProviderError("fal API error (503): unavailable");
        }
        return "ok";
      },
      { maxRetries: 3, retryDelayMs: 1 },
    );
    expect(result).toBe("ok");
    expect(attempts).toBe(3);
  });

  it("does not retry non-retryable provider errors", async () => {
    let attempts = 0;
    await expect(
      withRetries(
        async () => {
          attempts += 1;
          throw new AiProviderError("fal API error (400): bad prompt");
        },
        { maxRetries: 3, retryDelayMs: 1 },
      ),
    ).rejects.toBeInstanceOf(AiProviderError);
    expect(attempts).toBe(1);
  });

  it("classifies timeout, 429, and HF file-download races as retryable", () => {
    expect(
      isRetryableError(new AiProviderTimeoutError("fal", 1000)),
    ).toBe(true);
    expect(
      isRetryableError(new AiProviderError("fal API error (429): rate")),
    ).toBe(true);
    expect(
      isRetryableError(
        new AiProviderError(
          "huggingface failed to download generated image (403): File not allowed",
        ),
      ),
    ).toBe(true);
    expect(
      isRetryableError(new AiProviderError("fal API error (400): nope")),
    ).toBe(false);
  });
});

describe("provider factory", () => {
  const original = { ...process.env };

  afterEach(() => {
    process.env = { ...original };
    vi.restoreAllMocks();
  });

  it("defaults to huggingface free provider", () => {
    delete process.env.AI_PROVIDER;
    expect(getOutpaintProvider().name).toBe("huggingface");
    expect(getAiRuntimeConfig().provider).toBe("huggingface");
    expect(getAiRuntimeConfig().enabled).toBe(true);
  });

  it("selects fal and replicate", () => {
    process.env.AI_PROVIDER = "fal";
    expect(getOutpaintProvider().name).toBe("fal");
    process.env.AI_PROVIDER = "replicate";
    expect(getOutpaintProvider().name).toBe("replicate");
  });

  it("requires enable flag + credentials for fal", () => {
    process.env.AI_PROVIDER = "fal";
    process.env.AI_OUTPAINT_ENABLED = "true";
    delete process.env.FAL_KEY;
    expect(getOutpaintProvider().isConfigured()).toBe(false);

    process.env.FAL_KEY = "test-key";
    expect(getOutpaintProvider().isConfigured()).toBe(true);
  });
});
