import * as turf from "@turf/turf";
import type { Feature, FeatureCollection, Geometry, LineString } from "geojson";
import { osmIdOf } from "@/lib/osm/toGeoJSON";
import { isUsableGeometry } from "./geometry";
import {
  CORRIDOR_OUTLIER_CAPS,
  TEE_LATERAL_CAP_METERS,
} from "./assignmentRules";
import {
  holeNumberFromHoleLineTags,
  holeRefFromFeatureTags,
} from "./holeTags";
import type {
  FeatureOverride,
  GolfKind,
  GolfProps,
  Hole,
  OpenCourse,
} from "./schema";

/**
 * Apply manual corrections to a feature list: reclassify, reassign, or drop.
 * Used both on re-import (mergeOsm) and when the editor saves an override.
 */
export function applyOverrides(
  features: Feature<Geometry, GolfProps>[],
  overrides: Record<string, FeatureOverride> | undefined
): Feature<Geometry, GolfProps>[] {
  if (!overrides) return features;
  const out: Feature<Geometry, GolfProps>[] = [];
  for (const f of features) {
    const ov = f.properties.osmId ? overrides[f.properties.osmId] : undefined;
    if (!ov) {
      out.push(f);
      continue;
    }
    if (ov.hidden) continue;
    if (ov.kind !== undefined) f.properties.kind = ov.kind;
    if (ov.hole !== undefined) f.properties.hole = ov.hole ?? undefined;
    out.push(f);
  }
  return out;
}

type Tags = Record<string, string>;

/** Map OSM tags to a GolfKind, or null to drop the feature. */
export function classify(tags: Tags | undefined): GolfKind | null {
  if (!tags) return null;
  const golf = tags.golf;
  if (golf) {
    switch (golf) {
      case "green":
        return "green";
      case "fairway":
        return "fairway";
      case "bunker":
        return "bunker";
      case "tee":
        return "tee";
      case "rough":
        return "rough";
      case "water_hazard":
      case "lateral_water_hazard":
        return "water";
      case "hole":
        return "hole_line";
      case "pin":
        return "pin";
      default:
        return null; // driving_range, clubhouse, cartpath, etc.
    }
  }
  if (tags.natural === "water") return "water";
  if (tags.natural === "wood") return "wood";
  if (tags.highway === "path") return "path";
  return null;
}

interface HoleAnchor {
  number: number;
  line: Feature<Geometry>;
}

/** Distance in metres from a feature's representative point to a hole line. */
function distanceToLine(f: Feature<Geometry>, line: Feature<Geometry>): number {
  try {
    const point = turf.pointOnFeature(f);
    if (line.geometry.type === "LineString") {
      return turf.pointToLineDistance(point, line as Feature<LineString>, {
        units: "meters",
      });
    }
    return turf.distance(point, turf.pointOnFeature(line), { units: "meters" });
  } catch {
    return Infinity;
  }
}

function safeLength(f: Feature<Geometry>): number {
  try {
    return turf.length(f as Feature, { units: "meters" });
  } catch {
    return 0;
  }
}

type LngLat = [number, number];

function centroidLngLat(f: Feature<Geometry>): LngLat | null {
  try {
    return turf.centroid(f as Feature).geometry.coordinates as LngLat;
  } catch {
    return null;
  }
}

/** First and last vertices of a hole play line (tee end / green end). */
function endpointsOf(line: Feature<Geometry>): LngLat[] {
  if (line.geometry.type === "LineString") {
    const c = line.geometry.coordinates;
    return c.length >= 2 ? [c[0] as LngLat, c[c.length - 1] as LngLat] : [];
  }
  return [];
}

function firstSegmentOf(line: Feature<Geometry>): LngLat[] {
  if (line.geometry.type !== "LineString") return [];
  const c = line.geometry.coordinates;
  return c.length >= 2 ? [c[0] as LngLat, c[1] as LngLat] : [];
}

function metersBetween(a: LngLat, b: LngLat): number {
  return turf.distance(turf.point(a), turf.point(b), { units: "meters" });
}

