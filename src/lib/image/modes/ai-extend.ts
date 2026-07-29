import sharp from "sharp";
import {
  AiProviderNotConfiguredError,
  getAiRuntimeConfig,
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

  const config = getAiRuntimeConfig();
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

  // Base canvas: original image placed, transparent elsewhere.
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
  // Slightly inset the preserve region so generation can blend at the seam.
  const feather = Math.min(4, Math.floor(Math.min(fw, fh) / 40));
  const preserveW = Math.max(1, fw - feather * 2);
  const preserveH = Math.max(1, fh - feather * 2);
  const preserveLeft = left + feather;
  const preserveTop = top + feather;

  const maskPreserve = await sharp({
    create: {
      width: preserveW,
      height: preserveH,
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
    .composite([{ input: maskPreserve, left: preserveLeft, top: preserveTop }])
    .png()
    .toBuffer();

  const result = await provider.outpaint({
    imageBuffer: baseCanvas,
    maskBuffer,
    width: targetWidth,
    height: targetHeight,
    preservedRegion: { x: left, y: top, width: fw, height: fh },
    alignment,
    prompt: prompt?.trim() || config.defaultPrompt,
    negativePrompt: negativePrompt?.trim() || config.defaultNegativePrompt,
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
