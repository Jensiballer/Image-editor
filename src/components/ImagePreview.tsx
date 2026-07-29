"use client";

import type { ImageMetadata } from "@/lib/types";
import { formatBytes } from "@/lib/utils/layout-math";

interface ImagePreviewProps {
  src: string | null;
  metadata: ImageMetadata | null;
  fileName?: string | null;
}

export function ImagePreview({ src, metadata, fileName }: ImagePreviewProps) {
  if (!src) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/80 text-sm text-slate-400">
        Upload an image to see a preview
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[linear-gradient(45deg,#e2e8f0_25%,transparent_25%),linear-gradient(-45deg,#e2e8f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e2e8f0_75%),linear-gradient(-45deg,transparent_75%,#e2e8f0_75%)] bg-[length:16px_16px] bg-[position:0_0,0_8px,8px_-8px,-8px_0] bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={fileName ? `Preview of ${fileName}` : "Source preview"}
          className="mx-auto max-h-[420px] w-full object-contain"
        />
      </div>

      {metadata ? (
        <dl
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          aria-label="Source image metadata"
        >
          <MetaItem label="Size" value={`${metadata.width}×${metadata.height}`} />
          <MetaItem label="Aspect" value={metadata.aspectRatioLabel} />
          <MetaItem label="File" value={formatBytes(metadata.sizeBytes)} />
          <MetaItem label="Format" value={(metadata.format ?? "—").toUpperCase()} />
        </dl>
      ) : null}
    </div>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/70 px-3 py-2 ring-1 ring-slate-200/70">
      <dt className="text-[11px] uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{value}</dd>
    </div>
  );
}
