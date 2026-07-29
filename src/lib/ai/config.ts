/** Shared AI provider configuration from environment variables. */

export type AiProviderName = "mock" | "fal" | "replicate";

export interface AiRuntimeConfig {
  provider: AiProviderName;
  enabled: boolean;
  timeoutMs: number;
  maxRetries: number;
  retryDelayMs: number;
  defaultPrompt: string;
  defaultNegativePrompt: string;
  /** Max bytes for inline data URIs before using remote upload (Replicate). */
  dataUriMaxBytes: number;
  fal: {
    apiKey: string | null;
    /** Fal model id, e.g. fal-ai/inpaint */
    model: string;
    /** Nested diffusion checkpoint for fal-ai/inpaint */
    inpaintModelName: string;
  };
  replicate: {
    apiToken: string | null;
    /** Model slug owner/name, e.g. black-forest-labs/flux-fill-dev */
    model: string;
  };
}

export function getAiRuntimeConfig(): AiRuntimeConfig {
  const provider = normalizeProvider(process.env.AI_PROVIDER);

  return {
    provider,
    enabled: process.env.AI_OUTPAINT_ENABLED === "true",
    timeoutMs: readPositiveInt(process.env.AI_TIMEOUT_MS, 120_000),
    maxRetries: readPositiveInt(process.env.AI_MAX_RETRIES, 2),
    retryDelayMs: readPositiveInt(process.env.AI_RETRY_DELAY_MS, 1_500),
    defaultPrompt:
      process.env.AI_DEFAULT_PROMPT ??
      "extend the background naturally, photorealistic, seamless edges, consistent lighting",
    defaultNegativePrompt:
      process.env.AI_DEFAULT_NEGATIVE_PROMPT ??
      "blurry, low quality, watermark, text, distorted faces, artifacts, seams",
    dataUriMaxBytes: readPositiveInt(process.env.AI_DATA_URI_MAX_BYTES, 240_000),
    fal: {
      apiKey: process.env.FAL_KEY?.trim() || null,
      model: process.env.FAL_OUTPAINT_MODEL?.trim() || "fal-ai/inpaint",
      inpaintModelName:
        process.env.FAL_INPAINT_MODEL_NAME?.trim() ||
        "diffusers/stable-diffusion-xl-1.0-inpainting-0.1",
    },
    replicate: {
      apiToken: process.env.REPLICATE_API_TOKEN?.trim() || null,
      model:
        process.env.REPLICATE_OUTPAINT_MODEL?.trim() ||
        "black-forest-labs/flux-fill-dev",
    },
  };
}

function normalizeProvider(raw: string | undefined): AiProviderName {
  const value = (raw ?? "mock").toLowerCase();
  if (value === "fal" || value === "fal.ai") return "fal";
  if (value === "replicate") return "replicate";
  return "mock";
}

function readPositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}