function projectLocal(point: LngLat, origin: LngLat): [number, number] {
  const earthRadiusM = 6_378_137;
  const deg2rad = Math.PI / 180;
  const cosLat = Math.cos(origin[1] * deg2rad);
  return [
    (point[0] - origin[0]) * deg2rad * earthRadiusM * cosLat,
    (point[1] - origin[1]) * deg2rad * earthRadiusM,
  ];
}

function pointToAxisDistanceMeters(
  point: LngLat,
  start: LngLat,
  next: LngLat
): number {
  const [px, py] = projectLocal(point, start);
  const [nx, ny] = projectLocal(next, start);
  const len = Math.hypot(nx, ny);
  if (len < 1) return metersBetween(point, start);
  return Math.abs(px * ny - py * nx) / len;
}

const ASSIGN_THRESHOLD_METERS = 250;
/** A green must sit within this distance of a hole-line endpoint to match it. */
const GREEN_MATCH_CAP_METERS = 220;
/** Radius for attaching features to a green when clustering without lines.
 *  Measured from the green centroid to the feature's nearest vertex. */
const CLUSTER_RADIUS_METERS = 120;
/** Large untagged natural areas are course context, not one-hole features. */
const BROAD_CONTEXT_AREA_M2 = 20_000;

function isBroadContextFeature(f: Feature<Geometry, GolfProps>): boolean {
  if (f.properties.kind !== "wood" && f.properties.kind !== "water") return false;
  if (f.properties.tags?.golf != null) return false;
  try {
    return turf.area(f as Feature) > BROAD_CONTEXT_AREA_M2;
  } catch {
    return false;
  }
}

/** Min distance (m) from any vertex of a feature to a point. Long polygons
 *  (fairways) have misleading centroids; the nearest edge is what matters. */
function minVertexDistance(f: Feature<Geometry>, pt: LngLat): number {
  let best = Infinity;
  const walk = (a: unknown): void => {
    if (Array.isArray(a) && typeof a[0] === "number") {
      const d = metersBetween([a[0] as number, a[1] as number], pt);
      if (d < best) best = d;
    } else if (Array.isArray(a)) {
      for (const x of a) walk(x);
    }
  };
  const geom = f.geometry as { coordinates?: unknown };
  if (geom.coordinates) walk(geom.coordinates);
  return best;
}

/**
 * Match greens to holes with a stable matching (Gale-Shapley, holes propose).
 * Unlike a per-pair greedy, this guarantees every hole with any green in range
 * ends up with one when greens outnumber holes — so a shared clubhouse green
 * claimed by a neighbour no longer strands an adjacent hole (e.g. Augusta 9).
 */
function matchGreensToHoles(
  greens: Feature<Geometry, GolfProps>[],
  anchors: HoleAnchor[]
): void {
  // Greens/holes already paired by tag are fixed; only match the leftovers.
  const greened = new Set(
    greens.filter((g) => g.properties.hole != null).map((g) => g.properties.hole)
  );
  const pool = greens.filter((g) => g.properties.hole == null);
  const openAnchors = anchors.filter((a) => !greened.has(a.number));

  // Each hole's greens, preferred nearest-first, within cap.
  const prefs = new Map<number, { green: Feature<Geometry, GolfProps>; dist: number }[]>();
  for (const a of openAnchors) {
    const eps = endpointsOf(a.line);
    const list: { green: Feature<Geometry, GolfProps>; dist: number }[] = [];
    for (const g of pool) {
      const gc = centroidLngLat(g);
      if (!gc) continue;
      let d = Infinity;
      for (const ep of eps) d = Math.min(d, metersBetween(gc, ep));
      if (d <= GREEN_MATCH_CAP_METERS) list.push({ green: g, dist: d });
    }
    list.sort((x, y) => x.dist - y.dist);
    prefs.set(a.number, list);
  }

  const greenMatch = new Map<
    Feature<Geometry, GolfProps>,
    { hole: number; dist: number }
  >();
  const nextIdx = new Map<number, number>();
  const free = openAnchors.map((a) => a.number).filter((h) => (prefs.get(h) ?? []).length > 0);

  while (free.length) {
    const hole = free.shift()!;
    const list = prefs.get(hole)!;
    const idx = nextIdx.get(hole) ?? 0;
    if (idx >= list.length) continue; // no green left to try
    nextIdx.set(hole, idx + 1);
    const { green, dist } = list[idx];
    const cur = greenMatch.get(green);
    if (!cur) {
      greenMatch.set(green, { hole, dist });
    } else if (dist < cur.dist) {
      greenMatch.set(green, { hole, dist });
      free.push(cur.hole); // bumped hole re-proposes
    } else {
      free.push(hole); // rejected; try next preference
    }
  }

  for (const [green, { hole }] of greenMatch) green.properties.hole = hole;
}

