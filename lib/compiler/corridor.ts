import * as turf from "@turf/turf";
import type { Feature, Geometry, MultiPolygon, Polygon } from "geojson";
import type { GolfKind, GolfProps } from "@/lib/opencourse/schema";

/**
 * The corridor is the union of modest buffers around the hole's own playing
 * features. The play line provides continuity, while the mapped playing
 * surfaces and hazards shape the silhouette so it does not become a uniform
 * capsule around every hole. Broad context polygons such as course woodland
 * stay clipped inside the corridor instead of expanding the hole's frame.
 */

/** Buffer radius (metres) contributed by each feature kind. */
const BUFFER_M: Partial<Record<GolfKind, number>> = {
  hole_line: 18,
  fairway: 12,
  green: 18,
  tee: 12,
  bunker: 8,
};

export function buildCorridor(
  features: Feature<Geometry, GolfProps>[]
): Feature<Polygon | MultiPolygon> | null {
  const parts: Feature<Polygon | MultiPolygon>[] = [];
  for (const f of features) {
    const radius = BUFFER_M[f.properties.kind];
    if (radius == null) continue;
    try {
      const buf = turf.buffer(f as Feature, radius, { units: "meters", steps: 10 });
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
