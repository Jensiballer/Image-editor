import { SmartImageResizerApp } from "@/components/SmartImageResizerApp";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

export default function HomePage() {
  return (
    <main>
      <AppErrorBoundary>
        <SmartImageResizerApp />
      </AppErrorBoundary>
      <footer className="mx-auto max-w-6xl px-4 pb-12 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
        Sharp handles local resize modes. AI extend uses a pluggable provider
        interface — configure credentials in{" "}
        <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 ring-1 ring-slate-200">
          .env
        </code>{" "}
        when you are ready to connect a real outpainting backend.
      </footer>
    </main>
  );
}
