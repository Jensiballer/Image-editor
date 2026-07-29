/**
 * Smoke test for Sharp pipelines (run with: npx tsx scripts/smoke-process.ts)
 */
import sharp from "sharp";
import { processImage } from "../src/lib/image/processor";
import type { FitMode } from "../src/lib/types";

async function main() {
  const input = await sharp({
    create: {
      width: 800,
      height: 600,
      channels: 3,
      background: { r: 30, g: 120, b: 180 },
    },
  })
    .jpeg()
    .toBuffer();

  const modes: FitMode[] = ["crop", "solid", "blur", "mirror"];

  for (const mode of modes) {
    const result = await processImage(input, {
      width: 1920,
      height: 1080,
      mode,
      format: "png",
      quality: 90,
      padColor: "#0f172a",
      alignment: "center",
    });
    console.log(
      `${mode}: ${result.meta.width}x${result.meta.height} ${result.meta.sizeBytes}B in ${result.meta.processingMs}ms`,
    );
  }

  try {
    await processImage(input, {
      width: 1920,
      height: 1080,
      mode: "ai-extend",
      format: "png",
      quality: 90,
      padColor: "#0f172a",
      alignment: "center",
    });
    console.error("ai-extend unexpectedly succeeded");
    process.exit(1);
  } catch (err) {
    console.log(`ai-extend (expected fail): ${(err as Error).message.slice(0, 80)}…`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
