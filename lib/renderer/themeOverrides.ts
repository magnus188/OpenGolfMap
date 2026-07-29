import type { GolfKind } from "@/lib/opencourse/schema";
import type { Theme } from "./themes";

export const THEME_COLOR_KEYS = [
  "background",
  "rough",
  "fairway",
  "green",
  "tee",
  "bunker",
  "water",
  "trees",
  "path",
  "holeLine",
  "pin",
  "text",
  "textHalo",
  "distanceArc",
  "distanceBadge",
  "distanceText",
  "highlight",
] as const;

export type ThemeColorKey = (typeof THEME_COLOR_KEYS)[number];
export type ThemeColorOverrides = Partial<Record<ThemeColorKey, string>>;
export type ThemeColorPalette = Record<ThemeColorKey, string>;

export const HEX_COLOR_PATTERN =
  /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function featurePaint(
  theme: Theme,
  kind: GolfKind,
  property: "fill" | "stroke",
  fallback: string
): string {
  return theme.features[kind][property] ?? fallback;
}

/** A flat semantic palette suitable for API clients and colour-picker UIs. */
export function themeColorPalette(theme: Theme): ThemeColorPalette {
  const firstTone =
    theme.distanceMarker.tones["100"] ?? theme.distanceMarker.fallback;
  return {
    background: theme.background,
    rough: theme.corridor,
    fairway: featurePaint(theme, "fairway", "fill", theme.corridor),
    green: featurePaint(theme, "green", "fill", "#7dbb55"),
    tee: featurePaint(theme, "tee", "fill", "#4f7c35"),
    bunker: featurePaint(theme, "bunker", "fill", "#e8d29a"),
    water: featurePaint(theme, "water", "fill", "#4aa8d8"),
    trees: featurePaint(theme, "wood", "fill", "#315f2f"),
    path: featurePaint(theme, "path", "stroke", "#a9a9a2"),
    holeLine: featurePaint(theme, "hole_line", "stroke", "#ffffff"),
    pin: featurePaint(theme, "pin", "fill", "#e5322e"),
    text: theme.labels.hole.fill,
    textHalo: theme.labels.hole.stroke ?? theme.background,
    distanceArc: firstTone.arc,
    distanceBadge: firstTone.fill,
    distanceText: firstTone.text,
    highlight: theme.highlight,
  };
}

function flatFill(
  theme: Theme,
  kind: GolfKind,
  color: string | undefined
) {
  const base = theme.features[kind];
  return color
    ? { ...base, fill: color, gradient: undefined, texture: undefined }
    : base;
}

/**
 * Apply a small semantic colour layer to any preset without mutating it.
 * Overridden filled features intentionally become flat colours so gradients
 * and texture tiles cannot hide the user's chosen value.
 */
export function applyThemeColorOverrides(
  base: Theme,
  colors: ThemeColorOverrides = {}
): Theme {
  if (Object.keys(colors).length === 0) return base;

  const features = {
    ...base.features,
    rough: flatFill(base, "rough", colors.rough),
    fairway: flatFill(base, "fairway", colors.fairway),
    green: flatFill(base, "green", colors.green),
    tee: flatFill(base, "tee", colors.tee),
    bunker: flatFill(base, "bunker", colors.bunker),
    water: flatFill(base, "water", colors.water),
    wood: flatFill(base, "wood", colors.trees),
    pin: flatFill(base, "pin", colors.pin),
    path: colors.path
      ? { ...base.features.path, stroke: colors.path }
      : base.features.path,
    hole_line: colors.holeLine
      ? { ...base.features.hole_line, stroke: colors.holeLine }
      : base.features.hole_line,
  };

  const labels = Object.fromEntries(
    Object.entries(base.labels).map(([role, label]) => [
      role,
      {
        ...label,
        ...(colors.text ? { fill: colors.text } : {}),
        ...(colors.textHalo ? { stroke: colors.textHalo } : {}),
      },
    ])
  ) as Theme["labels"];

  const tones = Object.fromEntries(
    Object.entries(base.distanceMarker.tones).map(([distance, tone]) => [
      distance,
      {
        ...tone,
        ...(colors.distanceArc ? { arc: colors.distanceArc } : {}),
        ...(colors.distanceBadge ? { fill: colors.distanceBadge } : {}),
        ...(colors.distanceText
          ? { text: colors.distanceText, unitText: colors.distanceText }
          : {}),
      },
    ])
  );
  const fallback = {
    ...base.distanceMarker.fallback,
    ...(colors.distanceArc ? { arc: colors.distanceArc } : {}),
    ...(colors.distanceBadge ? { fill: colors.distanceBadge } : {}),
    ...(colors.distanceText
      ? { text: colors.distanceText, unitText: colors.distanceText }
      : {}),
  };

  return {
    ...base,
    id: `${base.id}-custom`,
    name: `${base.name} custom`,
    background: colors.background ?? base.background,
    corridor: colors.rough ?? base.corridor,
    corridorTexture: colors.rough ? undefined : base.corridorTexture,
    highlight: colors.highlight ?? base.highlight,
    arc: colors.distanceArc
      ? { ...base.arc, stroke: colors.distanceArc }
      : base.arc,
    distanceMarker: {
      ...base.distanceMarker,
      tones,
      fallback,
    },
    features,
    labels,
  };
}

/** CSS selectors embedded in SVGs for clients that recolour after fetching. */
export const SVG_THEME_CLASS_MAP: Record<ThemeColorKey, string> = {
  background: ".ogm-background",
  rough: ".ogm-rough",
  fairway: ".ogm-fairway",
  green: ".ogm-green",
  tee: ".ogm-tee",
  bunker: ".ogm-bunker",
  water: ".ogm-water",
  trees: ".ogm-wood",
  path: ".ogm-path",
  holeLine: ".ogm-hole_line",
  pin: ".ogm-pin-flag",
  text: ".ogm-label",
  textHalo: ".ogm-label",
  distanceArc: ".ogm-distance-arc",
  distanceBadge: ".ogm-distance-marker",
  distanceText: ".ogm-distance-marker-value, .ogm-distance-marker-unit",
  highlight: ".ogm-tee[data-selected='true']",
};
