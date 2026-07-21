import type { GolfKind } from "./schema";

/**
 * Max distance (metres) a feature may sit from its hole's play-line or green
 * before it is treated as off-hole clutter. These values intentionally favour
 * clean rendered hole graphics over keeping every nearby OSM object.
 */
export const CORRIDOR_OUTLIER_CAPS: Partial<Record<GolfKind, number>> = {
  tee: 80,
  pin: 80,
  bunker: 80,
  fairway: 95,
  rough: 110,
  wood: 110,
  water: 130,
  path: 110,
};

/** Max sideways distance from a tee box to the tee-to-green axis. */
export const TEE_LATERAL_CAP_METERS = 25;

/** Kinds worth considering when reporting unassigned source golf features. */
export const UNASSIGNED_WARNING_KINDS = new Set<GolfKind>([
  "green",
  "tee",
  "fairway",
  "bunker",
  "rough",
  "water",
  "pin",
]);
