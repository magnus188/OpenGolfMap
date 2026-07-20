import type { RenderHole } from "./RenderModel";
import type { Theme } from "./themes";

/**
 * Renderer core: turns a RenderHole + Theme into SVG element descriptions.
 * Both the React component (web UI) and the string serializer (public API)
 * consume this, so the two outputs can never drift apart.
 *
 * Layers: base (background + corridor rough), clipped (features + distance
 * arcs, clipped to the corridor so neighbouring holes never show), overlay
 * (labels and the pin flag, drawn unclipped so a big flag on a small green
 * never gets sliced by the corridor edge).
 */

export interface SvgElement {
  tag: "rect" | "path" | "text" | "circle" | "line";
  attrs: Record<string, string | number | undefined>;
  /** Text content for <text> elements. */
  content?: string;
}

/** A texture tile resolved to a concrete <pattern> def for one hole. */
export interface SvgPattern {
  id: string;
  width: number;
  height: number;
  /** patternTransform value (scales theme units to hole units). */
  transform: string;
  elements: SvgElement[];
}

/** A gradient resolved to a concrete <linearGradient>/<radialGradient> def. */
export interface SvgGradient {
  id: string;
  type: "linear" | "radial";
  stops: { offset: number; color: string; opacity?: number }[];
}

export interface SvgDoc {
  viewBox: string;
  /** Corridor clip; absent when the hole has no buffered corridor. */
  clip?: { id: string; d: string };
  /** Texture tiles referenced by base/clipped elements. */
  patterns: SvgPattern[];
  /** Gradients referenced by base/clipped elements. */
  gradients: SvgGradient[];
  base: SvgElement[];
  clipped: SvgElement[];
  overlay: SvgElement[];
}

/** Flattened ellipse as a filled path (SvgElement has no <ellipse> tag). */
function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  return (
    `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${rx * 2} 0 ` +
    `a ${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`
  );
}

/**
 * A big, stylised pin flag (pole + windswept pennant + ground shadow),
 * drawn directly rather than filled from a single path — a flat one-colour
 * silhouette can't carry a white pole and a red pennant at once. Sized off
 * the hole's own `k` scale, same as every other theme dimension, so it
 * stays legible from a 100-yard par 3 to a 600-yard par 5.
 */
function buildPinIcon(x: number, y: number, k: number, theme: Theme): SvgElement[] {
  const s = theme.features.pin ?? {};
  const flagFill = s.fill ?? "#e5322e";
  const flagStroke = s.stroke ?? "#ffffff";
  const flagStrokeWidth = (s.strokeWidth ?? 0.9) * 1.3 * k;
  const poleColor = s.poleColor ?? s.stroke ?? "#ffffff";

  // Pole height is capped well below the yardage label that sits above the
  // green (offsetForRole("distance") = -27 theme units): tall enough eats
  // into that label's halo regardless of clipping. Width is free to be
  // generous instead — it never competes with the label stack.
  const poleTopY = y - 20 * k;
  const flagBottomY = y - 10 * k;
  const flagLen = 16 * k;
  const tipY = poleTopY + (flagBottomY - poleTopY) * 0.55;

  return [
    {
      tag: "path",
      attrs: {
        d: ellipsePath(x, y + 0.8 * k, 3.2 * k, 1.3 * k),
        fill: "rgba(0,0,0,0.2)",
      },
    },
    {
      tag: "line",
      attrs: {
        x1: x,
        y1: y,
        x2: x,
        y2: poleTopY,
        stroke: poleColor,
        "stroke-width": 1.4 * k,
        "stroke-linecap": "round",
      },
    },
    {
      tag: "path",
      attrs: {
        // A slight inward bow on the flying edge (tip -> bottom attach)
        // reads as cloth catching the wind without risking a Bezier
        // control point that overshoots the pole and looks clipped.
        d:
          `M ${x} ${poleTopY} L ${x + flagLen} ${tipY} ` +
          `Q ${x + flagLen * 0.7} ${tipY + (flagBottomY - tipY) * 0.4} ${x} ${flagBottomY} Z`,
        fill: flagFill,
        stroke: flagStroke,
        "stroke-width": flagStrokeWidth,
        "stroke-linejoin": "round",
      },
    },
    {
      tag: "circle",
      attrs: { cx: x, cy: poleTopY, r: 1.4 * k, fill: poleColor, stroke: flagStroke, "stroke-width": 0.55 * k },
    },
  ];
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

  // Texture tiles are shared theme data; each hole materializes only the ones
  // it uses, under ids unique to this hole (inline SVGs share one DOM).
  const patterns: SvgPattern[] = [];
  const patternUrl = (name: string | undefined): string | undefined => {
    if (!name) return undefined;
    const spec = theme.patterns?.find((p) => p.id === name);
    if (!spec) return undefined;
    const id = `oc-${theme.id}-h${hole.number}-${spec.id}`;
    if (!patterns.some((p) => p.id === id)) {
      patterns.push({
        id,
        width: spec.width,
        height: spec.height,
        transform: `scale(${k})${spec.rotate ? ` rotate(${spec.rotate})` : ""}`,
        elements: spec.elements.map((el) => ({ tag: el.tag, attrs: el.attrs })),
      });
    }
    return `url(#${id})`;
  };

  // Gradients need no per-hole transform (objectBoundingBox units adapt to
  // each shape automatically), but ids still get a per-hole suffix so
  // multiple inline hole SVGs on one page never collide.
  const gradients: SvgGradient[] = [];
  const gradientUrl = (name: string | undefined): string | undefined => {
    if (!name) return undefined;
    const spec = theme.gradients?.find((g) => g.id === name);
    if (!spec) return undefined;
    const id = `oc-${theme.id}-h${hole.number}-${spec.id}`;
    if (!gradients.some((g) => g.id === id)) {
      gradients.push({ id, type: spec.type, stops: spec.stops });
    }
    return `url(#${id})`;
  };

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
    const corridorTexture = patternUrl(theme.corridorTexture);
    if (corridorTexture) {
      base.push({ tag: "path", attrs: { d: clip.d, fill: corridorTexture } });
    }
  }

  const clipped: SvgElement[] = [];
  // The flag stands taller than the corridor buffer around small/tight
  // greens, so it's drawn unclipped (like the labels) rather than inside
  // the corridor clip-path — otherwise its pole and pennant get sliced off
  // wherever the corridor edge happens to pass close to the green.
  const pinIcon: SvgElement[] = [];

  for (const f of hole.features) {
    if (f.kind === "pin" && f.anchor) {
      pinIcon.push(...buildPinIcon(f.anchor.x, f.anchor.y, k, theme));
      continue;
    }

    const s = theme.features[f.kind] ?? {};
    const isSelectedTee =
      f.kind === "tee" && selectedTee != null && f.label === selectedTee;
    clipped.push({
      tag: "path",
      attrs: {
        d: f.d,
        fill: f.closed ? (gradientUrl(s.gradient) ?? s.fill ?? "none") : "none",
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

    // Texture sits between this feature's fill and anything drawn above it.
    if (f.closed && s.texture) {
      const url = patternUrl(s.texture);
      if (url) {
        clipped.push({
          tag: "path",
          attrs: { d: f.d, fill: url, opacity: s.opacity ?? 1 },
        });
      }
    }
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

  // Drawn before the text labels so a tight layout favours label legibility
  // over the flag where the two overlap.
  const overlay: SvgElement[] = [...pinIcon];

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
    patterns,
    gradients,
    base,
    clipped,
    overlay,
  };
}
