import type { FitModeDefinition } from "@/lib/types";

export const FIT_MODES: FitModeDefinition[] = [
  {
    id: "crop",
    label: "Crop to fill",
    description:
      "Scales the image to cover the target size, then crops overflowing edges so the output matches exactly.",
    warning: "Edges of the original image may be cut off.",
  },
  {
    id: "solid",
    label: "Solid color padding",
    description:
      "Fits the entire image inside the target bounds and fills empty areas with a solid color.",
  },
  {
    id: "blur",
    label: "Blurred background fill",
    description:
      "Fits the full image in the foreground and fills empty space with a heavily blurred, enlarged copy of the same image.",
  },
  {
    id: "mirror",
    label: "Mirrored edge fill",
    description:
      "Extends the image by mirroring edge strips outward until the target aspect ratio is filled.",
  },
  {
    id: "ai-extend",
    label: "AI extend / outpaint",
    description:
      "Places the image on the target canvas and uses an AI provider to invent realistic content in empty regions.",
    warning:
      "AI extend invents new pixels outside the original frame. The free Hugging Face model can be slow or busy; results vary and may not perfectly match the original quality.",
    requiresAi: true,
  },
];

export function getFitMode(id: string): FitModeDefinition | undefined {
  return FIT_MODES.find((mode) => mode.id === id);
}
