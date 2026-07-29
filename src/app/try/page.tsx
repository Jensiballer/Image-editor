import type { Metadata } from "next";
import { SmartImageResizerApp } from "@/components/SmartImageResizerApp";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Try Smart Image Resizer",
  description:
    "Interactive playground to upload or load sample images, test fit modes, and download results.",
};

export default function TryPage() {
  return (
    <main>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <nav className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <Link
            href="/"
            className="font-medium text-slate-500 transition hover:text-teal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500"
          >
            ← Smart Image Resizer
          </Link>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold tracking-wide text-teal-800 ring-1 ring-teal-200">
            Interactive test lab
          </span>
        </nav>

        <section className="mt-6 rounded-3xl bg-slate-900 px-5 py-5 text-white shadow-lg sm:px-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl sm:text-2xl">
            How to test quickly
          </h2>
          <ol className="mt-3 grid gap-2 text-sm text-slate-200 sm:grid-cols-3">
            <li className="rounded-2xl bg-white/5 px-3 py-3 ring-1 ring-white/10">
              <span className="block text-xs font-semibold tracking-wider text-teal-300 uppercase">
                1. Load
              </span>
              Upload your own photo or click a sample image.
            </li>
            <li className="rounded-2xl bg-white/5 px-3 py-3 ring-1 ring-white/10">
              <span className="block text-xs font-semibold tracking-wider text-teal-300 uppercase">
                2. Configure
              </span>
              Pick resolution, fit mode, alignment, and output format.
            </li>
            <li className="rounded-2xl bg-white/5 px-3 py-3 ring-1 ring-white/10">
              <span className="block text-xs font-semibold tracking-wider text-teal-300 uppercase">
                3. Generate
              </span>
              Compare before/after, then download PNG, JPG, or WebP.
            </li>
          </ol>
          <p className="mt-3 text-xs text-slate-400">
            Non-AI modes work immediately. AI extend needs{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono">
              FAL_KEY
            </code>{" "}
            or{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono">
              REPLICATE_API_TOKEN
            </code>{" "}
            in <code className="font-mono">.env.local</code>.
          </p>
        </section>
      </div>

      <AppErrorBoundary>
        <SmartImageResizerApp />
      </AppErrorBoundary>
    </main>
  );
}
