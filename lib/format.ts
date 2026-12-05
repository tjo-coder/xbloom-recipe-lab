import type { Pour } from "./schema";

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function targetWaterG(doseG: number, ratio: number): number {
  return round1(doseG * ratio);
}

export function pourWaterSum(pours: { waterG: number }[]): number {
  return round1(pours.reduce((sum, pour) => sum + pour.waterG, 0));
}

export function estimateSeconds(pours: Pick<Pour, "waterG" | "flowMlPerS" | "pauseAfterS">[]): number {
  return pours.reduce((sum, pour) => sum + pour.waterG / pour.flowMlPerS + pour.pauseAfterS, 0);
}

export function formatGrams(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return n.toFixed(1);
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds)) return "—";
  const rounded = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function createId(prefix: string): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${hex}`;
}
