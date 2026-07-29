/** Upload and processing limits for the MVP */

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_DIMENSION = 8192;
export const MIN_DIMENSION = 16;
export const MAX_OUTPUT_PIXELS = 3840 * 2160 * 2; // allow slight headroom above 4K

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/tiff",
] as const;

export const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".tif",
  ".tiff",
] as const;

export const DEFAULT_QUALITY = 90;
export const DEFAULT_PAD_COLOR = "#0f172a";
export const DEFAULT_BLUR_SIGMA = 40;
