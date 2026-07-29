import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  MAX_DIMENSION,
  MAX_OUTPUT_PIXELS,
  MAX_UPLOAD_BYTES,
  MIN_DIMENSION,
} from "@/lib/config/limits";
import { formatBytes } from "@/lib/utils/layout-math";

export interface ClientValidationResult {
  ok: boolean;
  error?: string;
  code?:
    | "EMPTY_FILE"
    | "UNSUPPORTED_TYPE"
    | "UNSUPPORTED_EXTENSION"
    | "FILE_TOO_LARGE"
    | "INVALID_DIMENSIONS"
    | "OUTPUT_TOO_LARGE";
}

function getExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  if (idx < 0) return "";
  return filename.slice(idx).toLowerCase();
}

/** Client-side checks before upload / generate. */
export function validateImageFile(file: File | undefined | null): ClientValidationResult {
  if (!file) {
    return { ok: false, error: "Please choose an image file.", code: "EMPTY_FILE" };
  }

  if (file.size <= 0) {
    return { ok: false, error: "The selected file is empty.", code: "EMPTY_FILE" };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(MAX_UPLOAD_BYTES)}.`,
      code: "FILE_TOO_LARGE",
    };
  }

  const mimeOk = (ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);
  if (!mimeOk) {
    return {
      ok: false,
      error: `Unsupported file type${file.type ? ` (${file.type})` : ""}. Use JPEG, PNG, WebP, GIF, or TIFF.`,
      code: "UNSUPPORTED_TYPE",
    };
  }

  const ext = getExtension(file.name);
  if (ext && !(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      ok: false,
      error: `Unsupported file extension "${ext}". Use .jpg, .png, .webp, .gif, or .tiff.`,
      code: "UNSUPPORTED_EXTENSION",
    };
  }

  return { ok: true };
}

export function validateOutputDimensions(
  width: number,
  height: number,
): ClientValidationResult {
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    return {
      ok: false,
      error: "Width and height must be valid numbers.",
      code: "INVALID_DIMENSIONS",
    };
  }

  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < MIN_DIMENSION ||
    height < MIN_DIMENSION
  ) {
    return {
      ok: false,
      error: `Width and height must be integers of at least ${MIN_DIMENSION}px.`,
      code: "INVALID_DIMENSIONS",
    };
  }

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    return {
      ok: false,
      error: `Width and height must be at most ${MAX_DIMENSION}px.`,
      code: "INVALID_DIMENSIONS",
    };
  }

  if (width * height > MAX_OUTPUT_PIXELS) {
    return {
      ok: false,
      error: `Output resolution is too large (max ~${MAX_OUTPUT_PIXELS.toLocaleString()} pixels).`,
      code: "OUTPUT_TOO_LARGE",
    };
  }

  return { ok: true };
}

export function readClientDimensions(
  file: File,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      URL.revokeObjectURL(url);
      if (!width || !height) {
        reject(new Error("Could not read image dimensions."));
        return;
      }
      resolve({ width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image. The file may be corrupt."));
    };
    img.src = url;
  });
}
