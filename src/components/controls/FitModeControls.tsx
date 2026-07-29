"use client";

import { FIT_MODES } from "@/lib/config/fit-modes";
import type { ControlsState } from "@/lib/types/controls";
import { SectionTitle } from "@/components/ui/FieldLabel";

interface FitModeControlsProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
}

export function FitModeControls({
  value,
  onChange,
  disabled,
}: FitModeControlsProps) {
  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend>
        <SectionTitle>Fit mode</SectionTitle>
      </legend>
      <div className="space-y-2" role="radiogroup" aria-label="Fit mode">
        {FIT_MODES.map((mode) => {
          const selected = value.mode === mode.id;
          return (
            <label
              key={mode.id}
              className={[
                "flex cursor-pointer gap-3 rounded-xl px-3 py-3 ring-1 transition focus-within:ring-2 focus-within:ring-teal-500",
                selected
                  ? "bg-teal-50 ring-teal-400"
                  : "bg-white/60 ring-slate-200 hover:ring-slate-300",
              ].join(" ")}
            >
              <input
                type="radio"
                name="fit-mode"
                className="mt-1 accent-teal-600"
                checked={selected}
                aria-describedby={`mode-desc-${mode.id}`}
                onChange={() => onChange({ ...value, mode: mode.id })}
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-900">
                  {mode.label}
                </span>
                <span
                  id={`mode-desc-${mode.id}`}
                  className="mt-0.5 block text-xs leading-relaxed text-slate-500"
                >
                  {mode.description}
                </span>
                {mode.warning ? (
                  <span
                    className="mt-1 block text-xs text-amber-700"
                    role="note"
                  >
                    {mode.warning}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
