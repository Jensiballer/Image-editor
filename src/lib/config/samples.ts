export interface SampleImage {
  id: string;
  label: string;
  description: string;
  src: string;
  filename: string;
}

export const SAMPLE_IMAGES: SampleImage[] = [
  {
    id: "landscape",
    label: "Landscape",
    description: "1280×720 — good for portrait targets",
    src: "/samples/landscape.jpg",
    filename: "landscape-sample.jpg",
  },
  {
    id: "portrait",
    label: "Portrait",
    description: "720×1280 — good for widescreen targets",
    src: "/samples/portrait.jpg",
    filename: "portrait-sample.jpg",
  },
  {
    id: "square",
    label: "Square",
    description: "900×900 — balanced crop/pad tests",
    src: "/samples/square.jpg",
    filename: "square-sample.jpg",
  },
];
