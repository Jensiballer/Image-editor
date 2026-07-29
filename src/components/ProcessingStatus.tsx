"use client";

export type ProcessingPhase =
  | "idle"
  | "validating"
  | "uploading"
  | "processing"
  | "done"
  | "error";

interface ProcessingStatusProps {
  phase: ProcessingPhase;
  message?: string | null;
  processingMs?: number | null;
  code?: string | null;
}

const TITLES: Record<Exclude<ProcessingPhase, "idle">, string> = {
  validating: "Checking your settings…",
  uploading: "Uploading image…",
  processing: "Processing image…",
  done: "Ready",
  error: "Couldn’t finish that request",
};

export function ProcessingStatus({
  phase,
  message,
  processingMs,
  code,
}: ProcessingStatusProps) {
  if (phase === "idle") return null;

  const busy =
    phase === "validating" || phase === "uploading" || phase === "processing";

  return (
    <div
      role={phase === "error" ? "alert" : "status"}
      aria-live={phase === "error" ? "assertive" : "polite"}
      aria-atomic="true"
      className={[
        "flex items-start gap-3 rounded-xl px-4 py-3 text-sm ring-1",
        phase === "error"
          ? "bg-rose-50 text-rose-800 ring-rose-200"
          : phase === "done"
            ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
            : "bg-sky-50 text-sky-900 ring-sky-200",
      ].join(" ")}
    >
      {busy ? (
        <span
          className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-sky-300 border-t-sky-700"
          aria-hidden
        />
      ) : phase === "done" ? (
        <span
          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"
          aria-hidden
        >
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8.5l3 3 6-7" />
          </svg>
        </span>
      ) : (
        <span
          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white"
          aria-hidden
        >
          !
        </span>
      )}
      <div className="min-w-0">
        <p className="font-medium">{TITLES[phase]}</p>
        {message ? <p className="mt-1 text-sm opacity-90">{message}</p> : null}
        {phase === "done" && processingMs != null ? (
          <p className="mt-1 text-xs opacity-70">Finished in {processingMs} ms</p>
        ) : null}
        {phase === "error" && code ? (
          <p className="mt-1 font-mono text-[11px] opacity-70">Error code: {code}</p>
        ) : null}
      </div>
    </div>
  );
}
