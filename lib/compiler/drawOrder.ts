import type { GolfKind } from "@/lib/opencourse/schema";

/**
 * Back-to-front draw order (lower = drawn first / underneath).
 * rough < wood < water < fairway < bunker < green < path < tee < hole_line < pin
 * Paths (cart paths / roads) sit on top of all turf so they stay visible
 * where they cross a fairway or skirt a green.
 */
const ORDER: Record<GolfKind, number> = {
  rough: 0,
  wood: 1,
  water: 2,
  fairway: 3,
  bunker: 4,
  green: 5,
  path: 6,
  tee: 7,
  hole_line: 8,
  pin: 9,
};

export function drawRank(kind: GolfKind): number {
  return ORDER[kind] ?? 0;
}

export function compareDrawOrder(a: GolfKind, b: GolfKind): number {
  return drawRank(a) - drawRank(b);
}
