import sharp from "sharp";
import type { OutputFormat } from "@/lib/types";

type SharpInstance = ReturnType<typeof sharp>;

export async function encodeImage(
  image: SharpInstance,
  format: OutputFormat,
  quality: number,
): Promise<Buffer> {
  switch (format) {
    case "jpg":
      return image.jpeg({ quality, mozjpeg: true }).toBuffer();
    case "webp":
      return image.webp({ quality }).toBuffer();
    case "png":
    default:
      return image.png({ compressionLevel: 9 }).toBuffer();
  }
}

export function sharpFromBuffer(buffer: Buffer): SharpInstance {
  return sharp(buffer, { failOn: "error" }).rotate();
}
