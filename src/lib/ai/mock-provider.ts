import {
  AiProviderNotConfiguredError,
  type OutpaintProvider,
  type OutpaintRequest,
  type OutpaintResult,
} from "@/lib/ai/types";

/**
 * Placeholder provider used until a real backend (Replicate, Fal, Runware, ComfyUI) is wired.
 * When AI_OUTPAINT_ENABLED is not true, isConfigured() returns false and callers get a structured error.
 */
export class MockOutpaintProvider implements OutpaintProvider {
  readonly name = "mock";

  isConfigured(): boolean {
    return process.env.AI_OUTPAINT_ENABLED === "true";
  }

  async outpaint(request: OutpaintRequest): Promise<OutpaintResult> {
    if (!this.isConfigured()) {
      throw new AiProviderNotConfiguredError(this.name);
    }

    // When explicitly enabled for local demos, echo the input canvas unchanged.
    // Real providers should return a fully filled image of the same dimensions.
    return {
      imageBuffer: request.imageBuffer,
      provider: this.name,
      model: "passthrough-mock",
      meta: {
        note: "Mock provider returned the input canvas without generation",
        prompt: request.prompt ?? null,
        negativePrompt: request.negativePrompt ?? null,
      },
    };
  }
}
