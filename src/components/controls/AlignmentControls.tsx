"use client";

import { ALIGNMENT_OPTIONS, type ControlsState } from "@/lib/types/controls";
import type { Alignment } from "@/lib/types";
import { SectionTitle } from "@/components/ui/FieldLabel";

interface AlignmentControlsProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
}

const GRID: Array<Alignment | null> = [
  null,
  "top",
  null,
  "left",
  "center",
  "right",
  null,
  "bottom",
  null,
];

export function AlignmentControls({
  value,
  onChange,
  disabled,
}: AlignmentControlsProps) {
  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend>
        <SectionTitle>Alignment</SectionTitle>
      </legend>
      <p id="alignment-help" className="text-xs text-slate-400">
        Controls where the fitted image sits on the target canvas.
      </p>

      <div
        className="mx-auto grid w-36 grid-cols-3 gap-1.5"
        role="radiogroup"
        aria-label="Image alignment"
        aria-describedby="alignment-help"
      >
        {GRID.map((slot, index) => {
          if (!slot) {
            return <span key={`empty-${index}`} aria-hidden className="h-10" />;
          }

          const selected = value.alignment === slot;
          const label =
            ALIGNMENT_OPTIONS.find((o) => o.id === slot)?.label ?? slot;

          return (
            <button
              key={slot}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={label}
              title={label}
              onClick={() => onChange({ ...value, alignment: slot })}
              className={[
                "flex h-10 items-center justify-center rounded-lg text-[11px] font-semibold uppercase tracking-wide transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500",
                selected
                  ? "bg-slate-900 text-white shadow-md"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-teal-300",
              ].join(" ")}
            >
              <AlignmentGlyph alignment={slot} />
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-slate-500" aria-live="polite">
        {ALIGNMENT_OPTIONS.find((o) => o.id === value.alignment)?.label}
      </p>
    </fieldset>
  );
}

function AlignmentGlyph({ alignment }: { alignment: Alignment }) {
  const positions: Record<Alignment, string> = {
    center: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
    top: "left-1/2 top-1 -translate-x-1/2",
    bottom: "left-1/2 bottom-1 -translate-x-1/2",
    left: "left-1 top-1/2 -translate-y-1/2",
    right: "right-1 top-1/2 -translate-y-1/2",
  };

  return (
    <span className="relative block h-5 w-5 rounded-[3px] bg-slate-200/80">
      <span
        className={`absolute h-2 w-2 rounded-[2px] bg-teal-500 ${positions[alignment]}`}
      />
    </span>
  );
}
