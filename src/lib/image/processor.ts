import sharp from "sharp";
import type { ProcessOptions, ProcessResultMeta } from "@/lib/types";
import { encodeImage, sharpFromBuffer } from "@/lib/image/encode";
import { processCrop } from "@/lib/image/modes/crop";
import { processSolidPad } from "@/lib/image/modes/solid-pad";
import { processBlurFill } from "@/lib/image/modes/blur-fill";
import { processMirrorFill } from "@/lib/image/modes/mirror-fill";
import { processAiExtend } from "@/lib/image/modes/ai-extend";
import { aspectRatioLabel } from "@/lib/utils/layout-math";
import type { ImageMetadata } from "@/lib/types";

export async function readImageMetadata(
  buffer: Buffer,
  sizeBytes: number,
): Promise<ImageMetadata> {
  const meta = await sharpFromBuffer(buffer).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;

  if (!width || !height) {
    throw new Error("Could not read image dimensions. The file may be corrupt.");
  }

  return {
    width,
    height,
    format: meta.format,
    sizeBytes,
    aspectRatio: width / height,
    aspectRatioLabel: aspectRatioLabel(width, height),
  };
}

export interface ProcessImageResult {
  buffer: Buffer;
  meta: ProcessResultMeta;
  providerMeta?: Record<string, unknown>;
}

/** Run the selected fit-mode pipeline and encode to the requested format. */
export async function processImage(
  input: Buffer,
  options: ProcessOptions,
): Promise<ProcessImageResult> {
  const started = Date.now();

  // Normalize orientation from EXIF before any geometry work.
  const normalized = await sharpFromBuffer(input).toBuffer();

  let processed: Buffer;
  let providerMeta: Record<string, unknown> | undefined;

  switch (options.mode) {
    case "crop":
      processed = await processCrop(
        normalized,
        options.width,
        options.height,
        options.alignment,
      );
      break;
    case "solid":
      processed = await processSolidPad(
        normalized,
        options.width,
        options.height,
        options.padColor,
        options.alignment,
      );
      break;
    case "blur":
      processed = await processBlurFill(
        normalized,
        options.width,
        options.height,
        options.alignment,
      );
      break;
    case "mirror":
      processed = await processMirrorFill(
        normalized,
        options.width,
        options.height,
        options.alignment,
      );
      break;
    case "ai-extend": {
      const ai = await processAiExtend(normalized, {
        targetWidth: options.width,
        targetHeight: options.height,
        alignment: options.alignment,
        prompt: options.prompt,
        negativePrompt: options.negativePrompt,
      });
      processed = ai.buffer;
      providerMeta = ai.providerMeta;
      break;
    }
    default:
      throw new Error(`Unsupported fit mode: ${options.mode as string}`);
  }

  const encoded = await encodeImage(
    sharp(processed),
    options.format,
    options.quality,
  );

  const outMeta = await sharp(encoded).metadata();

  return {
    buffer: encoded,
    meta: {
      width: outMeta.width ?? options.width,
      height: outMeta.height ?? options.height,
      format: options.format,
      mode: options.mode,
      sizeBytes: encoded.byteLength,
      processingMs: Date.now() - started,
    },
    providerMeta,
  };
}
