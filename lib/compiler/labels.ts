import type { RenderLabel } from "@/lib/renderer/RenderModel";

type Pt = [number, number];

export interface HoleLabelInput {
  number: number;
  par?: number;
  /** Rotated local coords of the green (top) and tee (bottom), if known. */
  green: Pt | null;
  tee: Pt | null;
  /** Play-line length in metres, if computable. */
  lengthMeters?: number;
  /** Fallback anchor (viewBox centre) when orientation is unknown. */
  fallback: Pt;
}

const M_TO_YD = 1.09361;

/**
 * Garmin-style labels: hole number, par, and total yardage stacked at the top
 * by the green (the renderer offsets par/distance below the number). Keeping
 * the mid-fairway clear leaves room for the distance arcs.
 */
export function buildHoleLabels(input: HoleLabelInput): RenderLabel[] {
  const labels: RenderLabel[] = [];
  const top = input.green ?? input.fallback;

  labels.push({ text: String(input.number), x: top[0], y: top[1], role: "hole" });

  if (input.par != null) {
    labels.push({ text: `Par ${input.par}`, x: top[0], y: top[1], role: "par" });
  }

  if (input.lengthMeters && input.green && input.tee) {
    labels.push({
      text: `${Math.round(input.lengthMeters * M_TO_YD)} yds`,
      x: top[0],
      y: top[1],
      role: "distance",
    });
  }

  return labels;
}
