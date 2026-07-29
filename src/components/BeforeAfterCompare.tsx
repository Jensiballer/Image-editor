"use client";

import { useRef, useState } from "react";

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

  if (!beforeSrc || !afterSrc) return null;

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, next)));
  };

  return (
    <section className="space-y-3">
      <h3 className="font-[family-name:var(--font-display)] text-lg text-slate-900">
        Before / after
      </h3>
      <div
        ref={containerRef}
        className="relative aspect-video w-full cursor-ew-resize overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 select-none"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          updateFromClientX(e.clientX);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterSrc}
          alt="After"
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
        />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${position}%` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={beforeSrc}
            alt="Before"
            className="absolute inset-0 h-full max-w-none object-contain"
            style={{ width: containerRef.current?.clientWidth || "100%" }}
            draggable={false}
          />
        </div>
        <div
          className="absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_0_1px_rgba(15,23,42,0.25)]"
          style={{ left: `${position}%` }}
        >
          <span className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg">
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" d="M8 12H4m0 0l3-3M4 12l3 3m9-3h4m0 0l-3-3m3 3l-3 3" />
            </svg>
          </span>
        </div>
        <span className="absolute top-3 left-3 rounded-md bg-slate-900/70 px-2 py-1 text-[11px] font-medium tracking-wide text-white uppercase">
          Before
        </span>
        <span className="absolute top-3 right-3 rounded-md bg-slate-900/70 px-2 py-1 text-[11px] font-medium tracking-wide text-white uppercase">
          After
        </span>
      </div>
    </section>
  );
}
