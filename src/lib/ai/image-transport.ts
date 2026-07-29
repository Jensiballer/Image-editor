import sharp from "sharp";
import { AiProviderError } from "@/lib/ai/types";

/** Convert an image buffer into a data URI suitable for provider APIs. */
export function bufferToDataUri(buffer: Buffer, mime = "image/png"): string {
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

/**
 * Flatten transparent regions onto a solid background so inpainting models
 * that ignore alpha still receive a stable RGB canvas.
 */
export async function flattenCanvasForProvider(
  imageBuffer: Buffer,
  background: { r: number; g: number; b: number } = { r: 0, g: 0, b: 0 },
): Promise<Buffer> {
  const meta = await sharp(imageBuffer).metadata();
  const width = meta.width;
  const height = meta.height;
  if (!width || !height) {
    throw new AiProviderError("Provider canvas is missing dimensions.");
  }

  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background,
    },
  })
    .composite([{ input: await sharp(imageBuffer).ensureAlpha().png().toBuffer() }])
    .png()
    .toBuffer();
}

/** Encode PNG for transport; optionally re-encode as JPEG to shrink data URIs. */
export async function encodeForTransport(
  buffer: Buffer,
  options?: { preferJpeg?: boolean; quality?: number },
): Promise<{ buffer: Buffer; mime: string }> {
  if (options?.preferJpeg) {
    const jpeg = await sharp(buffer)
      .jpeg({ quality: options.quality ?? 90, mozjpeg: true })
      .toBuffer();
    return { buffer: jpeg, mime: "image/jpeg" };
  }

  const png = await sharp(buffer).png().toBuffer();
  return { buffer: png, mime: "image/png" };
}

export function extractFirstImageUrl(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;

  if (typeof record.output === "string" && looksLikeUrl(record.output)) {
    return record.output;
  }

  if (Array.isArray(record.output)) {
    const first = record.output[0];
    if (typeof first === "string" && looksLikeUrl(first)) return first;
    if (first && typeof first === "object") {
      const nested = first as Record<string, unknown>;
      if (typeof nested.url === "string") return nested.url;
    }
  }

  if (Array.isArray(record.images) && record.images[0]) {
    const first = record.images[0] as Record<string, unknown>;
    if (typeof first.url === "string") return first.url;
  }

  if (typeof record.image === "string" && looksLikeUrl(record.image)) {
    return record.image;
  }

  if (record.image && typeof record.image === "object") {
    const image = record.image as Record<string, unknown>;
    if (typeof image.url === "string") return image.url;
  }

  return null;
}

function looksLikeUrl(value: string): boolean {
  return (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:")
  );
}
