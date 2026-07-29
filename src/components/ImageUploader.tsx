"use client";

import { useCallback, useRef, useState } from "react";
import { MAX_UPLOAD_BYTES, ALLOWED_MIME_TYPES } from "@/lib/config/limits";
import { formatBytes } from "@/lib/utils/layout-math";

interface ImageUploaderProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

export function ImageUploader({ onFileSelected, disabled }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndEmit = useCallback(
    (file: File | undefined) => {
      setError(null);
      if (!file) return;

      if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
        setError("Unsupported file type. Use JPEG, PNG, WebP, GIF, or TIFF.");
        return;
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        setError(
          `File is too large (${formatBytes(file.size)}). Max is ${formatBytes(MAX_UPLOAD_BYTES)}.`,
        );
        return;
      }

      onFileSelected(file);
    },
    [onFileSelected],
  );

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          validateAndEmit(e.dataTransfer.files?.[0]);
        }}
        className={[
          "group relative flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center transition",
          dragging
            ? "border-teal-500 bg-teal-500/10"
            : "border-slate-300/80 bg-white/50 hover:border-teal-400 hover:bg-teal-50/40",
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        ].join(" ")}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-teal-300 shadow-lg shadow-slate-900/20 transition group-hover:scale-105">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 15.5V17a3 3 0 003 3h12a3 3 0 003-3v-1.5M16 8l-4-4m0 0L8 8m4-4v12"
            />
          </svg>
        </span>
        <div>
          <p className="font-[family-name:var(--font-display)] text-lg text-slate-900">
            Drop an image here
          </p>
          <p className="mt-1 text-sm text-slate-500">
            or click to browse · JPEG, PNG, WebP · up to {formatBytes(MAX_UPLOAD_BYTES)}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_MIME_TYPES.join(",")}
          className="hidden"
          disabled={disabled}
          onChange={(e) => {
            validateAndEmit(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </button>
      {error ? (
        <p className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
