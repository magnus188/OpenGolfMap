import type { GolfKind } from "@/lib/opencourse/schema";
import type { LocalProjection } from "@/lib/compiler/project";

export const DISTANCE_UNITS = ["yards", "meters"] as const;
export type DistanceUnit = (typeof DISTANCE_UNITS)[number];

/**
 * The render model is pure geometry + text — no colours or styling. Themes are
 * applied later by the renderer, keeping the compiler render-independent.
 */

export interface RenderFeature {
  kind: GolfKind;
  /** SVG path data in the hole's local coordinate space. */
  d: string;
  closed: boolean;
  /** For tees: the tee's label ("championship", "yellow", "Tee 2", …). */
  label?: string;
  /**
   * For pins: the flag's ground position in the hole's local coordinate
   * space. The renderer draws a themed flag icon at this point (sized off
   * the hole's own scale) instead of using `d`/fill/stroke directly.
   */
  anchor?: { x: number; y: number };
}

/** A selectable teeing ground on a hole. */
export interface TeeOption {
  label: string;
  /** Straight-line distance to the green, in yards (absent if no green). */
  yards?: number;
  /** Straight-line distance to the green, in metres (absent if no green). */
  meters?: number;
  /** Distance formatted for the model's selected display unit. */
  distance?: number;
  unit?: DistanceUnit;
}

export interface RenderLabel {
  text: string;
  x: number;
  y: number;
  role: "hole" | "par" | "distance" | "arc";
}

/** A distance arc (e.g. 150 yds or 150 m), drawn across the corridor. */
export interface RenderArc {
  /** Full-circle path centred on the green; the corridor clip trims it. */
  d: string;
  label: string;
  /** Numeric label and unit, retained separately for custom renderers. */
  value?: number;
  unit?: DistanceUnit;
  /** Canonical physical distance represented by the arc. */
  distanceMeters?: number;
  /** Label anchor (on the play axis, tee side of the arc). */
  x: number;
  y: number;
}

export interface RenderHole {
  number: number;
  par?: number;
  handicap?: number;
  /** [minX, minY, width, height] */
  viewBox: [number, number, number, number];
  /** Reproducible WGS84 -> local-metre transform used by this hole. */
  projection?: LocalProjection;
  /** Pre-sorted back-to-front by draw order. */
  features: RenderFeature[];
  labels: RenderLabel[];
  /** Canonical play-line length, independent of display units. */
  lengthMeters?: number;
  /** Selectable tees, sorted longest first (back tee = index 0). */
  tees: TeeOption[];
  /**
   * Corridor outline (SVG path). Features are clipped to it so neighbouring
   * holes' geometry never shows; it is also painted as the rough base layer.
   */
  clip?: string;
  /** Arcs for the model's selected display unit; yards for legacy models. */
  arcs: RenderArc[];
  /** Both arc sets let a client switch units locally without recompiling. */
  arcsByUnit?: Record<DistanceUnit, RenderArc[]>;
}

export interface RenderModel {
  course: { name: string; slug: string };
  /** Unit selected for `arcs`, labels, and TeeOption.distance. */
  distanceUnit?: DistanceUnit;
  holes: RenderHole[];
  /** Golf-map source features intentionally left off every rendered hole. */
  unassignedCount: number;
}
