import type { GolfKind } from "@/lib/opencourse/schema";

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
}

export interface RenderLabel {
  text: string;
  x: number;
  y: number;
  role: "hole" | "par" | "distance" | "arc";
}

/** A distance arc (e.g. 150 yds to the green), drawn across the corridor. */
export interface RenderArc {
  /** Full-circle path centred on the green; the corridor clip trims it. */
  d: string;
  label: string;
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
  /** Pre-sorted back-to-front by draw order. */
  features: RenderFeature[];
  labels: RenderLabel[];
  /** Selectable tees, sorted longest first (back tee = index 0). */
  tees: TeeOption[];
  /**
   * Corridor outline (SVG path). Features are clipped to it so neighbouring
   * holes' geometry never shows; it is also painted as the rough base layer.
   */
  clip?: string;
  /** Distance arcs (100/150/200 yds to the green). */
  arcs: RenderArc[];
}

export interface RenderModel {
  course: { name: string; slug: string };
  holes: RenderHole[];
  /** Golf-map source features intentionally left off every rendered hole. */
  unassignedCount: number;
}
