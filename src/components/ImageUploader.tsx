"use client";

import { useCallback, useId, useRef, useState } from "react";
import { formatBytes } from "@/lib/utils/layout-math";
import { MAX_UPLOAD_BYTES } from "@/lib/config/limits";
import { validateImageFile } from "@/lib/utils/client-validation";

interface ImageUploaderProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

export function ImageUploader({ onFileSelected, disabled }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const helpId = useId();
  const errorId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateAndEmit = useCallback(
    (file: File | undefined) => {
      const result = validateImageFile(file);
      if (!result.ok) {
        setError(result.error ?? "Invalid file");
        return;
      }
      setError(null);
      onFileSelected(file as File);
    },
    [onFileSelected],
  );

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-describedby={`${helpId}${error ? ` ${errorId}` : ""}`}
        aria-label="Upload image. Drop a file here or press Enter to browse."
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (disabled) return;
          validateAndEmit(e.dataTransfer.files?.[0]);
        }}
        className={[
          "group relative flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500",
          dragging
            ? "border-teal-500 bg-teal-500/10"
            : "border-slate-300/80 bg-white/50 hover:border-teal-400 hover:bg-teal-50/40",
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        ].join(" ")}
      >
        <span
          className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-teal-300 shadow-lg shadow-slate-900/20 transition group-hover:scale-105"
          aria-hidden
        >
          <svg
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
          <p id={helpId} className="mt-1 text-sm text-slate-500">
            or click / press Enter to browse · JPEG, PNG, WebP, GIF, TIFF · up to{" "}
            {formatBytes(MAX_UPLOAD_BYTES)}
          </p>
        </div>
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/tiff,.jpg,.jpeg,.png,.webp,.gif,.tif,.tiff"
          className="sr-only"
          disabled={disabled}
          onChange={(e) => {
            validateAndEmit(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
