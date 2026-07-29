import { NextRequest, NextResponse } from "next/server";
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
} from "@/lib/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing image file. Upload a field named \"file\".", code: "MISSING_FILE" },
        { status: 400 },
      );
    }

    if (!isAllowedMimeType(file.type)) {
      return NextResponse.json(
        {
          error: `Unsupported file type "${file.type || "unknown"}". Use JPEG, PNG, WebP, GIF, or TIFF.`,
          code: "UNSUPPORTED_TYPE",
        },
        { status: 415 },
      );
    }

    try {
      assertUploadSize(file.size);
    } catch (err) {
      return NextResponse.json(
        {
          error: err instanceof Error ? err.message : "Invalid file size",
          code: "FILE_TOO_LARGE",
        },
        { status: 413 },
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
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 503 },
      );
    }

    if (err instanceof AiProviderError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 502 },
      );
    }

    console.error("[process]", err);
    const message =
      err instanceof Error ? err.message : "Unexpected error while processing image";

    return NextResponse.json(
      { error: message, code: "PROCESSING_ERROR" },
      { status: 500 },
    );
  }
}
