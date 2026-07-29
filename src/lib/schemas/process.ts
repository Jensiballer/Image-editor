import { z } from "zod";
import {
  ALLOWED_MIME_TYPES,
  MAX_DIMENSION,
  MAX_OUTPUT_PIXELS,
  MAX_UPLOAD_BYTES,
  MIN_DIMENSION,
} from "@/lib/config/limits";

export const fitModeSchema = z.enum([
  "crop",
  "solid",
  "blur",
  "mirror",
  "ai-extend",
]);

export const outputFormatSchema = z.enum(["png", "jpg", "webp"]);

export const alignmentSchema = z.enum([
  "center",
  "top",
  "bottom",
  "left",
  "right",
]);

export const processOptionsSchema = z.object({
  width: z.coerce
    .number()
    .int()
    .min(MIN_DIMENSION, `Width must be at least ${MIN_DIMENSION}px`)
    .max(MAX_DIMENSION, `Width must be at most ${MAX_DIMENSION}px`),
  height: z.coerce
    .number()
    .int()
    .min(MIN_DIMENSION, `Height must be at least ${MIN_DIMENSION}px`)
    .max(MAX_DIMENSION, `Height must be at most ${MAX_DIMENSION}px`),
  mode: fitModeSchema,
  format: outputFormatSchema.default("png"),
  quality: z.coerce.number().int().min(1).max(100).default(90),
  padColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid hex color")
    .default("#0f172a"),
  alignment: alignmentSchema.default("center"),
  prompt: z.string().max(1000).optional(),
  negativePrompt: z.string().max(1000).optional(),
}).superRefine((data, ctx) => {
  if (data.width * data.height > MAX_OUTPUT_PIXELS) {
    ctx.addIssue({
      code: "custom",
      message: `Output resolution is too large (max ~${MAX_OUTPUT_PIXELS.toLocaleString()} pixels)`,
      path: ["width"],
    });
  }
});

export type ProcessOptionsInput = z.infer<typeof processOptionsSchema>;

export function isAllowedMimeType(mime: string): boolean {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(mime);
}

export function assertUploadSize(sizeBytes: number): void {
  if (sizeBytes <= 0) {
    throw new Error("Empty file uploaded");
  }
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    throw new Error(
      `File is too large. Maximum size is ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB`,
    );
  }
}
