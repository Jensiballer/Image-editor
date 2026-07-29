import { SmartImageResizerApp } from "@/components/SmartImageResizerApp";

export default function HomePage() {
  return (
    <main>
      <SmartImageResizerApp />
      <footer className="mx-auto max-w-6xl px-4 pb-12 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
        Sharp handles local resize modes. AI extend uses a pluggable provider
        interface — configure credentials in <code className="font-mono">.env</code>{" "}
        when you are ready to connect a real outpainting backend.
      </footer>
    </main>
  );
}
