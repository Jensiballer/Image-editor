import { mkdirSync, writeFileSync, rmSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";
import sharp from "sharp";
import {
  getAiRuntimeConfig,
  type AiRuntimeConfig,
} from "@/lib/ai/config";
import { downloadBinary, withRetries } from "@/lib/ai/http";
import {
  AiProviderError,
  AiProviderNotConfiguredError,
  AiProviderTimeoutError,
  type OutpaintProvider,
  type OutpaintRequest,
  type OutpaintResult,
} from "@/lib/ai/types";
import type { Alignment } from "@/lib/types";

const DEFAULT_SPACE = "fffiloni/diffusers-image-outpaint";
const MIN_DIM = 720;
const MAX_DIM = 1536;

/**
 * Free AI outpainting via Hugging Face Space:
 * https://huggingface.co/spaces/fffiloni/diffusers-image-outpaint
 *
 * Uses Diffusers image outpaint on ZeroGPU — no paid API key required.
 * Optional HF_TOKEN improves rate limits / queue priority.
 */
export class HuggingFaceOutpaintProvider implements OutpaintProvider {
  readonly name = "huggingface";
  private readonly config: AiRuntimeConfig;

  constructor(config: AiRuntimeConfig = getAiRuntimeConfig()) {
    this.config = config;
  }

  isConfigured(): boolean {
    // Free by default; can still be disabled with AI_OUTPAINT_ENABLED=false.
    return this.config.enabled;
  }

  async outpaint(request: OutpaintRequest): Promise<OutpaintResult> {
    if (!this.isConfigured()) {
      throw new AiProviderNotConfiguredError(this.name);
    }

    const spaceId = this.config.huggingface.spaceId || DEFAULT_SPACE;
    const subject = await extractSubject(request);
    const providerSize = fitWithinProviderLimits(request.width, request.height);
    const alignment = mapAlignment(request.alignment);

    const tempDir = join(tmpdir(), `sir-hf-${randomUUID()}`);
    mkdirSync(tempDir, { recursive: true });
    const inputPath = join(tempDir, "subject.png");

    try {
      writeFileSync(inputPath, subject);

      const resultBuffer = await withRetries(
        async () => {
          const generated = await this.callSpace({
            spaceId,
            inputPath,
            width: providerSize.width,
            height: providerSize.height,
            alignment,
            prompt:
              request.prompt?.trim() ||
              this.config.defaultPrompt,
            steps: this.config.huggingface.steps,
            overlapPercentage: this.config.huggingface.overlapPercentage,
          });

          return sharp(generated)
            .resize(request.width, request.height, { fit: "fill" })
            .png()
            .toBuffer();
        },
        {
          maxRetries: Math.max(this.config.maxRetries, 3),
          retryDelayMs: Math.max(this.config.retryDelayMs, 2000),
          shouldRetry: (err) => isTransientHfError(err),
        },
      );

      return {
        imageBuffer: resultBuffer,
        provider: this.name,
        model: spaceId,
        meta: {
          space: spaceId,
          providerWidth: providerSize.width,
          providerHeight: providerSize.height,
          alignment,
          prompt: request.prompt ?? null,
          note: "Free Hugging Face Space outpaint (Diffusers). Best-effort public GPU.",
        },
      };
    } finally {
      try {
        rmSync(tempDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup errors
      }
    }
  }

  private async callSpace(options: {
    spaceId: string;
    inputPath: string;
    width: number;
    height: number;
    alignment: string;
    prompt: string;
    steps: number;
    overlapPercentage: number;
  }): Promise<Buffer> {
    const { Client, handle_file } = await import("@gradio/client");

    const connectOptions: { token?: `hf_${string}` } = {};
    if (this.config.huggingface.token?.startsWith("hf_")) {
      connectOptions.token = this.config.huggingface.token as `hf_${string}`;
    }

    let client: Awaited<ReturnType<typeof Client.connect>>;
    try {
      client = await Promise.race([
        Client.connect(options.spaceId, connectOptions),
        rejectAfter(
          this.config.timeoutMs,
          new AiProviderTimeoutError(this.name, this.config.timeoutMs),
        ),
      ]);
    } catch (err) {
      throw wrapHfError(err, "Could not connect to the free Hugging Face outpaint Space.");
    }

    let prediction: { data?: unknown };
    try {
      prediction = (await Promise.race([
        client.predict("/infer", {
          image: handle_file(options.inputPath),
          width: options.width,
          height: options.height,
          overlap_percentage: options.overlapPercentage,
          num_inference_steps: options.steps,
          resize_option: "Full",
          custom_resize_percentage: 50,
          prompt_input: options.prompt,
          alignment: options.alignment,
          overlap_left: true,
          overlap_right: true,
          overlap_top: true,
          overlap_bottom: true,
        }),
        rejectAfter(
          this.config.timeoutMs,
          new AiProviderTimeoutError(this.name, this.config.timeoutMs),
        ),
      ])) as { data?: unknown };
    } catch (err) {
      throw wrapHfError(err, "Free Hugging Face outpaint request failed.");
    }

    const urls = collectGalleryUrls(prediction.data, client.config?.root);
    if (urls.length === 0) {
      throw new AiProviderError(
        "Hugging Face Space returned no image. The free GPU may be busy — try again.",
        prediction,
      );
    }

    // ZeroGPU replicas often need a brief moment before /file= becomes readable.
    // 403 "File not allowed" also flips between gallery URLs on the same result,
    // so rotate across candidates instead of exhausting one URL first.
    await sleep(1500);

    const referer = `${client.config?.root ?? `https://huggingface.co/spaces/${options.spaceId}`}/`;
    const maxRounds = 8;
    let lastError: unknown;

    for (let round = 0; round < maxRounds; round += 1) {
      for (const url of urls) {
        try {
          const buffer = await downloadBinary(url, {
            timeoutMs: Math.min(60_000, this.config.timeoutMs),
            providerName: this.name,
            retries: 0,
            headers: { Referer: referer },
          });
          await sharp(buffer).metadata();
          return buffer;
        } catch (err) {
          lastError = err;
        }
      }
      await sleep(700 * (round + 1));
    }

    throw wrapHfError(
      lastError,
      "Could not download a valid image from the Hugging Face Space (often a temporary ZeroGPU file-access race). Please try Generate again.",
    );
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function extractSubject(request: OutpaintRequest): Promise<Buffer> {
  const { x, y, width, height } = request.preservedRegion;
  return sharp(request.imageBuffer)
    .extract({
      left: Math.max(0, Math.round(x)),
      top: Math.max(0, Math.round(y)),
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
    })
    .ensureAlpha()
    .png()
    .toBuffer();
}

export function fitWithinProviderLimits(
  width: number,
  height: number,
  min = MIN_DIM,
  max = MAX_DIM,
): { width: number; height: number } {
  let w = Math.max(1, width);
  let h = Math.max(1, height);

  const scaleDown = Math.min(1, max / w, max / h);
  w = Math.round(w * scaleDown);
  h = Math.round(h * scaleDown);

  const scaleUp = Math.max(1, min / w, min / h);
  w = Math.round(w * scaleUp);
  h = Math.round(h * scaleUp);

  return {
    width: clamp(w, min, max),
    height: clamp(h, min, max),
  };
}

function mapAlignment(alignment: Alignment): string {
  switch (alignment) {
    case "left":
      return "Left";
    case "right":
      return "Right";
    case "top":
      return "Top";
    case "bottom":
      return "Bottom";
    case "center":
    default:
      return "Middle";
  }
}

function collectGalleryUrls(data: unknown, root?: string): string[] {
  const urls: string[] = [];
  const paths: string[] = [];

  const visit = (value: unknown) => {
    if (!value) return;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (typeof record.url === "string" && record.url.startsWith("http")) {
        urls.push(record.url);
      }
      if (typeof record.path === "string" && record.path.includes("/")) {
        paths.push(record.path);
      }
      Object.values(record).forEach(visit);
    }
  };
  visit(data);

  if (root) {
    const normalizedRoot = root.replace(/\/$/, "");
    for (const path of paths) {
      urls.push(`${normalizedRoot}/gradio_api/file=${path}`);
    }
  }

  // Prefer later gallery frames (final result) but keep earlier ones as fallback.
  return [...new Set(urls)].reverse();
}

function isTransientHfError(err: unknown): boolean {
  const message = extractMessage(err).toLowerCase();
  // Quota exhaustion needs a token / wait — short retries just burn the queue.
  if (isZeroGpuQuotaError(message)) return false;
  return (
    message.includes("404") ||
    message.includes("403") ||
    message.includes("file not allowed") ||
    message.includes("session_not_found") ||
    message.includes("busy") ||
    message.includes("timeout") ||
    message.includes("503") ||
    message.includes("502") ||
    message.includes("429") ||
    message.includes("terminated") ||
    message.includes("socket") ||
    message.includes("gpu") ||
    message.includes("queue") ||
    message.includes("download")
  );
}

function isZeroGpuQuotaError(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("zerogpu quota") ||
    m.includes("gpu quota") ||
    (m.includes("exceeded your") && m.includes("quota"))
  );
}

function wrapHfError(err: unknown, fallback: string): Error {
  if (
    err instanceof AiProviderError ||
    err instanceof AiProviderTimeoutError ||
    err instanceof AiProviderNotConfiguredError
  ) {
    // Re-wrap quota errors so the UI gets an actionable message.
    if (isZeroGpuQuotaError(err.message) && !err.message.includes("HF_TOKEN")) {
      return new AiProviderError(formatQuotaGuidance(err.message), err);
    }
    return err;
  }

  const message = extractMessage(err);
  if (/timeout|aborted/i.test(message)) {
    return new AiProviderTimeoutError("huggingface", 120_000);
  }

  if (isZeroGpuQuotaError(message)) {
    return new AiProviderError(formatQuotaGuidance(message), err);
  }

  return new AiProviderError(
    message ? `${fallback} ${message}` : fallback,
    err,
  );
}

function formatQuotaGuidance(detail: string): string {
  return (
    "Hugging Face ZeroGPU free quota is exhausted for this IP/session. " +
    "Add a free HF_TOKEN from https://huggingface.co/settings/tokens to .env.local " +
    "(read permission is enough), restart the server, and try again. " +
    `Details: ${detail.slice(0, 220)}`
  );
}

function extractMessage(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  if (typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (typeof record.message === "string") return record.message;
    if (typeof record.title === "string") return record.title;
    try {
      return JSON.stringify(record).slice(0, 240);
    } catch {
      return "";
    }
  }
  return String(err);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function rejectAfter(ms: number, error: Error): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(error), ms);
  });
}
