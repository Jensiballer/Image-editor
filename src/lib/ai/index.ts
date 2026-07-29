import { MockOutpaintProvider } from "@/lib/ai/mock-provider";
import type { OutpaintProvider } from "@/lib/ai/types";

/**
 * Factory for the active AI outpainting provider.
 * Swap implementations here when integrating Replicate, Fal.ai, Runware, or ComfyUI.
 */
export function getOutpaintProvider(): OutpaintProvider {
  const selected = (process.env.AI_PROVIDER ?? "mock").toLowerCase();

  switch (selected) {
    case "mock":
    default:
      // Future:
      // case "replicate": return new ReplicateOutpaintProvider();
      // case "fal": return new FalOutpaintProvider();
      // case "runware": return new RunwareOutpaintProvider();
      // case "comfyui": return new ComfyUiOutpaintProvider();
      return new MockOutpaintProvider();
  }
}

export type { OutpaintProvider, OutpaintRequest, OutpaintResult } from "@/lib/ai/types";
export {
  AiProviderNotConfiguredError,
  AiProviderError,
} from "@/lib/ai/types";
