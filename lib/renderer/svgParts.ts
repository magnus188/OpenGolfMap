import type { RenderHole } from "./RenderModel";
import type { Theme } from "./themes";

/**
 * Renderer core: turns a RenderHole + Theme into SVG element descriptions.
 * Both the React component (web UI) and the string serializer (public API)
 * consume this, so the two outputs can never drift apart.
 *
 * Layers: base (background + corridor rough), clipped (features + distance
 * arcs, clipped to the corridor so neighbouring holes never show), overlay
 * (labels, drawn unclipped).
 */

export interface SvgElement {
  tag: "rect" | "path" | "text";
  attrs: Record<string, string | number | undefined>;
  /** Text content for <text> elements. */
  content?: string;
}

export interface SvgDoc {
  viewBox: string;
  /** Corridor clip; absent when the hole has no buffered corridor. */
  clip?: { id: string; d: string };
  base: SvgElement[];
  clipped: SvgElement[];
  overlay: SvgElement[];
}

/** Vertical stacking of the top label block (relative to the green anchor);
 *  the compiler reserves matching headroom above the corridor. */
function offsetForRole(role: "hole" | "par" | "distance" | "arc"): number {
  switch (role) {
    case "hole":
      return -56;
    case "par":
      return -40;
    case "distance":
      return -27;
    default:
      return 0;
  }
}

export function buildSvgElements(
  hole: RenderHole,
  theme: Theme,
  selectedTee?: string | null
): SvgDoc {
  const [minX, minY, w, h] = hole.viewBox;
  const span = Math.max(w, h);
  // Unit multiplier: theme values are tuned for a ~400m span.
  const k = span / 400;

  const base: SvgElement[] = [
    {
      tag: "rect",
      attrs: { x: minX, y: minY, width: w, height: h, fill: theme.background },
    },
  ];

  const clip = hole.clip
    ? { id: `oc-${theme.id}-h${hole.number}`, d: hole.clip }
    : undefined;

  if (clip) {
    // The corridor itself is the rough base layer.
    base.push({
      tag: "path",
      attrs: {
        d: clip.d,
        fill: theme.corridor,
        stroke: theme.background,
        "stroke-width": 1.2 * k,
        "stroke-linejoin": "round",
      },
    });
  }

  const clipped: SvgElement[] = [];

  for (const f of hole.features) {
    const s = theme.features[f.kind] ?? {};
    const isSelectedTee =
      f.kind === "tee" && selectedTee != null && f.label === selectedTee;
    clipped.push({
      tag: "path",
      attrs: {
        d: f.d,
        fill: f.closed ? (s.fill ?? "none") : "none",
        stroke: isSelectedTee ? theme.highlight : (s.stroke ?? "none"),
        "stroke-width": isSelectedTee
          ? Math.max(s.strokeWidth ?? 1, 2) * k
          : s.strokeWidth != null
            ? s.strokeWidth * k
            : undefined,
        "stroke-dasharray": s.dash
          ? s.dash
              .split(" ")
              .map((n) => Number(n) * k)
              .join(" ")
          : undefined,
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
        opacity: s.opacity ?? 1,
      },
    });
  }

  // Distance arcs above features, below labels.
  for (const arc of hole.arcs) {
    clipped.push({
      tag: "path",
      attrs: {
        d: arc.d,
        fill: "none",
        stroke: theme.arc.stroke,
        "stroke-width": (theme.arc.strokeWidth ?? 1) * k,
        "stroke-dasharray": theme.arc.dash
          ? theme.arc.dash
              .split(" ")
              .map((n) => Number(n) * k)
              .join(" ")
          : undefined,
        opacity: theme.arc.opacity ?? 1,
      },
    });
  }

  const overlay: SvgElement[] = [];

  for (const arc of hole.arcs) {
    const ls = theme.labels.arc;
    overlay.push({
      tag: "text",
      attrs: {
        x: arc.x,
        y: arc.y - 3 * k,
        "font-size": ls.fontSize * k,
        "font-weight": ls.fontWeight,
        fill: ls.fill,
        stroke: ls.stroke,
        "stroke-width": ls.strokeWidth ? ls.strokeWidth * k : undefined,
        "paint-order": "stroke",
        "text-anchor": "middle",
        "font-family": "system-ui, sans-serif",
      },
      content: arc.label,
    });
  }

  for (const l of hole.labels) {
    const ls = theme.labels[l.role];
    overlay.push({
      tag: "text",
      attrs: {
        x: l.x,
        y: l.y + offsetForRole(l.role) * k,
        "font-size": ls.fontSize * k,
        "font-weight": ls.fontWeight,
        fill: ls.fill,
        stroke: ls.stroke,
        "stroke-width": ls.strokeWidth ? ls.strokeWidth * k : undefined,
        "paint-order": "stroke",
        "text-anchor": "middle",
        "font-family": "system-ui, sans-serif",
      },
      content: l.text,
    });
  }

  return {
    viewBox: `${minX} ${minY} ${w} ${h}`,
    clip,
    base,
    clipped,
    overlay,
  };
}
