import type { GolfKind } from "@/lib/opencourse/schema";
import type { RenderLabel } from "@/lib/renderer/RenderModel";

export interface FeatureStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  /** SVG dash pattern, e.g. "4 3". */
  dash?: string;
}

export interface LabelStyle {
  fill: string;
  fontSize: number;
  fontWeight?: number;
  /** Optional halo for legibility. */
  stroke?: string;
  strokeWidth?: number;
}

export interface Theme {
  id: string;
  name: string;
  /** Outside the corridor. */
  background: string;
  /** Corridor base layer (the rough). */
  corridor: string;
  /** Outline colour for the selected tee. */
  highlight: string;
  /** Distance arcs (100/150/200 yds). */
  arc: FeatureStyle;
  features: Record<GolfKind, FeatureStyle>;
  labels: Record<RenderLabel["role"], LabelStyle>;
}
