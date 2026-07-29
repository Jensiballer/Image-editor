"use client";

import type { ProcessResultMeta } from "@/lib/types";
import { formatBytes } from "@/lib/utils/layout-math";

interface ResultPreviewProps {
  src: string | null;
  meta: ProcessResultMeta | null;
}

export function ResultPreview({ src, meta }: ResultPreviewProps) {
  if (!src) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/40 text-sm text-slate-400">
        Generated output will appear here
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[linear-gradient(45deg,#e2e8f0_25%,transparent_25%),linear-gradient(-45deg,#e2e8f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e2e8f0_75%),linear-gradient(-45deg,transparent_75%,#e2e8f0_75%)] bg-[length:16px_16px] bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Processed result"
          className="mx-auto max-h-[420px] w-full object-contain"
        />
      </div>
      {meta ? (
        <p className="text-sm text-slate-500">
          {meta.width}×{meta.height} · {meta.format.toUpperCase()} ·{" "}
          {formatBytes(meta.sizeBytes)} · {meta.mode}
        </p>
      ) : null}
    </div>
  );
}
