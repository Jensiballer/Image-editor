import sharp from "sharp";
import type { Alignment } from "@/lib/types";
import { computeContainLayout, parseHexColor } from "@/lib/utils/layout-math";

/** Fit image inside target and pad remaining space with a solid color. */
export async function processSolidPad(
  input: Buffer,
  targetWidth: number,
  targetHeight: number,
  padColor: string,
  alignment: Alignment = "center",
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

  const foreground = await sharp(input)
    .resize(layout.scaledWidth, layout.scaledHeight, { fit: "fill" })
    .ensureAlpha()
    .toBuffer();

  const bg = parseHexColor(padColor);

  return sharp({
    create: {
      width: targetWidth,
      height: targetHeight,
      channels: 4,
      background: bg,
    },
  })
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
