import sharp from "sharp";
import type { Alignment } from "@/lib/types";
import { DEFAULT_BLUR_SIGMA } from "@/lib/config/limits";
import { computeContainLayout } from "@/lib/utils/layout-math";

/** Fit image with a blurred cover-scaled copy as background fill. */
export async function processBlurFill(
  input: Buffer,
  targetWidth: number,
  targetHeight: number,
  alignment: Alignment = "center",
  blurSigma = DEFAULT_BLUR_SIGMA,
): Promise<Buffer> {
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

  const background = await sharp(input)
    .resize(targetWidth, targetHeight, { fit: "cover", position: "centre" })
    .blur(blurSigma)
    .modulate({ brightness: 0.85 })
    .toBuffer();

  const foreground = await sharp(input)
    .resize(layout.scaledWidth, layout.scaledHeight, { fit: "fill" })
    .toBuffer();

  return sharp(background)
    .composite([
      {
        input: foreground,
        left: Math.max(0, layout.offsetX),
        top: Math.max(0, layout.offsetY),
      },
    ])
    .png()
    .toBuffer();
}
