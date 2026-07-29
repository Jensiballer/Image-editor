"use client";

import { RESOLUTION_PRESETS } from "@/lib/config/presets";
import { MIN_DIMENSION, MAX_DIMENSION } from "@/lib/config/limits";
import type { ControlsState } from "@/lib/types/controls";
import { FieldLabel } from "@/components/ui/FieldLabel";

interface ResolutionControlsProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
}

export function ResolutionControls({
  value,
  onChange,
  disabled,
}: ResolutionControlsProps) {
  const isCustom = value.presetId === "custom";

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="sr-only">Target resolution</legend>
      <div>
        <FieldLabel htmlFor="preset">Target resolution</FieldLabel>
        <select
          id="preset"
          className="field"
          value={value.presetId}
          aria-describedby="preset-help"
          onChange={(e) => {
            const presetId = e.target.value;
            const preset = RESOLUTION_PRESETS.find((p) => p.id === presetId);
            if (!preset) return;
            if (presetId === "custom") {
              onChange({ ...value, presetId });
              return;
            }
            onChange({
              ...value,
              presetId,
              width: preset.width,
              height: preset.height,
            });
          }}
        >
          {RESOLUTION_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
        <p id="preset-help" className="mt-1 text-xs text-slate-400">
          Choose a preset or switch to custom width and height.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel htmlFor="width">Width</FieldLabel>
          <input
            id="width"
            type="number"
            inputMode="numeric"
            min={MIN_DIMENSION}
            max={MAX_DIMENSION}
            className="field"
            disabled={!isCustom}
            value={value.width}
            aria-describedby="dims-help"
            onChange={(e) =>
              onChange({
                ...value,
                presetId: "custom",
                width: Number(e.target.value) || 0,
              })
            }
          />
        </div>
        <div>
          <FieldLabel htmlFor="height">Height</FieldLabel>
          <input
            id="height"
            type="number"
            inputMode="numeric"
            min={MIN_DIMENSION}
            max={MAX_DIMENSION}
            className="field"
            disabled={!isCustom}
            value={value.height}
            aria-describedby="dims-help"
            onChange={(e) =>
              onChange({
                ...value,
                presetId: "custom",
                height: Number(e.target.value) || 0,
              })
            }
          />
        </div>
      </div>
      <p id="dims-help" className="text-xs text-slate-400">
        Allowed range: {MIN_DIMENSION}–{MAX_DIMENSION}px per side.
      </p>
    </fieldset>
  );
}
