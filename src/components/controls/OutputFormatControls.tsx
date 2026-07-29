"use client";

import type { ControlsState } from "@/lib/types/controls";
import type { OutputFormat } from "@/lib/types";
import { FieldLabel } from "@/components/ui/FieldLabel";

interface OutputFormatControlsProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
}

export function OutputFormatControls({
  value,
  onChange,
  disabled,
}: OutputFormatControlsProps) {
  const showQuality = value.format === "jpg" || value.format === "webp";

  return (
    <fieldset className="space-y-4" disabled={disabled}>
      <legend className="sr-only">Output format and quality</legend>
      <div>
        <FieldLabel htmlFor="format">Output format</FieldLabel>
        <select
          id="format"
          className="field"
          value={value.format}
          onChange={(e) =>
            onChange({ ...value, format: e.target.value as OutputFormat })
          }
        >
          <option value="png">PNG (lossless)</option>
          <option value="jpg">JPG</option>
          <option value="webp">WebP</option>
        </select>
      </div>

      {showQuality ? (
        <div>
          <FieldLabel htmlFor="quality" hint={`${value.quality}%`}>
            Quality
          </FieldLabel>
          <input
            id="quality"
            type="range"
            min={1}
            max={100}
            step={1}
            value={value.quality}
            aria-valuemin={1}
            aria-valuemax={100}
            aria-valuenow={value.quality}
            aria-valuetext={`${value.quality} percent`}
            aria-describedby="quality-help"
            onChange={(e) =>
              onChange({ ...value, quality: Number(e.target.value) })
            }
            className="w-full accent-teal-600"
          />
          <p id="quality-help" className="mt-1 text-xs text-slate-400">
            Higher quality increases file size. Recommended: 80–95.
          </p>
        </div>
      ) : null}
    </fieldset>
  );
}
