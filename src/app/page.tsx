import Link from "next/link";
import { SmartImageResizerApp } from "@/components/SmartImageResizerApp";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

export default function HomePage() {
  return (
    <main>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/try"
            className="inline-flex items-center gap-2 rounded-full bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-teal-600/25 transition hover:bg-teal-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300"
          >
            Open test lab
            <span aria-hidden>→</span>
          </Link>
        </div>
      </div>

      <AppErrorBoundary>
        <SmartImageResizerApp />
      </AppErrorBoundary>

      <footer className="mx-auto max-w-6xl px-4 pb-12 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
        Sharp handles local resize modes. AI extend uses Fal.ai or Replicate —
        configure credentials in{" "}
        <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 ring-1 ring-slate-200">
          .env.local
        </code>
        . Prefer the{" "}
        <Link href="/try" className="font-medium text-teal-700 underline-offset-2 hover:underline">
          test lab
        </Link>{" "}
        for guided tryouts.
      </footer>
    </main>
  );
}