/**
 * Assign features when hole play-lines exist. Greens are stably matched to holes
 * (one each); unmatched greens (practice/Par-3) are left off-map. Remaining
 * features attach to the nearest hole line.
 */
function assignWithHoleLines(
  classified: Feature<Geometry, GolfProps>[],
  greens: Feature<Geometry, GolfProps>[],
  anchors: HoleAnchor[]
): void {
  matchGreensToHoles(greens, anchors);

  // Fallback: a hole whose play-line is drawn short can end up with no green in
  // the primary cap. Give any such hole its nearest still-unclaimed green within
  // a wider cap so no hole renders green-less.
  const FALLBACK_CAP_METERS = 400;
  const holesWithGreen = new Set(
    greens.filter((g) => g.properties.hole != null).map((g) => g.properties.hole)
  );
  for (const a of anchors) {
    if (holesWithGreen.has(a.number)) continue;
    const eps = endpointsOf(a.line);
    let best: { green: Feature<Geometry, GolfProps>; dist: number } | null = null;
    for (const g of greens) {
      if (g.properties.hole != null) continue;
      const gc = centroidLngLat(g);
      if (!gc) continue;
      let d = Infinity;
      for (const ep of eps) d = Math.min(d, metersBetween(gc, ep));
      if (!best || d < best.dist) best = { green: g, dist: d };
    }
    if (best && best.dist <= FALLBACK_CAP_METERS) {
      best.green.properties.hole = a.number;
      holesWithGreen.add(a.number);
    }
  }

  for (const f of classified) {
    if (f.properties.hole != null) continue;
    if (f.properties.kind === "green") continue; // unmatched greens stay off-map
    if (f.properties.kind === "hole_line") continue; // unnumbered play-lines are not neighbouring-hole features
    if (isBroadContextFeature(f)) continue;
    let best: { hole: number; dist: number } | null = null;
    for (const a of anchors) {
      const d = distanceToLine(f, a.line);
      if (!best || d < best.dist) best = { hole: a.number, dist: d };
    }
    if (best && best.dist <= ASSIGN_THRESHOLD_METERS) f.properties.hole = best.hole;
  }
}

/**
 * Max distance (metres) a feature may sit from its hole's play-line — or from
 * the hole's green, whichever is nearer — before we consider it misassigned.
 * Catches two clutter sources: loose spatial matches near the threshold, and
 * tag collisions (e.g. Augusta's separate Par-3 course also tags `ref=1`, so
 * its tees/pins land on main-course hole 1 despite being 200m+ away).
 * Greens and hole lines are exempt: green choice is handled by the stable
 * matching + dedupe, and the line *is* the reference.
 */
