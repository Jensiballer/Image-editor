/** Shared domain types for Smart Image Resizer */

export type FitMode =
  | "crop"
  | "solid"
  | "blur"
  | "mirror"
  | "ai-extend";

export type OutputFormat = "png" | "jpg" | "webp";

export type Alignment = "center" | "top" | "bottom" | "left" | "right";

export interface ResolutionPreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface FitModeDefinition {
  id: FitMode;
  label: string;
  description: string;
  warning?: string;
  requiresAi?: boolean;
}

export interface ImageMetadata {
  width: number;
  height: number;
  format?: string;
  sizeBytes: number;
  aspectRatio: number;
  aspectRatioLabel: string;
}

export interface ProcessOptions {
  width: number;
  height: number;
  mode: FitMode;
  format: OutputFormat;
  quality: number;
  padColor: string;
  alignment: Alignment;
  prompt?: string;
  negativePrompt?: string;
}

export interface FittedLayout {
  /** Scaled source width placed on the canvas */
  scaledWidth: number;
  /** Scaled source height placed on the canvas */
  scaledHeight: number;
  /** X offset of the placed image on the target canvas */
  offsetX: number;
  /** Y offset of the placed image on the target canvas */
  offsetY: number;
  /** Scale factor applied to the source (contain / cover) */
  scale: number;
}

export interface ProcessResultMeta {
  width: number;
  height: number;
  format: OutputFormat;
  mode: FitMode;
  sizeBytes: number;
  processingMs: number;
}

export interface ApiErrorBody {
  error: string;
  code?: string;
  details?: unknown;
}
