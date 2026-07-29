"use client";

import { formatBytes } from "@/lib/utils/layout-math";
import type { HistoryEntry } from "@/lib/types/history";
import { downloadFilename } from "@/lib/utils/format";

interface ResultHistoryProps {
  items: HistoryEntry[];
  activeId: string | null;
  onSelect: (entry: HistoryEntry) => void;
  onClear: () => void;
  onRemove: (id: string) => void;
}

export function ResultHistory({
  items,
  activeId,
  onSelect,
  onClear,
  onRemove,
}: ResultHistoryProps) {
  if (items.length === 0) return null;

  return (
    <section
      className="rounded-3xl bg-white/70 p-5 shadow-sm ring-1 ring-slate-200/80 backdrop-blur sm:p-6"
      aria-labelledby="history-heading"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="history-heading"
            className="font-[family-name:var(--font-display)] text-xl text-slate-900"
          >
            Session history
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Results from this browser session only. Cleared on refresh.
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500"
        >
          Clear history
        </button>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2" role="list">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <article
                className={[
                  "overflow-hidden rounded-2xl bg-white ring-1 transition",
                  active ? "ring-teal-400 shadow-md" : "ring-slate-200",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  aria-pressed={active}
                  aria-label={`Show result ${item.meta.width} by ${item.meta.height}, ${item.mode}`}
                  className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-500"
                >
                  <div className="aspect-video bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.blobUrl}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="space-y-1 px-3 py-2.5">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {item.meta.width}×{item.meta.height} · {item.format.toUpperCase()}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.mode} · {formatBytes(item.meta.sizeBytes)} ·{" "}
                      {item.meta.processingMs} ms
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {new Date(item.createdAt).toLocaleTimeString()} · {item.sourceName}
                    </p>
                  </div>
                </button>
                <div className="flex border-t border-slate-100">
                  <a
                    href={item.blobUrl}
                    download={downloadFilename(item.sourceName, item.format)}
                    className="flex-1 px-3 py-2 text-center text-xs font-semibold text-teal-700 transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-500"
                  >
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    className="flex-1 border-l border-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-500"
                  >
                    Remove
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
