import type { Alignment, FitMode, OutputFormat } from "@/lib/types";
import { DEFAULT_PAD_COLOR, DEFAULT_QUALITY } from "@/lib/config/limits";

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

export const ALIGNMENT_OPTIONS: Array<{ id: Alignment; label: string }> = [
  { id: "center", label: "Center" },
  { id: "top", label: "Top" },
  { id: "bottom", label: "Bottom" },
  { id: "left", label: "Left" },
  { id: "right", label: "Right" },
];
