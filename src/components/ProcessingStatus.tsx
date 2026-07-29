"use client";

export type ProcessingPhase =
  | "idle"
  | "uploading"
  | "processing"
  | "done"
  | "error";

interface ProcessingStatusProps {
  phase: ProcessingPhase;
  message?: string | null;
  processingMs?: number | null;
}

export function ProcessingStatus({
  phase,
  message,
  processingMs,
}: ProcessingStatusProps) {
  if (phase === "idle") return null;

  const busy = phase === "uploading" || phase === "processing";

  return (
    <div
      role="status"
      aria-live="polite"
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
        <span className="mt-0.5 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-sky-300 border-t-sky-700" />
      ) : null}
      <div className="min-w-0">
        <p className="font-medium">
          {phase === "uploading" && "Uploading image…"}
          {phase === "processing" && "Processing image…"}
          {phase === "done" && "Done"}
          {phase === "error" && "Something went wrong"}
        </p>
        {message ? <p className="mt-1 text-sm opacity-90">{message}</p> : null}
        {phase === "done" && processingMs != null ? (
          <p className="mt-1 text-xs opacity-70">Finished in {processingMs} ms</p>
        ) : null}
      </div>
    </div>
  );
}
