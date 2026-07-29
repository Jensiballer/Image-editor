import type { OutputFormat } from "@/lib/types";

export function mimeForFormat(format: OutputFormat): string {
  switch (format) {
    case "jpg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "png":
    default:
      return "image/png";
  }
}

export function extensionForFormat(format: OutputFormat): string {
  return format === "jpg" ? "jpg" : format;
}

export function downloadFilename(baseName: string, format: OutputFormat): string {
  const safe = baseName.replace(/\.[^.]+$/, "").replace(/[^\w.-]+/g, "_") || "resized";
  return `${safe}-${Date.now()}.${extensionForFormat(format)}`;
}
