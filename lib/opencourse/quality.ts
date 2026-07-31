import type { GolfKind, OpenCourse } from "./schema";

/**
 * Per-hole completeness report. Tells API consumers what a course's data
 * actually contains — and (later) drives AI gap-filling.
 */

export interface HoleQuality {
  hole: number;
  par?: number;
  /** The essentials for the default course rendering. */
  hasGreen: boolean;
  hasTee: boolean;
  hasFairway: boolean;
  hasHoleLine: boolean;
  /** Has enough mapped geometry to give the renderer a stable direction. */
  hasReliableOrientation: boolean;
  /** Feature kinds present on this hole with counts. */
  counts: Partial<Record<GolfKind, number>>;
  /** Kinds a renderer would want that are missing. */
  missing: GolfKind[];
  /** Feature provenance breakdown. */
  sources: { osm: number; ai: number };
}

export interface CourseQuality {
  slug: string;
  name: string;
  holes: HoleQuality[];
  totals: {
    holes: number;
    features: number;
    unassignedFeatures: number;
    holesComplete: number; // every essential feature is present
    holesMissingGreen: number;
    holesMissingHoleLine: number;
  };
  /** 0–100 heuristic: share of essential slots filled across holes. */
  score: number;
  attribution: string;
}

const ESSENTIALS: GolfKind[] = ["green", "tee", "fairway", "hole_line"];

export function courseQuality(course: OpenCourse): CourseQuality {
  const byHole = new Map<number, Partial<Record<GolfKind, number>>>();
  const srcByHole = new Map<number, { osm: number; ai: number }>();
  let unassigned = 0;

  for (const f of course.features.features) {
    const h = f.properties.hole;
    if (h == null) {
      unassigned++;
      continue;
    }
    const counts = byHole.get(h) ?? {};
    counts[f.properties.kind] = (counts[f.properties.kind] ?? 0) + 1;
    byHole.set(h, counts);

    const src = srcByHole.get(h) ?? { osm: 0, ai: 0 };
    if (f.properties.source === "ai") src.ai++;
    else src.osm++;
    srcByHole.set(h, src);
  }

  const parByHole = new Map(course.holes.map((h) => [h.number, h.par]));
  const numbers = [
    ...new Set([...byHole.keys(), ...course.holes.map((h) => h.number)]),
  ].sort((a, b) => a - b);

  const holes: HoleQuality[] = numbers.map((n) => {
    const counts = byHole.get(n) ?? {};
    const missing = ESSENTIALS.filter((k) => !counts[k]);
    return {
      hole: n,
      par: parByHole.get(n),
      hasGreen: !!counts.green,
      hasTee: !!counts.tee,
      hasFairway: !!counts.fairway,
      hasHoleLine: !!counts.hole_line,
      hasReliableOrientation:
        !!counts.green && (!!counts.tee || !!counts.hole_line),
      counts,
      missing,
      sources: srcByHole.get(n) ?? { osm: 0, ai: 0 },
    };
  });

  const filled = holes.reduce(
    (acc, h) => acc + (ESSENTIALS.length - h.missing.length),
    0
  );
  const possible = holes.length * ESSENTIALS.length;

  return {
    slug: course.slug,
    name: course.name,
    holes,
    totals: {
      holes: holes.length,
      features: course.features.features.length,
      unassignedFeatures: unassigned,
      holesComplete: holes.filter(
        (h) => h.hasGreen && h.hasTee && h.hasFairway && h.hasHoleLine
      ).length,
      holesMissingGreen: holes.filter((h) => !h.hasGreen).length,
      holesMissingHoleLine: holes.filter((h) => !h.hasHoleLine).length,
    },
    score: possible ? Math.round((filled / possible) * 100) : 0,
    attribution: course.metadata.attribution,
  };
}
