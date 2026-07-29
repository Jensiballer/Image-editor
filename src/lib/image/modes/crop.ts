import sharp from "sharp";
import type { Alignment } from "@/lib/types";
import { coverCropRect } from "@/lib/utils/layout-math";

/** Resize + crop to exactly match target dimensions (cover). */
export async function processCrop(
  input: Buffer,
  targetWidth: number,
  targetHeight: number,
  alignment: Alignment = "center",
): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  const sourceWidth = meta.width ?? 0;
  const sourceHeight = meta.height ?? 0;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Unable to read source image dimensions");
  }

  const crop = coverCropRect(
    sourceWidth,
    sourceHeight,
    targetWidth,
    targetHeight,
    alignment,
  );

  // Clamp crop to source bounds for safety with rounding.
  const left = Math.min(Math.max(0, crop.left), Math.max(0, sourceWidth - 1));
  const top = Math.min(Math.max(0, crop.top), Math.max(0, sourceHeight - 1));
  const width = Math.min(crop.width, sourceWidth - left);
  const height = Math.min(crop.height, sourceHeight - top);

  return sharp(input)
    .extract({ left, top, width, height })
    .resize(targetWidth, targetHeight, { fit: "fill" })
    .toBuffer();
}
