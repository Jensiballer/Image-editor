import type { Alignment, FittedLayout } from "@/lib/types";

/** Greatest common divisor for simplifying ratios */
export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function aspectRatio(width: number, height: number): number {
  if (height === 0) return 0;
  return width / height;
}

/** Human-readable simplified ratio label, e.g. "16:9" */
export function aspectRatioLabel(width: number, height: number): string {
  if (width <= 0 || height <= 0) return "—";
  const d = gcd(width, height);
  return `${Math.round(width / d)}:${Math.round(height / d)}`;
}

export function ratiosMatch(
  widthA: number,
  heightA: number,
  widthB: number,
  heightB: number,
  epsilon = 0.01,
): boolean {
  return Math.abs(aspectRatio(widthA, heightA) - aspectRatio(widthB, heightB)) < epsilon;
}

/**
 * Contain: scale so the entire image fits inside the target (letterbox / pillarbox).
 */
export function computeContainLayout(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  alignment: Alignment = "center",
): FittedLayout {
  const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const scaledWidth = Math.round(sourceWidth * scale);
  const scaledHeight = Math.round(sourceHeight * scale);
  const { offsetX, offsetY } = alignOffsets(
    scaledWidth,
    scaledHeight,
    targetWidth,
    targetHeight,
    alignment,
  );

  return { scaledWidth, scaledHeight, offsetX, offsetY, scale };
}

/**
 * Cover: scale so the image fully covers the target (used for crop-to-fill).
 */
export function computeCoverLayout(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  alignment: Alignment = "center",
): FittedLayout {
  const scale = Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const scaledWidth = Math.round(sourceWidth * scale);
  const scaledHeight = Math.round(sourceHeight * scale);
  const { offsetX, offsetY } = alignOffsets(
    scaledWidth,
    scaledHeight,
    targetWidth,
    targetHeight,
    alignment,
  );

  return { scaledWidth, scaledHeight, offsetX, offsetY, scale };
}

export function alignOffsets(
  contentWidth: number,
  contentHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  alignment: Alignment,
): { offsetX: number; offsetY: number } {
  let offsetX = Math.round((canvasWidth - contentWidth) / 2);
  let offsetY = Math.round((canvasHeight - contentHeight) / 2);

  switch (alignment) {
    case "left":
      offsetX = 0;
      break;
    case "right":
      offsetX = canvasWidth - contentWidth;
      break;
    case "top":
      offsetY = 0;
      break;
    case "bottom":
      offsetY = canvasHeight - contentHeight;
      break;
    case "center":
    default:
      break;
  }

  return { offsetX, offsetY };
}

/**
 * Crop rectangle on the *scaled* image that maps onto the target viewport.
 * Useful for cover/crop pipelines.
 */
export function coverCropRect(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  alignment: Alignment = "center",
): { left: number; top: number; width: number; height: number; scale: number } {
  const layout = computeCoverLayout(
    sourceWidth,
    sourceHeight,
    targetWidth,
    targetHeight,
    alignment,
  );

  // Convert canvas offsets (often negative for cover) into a crop on the scaled image.
  const left = Math.max(0, -layout.offsetX);
  const top = Math.max(0, -layout.offsetY);

  return {
    left: Math.round(left / layout.scale),
    top: Math.round(top / layout.scale),
    width: Math.round(targetWidth / layout.scale),
    height: Math.round(targetHeight / layout.scale),
    scale: layout.scale,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function parseHexColor(hex: string): { r: number; g: number; b: number; alpha: number } {
  const cleaned = hex.replace("#", "").trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 15, g: 23, b: 42, alpha: 1 };
  }

  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
    alpha: 1,
  };
}
