"use client";

import { getFitMode } from "@/lib/config/fit-modes";
import type { ControlsState } from "@/lib/types/controls";
import { FieldLabel } from "@/components/ui/FieldLabel";

interface AiPromptFieldsProps {
  value: ControlsState;
  onChange: (next: ControlsState) => void;
  disabled?: boolean;
}

export function AiPromptFields({
  value,
  onChange,
  disabled,
}: AiPromptFieldsProps) {
  if (value.mode !== "ai-extend") return null;

  const warning = getFitMode("ai-extend")?.warning;

  return (
    <fieldset
      className="space-y-3 rounded-xl bg-amber-50/80 p-3 ring-1 ring-amber-200"
      disabled={disabled}
    >
      <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
        AI extend prompts
      </legend>
      {warning ? (
        <p className="text-xs leading-relaxed text-amber-900" role="note">
          {warning}
        </p>
      ) : null}
      <p className="text-xs leading-relaxed text-amber-900/80">
        Uses the free Hugging Face Space{" "}
        <code className="font-mono">fffiloni/diffusers-image-outpaint</code> by
        default (no paid key). Set a free{" "}
        <code className="font-mono">HF_TOKEN</code> in{" "}
        <code className="font-mono">.env.local</code> to avoid ZeroGPU quota
        errors. You can switch to Fal/Replicate there too.
      </p>
      <div>
        <FieldLabel htmlFor="prompt">Prompt</FieldLabel>
        <textarea
          id="prompt"
          rows={2}
          value={value.prompt}
          maxLength={1000}
          placeholder="extend the background naturally, photorealistic, seamless…"
          aria-describedby="prompt-help"
          onChange={(e) => onChange({ ...value, prompt: e.target.value })}
          className="field"
        />
        <p id="prompt-help" className="mt-1 text-xs text-amber-800/70">
          Optional. Sent to the outpainting provider when configured.
        </p>
      </div>
      <div>
        <FieldLabel htmlFor="negativePrompt">Negative prompt</FieldLabel>
        <textarea
          id="negativePrompt"
          rows={2}
          value={value.negativePrompt}
          maxLength={1000}
          placeholder="blurry, low quality, watermark, text…"
          aria-describedby="negative-help"
          onChange={(e) =>
            onChange({ ...value, negativePrompt: e.target.value })
          }
          className="field"
        />
        <p id="negative-help" className="mt-1 text-xs text-amber-800/70">
          Optional. Things the model should avoid generating.
        </p>
      </div>
    </fieldset>
  );
}
