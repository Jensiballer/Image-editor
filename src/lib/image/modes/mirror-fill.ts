import sharp from "sharp";
import type { Alignment } from "@/lib/types";
import { computeContainLayout } from "@/lib/utils/layout-math";

/**
 * Extend edges by mirroring strips outward to fill the target canvas.
 * Falls back to contain + mirrored tiles on left/right or top/bottom gutters.
 */
export async function processMirrorFill(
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

  const fgMeta = await sharp(foreground).metadata();
  const fw = fgMeta.width ?? layout.scaledWidth;
  const fh = fgMeta.height ?? layout.scaledHeight;

  const leftPad = Math.max(0, layout.offsetX);
  const topPad = Math.max(0, layout.offsetY);
  const rightPad = Math.max(0, targetWidth - (leftPad + fw));
  const bottomPad = Math.max(0, targetHeight - (topPad + fh));

  const composites: Array<{
    input: Buffer;
    left: number;
    top: number;
  }> = [{ input: foreground, left: leftPad, top: topPad }];

  // Horizontal gutters: flip left/right edge columns.
  if (leftPad > 0) {
    const stripW = Math.min(leftPad, fw);
    const strip = await sharp(foreground)
      .extract({ left: 0, top: 0, width: stripW, height: fh })
      .flop()
      .resize(leftPad, fh, { fit: "fill" })
      .toBuffer();
    composites.push({ input: strip, left: 0, top: topPad });
  }

  if (rightPad > 0) {
    const stripW = Math.min(rightPad, fw);
    const strip = await sharp(foreground)
      .extract({ left: Math.max(0, fw - stripW), top: 0, width: stripW, height: fh })
      .flop()
      .resize(rightPad, fh, { fit: "fill" })
      .toBuffer();
    composites.push({ input: strip, left: leftPad + fw, top: topPad });
  }

  // Vertical gutters: flip top/bottom edge rows across the full canvas width.
  // Build after horizontal so corners also get mirrored coverage.
  const midCanvas = await sharp({
    create: {
      width: targetWidth,
      height: fh,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(
      composites
        .filter((c) => c.top === topPad)
        .map((c) => ({
          input: c.input as Buffer,
          left: c.left ?? 0,
          top: 0,
        })),
    )
    .png()
    .toBuffer();

  const finalComposites: Array<{
    input: Buffer;
    left: number;
    top: number;
  }> = [{ input: midCanvas, left: 0, top: topPad }];

  if (topPad > 0) {
    const stripH = Math.min(topPad, fh);
    const strip = await sharp(midCanvas)
      .extract({ left: 0, top: 0, width: targetWidth, height: stripH })
      .flip()
      .resize(targetWidth, topPad, { fit: "fill" })
      .toBuffer();
    finalComposites.push({ input: strip, left: 0, top: 0 });
  }

  if (bottomPad > 0) {
    const stripH = Math.min(bottomPad, fh);
    const strip = await sharp(midCanvas)
      .extract({
        left: 0,
        top: Math.max(0, fh - stripH),
        width: targetWidth,
        height: stripH,
      })
      .flip()
      .resize(targetWidth, bottomPad, { fit: "fill" })
      .toBuffer();
    finalComposites.push({ input: strip, left: 0, top: topPad + fh });
  }

  return sharp({
    create: {
      width: targetWidth,
      height: targetHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .composite(finalComposites)
    .png()
    .toBuffer();
}
