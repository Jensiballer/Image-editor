import { describe, expect, it } from "vitest";
import {
  validateImageFile,
  validateOutputDimensions,
} from "@/lib/utils/client-validation";
import { MAX_UPLOAD_BYTES } from "@/lib/config/limits";

function makeFile(name: string, type: string, size: number): File {
  const buffer = new Uint8Array(size);
  return new File([buffer], name, { type });
}

describe("client image validation", () => {
  it("accepts a normal jpeg", () => {
    const result = validateImageFile(makeFile("photo.jpg", "image/jpeg", 1024));
    expect(result.ok).toBe(true);
  });

  it("rejects empty / missing files", () => {
    expect(validateImageFile(undefined).code).toBe("EMPTY_FILE");
    expect(validateImageFile(makeFile("x.png", "image/png", 0)).code).toBe(
      "EMPTY_FILE",
    );
  });

  it("rejects unsupported mime types", () => {
    const result = validateImageFile(
      makeFile("doc.pdf", "application/pdf", 2048),
    );
    expect(result.ok).toBe(false);
    expect(result.code).toBe("UNSUPPORTED_TYPE");
  });

  it("rejects unsupported extensions even with image mime", () => {
    const result = validateImageFile(
      makeFile("photo.bmp", "image/jpeg", 2048),
    );
    expect(result.ok).toBe(false);
    expect(result.code).toBe("UNSUPPORTED_EXTENSION");
  });

  it("rejects oversized files", () => {
    const result = validateImageFile(
      makeFile("huge.jpg", "image/jpeg", MAX_UPLOAD_BYTES + 1),
    );
    expect(result.ok).toBe(false);
    expect(result.code).toBe("FILE_TOO_LARGE");
  });
});

describe("output dimension validation", () => {
  it("accepts common presets", () => {
    expect(validateOutputDimensions(1920, 1080).ok).toBe(true);
    expect(validateOutputDimensions(1080, 1920).ok).toBe(true);
  });

  it("rejects values below minimum", () => {
    expect(validateOutputDimensions(10, 1080).code).toBe("INVALID_DIMENSIONS");
  });

  it("rejects excessive pixel budgets", () => {
    expect(validateOutputDimensions(8000, 8000).ok).toBe(false);
  });
});
