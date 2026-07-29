import sharp from "sharp";
import {
  getAiRuntimeConfig,
  type AiRuntimeConfig,
} from "@/lib/ai/config";
import { downloadBinary, fetchJson, withRetries } from "@/lib/ai/http";
import {
  bufferToDataUri,
  encodeForTransport,
  extractFirstImageUrl,
  flattenCanvasForProvider,
} from "@/lib/ai/image-transport";
import {
  AiProviderError,
  AiProviderNotConfiguredError,
  type OutpaintProvider,
  type OutpaintRequest,
  type OutpaintResult,
} from "@/lib/ai/types";

interface FalInpaintResponse {
  images?: Array<{ url?: string }>;
  seed?: number;
  detail?: string;
}

/**
 * Fal.ai outpaint/inpaint provider.
 *
 * Default model: `fal-ai/inpaint` using
 * `diffusers/stable-diffusion-xl-1.0-inpainting-0.1`.
 *
 * Mask convention (matches our pipeline): white = generate, black = preserve.
 * Swap the Fal model id via `FAL_OUTPAINT_MODEL` without changing call sites.
 */
export class FalOutpaintProvider implements OutpaintProvider {
  readonly name = "fal";
  private readonly config: AiRuntimeConfig;

  constructor(config: AiRuntimeConfig = getAiRuntimeConfig()) {
    this.config = config;
  }

  isConfigured(): boolean {
    return this.config.enabled && Boolean(this.config.fal.apiKey);
  }

  async outpaint(request: OutpaintRequest): Promise<OutpaintResult> {
    if (!this.isConfigured() || !this.config.fal.apiKey) {
      throw new AiProviderNotConfiguredError(this.name);
    }

    const modelId = this.config.fal.model;
    const isDirectional = modelId.includes("outpaint");

    const sourceForModel = isDirectional
      ? await extractPreservedRegion(request)
      : await flattenCanvasForProvider(request.imageBuffer);

    const imagePayload = await encodeForTransport(sourceForModel, {
      preferJpeg: sourceForModel.byteLength > this.config.dataUriMaxBytes,
      quality: 92,
    });
    const maskPayload = isDirectional
      ? null
      : await encodeForTransport(request.maskBuffer);

    const imageUrl = bufferToDataUri(imagePayload.buffer, imagePayload.mime);
    const maskUrl = maskPayload
      ? bufferToDataUri(maskPayload.buffer, maskPayload.mime)
      : "";

    const body = buildFalInput(modelId, request, imageUrl, maskUrl, this.config);

    const response = await withRetries(
      () =>
        fetchJson<FalInpaintResponse>({
          url: `https://fal.run/${modelId}`,
          headers: {
            Authorization: `Key ${this.config.fal.apiKey}`,
          },
          body,
          timeoutMs: this.config.timeoutMs,
          providerName: this.name,
        }),
      {
        maxRetries: this.config.maxRetries,
        retryDelayMs: this.config.retryDelayMs,
      },
    );

    const resultUrl = extractFirstImageUrl(response);
    if (!resultUrl) {
      throw new AiProviderError(
        "Fal.ai returned a response without an image URL.",
        response,
      );
    }

    const imageBuffer =
      resultUrl.startsWith("data:")
        ? Buffer.from(resultUrl.split(",")[1] ?? "", "base64")
        : await downloadBinary(resultUrl, {
            timeoutMs: this.config.timeoutMs,
            providerName: this.name,
          });

    if (!imageBuffer.byteLength) {
      throw new AiProviderError("Fal.ai returned an empty image payload.");
    }

    return {
      imageBuffer,
      provider: this.name,
      model: modelId,
      meta: {
        inpaintModelName: this.config.fal.inpaintModelName,
        seed: response.seed ?? null,
        prompt: request.prompt ?? null,
        negativePrompt: request.negativePrompt ?? null,
        width: request.width,
        height: request.height,
      },
    };
  }
}

function buildFalInput(
  modelId: string,
  request: OutpaintRequest,
  imageUrl: string,
  maskUrl: string,
  config: AiRuntimeConfig,
): Record<string, unknown> {
  const prompt =
    request.prompt?.trim() ||
    config.defaultPrompt;
  const negativePrompt =
    request.negativePrompt?.trim() ||
    config.defaultNegativePrompt;

  // Directional outpaint models use expand_* instead of masks.
  if (modelId.includes("outpaint")) {
    const expand = {
      expand_left: Math.max(0, request.preservedRegion.x),
      expand_top: Math.max(0, request.preservedRegion.y),
      expand_right: Math.max(
        0,
        request.width -
          (request.preservedRegion.x + request.preservedRegion.width),
      ),
      expand_bottom: Math.max(
        0,
        request.height -
          (request.preservedRegion.y + request.preservedRegion.height),
      ),
    };

    return {
      image_url: imageUrl,
      prompt,
      ...expand,
      // Some Fal outpaint endpoints ignore zoom_out when expand_* is set.
      zoom_out_percentage: 0,
      output_format: "png",
      sync_mode: true,
      ...(request.seed != null ? { seed: request.seed } : {}),
    };
  }

  // Default: mask-based inpaint (fal-ai/inpaint and compatible endpoints).
  return {
    model_name: config.fal.inpaintModelName,
    prompt,
    negative_prompt: negativePrompt,
    image_url: imageUrl,
    mask_url: maskUrl,
    num_inference_steps: 30,
    guidance_scale: 7.5,
    strength: request.strength ?? 0.99,
    sync_mode: true,
    ...(request.seed != null ? { seed: request.seed } : {}),
  };
}

async function extractPreservedRegion(request: OutpaintRequest): Promise<Buffer> {
  const { x, y, width, height } = request.preservedRegion;
  return sharp(request.imageBuffer)
    .extract({
      left: Math.max(0, x),
      top: Math.max(0, y),
      width: Math.max(1, width),
      height: Math.max(1, height),
    })
    .png()
    .toBuffer();
}
