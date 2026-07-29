"use client";

import { FIT_MODES } from "@/lib/config/fit-modes";
import { RESOLUTION_PRESETS } from "@/lib/config/presets";
import { DEFAULT_PAD_COLOR, DEFAULT_QUALITY } from "@/lib/config/limits";
import type { Alignment, FitMode, OutputFormat } from "@/lib/types";

export interface ControlsState {
  presetId: string;
  width: number;
  height: number;
  mode: FitMode;
  format: OutputFormat;
  quality: number;
  padColor: string;
  alignment: Alignment;
  prompt: string;
  negativePrompt: string;
}

interface ControlsPanelProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
  onGenerate: () => void;
  canGenerate: boolean;
}

export const defaultControlsState = (): ControlsState => ({
  presetId: "1920x1080",
  width: 1920,
  height: 1080,
  mode: "blur",
  format: "png",
  quality: DEFAULT_QUALITY,
  padColor: DEFAULT_PAD_COLOR,
  alignment: "center",
  prompt: "",
  negativePrompt: "",
});

export function ControlsPanel({
  value,
  onChange,
  disabled,
  onGenerate,
  canGenerate,
}: ControlsPanelProps) {
  const selectedMode = FIT_MODES.find((m) => m.id === value.mode);
  const isCustom = value.presetId === "custom";

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <Label>Target resolution</Label>
        <select
          className="field"
          disabled={disabled}
          value={value.presetId}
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="width">Width</Label>
            <input
              id="width"
              type="number"
              min={16}
              max={8192}
              className="field"
              disabled={disabled || !isCustom}
              value={value.width}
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
            <Label htmlFor="height">Height</Label>
            <input
              id="height"
              type="number"
              min={16}
              max={8192}
              className="field"
              disabled={disabled || !isCustom}
              value={value.height}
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
      </section>

      <section className="space-y-3">
        <Label>Fit mode</Label>
        <div className="space-y-2">
          {FIT_MODES.map((mode) => (
            <label
              key={mode.id}
              className={[
                "flex cursor-pointer gap-3 rounded-xl px-3 py-3 ring-1 transition",
                value.mode === mode.id
                  ? "bg-teal-50 ring-teal-400"
                  : "bg-white/60 ring-slate-200 hover:ring-slate-300",
                disabled ? "opacity-60" : "",
              ].join(" ")}
            >
              <input
                type="radio"
                name="fit-mode"
                className="mt-1 accent-teal-600"
                disabled={disabled}
                checked={value.mode === mode.id}
                onChange={() => onChange({ ...value, mode: mode.id })}
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-slate-900">
                  {mode.label}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                  {mode.description}
                </span>
                {mode.warning ? (
                  <span className="mt-1 block text-xs text-amber-700">
                    {mode.warning}
                  </span>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      </section>

      {value.mode === "solid" ? (
        <section className="space-y-2">
          <Label htmlFor="padColor">Padding color</Label>
          <div className="flex items-center gap-3">
            <input
              id="padColor"
              type="color"
              disabled={disabled}
              value={value.padColor}
              onChange={(e) => onChange({ ...value, padColor: e.target.value })}
              className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
            />
            <input
              type="text"
              disabled={disabled}
              value={value.padColor}
              onChange={(e) => onChange({ ...value, padColor: e.target.value })}
              className="field font-mono text-sm"
            />
          </div>
        </section>
      ) : null}

      {value.mode === "ai-extend" ? (
        <section className="space-y-3 rounded-xl bg-amber-50/80 p-3 ring-1 ring-amber-200">
          <p className="text-xs leading-relaxed text-amber-900">
            {selectedMode?.warning}
          </p>
          <div>
            <Label htmlFor="prompt">Prompt (optional)</Label>
            <textarea
              id="prompt"
              rows={2}
              disabled={disabled}
              value={value.prompt}
              onChange={(e) => onChange({ ...value, prompt: e.target.value })}
              placeholder="extend the background naturally…"
              className="field"
            />
          </div>
          <div>
            <Label htmlFor="negativePrompt">Negative prompt (optional)</Label>
            <textarea
              id="negativePrompt"
              rows={2}
              disabled={disabled}
              value={value.negativePrompt}
              onChange={(e) =>
                onChange({ ...value, negativePrompt: e.target.value })
              }
              placeholder="blurry, watermark…"
              className="field"
            />
          </div>
        </section>
      ) : null}

      <section className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="format">Output format</Label>
          <select
            id="format"
            className="field"
            disabled={disabled}
            value={value.format}
            onChange={(e) =>
              onChange({ ...value, format: e.target.value as OutputFormat })
            }
          >
            <option value="png">PNG</option>
            <option value="jpg">JPG</option>
            <option value="webp">WebP</option>
          </select>
        </div>
        <div>
          <Label htmlFor="alignment">Alignment</Label>
          <select
            id="alignment"
            className="field"
            disabled={disabled}
            value={value.alignment}
            onChange={(e) =>
              onChange({ ...value, alignment: e.target.value as Alignment })
            }
          >
            <option value="center">Center</option>
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
            <option value="left">Left</option>
            <option value="right">Right</option>
          </select>
        </div>
      </section>

      {value.format !== "png" ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="quality">Quality</Label>
            <span className="text-xs text-slate-500">{value.quality}</span>
          </div>
          <input
            id="quality"
            type="range"
            min={1}
            max={100}
            disabled={disabled}
            value={value.quality}
            onChange={(e) =>
              onChange({ ...value, quality: Number(e.target.value) })
            }
            className="w-full accent-teal-600"
          />
        </section>
      ) : null}

      <button
        type="button"
        disabled={!canGenerate || disabled}
        onClick={onGenerate}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Generate
      </button>
    </div>
  );
}

function Label({
  children,
  htmlFor,
}: {
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
    >
      {children}
    </label>
  );
}
