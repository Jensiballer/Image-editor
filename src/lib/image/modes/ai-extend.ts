import sharp from "sharp";
import {
  AiProviderNotConfiguredError,
  getOutpaintProvider,
} from "@/lib/ai";
import type { Alignment } from "@/lib/types";
import { computeContainLayout } from "@/lib/utils/layout-math";

export interface AiExtendOptions {
  targetWidth: number;
  targetHeight: number;
  alignment?: Alignment;
  prompt?: string;
  negativePrompt?: string;
}

/**
 * Prepare a transparent canvas + generation mask, call the AI provider, then
 * composite so the original subject region is preserved.
 */
export async function processAiExtend(
  input: Buffer,
  options: AiExtendOptions,
): Promise<{ buffer: Buffer; providerMeta?: Record<string, unknown> }> {
  const {
    targetWidth,
    targetHeight,
    alignment = "center",
    prompt,
    negativePrompt,
  } = options;

  const provider = getOutpaintProvider();
  if (!provider.isConfigured()) {
    throw new AiProviderNotConfiguredError(provider.name);
  }

  const meta = await sharp(input).metadata();
  const sourceWidth = meta.width ?? 0;
  const sourceHeight = meta.height ?? 0;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Unable to read source image dimensions");
  }

  const layout = computeContainLayout(
    sourceWidth,
    sourceHeight,
    targetWidth,
    targetHeight,
    alignment,
  );

  const left = Math.max(0, layout.offsetX);
  const top = Math.max(0, layout.offsetY);
  const fw = layout.scaledWidth;
  const fh = layout.scaledHeight;

  const foreground = await sharp(input)
    .resize(fw, fh, { fit: "fill" })
    .ensureAlpha()
    .toBuffer();

  // Base canvas: original image centered, transparent elsewhere.
  const baseCanvas = await sharp({
    create: {
      width: targetWidth,
      height: targetHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: foreground, left, top }])
    .png()
    .toBuffer();

  // Mask: white = generate (empty), black = preserve (subject).
  const maskPreserve = await sharp({
    create: {
      width: fw,
      height: fh,
      channels: 3,
      background: { r: 0, g: 0, b: 0 },
    },
  })
    .png()
    .toBuffer();

  const maskBuffer = await sharp({
    create: {
      width: targetWidth,
      height: targetHeight,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .composite([{ input: maskPreserve, left, top }])
    .png()
    .toBuffer();

  const result = await provider.outpaint({
    imageBuffer: baseCanvas,
    maskBuffer,
    width: targetWidth,
    height: targetHeight,
    preservedRegion: { x: left, y: top, width: fw, height: fh },
    alignment,
    prompt:
      prompt ??
      process.env.AI_DEFAULT_PROMPT ??
      "extend the background naturally, photorealistic, seamless edges",
    negativePrompt:
      negativePrompt ??
      process.env.AI_DEFAULT_NEGATIVE_PROMPT ??
      "blurry, low quality, watermark, text, distorted faces",
  });

  // Re-composite original subject on top so generation cannot overwrite it.
  const generated = await sharp(result.imageBuffer)
    .resize(targetWidth, targetHeight, { fit: "fill" })
    .ensureAlpha()
    .toBuffer();

  const finalBuffer = await sharp(generated)
    .composite([{ input: foreground, left, top }])
    .png()
    .toBuffer();

  return {
    buffer: finalBuffer,
    providerMeta: {
      provider: result.provider,
      model: result.model,
      ...result.meta,
    },
  };
}