function pruneCorridorOutliers(
  classified: Feature<Geometry, GolfProps>[],
  anchors: HoleAnchor[]
): void {
  const lineByHole = new Map(anchors.map((a) => [a.number, a.line]));
  const greenByHole = new Map<number, LngLat>();
  for (const f of classified) {
    if (f.properties.kind === "green" && f.properties.hole != null) {
      const c = centroidLngLat(f);
      if (c) greenByHole.set(f.properties.hole, c);
    }
  }

  // Tee end / green end of each hole's play-line (drawn tee -> green in OSM).
  const startByHole = new Map<number, LngLat>();
  const endByHole = new Map<number, LngLat>();
  for (const a of anchors) {
    const eps = endpointsOf(a.line);
    if (eps.length === 2) {
      startByHole.set(a.number, eps[0]);
      endByHole.set(a.number, eps[1]);
    }
  }

  /** Distance from a feature to the relevant part of hole h, per feature kind:
   *  tees anchor to the line start, pins to the line end / green, everything
   *  else to the corridor (whole line) or the green. */
  const distFor = (f: Feature<Geometry, GolfProps>, h: number): number => {
    const fc = centroidLngLat(f);
    if (!fc) return Infinity;
    const kind = f.properties.kind;
    if (kind === "tee") {
      const s = startByHole.get(h);
      const line = lineByHole.get(h);
      const firstSegment = line ? firstSegmentOf(line) : [];
      if (
        s &&
        firstSegment.length === 2 &&
        pointToAxisDistanceMeters(fc, firstSegment[0], firstSegment[1]) >
          TEE_LATERAL_CAP_METERS
      ) {
        return Infinity;
      }
      return s ? metersBetween(fc, s) : distanceToLine(f, lineByHole.get(h)!);
    }
    if (kind === "pin") {
      let d = Infinity;
      const e = endByHole.get(h);
      if (e) d = metersBetween(fc, e);
      const g = greenByHole.get(h);
      if (g) d = Math.min(d, metersBetween(fc, g));
      return d;
    }
    let d = distanceToLine(f, lineByHole.get(h)!);
    // A short-drawn play-line can leave greenside features far from the line;
    // being close to the hole's green is equally valid.
    const g = greenByHole.get(h);
    if (g) d = Math.min(d, metersBetween(fc, g));
    return d;
  };

  const displaced: Feature<Geometry, GolfProps>[] = [];
  for (const f of classified) {
    const h = f.properties.hole;
    if (h == null) continue;
    const cap = CORRIDOR_OUTLIER_CAPS[f.properties.kind];
    if (cap == null) continue; // green / hole_line exempt
    if (!lineByHole.has(h)) continue;
    if (distFor(f, h) > cap) {
      f.properties.hole = undefined;
      displaced.push(f);
    }
  }

  // Displaced tees/pins often belong to the *adjacent* hole (the next tee box
  // sits beside the previous green). Reattach them to the nearest hole that
  // accepts them within the cap.
  for (const f of displaced) {
    const kind = f.properties.kind;
    if (kind !== "tee" && kind !== "pin") continue;
    const cap = CORRIDOR_OUTLIER_CAPS[kind]!;
    let best: { hole: number; dist: number } | null = null;
    for (const a of anchors) {
      const d = distFor(f, a.number);
      if (!best || d < best.dist) best = { hole: a.number, dist: d };
    }
    if (best && best.dist <= cap) f.properties.hole = best.hole;
  }
}

function safeArea(f: Feature<Geometry>): number {
  try {
    return turf.area(f as Feature);
  } catch {
    return 0;
  }
}

/**
 * A hole should have a single green. Where assignment produced several (a tagged
 * main green plus an overlapping practice/Par-3 green), keep the best one —
 * preferring an explicitly hole-tagged green, then the largest — and drop the
 * rest back to unassigned so they don't clutter the render.
 */
function dedupeGreensPerHole(classified: Feature<Geometry, GolfProps>[]): void {
  const byHole = new Map<number, Feature<Geometry, GolfProps>[]>();
  for (const f of classified) {
    if (f.properties.kind !== "green") continue;
    const h = f.properties.hole;
    if (h == null) continue;
    (byHole.get(h) ?? byHole.set(h, []).get(h)!).push(f);
  }
  const score = (f: Feature<Geometry, GolfProps>) => {
    const tagged = f.properties.tags && holeRefFromFeatureTags(f.properties.tags) != null;
    return (tagged ? 1e12 : 0) + safeArea(f);
  };
  for (const list of byHole.values()) {
    if (list.length < 2) continue;
    list.sort((a, b) => score(b) - score(a));
    for (let i = 1; i < list.length; i++) list[i].properties.hole = undefined;
  }
}

/** Greedy nearest-neighbour ordering of greens starting from the clubhouse. */
function orderGreens(
  greens: { feature: Feature<Geometry, GolfProps>; c: LngLat }[],
  start: LngLat
): { feature: Feature<Geometry, GolfProps>; c: LngLat }[] {
  const remaining = [...greens];
  const out: typeof greens = [];
  let cur = start;
  while (remaining.length) {
    let bi = 0;
    let bd = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = metersBetween(cur, remaining[i].c);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    const [next] = remaining.splice(bi, 1);
    out.push(next);
    cur = next.c;
  }
  return out;
}

