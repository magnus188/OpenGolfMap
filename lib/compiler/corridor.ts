import * as turf from "@turf/turf";
import type { Feature, Geometry, MultiPolygon, Polygon } from "geojson";
import type { GolfKind, GolfProps } from "@/lib/opencourse/schema";

/**
 * The corridor is the union of buffers around the hole's own playing features.
 * Rendering clips to it, so neighbouring holes' geometry never appears — the
 * approach every polished golf app takes.
 */

/** Buffer radius (metres) contributed by each feature kind. */
const BUFFER_M: Partial<Record<GolfKind, number>> = {
  hole_line: 42,
  fairway: 20,
  green: 26,
  tee: 16,
  bunker: 12,
};

export function buildCorridor(
  features: Feature<Geometry, GolfProps>[]
): Feature<Polygon | MultiPolygon> | null {
  const parts: Feature<Polygon | MultiPolygon>[] = [];
  for (const f of features) {
    const radius = BUFFER_M[f.properties.kind];
    if (radius == null) continue;
    try {
      const buf = turf.buffer(f as Feature, radius, { units: "meters" });
      if (buf) parts.push(buf as Feature<Polygon | MultiPolygon>);
    } catch {
      // Skip unbufferable geometry.
    }
  }
  if (parts.length === 0) return null;

  let acc = parts[0];
  for (let i = 1; i < parts.length; i++) {
    try {
      const merged = turf.union(turf.featureCollection([acc, parts[i]]));
      if (merged) acc = merged as Feature<Polygon | MultiPolygon>;
    } catch {
      // Keep what we have; a failed union just loses one buffer.
    }
  }
  return acc;
}
