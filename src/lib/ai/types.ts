import type { Alignment } from "@/lib/types";

/**
 * Payload sent to an AI outpainting / inpainting provider.
 * Designed to map cleanly onto Replicate, Fal.ai, Runware, or ComfyUI workflows.
 */
export interface OutpaintRequest {
  /** Full canvas image with transparent (or masked) empty regions */
  imageBuffer: Buffer;
  /** Grayscale mask: white = generate, black = preserve */
  maskBuffer: Buffer;
  width: number;
  height: number;
  /** Bounding box of the preserved original content on the canvas */
  preservedRegion: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  alignment: Alignment;
  prompt?: string;
  negativePrompt?: string;
  /** Provider-specific knobs */
  seed?: number;
  strength?: number;
}

export interface OutpaintResult {
  imageBuffer: Buffer;
  provider: string;
  model?: string;
  meta?: Record<string, unknown>;
}

export interface OutpaintProvider {
  readonly name: string;
  /** Whether credentials / endpoint are configured for this provider */
  isConfigured(): boolean;
  outpaint(request: OutpaintRequest): Promise<OutpaintResult>;
}

export class AiProviderNotConfiguredError extends Error {
  readonly code = "AI_PROVIDER_NOT_CONFIGURED";

  constructor(providerName: string) {
    super(
      `AI outpainting provider "${providerName}" is not configured. Set AI_OUTPAINT_ENABLED=true and provider credentials (FAL_KEY or REPLICATE_API_TOKEN), or choose a non-AI fit mode.`,
    );
    this.name = "AiProviderNotConfiguredError";
  }
}

export class AiProviderError extends Error {
  readonly code = "AI_PROVIDER_ERROR";

  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = "AiProviderError";
  }
}

export class AiProviderTimeoutError extends Error {
  readonly code = "AI_PROVIDER_TIMEOUT";

  constructor(providerName: string, timeoutMs: number) {
    super(
      `AI outpainting provider "${providerName}" timed out after ${Math.round(timeoutMs / 1000)}s. Try a smaller output size or retry.`,
    );
    this.name = "AiProviderTimeoutError";
  }
}
