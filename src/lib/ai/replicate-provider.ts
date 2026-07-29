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
  AiProviderTimeoutError,
  type OutpaintProvider,
  type OutpaintRequest,
  type OutpaintResult,
} from "@/lib/ai/types";

interface ReplicatePrediction {
  id?: string;
  status?: string;
  output?: unknown;
  error?: string | null;
  urls?: { get?: string };
}

/**
 * Replicate outpaint/inpaint provider.
 *
 * Default model: `black-forest-labs/flux-fill-dev` (FLUX.1 Fill [dev]).
 * Mask convention: white = generate, black = preserve.
 *
 * Swap models with `REPLICATE_OUTPAINT_MODEL` (owner/name). The request
 * mapping stays isolated in this file so other Replicate fill models can be
 * plugged in later.
 */
export class ReplicateOutpaintProvider implements OutpaintProvider {
  readonly name = "replicate";
  private readonly config: AiRuntimeConfig;

  constructor(config: AiRuntimeConfig = getAiRuntimeConfig()) {
    this.config = config;
  }

  isConfigured(): boolean {
    return this.config.enabled && Boolean(this.config.replicate.apiToken);
  }

  async outpaint(request: OutpaintRequest): Promise<OutpaintResult> {
    if (!this.isConfigured() || !this.config.replicate.apiToken) {
      throw new AiProviderNotConfiguredError(this.name);
    }

    const flatImage = await flattenCanvasForProvider(request.imageBuffer);
    const imagePayload = await encodeForTransport(flatImage, {
      preferJpeg: flatImage.byteLength > this.config.dataUriMaxBytes,
      quality: 92,
    });
    const maskPayload = await encodeForTransport(request.maskBuffer);

    const imageUri = await this.toReplicateUri(
      imagePayload.buffer,
      imagePayload.mime,
    );
    const maskUri = await this.toReplicateUri(
      maskPayload.buffer,
      maskPayload.mime,
    );

    const model = this.config.replicate.model;
    const input = {
      image: imageUri,
      mask: maskUri,
      prompt:
        request.prompt?.trim() ||
        this.config.defaultPrompt,
      // FLUX Fill ignores classic negative prompts; keep for compatible models.
      negative_prompt:
        request.negativePrompt?.trim() ||
        this.config.defaultNegativePrompt,
      output_format: "png",
      megapixels: "match_input",
      num_outputs: 1,
      ...(request.seed != null ? { seed: request.seed } : {}),
    };

    const prediction = await withRetries(
      () => this.createAndWait(model, input),
      {
        maxRetries: this.config.maxRetries,
        retryDelayMs: this.config.retryDelayMs,
      },
    );

    if (prediction.status === "failed") {
      throw new AiProviderError(
        prediction.error || "Replicate prediction failed.",
        prediction,
      );
    }

    const resultUrl = extractFirstImageUrl(prediction);
    if (!resultUrl) {
      throw new AiProviderError(
        "Replicate returned a prediction without an image URL.",
        prediction,
      );
    }

    const imageBuffer = resultUrl.startsWith("data:")
      ? Buffer.from(resultUrl.split(",")[1] ?? "", "base64")
      : await downloadBinary(resultUrl, {
          timeoutMs: this.config.timeoutMs,
          providerName: this.name,
        });

    if (!imageBuffer.byteLength) {
      throw new AiProviderError("Replicate returned an empty image payload.");
    }

    return {
      imageBuffer,
      provider: this.name,
      model,
      meta: {
        predictionId: prediction.id ?? null,
        status: prediction.status ?? null,
        prompt: request.prompt ?? null,
        negativePrompt: request.negativePrompt ?? null,
        width: request.width,
        height: request.height,
      },
    };
  }

  private async createAndWait(
    model: string,
    input: Record<string, unknown>,
  ): Promise<ReplicatePrediction> {
    const created = await fetchJson<ReplicatePrediction>({
      url: `https://api.replicate.com/v1/models/${model}/predictions`,
      headers: {
        Authorization: `Bearer ${this.config.replicate.apiToken}`,
        // Ask Replicate to block until complete when possible.
        Prefer: "wait",
      },
      body: { input },
      timeoutMs: this.config.timeoutMs,
      providerName: this.name,
      acceptAccepted: true,
    });

    if (
      created.status === "succeeded" ||
      created.status === "failed" ||
      created.status === "canceled"
    ) {
      return created;
    }

    const pollUrl = created.urls?.get;
    if (!pollUrl || !created.id) {
      throw new AiProviderError(
        "Replicate did not return a pollable prediction.",
        created,
      );
    }

    return this.pollPrediction(pollUrl);
  }

  private async pollPrediction(url: string): Promise<ReplicatePrediction> {
    const started = Date.now();

    while (Date.now() - started < this.config.timeoutMs) {
      const current = await fetchJson<ReplicatePrediction>({
        url,
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.config.replicate.apiToken}`,
        },
        timeoutMs: Math.min(30_000, this.config.timeoutMs),
        providerName: this.name,
      });

      if (
        current.status === "succeeded" ||
        current.status === "failed" ||
        current.status === "canceled"
      ) {
        return current;
      }

      await new Promise((resolve) => setTimeout(resolve, 1500));
    }

    throw new AiProviderTimeoutError(this.name, this.config.timeoutMs);
  }

  /**
   * Replicate recommends data URLs only for small files (<= ~256KB).
   * Larger canvases are uploaded through the Files API.
   */
  private async toReplicateUri(buffer: Buffer, mime: string): Promise<string> {
    if (buffer.byteLength <= this.config.dataUriMaxBytes) {
      return bufferToDataUri(buffer, mime);
    }

    return this.uploadFile(buffer, mime);
  }

  private async uploadFile(buffer: Buffer, mime: string): Promise<string> {
    const extension = mime === "image/jpeg" ? "jpg" : "png";
    const form = new FormData();
    form.append(
      "content",
      new Blob([new Uint8Array(buffer)], { type: mime }),
      `upload.${extension}`,
    );

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await fetch("https://api.replicate.com/v1/files", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.replicate.apiToken}`,
        },
        body: form,
        signal: controller.signal,
      });

      const json = (await response.json()) as {
        urls?: { get?: string };
        error?: string;
      };

      if (!response.ok || !json.urls?.get) {
        throw new AiProviderError(
          `Replicate file upload failed${json.error ? `: ${json.error}` : ` (${response.status})`}`,
          json,
        );
      }

      return json.urls.get;
    } catch (err) {
      if (err instanceof AiProviderError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new AiProviderTimeoutError(this.name, this.config.timeoutMs);
      }
      throw new AiProviderError("Replicate file upload failed.", err);
    } finally {
      clearTimeout(timer);
    }
  }
}
