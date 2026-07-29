"use client";

import { useCallback, useEffect, useState } from "react";
import { ImageUploader } from "@/components/ImageUploader";
import { ImagePreview } from "@/components/ImagePreview";
import {
  ControlsPanel,
  defaultControlsState,
  type ControlsState,
} from "@/components/ControlsPanel";
import {
  ProcessingStatus,
  type ProcessingPhase,
} from "@/components/ProcessingStatus";
import { ResultPreview } from "@/components/ResultPreview";
import { BeforeAfterCompare } from "@/components/BeforeAfterCompare";
import { DownloadButton } from "@/components/DownloadButton";
import type { ImageMetadata, ProcessResultMeta } from "@/lib/types";
import { aspectRatioLabel } from "@/lib/utils/layout-math";

export function SmartImageResizerApp() {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceMeta, setSourceMeta] = useState<ImageMetadata | null>(null);
  const [controls, setControls] = useState<ControlsState>(defaultControlsState);
  const [phase, setPhase] = useState<ProcessingPhase>("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultMeta, setResultMeta] = useState<ProcessResultMeta | null>(null);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [sourceUrl, resultUrl]);

  const handleFileSelected = useCallback(async (next: File) => {
    setPhase("idle");
    setStatusMessage(null);
    setResultMeta(null);

    setFile(next);
    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(next);
    });
    setResultUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    try {
      const dims = await readClientDimensions(next);
      setSourceMeta({
        width: dims.width,
        height: dims.height,
        format: next.type.split("/")[1],
        sizeBytes: next.size,
        aspectRatio: dims.width / dims.height,
        aspectRatioLabel: aspectRatioLabel(dims.width, dims.height),
      });
    } catch {
      setSourceMeta({
        width: 0,
        height: 0,
        format: next.type.split("/")[1],
        sizeBytes: next.size,
        aspectRatio: 0,
        aspectRatioLabel: "—",
      });
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!file) return;

    setPhase("uploading");
    setStatusMessage("Sending image to the processor…");

    const form = new FormData();
    form.append("file", file);
    form.append("width", String(controls.width));
    form.append("height", String(controls.height));
    form.append("mode", controls.mode);
    form.append("format", controls.format);
    form.append("quality", String(controls.quality));
    form.append("padColor", controls.padColor);
    form.append("alignment", controls.alignment);
    if (controls.prompt.trim()) form.append("prompt", controls.prompt.trim());
    if (controls.negativePrompt.trim()) {
      form.append("negativePrompt", controls.negativePrompt.trim());
    }

    try {
      setPhase("processing");
      setStatusMessage(
        controls.mode === "ai-extend"
          ? "Running AI extend pipeline…"
          : "Resizing and compositing with Sharp…",
      );

      const response = await fetch("/api/process", {
        method: "POST",
        body: form,
      });

      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
          const body = (await response.json()) as { error?: string };
          if (body.error) message = body.error;
        } catch {
          // ignore JSON parse errors
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      setResultUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });

      const width = Number(response.headers.get("X-Image-Width") ?? controls.width);
      const height = Number(
        response.headers.get("X-Image-Height") ?? controls.height,
      );
      const processingMs = Number(response.headers.get("X-Processing-Ms") ?? 0);

      setResultMeta({
        width,
        height,
        format: controls.format,
        mode: controls.mode,
        sizeBytes: blob.size,
        processingMs,
      });

      setPhase("done");
      setStatusMessage("Your image is ready to download.");
    } catch (err) {
      setPhase("error");
      setStatusMessage(err instanceof Error ? err.message : "Processing failed");
    }
  }, [file, controls]);

  const busy = phase === "uploading" || phase === "processing";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-10 max-w-2xl">
        <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
          Browser image tool
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-tight text-slate-900 sm:text-5xl">
          Smart Image Resizer
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          Upload a photo, pick a target resolution, and generate a clean output
          with crop, padding, blur fill, mirrored edges, or AI extend.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          <section className="rounded-3xl bg-white/70 p-5 shadow-sm ring-1 ring-slate-200/80 backdrop-blur sm:p-6">
            <h2 className="mb-4 font-[family-name:var(--font-display)] text-xl text-slate-900">
              Source
            </h2>
            <ImageUploader
              onFileSelected={handleFileSelected}
              disabled={busy}
            />
            <div className="mt-5">
              <ImagePreview
                src={sourceUrl}
                metadata={sourceMeta}
                fileName={file?.name}
              />
            </div>
          </section>

          <section className="rounded-3xl bg-white/70 p-5 shadow-sm ring-1 ring-slate-200/80 backdrop-blur sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-[family-name:var(--font-display)] text-xl text-slate-900">
                Result
              </h2>
              <DownloadButton
                blobUrl={resultUrl}
                format={controls.format}
                baseName={file?.name ?? "resized"}
                disabled={busy}
              />
            </div>
            <ProcessingStatus
              phase={phase}
              message={statusMessage}
              processingMs={resultMeta?.processingMs}
            />
            <div className={phase !== "idle" ? "mt-4" : ""}>
              <ResultPreview src={resultUrl} meta={resultMeta} />
            </div>
          </section>

          <BeforeAfterCompare beforeSrc={sourceUrl} afterSrc={resultUrl} />
        </div>

        <aside className="h-fit rounded-3xl bg-white/80 p-5 shadow-sm ring-1 ring-slate-200/80 backdrop-blur lg:sticky lg:top-6 sm:p-6">
          <h2 className="mb-5 font-[family-name:var(--font-display)] text-xl text-slate-900">
            Controls
          </h2>
          <ControlsPanel
            value={controls}
            onChange={setControls}
            disabled={busy}
            onGenerate={handleGenerate}
            canGenerate={Boolean(file) && controls.width > 0 && controls.height > 0}
          />
        </aside>
      </div>
    </div>
  );
}

function readClientDimensions(
  file: File,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}