/**
 * Cluster features into holes when no hole play-lines exist. Each green becomes
 * a hole (numbering inferred by walking greens nearest-neighbour from the
 * clubhouse); other features attach to their nearest green.
 */
function clusterWithoutHoleLines(
  origin: LngLat,
  classified: Feature<Geometry, GolfProps>[],
  greens: Feature<Geometry, GolfProps>[],
  holeMeta: Map<number, Hole>
): void {
  const withC = greens
    .map((feature) => ({ feature, c: centroidLngLat(feature) }))
    .filter((x): x is { feature: Feature<Geometry, GolfProps>; c: LngLat } => x.c != null);
  if (withC.length === 0) return;

  const ordered = orderGreens(withC, origin);
  const centroids: { hole: number; c: LngLat }[] = [];
  ordered.forEach((x, i) => {
    const number = i + 1;
    x.feature.properties.hole = number;
    holeMeta.set(number, { number, ref: String(number) });
    centroids.push({ hole: number, c: x.c });
  });

  for (const f of classified) {
    if (f.properties.kind === "green") continue;
    let best: { hole: number; dist: number } | null = null;
    for (const gc of centroids) {
      const d = minVertexDistance(f, gc.c);
      if (!best || d < best.dist) best = { hole: gc.hole, dist: d };
    }
    if (best && best.dist <= CLUSTER_RADIUS_METERS) f.properties.hole = best.hole;
  }
}

type OsmElement = NonNullable<
  NonNullable<OpenCourse["source"]["osm"]>["element"]
>;

/**
 * Find the course's own leisure=golf_course element in the raw OSM data (bbox
 * queries include it; it is dropped from features by classify). A bbox can
 * cover neighbouring courses, so prefer the polygon containing the course
 * location, then the largest.
 */
function detectCourseElement(
  osmGeo: FeatureCollection<Geometry, Record<string, unknown>>,
  location: { lat: number; lng: number }
): OsmElement | undefined {
  const point = turf.point([location.lng, location.lat]);
  let best: { el: OsmElement; area: number; contains: boolean } | null = null;
  for (const f of osmGeo.features) {
    const tags = (f.properties?.tags ?? f.properties) as Tags | undefined;
    if (tags?.leisure !== "golf_course") continue;
    const m = osmIdOf(f as Feature)?.match(/^(node|way|relation)\/(\d+)$/);
    if (!m) continue;
    let contains = false;
    try {
      contains = turf.booleanPointInPolygon(point, f as never);
    } catch {
      // Not a polygon (node / open way) — area + contains stay falsy.
    }
    const cand = {
      el: { type: m[1] as OsmElement["type"], id: Number(m[2]) },
      area: safeArea(f as Feature<Geometry>),
      contains,
    };
    if (
      !best ||
      (cand.contains && !best.contains) ||
      (cand.contains === best.contains && cand.area > best.area)
    ) {
      best = cand;
    }
  }
  return best?.el;
}

/**
 * Merge an OSM-derived GeoJSON FeatureCollection into an OpenCourse document.
 * Idempotent: re-running with the same OSM data replaces features/holes rather
 * than appending.
 */
