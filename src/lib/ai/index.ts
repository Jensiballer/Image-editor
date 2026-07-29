import { getAiRuntimeConfig } from "@/lib/ai/config";
import { FalOutpaintProvider } from "@/lib/ai/fal-provider";
import { HuggingFaceOutpaintProvider } from "@/lib/ai/huggingface-provider";
import { MockOutpaintProvider } from "@/lib/ai/mock-provider";
import { ReplicateOutpaintProvider } from "@/lib/ai/replicate-provider";
import type { OutpaintProvider } from "@/lib/ai/types";

/**
 * Factory for the active AI outpainting provider.
 * Switch with AI_PROVIDER=huggingface|fal|replicate|mock.
 *
 * Default: free Hugging Face Space (fffiloni/diffusers-image-outpaint).
 */
export function getOutpaintProvider(): OutpaintProvider {
  const config = getAiRuntimeConfig();

  switch (config.provider) {
    case "fal":
      return new FalOutpaintProvider(config);
    case "replicate":
      return new ReplicateOutpaintProvider(config);
    case "mock":
      return new MockOutpaintProvider();
    case "huggingface":
    default:
      return new HuggingFaceOutpaintProvider(config);
  }
}

export type {
  OutpaintProvider,
  OutpaintRequest,
  OutpaintResult,
} from "@/lib/ai/types";
export {
  AiProviderNotConfiguredError,
  AiProviderError,
  AiProviderTimeoutError,
} from "@/lib/ai/types";
export { getAiRuntimeConfig } from "@/lib/ai/config";
export { fitWithinProviderLimits } from "@/lib/ai/huggingface-provider";
