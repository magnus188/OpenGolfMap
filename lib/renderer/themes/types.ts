import type { GolfKind } from "@/lib/opencourse/schema";
import type { RenderLabel } from "@/lib/renderer/RenderModel";

export interface FeatureStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  /** SVG dash pattern, e.g. "4 3". */
  dash?: string;
  /**
   * Name of a Theme.patterns entry painted over the fill (closed features
   * only). Tiles use transparent backgrounds so the fill shows through.
   */
  texture?: string;
  /**
   * Name of a Theme.gradients entry used as the fill instead of the flat
   * `fill` colour (closed features only). Falls back to `fill` on themes
   * that don't define the gradient.
   */
  gradient?: string;
  /** Pin only: the flag pole's colour. */
  poleColor?: string;
}

export interface GradientStop {
  /** 0-1 position along the gradient. */
  offset: number;
  color: string;
  opacity?: number;
}

/**
 * A reusable gradient, resolved to a concrete <linearGradient> /
 * <radialGradient> def per hole. Uses objectBoundingBox units, so stops
 * need no scaling — unlike PatternSpec, the same coordinates work at any
 * hole size.
 */
export interface GradientSpec {
  /** Logical name referenced by FeatureStyle.gradient. */
  id: string;
  type: "linear" | "radial";
  /** Linear only: top-to-bottom by default. */
  stops: GradientStop[];
}

/** One mark inside a texture tile. Coordinates are in theme units. */
export interface PatternElement {
  tag: "rect" | "circle" | "line" | "path";
  attrs: Record<string, string | number>;
}

/**
 * A repeating texture tile. Sizes/coordinates are in theme units (the same
 * ~1 unit ≈ 1 m scale as strokeWidth); the renderer scales them with the
 * hole's span so texture density is consistent across holes.
 */
export interface PatternSpec {
  /** Logical name referenced by FeatureStyle.texture / Theme.corridorTexture. */
  id: string;
  width: number;
  height: number;
  /** Tile rotation in degrees. */
  rotate?: number;
  elements: PatternElement[];
}

export interface LabelStyle {
  fill: string;
  fontSize: number;
  fontWeight?: number;
  /** Optional halo for legibility. */
  stroke?: string;
  strokeWidth?: number;
}

export interface DistanceMarkerTone {
  /** Solid badge colour for this yardage. */
  fill: string;
  /** Main yardage number colour. */
  text: string;
  /** Smaller unit label colour; defaults to `text`. */
  unitText?: string;
  /** Matching colour used for the distance arc. */
  arc: string;
}

export interface DistanceMarkerStyle {
  /** Visual treatment for distance points; defaults to the coloured yardage badge. */
  presentation?: "badge" | "waypoint";
  /** Some navigation-style themes use points on the play line without cross-fairway arcs. */
  showArcs?: boolean;
  /** Waypoint dot fill; only used when presentation is `waypoint`. */
  waypointFill?: string;
  /** Thin ring around each badge. */
  outline: string;
  /** Soft offset shadow behind each badge. */
  shadow: string;
  /** Contrast line beneath the coloured distance arc. */
  arcHalo: string;
  /** Semantic colours keyed by the rendered yardage label. */
  tones: Record<string, DistanceMarkerTone>;
  fallback: DistanceMarkerTone;
}

export interface Theme {
  id: string;
  name: string;
  /** Outside the corridor. */
  background: string;
  /** Corridor base layer (the rough). */
  corridor: string;
  /** Texture painted over the corridor base (a Theme.patterns name). */
  corridorTexture?: string;
  /** Texture tiles available to features via FeatureStyle.texture. */
  patterns?: PatternSpec[];
  /** Gradients available to features via FeatureStyle.gradient. */
  gradients?: GradientSpec[];
  /** Outline colour for the selected tee. */
  highlight: string;
  /** Distance arcs (100/150/200 yds). */
  arc: FeatureStyle;
  /** Coloured yardage badges and their matching arc accents. */
  distanceMarker: DistanceMarkerStyle;
  features: Record<GolfKind, FeatureStyle>;
  labels: Record<RenderLabel["role"], LabelStyle>;
}
