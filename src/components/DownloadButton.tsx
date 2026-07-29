"use client";

import { downloadFilename } from "@/lib/utils/format";
import type { OutputFormat } from "@/lib/types";

interface DownloadButtonProps {
  blobUrl: string | null;
  format: OutputFormat;
  baseName?: string;
  disabled?: boolean;
}

export function DownloadButton({
  blobUrl,
  format,
  baseName = "smart-resize",
  disabled,
}: DownloadButtonProps) {
  if (!blobUrl) return null;

  return (
    <a
      href={blobUrl}
      download={downloadFilename(baseName, format)}
      aria-disabled={disabled || undefined}
      aria-label={`Download processed image as ${format.toUpperCase()}`}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-600/25 transition hover:bg-teal-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300",
        disabled ? "pointer-events-none opacity-50" : "",
      ].join(" ")}
    >
      Download {format.toUpperCase()}
    </a>
  );
}
