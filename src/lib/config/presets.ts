import type { ResolutionPreset } from "@/lib/types";

export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  { id: "1920x1080", label: "Full HD (1920×1080)", width: 1920, height: 1080 },
  { id: "2560x1440", label: "QHD (2560×1440)", width: 2560, height: 1440 },
  { id: "3840x2160", label: "4K UHD (3840×2160)", width: 3840, height: 2160 },
  { id: "1080x1920", label: "Portrait HD (1080×1920)", width: 1080, height: 1920 },
  { id: "1440x2560", label: "Portrait QHD (1440×2560)", width: 1440, height: 2560 },
  { id: "custom", label: "Custom size", width: 0, height: 0 },
];

export const DEFAULT_PRESET_ID = "1920x1080";
