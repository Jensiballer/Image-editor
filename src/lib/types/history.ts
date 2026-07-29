import type { FitMode, OutputFormat, ProcessResultMeta } from "@/lib/types";

export interface HistoryEntry {
  id: string;
  createdAt: number;
  blobUrl: string;
  sourceName: string;
  meta: ProcessResultMeta;
  mode: FitMode;
  format: OutputFormat;
  width: number;
  height: number;
}

export const MAX_HISTORY_ITEMS = 8;

export function createHistoryId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `hist-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