export function mergeOsm(
  course: OpenCourse,
  osmGeo: FeatureCollection<Geometry, Record<string, unknown>>,
  bbox?: [number, number, number, number]
): OpenCourse {
  const classified: Feature<Geometry, GolfProps>[] = [];
  // Candidate hole lines, grouped by number. A bbox/area can contain more than
  // one hole with the same ref (e.g. a course plus its separate Par-3 course).
  // We keep the longest line per number as the canonical hole and drop the rest.
  interface Candidate {
    feature: Feature<Geometry, GolfProps>;
    tags: Tags;
    length: number;
  }
  const holeCandidates = new Map<number, Candidate[]>();

  for (const f of osmGeo.features) {
    if (!isUsableGeometry(f.geometry)) continue;
    const tags = (f.properties?.tags ??
      // osmtogeojson (non-flat) nests tags; also handle flat props.
      f.properties) as Tags | undefined;
    const kind = classify(tags);
    if (!kind) continue;

    const props: GolfProps = {
      kind,
      osmId: osmIdOf(f),
      tags: tags ? { ...tags } : undefined,
      source: "osm",
    };
    const feature: Feature<Geometry, GolfProps> = {
      type: "Feature",
      id: f.id,
      geometry: f.geometry,
      properties: props,
    };

    if (kind === "hole_line" && tags) {
      const number = holeNumberFromHoleLineTags(tags);
      if (number != null) {
        props.hole = number;
        const list = holeCandidates.get(number) ?? [];
        list.push({ feature, tags, length: safeLength(feature) });
        holeCandidates.set(number, list);
        // Don't push to `classified` yet — only the canonical line is kept.
        continue;
      }
    }

    // Prefer an explicit hole tag on the feature itself over later spatial guesses.
    if (tags) {
      const ref = holeRefFromFeatureTags(tags);
      if (ref != null) props.hole = ref;
    }

    classified.push(feature);
  }

  const anchors: HoleAnchor[] = [];
  const holeMeta = new Map<number, Hole>();
  for (const [number, list] of holeCandidates) {
    // Longest line = canonical geometry; par/handicap fall back to any
    // candidate that carries the tag (the longest one may lack it).
    const canonical = list.reduce((a, b) => (b.length > a.length ? b : a));
    const withPar = list.find((c) => c.tags.par);
    const withHc = list.find((c) => c.tags.handicap ?? c.tags.stroke_index);

    classified.push(canonical.feature);
    anchors.push({ number, line: canonical.feature });
    holeMeta.set(number, {
      number,
      par: withPar?.tags.par ? Number(withPar.tags.par) : undefined,
      handicap: withHc
        ? Number(withHc.tags.handicap ?? withHc.tags.stroke_index)
        : undefined,
      ref: canonical.tags.ref ?? String(number),
    });
  }

  // Assign features to holes. Features that already carry an explicit hole tag
  // (`ref`, "Hole N", …) were assigned above and are kept as-is. Remaining
  // untagged features fall back to spatial assignment: nearest play-line when
  // lines exist, otherwise green-based clustering.
  const greens = classified.filter((f) => f.properties.kind === "green");
  const hasTagAssignments = classified.some(
    (f) => f.properties.hole != null && f.properties.kind !== "hole_line"
  );
  if (anchors.length > 0) {
    assignWithHoleLines(classified, greens, anchors);
  } else if (!hasTagAssignments) {
    clusterWithoutHoleLines(
      [course.location.lng, course.location.lat],
      classified,
      greens,
      holeMeta
    );
  }

  dedupeGreensPerHole(classified);
  if (anchors.length > 0) pruneCorridorOutliers(classified, anchors);

  // Manual corrections win over everything automatic, and survive re-imports.
  const finalFeatures = applyOverrides(classified, course.overrides);

  // Ensure every hole referenced by an assigned feature exists in the hole list
  // (covers holes that came only from feature tags, with no play-line metadata).
  for (const f of finalFeatures) {
    const h = f.properties.hole;
    if (h != null && !holeMeta.has(h)) holeMeta.set(h, { number: h, ref: String(h) });
  }

  const holes = [...holeMeta.values()].sort((a, b) => a.number - b.number);

  return {
    ...course,
    holes,
    features: {
      type: "FeatureCollection",
      features: finalFeatures,
    },
    source: {
      ...course.source,
      osm: {
        queriedAt: new Date().toISOString(),
        bbox: bbox ?? course.source.osm?.bbox ?? [0, 0, 0, 0],
        // A stored element (user-selected at import) wins; detection backfills
        // courses imported before elements were recorded. Area-scoped queries
        // omit the golf_course polygon, so detection only fires on bbox runs.
        element:
          course.source.osm?.element ??
          detectCourseElement(osmGeo, course.location),
      },
    },
    metadata: {
      ...course.metadata,
      updatedAt: new Date().toISOString(),
    },
  };
}
