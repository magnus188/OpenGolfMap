import type { GolfKind } from "@/lib/opencourse/schema";

/**
 * Back-to-front draw order (lower = drawn first / underneath).
 * rough < wood < water < fairway < bunker < green < tee < hole_line < pin
 */
const ORDER: Record<GolfKind, number> = {
  rough: 0,
  wood: 1,
  water: 2,
  path: 3,
  fairway: 4,
  bunker: 5,
  green: 6,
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
