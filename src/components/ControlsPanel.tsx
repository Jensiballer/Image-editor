"use client";

import type { ControlsState } from "@/lib/types/controls";
import { ResolutionControls } from "@/components/controls/ResolutionControls";
import { FitModeControls } from "@/components/controls/FitModeControls";
import { ColorPickerControl } from "@/components/controls/ColorPickerControl";
import { AlignmentControls } from "@/components/controls/AlignmentControls";
import { OutputFormatControls } from "@/components/controls/OutputFormatControls";
import { AiPromptFields } from "@/components/controls/AiPromptFields";

export type { ControlsState } from "@/lib/types/controls";
export { defaultControlsState } from "@/lib/types/controls";

interface ControlsPanelProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
  onGenerate: () => void;
  canGenerate: boolean;
  validationHint?: string | null;
}

export function ControlsPanel({
  value,
  onChange,
  disabled,
  onGenerate,
  canGenerate,
  validationHint,
}: ControlsPanelProps) {
  return (
    <div className="space-y-6">
      <ResolutionControls value={value} onChange={onChange} disabled={disabled} />
      <FitModeControls value={value} onChange={onChange} disabled={disabled} />
      <ColorPickerControl value={value} onChange={onChange} disabled={disabled} />
      <AiPromptFields value={value} onChange={onChange} disabled={disabled} />
      <AlignmentControls value={value} onChange={onChange} disabled={disabled} />
      <OutputFormatControls value={value} onChange={onChange} disabled={disabled} />

      {validationHint ? (
        <p className="text-sm text-amber-700" role="status">
          {validationHint}
        </p>
      ) : null}

      <button
        type="button"
        disabled={!canGenerate || disabled}
        onClick={onGenerate}
        aria-busy={disabled}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {disabled ? "Working…" : "Generate"}
      </button>
    </div>
  );
}
