import {
  AiProviderNotConfiguredError,
  type OutpaintProvider,
  type OutpaintRequest,
  type OutpaintResult,
} from "@/lib/ai/types";

/**
 * Placeholder provider for local demos without credentials.
 * Enable with AI_PROVIDER=mock and AI_OUTPAINT_ENABLED=true.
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
