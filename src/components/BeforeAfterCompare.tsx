"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

interface BeforeAfterCompareProps {
  beforeSrc: string | null;
  afterSrc: string | null;
}

export function BeforeAfterCompare({
  beforeSrc,
  afterSrc,
}: BeforeAfterCompareProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [width, setWidth] = useState(0);
  const labelId = useId();
  const sliderId = useId();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const sync = () => setWidth(el.clientWidth);
    sync();

    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, [beforeSrc, afterSrc]);

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, next)));
  }, []);

  if (!beforeSrc || !afterSrc) return null;

  return (
    <section
      className="space-y-4 rounded-3xl bg-white/70 p-5 shadow-sm ring-1 ring-slate-200/80 backdrop-blur sm:p-6"
      aria-labelledby={labelId}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id={labelId}
            className="font-[family-name:var(--font-display)] text-xl text-slate-900"
          >
            Before / after
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Drag the divider or use the slider / arrow keys to compare.
          </p>
        </div>
        <p className="text-xs font-medium tracking-wide text-slate-400 uppercase" aria-live="polite">
          {Math.round(position)}% before
        </p>
      </div>

      <div
        ref={containerRef}
        className={[
          "relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-[linear-gradient(45deg,#e2e8f0_25%,transparent_25%),linear-gradient(-45deg,#e2e8f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e2e8f0_75%),linear-gradient(-45deg,transparent_75%,#e2e8f0_75%)] bg-[length:16px_16px] bg-slate-100 select-none",
          dragging ? "cursor-ew-resize" : "cursor-ew-resize",
        ].join(" ")}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging && e.buttons !== 1) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterSrc}
          alt="Processed result after resize"
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${position}%` }}
          aria-hidden
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeSrc}
            alt=""
            className="absolute inset-0 h-full max-w-none object-contain"
            style={{ width: width || "100%" }}
            draggable={false}
          />
        </div>

        <div
          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.3)]"
          style={{ left: `${position}%` }}
        >
          <span className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg ring-2 ring-white">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                d="M8 12H4m0 0l3-3M4 12l3 3m9-3h4m0 0l-3-3m3 3l-3 3"
              />
            </svg>
          </span>
        </div>

        <span className="absolute top-3 left-3 rounded-md bg-slate-900/75 px-2 py-1 text-[11px] font-medium tracking-wide text-white uppercase">
          Before
        </span>
        <span className="absolute top-3 right-3 rounded-md bg-slate-900/75 px-2 py-1 text-[11px] font-medium tracking-wide text-white uppercase">
          After
        </span>
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor={sliderId} className="sr-only">
          Comparison slider position
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={position}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(position)}
          aria-valuetext={`${Math.round(position)} percent before, ${100 - Math.round(position)} percent after`}
          onChange={(e) => setPosition(Number(e.target.value))}
          className="w-full accent-teal-600"
        />
      </div>
    </section>
  );
}
