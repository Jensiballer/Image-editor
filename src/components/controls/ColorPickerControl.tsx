"use client";

import type { ControlsState } from "@/lib/types/controls";
import { FieldLabel } from "@/components/ui/FieldLabel";

const PRESET_COLORS = [
  "#0f172a",
  "#ffffff",
  "#000000",
  "#f8fafc",
  "#0d9488",
  "#1e3a5f",
];

interface ColorPickerControlProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
}

export function ColorPickerControl({
  value,
  onChange,
  disabled,
}: ColorPickerControlProps) {
  if (value.mode !== "solid") return null;

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="sr-only">Solid fill background color</legend>
      <div>
        <FieldLabel htmlFor="padColor">Background color</FieldLabel>
        <div className="flex items-center gap-3">
          <input
            id="padColor"
            type="color"
            value={normalizeHex(value.padColor)}
            aria-label="Pick padding background color"
            onChange={(e) => onChange({ ...value, padColor: e.target.value })}
            className="h-11 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500"
          />
          <input
            id="padColorHex"
            type="text"
            spellCheck={false}
            value={value.padColor}
            aria-label="Padding color hex value"
            aria-describedby="padColor-help"
            onChange={(e) => onChange({ ...value, padColor: e.target.value })}
            className="field font-mono text-sm"
            placeholder="#0f172a"
          />
        </div>
        <p id="padColor-help" className="mt-1 text-xs text-slate-400">
          Used to fill empty areas in solid padding mode.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="list" aria-label="Color presets">
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            role="listitem"
            title={color}
            aria-label={`Use color ${color}`}
            onClick={() => onChange({ ...value, padColor: color })}
            className={[
              "h-8 w-8 rounded-full border border-slate-200 shadow-sm transition hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500",
              value.padColor.toLowerCase() === color ? "ring-2 ring-teal-500 ring-offset-2" : "",
            ].join(" ")}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </fieldset>
  );
}

function normalizeHex(hex: string): string {
  const cleaned = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned;
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const body = cleaned.slice(1);
    return `#${body
      .split("")
      .map((c) => c + c)
      .join("")}`;
  }
  return "#0f172a";
}
