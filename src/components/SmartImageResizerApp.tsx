"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ImageUploader } from "@/components/ImageUploader";
import { SampleImagePicker } from "@/components/SampleImagePicker";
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
import { ResultHistory } from "@/components/ResultHistory";
import type { ImageMetadata, ProcessResultMeta } from "@/lib/types";
import { aspectRatioLabel } from "@/lib/utils/layout-math";
import {
  readClientDimensions,
  validateImageFile,
  validateOutputDimensions,
} from "@/lib/utils/client-validation";
import {
  createHistoryId,
  MAX_HISTORY_ITEMS,
  type HistoryEntry,
} from "@/lib/types/history";

export function SmartImageResizerApp() {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceMeta, setSourceMeta] = useState<ImageMetadata | null>(null);
  const [controls, setControls] = useState<ControlsState>(defaultControlsState);
  const [phase, setPhase] = useState<ProcessingPhase>("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultMeta, setResultMeta] = useState<ProcessResultMeta | null>(null);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      for (const item of history) {
        URL.revokeObjectURL(item.blobUrl);
      }
    };
    // Only revoke on unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dimensionCheck = useMemo(
    () => validateOutputDimensions(controls.width, controls.height),
    [controls.width, controls.height],
  );

  const validationHint = !file
    ? "Upload an image to enable Generate."
    : !dimensionCheck.ok
      ? dimensionCheck.error
      : null;

  const canGenerate = Boolean(file) && dimensionCheck.ok;

  const handleFileSelected = useCallback(async (next: File) => {
    const check = validateImageFile(next);
    if (!check.ok) {
      setPhase("error");
      setStatusMessage(check.error ?? "Invalid file");
      setErrorCode(check.code ?? "UNSUPPORTED_TYPE");
      return;
    }

    setPhase("idle");
    setStatusMessage(null);
    setErrorCode(null);
    setResultMeta(null);
    setActiveHistoryId(null);
    setFile(next);

    setSourceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(next);
    });
    setResultUrl(null);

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
    } catch (err) {
      setSourceMeta(null);
      setPhase("error");
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "Could not read image dimensions.",
      );
      setErrorCode("INVALID_IMAGE");
    }
  }, []);

  const pushHistory = useCallback(
    (entry: HistoryEntry) => {
      setHistory((prev) => {
        const next = [entry, ...prev];
        const kept = next.slice(0, MAX_HISTORY_ITEMS);
        const dropped = next.slice(MAX_HISTORY_ITEMS);
        for (const item of dropped) {
          if (item.blobUrl !== entry.blobUrl && item.blobUrl !== resultUrl) {
            URL.revokeObjectURL(item.blobUrl);
          }
        }
        return kept;
      });
    },
    [resultUrl],
  );

  const handleGenerate = useCallback(async () => {
    if (!file) return;

    const fileCheck = validateImageFile(file);
    if (!fileCheck.ok) {
      setPhase("error");
      setStatusMessage(fileCheck.error ?? "Invalid file");
      setErrorCode(fileCheck.code ?? null);
      return;
    }

    const dimsCheck = validateOutputDimensions(controls.width, controls.height);
    if (!dimsCheck.ok) {
      setPhase("error");
      setStatusMessage(dimsCheck.error ?? "Invalid dimensions");
      setErrorCode(dimsCheck.code ?? null);
      return;
    }

    if (controls.mode === "solid" && !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(controls.padColor)) {
      setPhase("error");
      setStatusMessage("Padding color must be a valid hex value like #0f172a.");
      setErrorCode("INVALID_COLOR");
      return;
    }

    setPhase("validating");
    setStatusMessage("Validating file and options…");
    setErrorCode(null);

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
      setPhase("uploading");
      setStatusMessage("Sending image to the processor…");

      setPhase("processing");
      setStatusMessage(
        controls.mode === "ai-extend"
          ? "Preparing mask and calling AI outpaint provider…"
          : friendlyModeMessage(controls.mode),
      );

      const response = await fetch("/api/process", {
        method: "POST",
        body: form,
      });

      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        let code: string | null = null;
        try {
          const body = (await response.json()) as {
            error?: string;
            code?: string;
          };
          if (body.error) message = body.error;
          if (body.code) code = body.code;
        } catch {
          // ignore JSON parse errors
        }
        setErrorCode(code);
        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const width = Number(response.headers.get("X-Image-Width") ?? controls.width);
      const height = Number(
        response.headers.get("X-Image-Height") ?? controls.height,
      );
      const processingMs = Number(response.headers.get("X-Processing-Ms") ?? 0);

      const meta: ProcessResultMeta = {
        width,
        height,
        format: controls.format,
        mode: controls.mode,
        sizeBytes: blob.size,
        processingMs,
      };

      setResultUrl(url);
      setResultMeta(meta);

      const entry: HistoryEntry = {
        id: createHistoryId(),
        createdAt: Date.now(),
        blobUrl: url,
        sourceName: file.name,
        meta,
        mode: controls.mode,
        format: controls.format,
        width: controls.width,
        height: controls.height,
      };
      pushHistory(entry);
      setActiveHistoryId(entry.id);

      setPhase("done");
      setStatusMessage("Your image is ready. Download it or compare before/after.");
    } catch (err) {
      setPhase("error");
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "Processing failed. Please try again.",
      );
    }
  }, [file, controls, pushHistory]);

  const handleSelectHistory = useCallback((entry: HistoryEntry) => {
    setResultUrl(entry.blobUrl);
    setResultMeta(entry.meta);
    setActiveHistoryId(entry.id);
    setPhase("done");
    setStatusMessage("Restored a previous result from this session.");
    setErrorCode(null);
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory((prev) => {
      for (const item of prev) {
        if (item.blobUrl !== resultUrl) URL.revokeObjectURL(item.blobUrl);
      }
      return [];
    });
    setActiveHistoryId(null);
  }, [resultUrl]);

  const handleRemoveHistory = useCallback(
    (id: string) => {
      setHistory((prev) => {
        const target = prev.find((item) => item.id === id);
        if (target && target.blobUrl !== resultUrl) {
          URL.revokeObjectURL(target.blobUrl);
        }
        return prev.filter((item) => item.id !== id);
      });
      if (activeHistoryId === id) setActiveHistoryId(null);
    },
    [activeHistoryId, resultUrl],
  );

  const busy =
    phase === "validating" || phase === "uploading" || phase === "processing";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <a href="#main-workspace" className="skip-link">
        Skip to workspace
      </a>

      <header className="mb-10 max-w-2xl animate-fade-up">
        <p className="text-sm font-semibold tracking-[0.2em] text-teal-700 uppercase">
          Browser image tool
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl leading-tight text-slate-900 sm:text-5xl">
          Smart Image Resizer
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          Upload a photo, pick a target resolution and fit mode, then download a
          polished PNG, JPG, or WebP result.
        </p>
      </header>

      <div
        id="main-workspace"
        className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]"
      >
        <div className="space-y-8">
          <section
            className="panel animate-fade-up"
            style={{ animationDelay: "60ms" }}
            aria-labelledby="source-heading"
          >
            <h2
              id="source-heading"
              className="mb-4 font-[family-name:var(--font-display)] text-xl text-slate-900"
            >
              Source
            </h2>
            <ImageUploader onFileSelected={handleFileSelected} disabled={busy} />
            <div className="mt-5">
              <SampleImagePicker
                onSampleSelected={handleFileSelected}
                disabled={busy}
                activeSrc={file?.name ?? null}
              />
            </div>
            <div className="mt-5">
              <ImagePreview
                src={sourceUrl}
                metadata={sourceMeta}
                fileName={file?.name}
              />
            </div>
          </section>

          <section
            className="panel animate-fade-up"
            style={{ animationDelay: "120ms" }}
            aria-labelledby="result-heading"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2
                id="result-heading"
                className="font-[family-name:var(--font-display)] text-xl text-slate-900"
              >
                Result
              </h2>
              <DownloadButton
                blobUrl={resultUrl}
                format={resultMeta?.format ?? controls.format}
                baseName={file?.name ?? "resized"}
                disabled={busy}
              />
            </div>
            <ProcessingStatus
              phase={phase}
              message={statusMessage}
              processingMs={resultMeta?.processingMs}
              code={errorCode}
            />
            <div className={phase !== "idle" ? "mt-4" : ""}>
              <ResultPreview src={resultUrl} meta={resultMeta} />
            </div>
          </section>

          <BeforeAfterCompare beforeSrc={sourceUrl} afterSrc={resultUrl} />

          <ResultHistory
            items={history}
            activeId={activeHistoryId}
            onSelect={handleSelectHistory}
            onClear={handleClearHistory}
            onRemove={handleRemoveHistory}
          />
        </div>

        <aside
          className="panel h-fit animate-fade-up lg:sticky lg:top-6"
          style={{ animationDelay: "90ms" }}
          aria-labelledby="controls-heading"
        >
          <h2
            id="controls-heading"
            className="mb-5 font-[family-name:var(--font-display)] text-xl text-slate-900"
          >
            Controls
          </h2>
          <ControlsPanel
            value={controls}
            onChange={setControls}
            disabled={busy}
            onGenerate={handleGenerate}
            canGenerate={canGenerate}
            validationHint={validationHint}
          />
        </aside>
      </div>
    </div>
  );
}

function friendlyModeMessage(mode: ControlsState["mode"]): string {
  switch (mode) {
    case "crop":
      return "Cropping to fill the target frame…";
    case "solid":
      return "Fitting image and applying solid padding…";
    case "blur":
      return "Building blurred background fill…";
    case "mirror":
      return "Mirroring edges to fill the canvas…";
    default:
      return "Resizing and compositing with Sharp…";
  }
}
