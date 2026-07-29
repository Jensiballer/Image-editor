"use client";

import { SAMPLE_IMAGES, type SampleImage } from "@/lib/config/samples";

interface SampleImagePickerProps {
  onSampleSelected: (file: File) => void;
  disabled?: boolean;
  activeSrc?: string | null;
}

export function SampleImagePicker({
  onSampleSelected,
  disabled,
  activeSrc,
}: SampleImagePickerProps) {
  const loadSample = async (sample: SampleImage) => {
    if (disabled) return;
    const response = await fetch(sample.src);
    if (!response.ok) {
      throw new Error(`Could not load sample "${sample.label}".`);
    }
    const blob = await response.blob();
    const file = new File([blob], sample.filename, {
      type: blob.type || "image/jpeg",
    });
    onSampleSelected(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Or try a sample
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            One click loads a test image — then pick a fit mode and Generate.
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-2" role="list">
        {SAMPLE_IMAGES.map((sample) => {
          const active = activeSrc?.includes(sample.id) || activeSrc === sample.src;
          return (
            <li key={sample.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  void loadSample(sample).catch((err) => {
                    console.error(err);
                  });
                }}
                className={[
                  "group w-full overflow-hidden rounded-xl text-left ring-1 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 disabled:cursor-not-allowed disabled:opacity-50",
                  active
                    ? "ring-teal-400 shadow-md"
                    : "ring-slate-200 hover:ring-teal-300",
                ].join(" ")}
                aria-label={`Load ${sample.label} sample image`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sample.src}
                  alt=""
                  className="aspect-[4/3] w-full object-cover transition group-hover:scale-[1.02]"
                />
                <span className="block bg-white px-2 py-1.5">
                  <span className="block text-xs font-semibold text-slate-800">
                    {sample.label}
                  </span>
                  <span className="block text-[10px] leading-snug text-slate-400">
                    {sample.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
