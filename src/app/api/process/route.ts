import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import {
  assertUploadSize,
  isAllowedMimeType,
  processOptionsSchema,
} from "@/lib/schemas/process";
import { processImage } from "@/lib/image/processor";
import { mimeForFormat } from "@/lib/utils/format";
import {
  AiProviderError,
  AiProviderNotConfiguredError,
  AiProviderTimeoutError,
} from "@/lib/ai";
import { ALLOWED_EXTENSIONS } from "@/lib/config/limits";
import { jsonError } from "@/lib/api/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Allow long-running AI outpaint calls on platforms that honor this (e.g. Vercel). */
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError(
        'Missing image file. Upload a field named "file".',
        "MISSING_FILE",
        400,
      );
    }

    if (!isAllowedMimeType(file.type)) {
      return jsonError(
        `Unsupported file type "${file.type || "unknown"}". Use JPEG, PNG, WebP, GIF, or TIFF.`,
        "UNSUPPORTED_TYPE",
        415,
      );
    }

    const extension = getExtension(file.name);
    if (
      extension &&
      !(ALLOWED_EXTENSIONS as readonly string[]).includes(extension)
    ) {
      return jsonError(
        `Unsupported file extension "${extension}".`,
        "UNSUPPORTED_EXTENSION",
        415,
      );
    }

    try {
      assertUploadSize(file.size);
    } catch (err) {
      return jsonError(
        err instanceof Error ? err.message : "Invalid file size",
        "FILE_TOO_LARGE",
        413,
      );
    }

    const rawOptions = {
      width: formData.get("width"),
      height: formData.get("height"),
      mode: formData.get("mode"),
      format: formData.get("format") ?? "png",
      quality: formData.get("quality") ?? "90",
      padColor: formData.get("padColor") ?? "#0f172a",
      alignment: formData.get("alignment") ?? "center",
      prompt: formData.get("prompt") || undefined,
      negativePrompt: formData.get("negativePrompt") || undefined,
    };

    const parsed = processOptionsSchema.safeParse(rawOptions);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid processing options",
          code: "VALIDATION_ERROR",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const input = Buffer.from(arrayBuffer);

    // Verify the payload is a real decodeable image (MIME can be spoofed).
    try {
      const meta = await sharp(input, { failOn: "error" }).metadata();
      if (!meta.width || !meta.height || !meta.format) {
        return jsonError(
          "Could not read image dimensions. The file may be corrupt.",
          "INVALID_IMAGE",
          400,
        );
      }
    } catch {
      return jsonError(
        "File content is not a supported image.",
        "INVALID_IMAGE",
        415,
      );
    }

    const result = await processImage(input, parsed.data);
    const mime = mimeForFormat(parsed.data.format);

    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Length": String(result.buffer.byteLength),
        "Cache-Control": "no-store",
        "X-Image-Width": String(result.meta.width),
        "X-Image-Height": String(result.meta.height),
        "X-Image-Format": result.meta.format,
        "X-Image-Mode": result.meta.mode,
        "X-Processing-Ms": String(result.meta.processingMs),
        ...(result.providerMeta
          ? { "X-Ai-Provider": String(result.providerMeta.provider ?? "") }
          : {}),
      },
    });
  } catch (err) {
    if (err instanceof AiProviderNotConfiguredError) {
      return jsonError(err.message, err.code, 503);
    }

    if (err instanceof AiProviderTimeoutError) {
      return jsonError(err.message, err.code, 504);
    }

    if (err instanceof AiProviderError) {
      return jsonError(err.message, err.code, 502);
    }

    console.error("[process]", err);
    const message =
      err instanceof Error
        ? err.message
        : "Unexpected error while processing image";

    return jsonError(message, "PROCESSING_ERROR", 500);
  }
}

function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx < 0) return "";
  return filename.slice(idx).toLowerCase();
}
