import * as turf from "@turf/turf";
import type { Feature, Geometry, LineString, Position } from "geojson";
import {
  CORRIDOR_OUTLIER_CAPS,
  TEE_LATERAL_CAP_METERS,
  UNASSIGNED_WARNING_KINDS,
} from "@/lib/opencourse/assignmentRules";
import {
  holeNumberFromHoleLineTags,
  holeRefFromFeatureTags,
} from "@/lib/opencourse/holeTags";
import type { GolfKind, GolfProps, OpenCourse } from "@/lib/opencourse/schema";
import type {
  RenderArc,
  RenderFeature,
  RenderHole,
  RenderModel,
  TeeOption,
} from "@/lib/renderer/RenderModel";
import { buildCorridor } from "./corridor";
import { compareDrawOrder } from "./drawOrder";
import { buildHoleLabels } from "./labels";
import { makeProjector, type Projector } from "./project";

type GolfFeature = Feature<Geometry, GolfProps>;
type Pt = [number, number];
type LngLat = [number, number];

/** Feature kinds used to frame the hole; surrounding sprawl (wood/water/rough
 *  far from the corridor) is clipped by the SVG viewport. */
const CORE_KINDS = new Set<GolfKind>(["hole_line", "green", "tee", "fairway"]);

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}
const emptyBounds = (): Bounds => ({
  minX: Infinity,
  minY: Infinity,
  maxX: -Infinity,
  maxY: -Infinity,
});
function extend(b: Bounds, x: number, y: number): void {
  if (x < b.minX) b.minX = x;
  if (y < b.minY) b.minY = y;
  if (x > b.maxX) b.maxX = x;
  if (y > b.maxY) b.maxY = y;
}

const fmt = (n: number): string => (Math.round(n * 100) / 100).toString();

/** A feature projected into local metres, as rings of points (pre-rotation). */
interface ProjFeature {
  kind: GolfKind;
  rings: Pt[][];
  closed: boolean;
  isPoint: boolean;
}

function projectRing(coords: Position[], proj: Projector): Pt[] {
  return coords.map(([lng, lat]) => proj.project(lng, lat));
}

function projectFeature(geom: Geometry, proj: Projector, kind: GolfKind): ProjFeature {
  switch (geom.type) {
    case "Polygon":
      return { kind, rings: geom.coordinates.map((r) => projectRing(r, proj)), closed: true, isPoint: false };
    case "MultiPolygon":
      return {
        kind,
        rings: geom.coordinates.flatMap((poly) => poly.map((r) => projectRing(r, proj))),
        closed: true,
        isPoint: false,
      };
    case "LineString":
      return { kind, rings: [projectRing(geom.coordinates, proj)], closed: false, isPoint: false };
    case "MultiLineString":
      return { kind, rings: geom.coordinates.map((l) => projectRing(l, proj)), closed: false, isPoint: false };
    case "Point":
      return { kind, rings: [[proj.project(geom.coordinates[0], geom.coordinates[1])]], closed: true, isPoint: true };
    default:
      return { kind, rings: [], closed: false, isPoint: false };
  }
}

function centroidOfRings(f: ProjFeature): Pt | null {
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (const ring of f.rings)
    for (const [x, y] of ring) {
      sx += x;
      sy += y;
      n++;
    }
  return n ? [sx / n, sy / n] : null;
}

function rotate([x, y]: Pt, cos: number, sin: number): Pt {
  return [x * cos - y * sin, x * sin + y * cos];
}

function ringToPath(ring: Pt[], close: boolean): string {
  if (ring.length === 0) return "";
  let d = `M ${fmt(ring[0][0])} ${fmt(ring[0][1])}`;
  for (let i = 1; i < ring.length; i++) d += ` L ${fmt(ring[i][0])} ${fmt(ring[i][1])}`;
  if (close) d += " Z";
  return d;
}

function circlePath(cx: number, cy: number, r: number): string {
  return (
    `M ${fmt(cx - r)} ${fmt(cy)} a ${r} ${r} 0 1 0 ${r * 2} 0 ` +
    `a ${r} ${r} 0 1 0 ${-r * 2} 0 Z`
  );
}

/** Point at `dist` metres from the END of a polyline (walking backwards). */
function pointAlongFromEnd(line: Pt[], dist: number): Pt | null {
  let remaining = dist;
  for (let i = line.length - 1; i > 0; i--) {
    const [x1, y1] = line[i];
    const [x0, y0] = line[i - 1];
    const seg = Math.hypot(x1 - x0, y1 - y0);
    if (seg >= remaining) {
      const t = remaining / seg;
      return [x1 + (x0 - x1) * t, y1 + (y0 - y1) * t];
    }
    remaining -= seg;
  }
  return null;
}

/** Arc segment of a circle around (cx,cy), spanning ±halfAngle about theta. */
function arcSegment(
  cx: number,
  cy: number,
  r: number,
  theta: number,
  halfAngle: number
): string {
  const a0 = theta - halfAngle;
  const a1 = theta + halfAngle;
  const ax = cx + r * Math.cos(a0);
  const ay = cy + r * Math.sin(a0);
  const bx = cx + r * Math.cos(a1);
  const by = cy + r * Math.sin(a1);
  return `M ${fmt(ax)} ${fmt(ay)} A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(bx)} ${fmt(by)}`;
}

function centroidLngLat(features: GolfFeature[]): Pt {
  const c = turf.centroid(turf.featureCollection(features as Feature[]));
  const [lng, lat] = c.geometry.coordinates;
  return [lng, lat];
}

function featureCentroidLngLat(f: GolfFeature): LngLat | null {
  try {
    return turf.centroid(f as Feature).geometry.coordinates as LngLat;
  } catch {
    return null;
  }
}

function metersBetween(a: LngLat, b: LngLat): number {
  return turf.distance(turf.point(a), turf.point(b), { units: "meters" });
}

function lineEndpoints(line: GolfFeature): { start: LngLat; end: LngLat } | null {
  if (line.geometry.type !== "LineString") return null;
  const coords = line.geometry.coordinates;
  if (coords.length < 2) return null;
  return {
    start: coords[0] as LngLat,
    end: coords[coords.length - 1] as LngLat,
  };
}

function lineFirstSegment(line: GolfFeature): { start: LngLat; next: LngLat } | null {
  if (line.geometry.type !== "LineString") return null;
  const coords = line.geometry.coordinates;
  if (coords.length < 2) return null;
  return {
    start: coords[0] as LngLat,
    next: coords[1] as LngLat,
  };
}

function pointToAxisDistanceMeters(
  point: LngLat,
  start: LngLat,
  next: LngLat
): number {
  const proj = makeProjector(start[0], start[1]);
  const [px, py] = proj.project(point[0], point[1]);
  const [nx, ny] = proj.project(next[0], next[1]);
  const len = Math.hypot(nx, ny);
  if (len < 1) return metersBetween(point, start);
  return Math.abs(px * ny - py * nx) / len;
}

function distanceToLine(f: GolfFeature, line: GolfFeature): number {
  try {
    return turf.pointToLineDistance(
      turf.pointOnFeature(f as Feature),
      line as Feature<LineString>,
      { units: "meters" }
    );
  } catch {
    return Infinity;
  }
}

function safeLengthMeters(f: GolfFeature): number {
  try {
    return turf.length(f as Feature, { units: "meters" });
  } catch {
    return 0;
  }
}

function longestFeature(features: GolfFeature[]): GolfFeature {
  return features.reduce((best, f) =>
    safeLengthMeters(f) > safeLengthMeters(best) ? f : best
  );
}

/**
 * Stored course files can predate assignment fixes or contain manual overrides.
 * Render with one trustworthy play-line per hole: prefer a line explicitly
 * tagged for this hole, otherwise keep at most one unnumbered fallback.
 */
function normalizeHoleFeatures(number: number, features: GolfFeature[]): GolfFeature[] {
  const lines = features.filter((f) => f.properties.kind === "hole_line");
  if (lines.length <= 1) return features;

  const matching = lines.filter(
    (f) => holeNumberFromHoleLineTags(f.properties.tags) === number
  );
  const unnumbered = lines.filter(
    (f) => holeNumberFromHoleLineTags(f.properties.tags) == null
  );
  const keep =
    matching.length > 0
      ? longestFeature(matching)
      : unnumbered.length > 0
        ? longestFeature(unnumbered)
        : null;

  return features.filter(
    (f) => f.properties.kind !== "hole_line" || (keep != null && f === keep)
  );
}

function distanceFromHoleContext(
  f: GolfFeature,
  line: GolfFeature,
  green: LngLat | null
): number {
  const fc = featureCentroidLngLat(f);
  if (!fc) return Infinity;

  const kind = f.properties.kind;
  const endpoints = lineEndpoints(line);
  if (kind === "tee" && endpoints) {
    const firstSegment = lineFirstSegment(line);
    if (
      firstSegment &&
      pointToAxisDistanceMeters(fc, firstSegment.start, firstSegment.next) >
        TEE_LATERAL_CAP_METERS
    ) {
      return Infinity;
    }
    return metersBetween(fc, endpoints.start);
  }
  if (kind === "pin") {
    let d = endpoints ? metersBetween(fc, endpoints.end) : Infinity;
    if (green) d = Math.min(d, metersBetween(fc, green));
    return d;
  }

  let d = distanceToLine(f, line);
  if (green) d = Math.min(d, metersBetween(fc, green));
  return d;
}

function pruneHoleOutliers(features: GolfFeature[]): GolfFeature[] {
  const line = features.find(
    (f) => f.properties.kind === "hole_line" && f.geometry.type === "LineString"
  );
  if (!line) return features;

  const greenFeature = features.find((f) => f.properties.kind === "green");
  const green = greenFeature ? featureCentroidLngLat(greenFeature) : null;

  return features.filter((f) => {
    if (f.properties.kind === "green" || f.properties.kind === "hole_line") {
      return true;
    }
    const cap = CORRIDOR_OUTLIER_CAPS[f.properties.kind];
    if (cap == null) return true;
    return distanceFromHoleContext(f, line, green) <= cap;
  });
}

function countsAsUnassignedWarning(f: GolfFeature): boolean {
  if (!UNASSIGNED_WARNING_KINDS.has(f.properties.kind)) return false;
  // Natural water around the course is context, not a failed golf hazard
  // assignment. Keep tagged golf water hazards actionable.
  if (f.properties.kind === "water" && f.properties.tags?.golf == null) {
    return false;
  }
  // Untagged off-hole golf features are usually practice areas, neighbouring
  // courses, or duplicate OSM geometry. Surface only explicit hole references.
  return f.properties.tags ? holeRefFromFeatureTags(f.properties.tags) != null : false;
}

function countsAsUnrenderedSourceFeature(f: GolfFeature): boolean {
  if (!UNASSIGNED_WARNING_KINDS.has(f.properties.kind)) return false;
  return f.properties.kind !== "water" || f.properties.tags?.golf != null;
}

/**
 * Determine the tee and green reference points (local coords) used to orient the
 * hole. Prefer the actual green/tee features; fall back to the hole play-line
 * (drawn tee -> green in OSM), which gives start = tee, end = green.
 */
function orientationPoints(
  projected: ProjFeature[]
): { tee: Pt; green: Pt; teeIsReal: boolean } | null {
  const greenF = projected.find((f) => f.kind === "green");
  const teeFs = projected.filter((f) => f.kind === "tee");
  const line = projected.find((f) => f.kind === "hole_line" && f.rings[0]?.length >= 2);

  const green = greenF ? centroidOfRings(greenF) : line ? line.rings[0].at(-1)! : null;
  if (!green) return null;

  // Pick the point farthest from the green among a set of features — that marks
  // the tee end of the corridor.
  const farthestCentroid = (fs: ProjFeature[]): Pt | null => {
    let best: Pt | null = null;
    let far = -1;
    for (const f of fs) {
      const c = centroidOfRings(f);
      if (!c) continue;
      const d = Math.hypot(c[0] - green[0], c[1] - green[1]);
      if (d > far) {
        far = d;
        best = c;
      }
    }
    return best;
  };

  // Tee reference, in order of reliability: an actual tee, the play-line start,
  // the fairway, or any non-green feature (so we can still orient a hole that
  // only has a green + fairway, as on lightly-mapped courses).
  let tee: Pt | null = farthestCentroid(teeFs);
  if (!tee && line) tee = line.rings[0][0];
  // A tee feature or play-line gives a trustworthy hole length; a fairway proxy
  // only gives a usable orientation, not a real distance.
  const teeIsReal = tee != null;
  if (!tee) tee = farthestCentroid(projected.filter((f) => f.kind === "fairway"));
  if (!tee) tee = farthestCentroid(projected.filter((f) => f.kind !== "green"));
  if (!tee) return null;

  // Guard against a degenerate axis (tee ~= green) which would rotate randomly.
  if (Math.hypot(tee[0] - green[0], tee[1] - green[1]) < 5) return null;

  return { tee, green, teeIsReal };
}

function compileHole(
  number: number,
  par: number | undefined,
  handicap: number | undefined,
  features: GolfFeature[]
): RenderHole {
  const [originLng, originLat] = centroidLngLat(features);
  const proj = makeProjector(originLng, originLat);

  // Keep each projected geometry paired with its source feature so tag-derived
  // metadata (tee names, …) stays available.
  const pairs = features
    .map((f) => ({ f, pf: projectFeature(f.geometry, proj, f.properties.kind) }))
    .filter((x) => x.pf.rings.length > 0);
  const projected = pairs.map((x) => x.pf);

  // Rotate every point so the tee -> green axis points straight up (green at the
  // top, tee at the bottom) — the Garmin Golf convention.
  const orient = orientationPoints(projected);
  let cos = 1;
  let sin = 0;
  if (orient) {
    const vx = orient.green[0] - orient.tee[0];
    const vy = orient.green[1] - orient.tee[1];
    // Rotate v to point up: target angle -90deg (up is -Y in SVG).
    const rot = -Math.PI / 2 - Math.atan2(vy, vx);
    cos = Math.cos(rot);
    sin = Math.sin(rot);
  }
  const applyRot = (p: Pt): Pt => (orient ? rotate(p, cos, sin) : p);

  // Corridor: buffered union of the hole's own playing features. Everything
  // renders clipped to it, and it frames the viewBox.
  let clip: string | undefined;
  const corridorBounds = emptyBounds();
  const corridor = buildCorridor(features);
  if (corridor) {
    const cf = projectFeature(corridor.geometry, proj, "rough");
    const rings = cf.rings.map((ring) => ring.map(applyRot));
    for (const ring of rings)
      for (const [x, y] of ring) extend(corridorBounds, x, y);
    clip = rings.map((r) => ringToPath(r, true)).join(" ");
  }

  // Build render features + frame bounds from core kinds only.
  const rendered: RenderFeature[] = [];
  const coreBounds = emptyBounds();
  const allBounds = emptyBounds();
  // Tee entries collected during the loop; labels/yards resolved once the green
  // position is known (below).
  const teeEntries: { rf: RenderFeature; pos: Pt; rawLabel?: string }[] = [];

  for (const { f, pf } of pairs) {
    const rings = pf.rings.map((ring) => ring.map(applyRot));
    for (const ring of rings)
      for (const [x, y] of ring) {
        extend(allBounds, x, y);
        if (CORE_KINDS.has(pf.kind)) extend(coreBounds, x, y);
      }

    let d: string;
    let anchor: { x: number; y: number } | undefined;
    if (pf.isPoint) {
      const [cx, cy] = rings[0][0];
      // Pins are drawn as a themed flag icon anchored on this point; `d`
      // stays a tiny fallback dot for any consumer that only reads paths.
      d = circlePath(cx, cy, pf.kind === "pin" ? 1 : 2.5);
      if (pf.kind === "pin") anchor = { x: cx, y: cy };
    } else {
      d = rings.map((r) => ringToPath(r, pf.closed)).join(" ");
    }
    if (!d) continue;
    const rf: RenderFeature = { kind: pf.kind, d, closed: pf.closed, anchor };
    rendered.push(rf);

    if (pf.kind === "tee") {
      let sx = 0;
      let sy = 0;
      let n = 0;
      for (const ring of rings)
        for (const [x, y] of ring) {
          sx += x;
          sy += y;
          n++;
        }
      const tags = f.properties.tags ?? {};
      // OSM names tees via a dedicated `tee` tag ("championship", "yellow", …),
      // or name/colour tags on other courses.
      const rawLabel = tags.tee ?? tags.name ?? tags.colour ?? tags.color;
      teeEntries.push({ rf, pos: [sx / n, sy / n], rawLabel });
    }
  }

  rendered.sort((a, b) => compareDrawOrder(a.kind, b.kind));

  // Frame on the corridor when we have one (it already includes margin from
  // the buffers); otherwise fall back to core-feature bounds.
  const bounds = Number.isFinite(corridorBounds.minX)
    ? corridorBounds
    : Number.isFinite(coreBounds.minX)
      ? coreBounds
      : allBounds;
  const w = bounds.maxX - bounds.minX;
  const h = bounds.maxY - bounds.minY;
  const pad = Number.isFinite(corridorBounds.minX)
    ? Math.max(6, Math.max(w, h) * 0.03)
    : Math.max(12, Math.max(w, h) * 0.08);
  // Extra headroom at the top so the hole-number/par/yardage stack (drawn
  // above the green) stays inside the frame. Scales with the theme unit k.
  const headroom = 58 * (Math.max(w, h) / 400);
  const viewBox: [number, number, number, number] = Number.isFinite(w)
    ? [
        bounds.minX - pad,
        bounds.minY - pad - headroom,
        w + pad * 2,
        h + pad * 2 + headroom,
      ]
    : [-50, -50, 100, 100];

  // Labels in rotated space.
  const teeR = orient ? applyRot(orient.tee) : null;
  const greenR = orient ? applyRot(orient.green) : null;

  // Garmin-style course maps always show a flag on the green; OSM rarely
  // tags an explicit golf=pin point (the real cup moves daily), so fall
  // back to the green's own centre when the source data has none.
  if (greenR && !rendered.some((r) => r.kind === "pin")) {
    rendered.push({
      kind: "pin",
      d: circlePath(greenR[0], greenR[1], 1),
      closed: true,
      anchor: { x: greenR[0], y: greenR[1] },
    });
  }

  const line = features.find((f) => f.properties.kind === "hole_line");
  // Only report a distance when it is trustworthy: from the play-line, or from a
  // real tee feature — not from a fairway-centroid orientation proxy.
  const lengthMeters = line
    ? turf.length(line as Feature, { units: "meters" })
    : orient?.teeIsReal && teeR && greenR
      ? Math.hypot(greenR[0] - teeR[0], greenR[1] - teeR[1])
      : undefined;

  const labels = buildHoleLabels({
    number,
    par,
    green: greenR,
    tee: teeR,
    lengthMeters,
    fallback: [bounds.minX + w / 2, bounds.minY + h / 2],
  });

  // Distance arcs from the green (100/150/200/250 yds), the way rangefinder
  // apps draw them: short arc segments crossing the play path, not full
  // circles (which criss-cross badly on doglegs).
  const YD = 0.9144;
  const arcs: RenderArc[] = [];
  if (greenR && teeR) {
    const lineR = pairs
      .find((x) => x.pf.kind === "hole_line" && x.pf.rings[0]?.length >= 2)
      ?.pf.rings[0].map(applyRot);
    const axisLen =
      lengthMeters ?? Math.hypot(greenR[0] - teeR[0], greenR[1] - teeR[1]);

    for (const yds of [100, 150, 200, 250]) {
      const r = yds * YD;
      if (r > axisLen - 30) break;
      // Where does this distance sit on the play path? Walk the hole line
      // backwards from the green; fall back to the straight axis.
      const anchor =
        (lineR && pointAlongFromEnd(lineR, r)) ??
        ([greenR[0], greenR[1] + r] as Pt);
      const theta = Math.atan2(anchor[1] - greenR[1], anchor[0] - greenR[0]);
      // Constant ~60m arc width regardless of radius (roughly fairway width),
      // so long-radius arcs don't sweep across a dogleg's other leg.
      const halfAngle = Math.asin(Math.min(1, 30 / r));
      arcs.push({
        d: arcSegment(greenR[0], greenR[1], r, theta, halfAngle),
        label: String(yds),
        x: anchor[0],
        y: anchor[1],
      });
    }
  }

  // Resolve tee options: yards to the green (straight line), longest first.
  // Named tees keep their OSM label ("championship", "yellow", …); unnamed ones
  // get positional labels. Duplicate labels (multiple boxes of one colour)
  // collapse into a single option carrying the longest yardage.
  const M_TO_YD = 1.09361;
  const withYards = teeEntries.map((t) => ({
    ...t,
    yards: greenR
      ? Math.round(Math.hypot(t.pos[0] - greenR[0], t.pos[1] - greenR[1]) * M_TO_YD)
      : undefined,
  }));
  withYards.sort((a, b) => (b.yards ?? 0) - (a.yards ?? 0));

  const tees: TeeOption[] = [];
  const seen = new Map<string, TeeOption>();
  withYards.forEach((t, i) => {
    const label = t.rawLabel ?? `Tee ${i + 1}`;
    t.rf.label = label;
    const existing = seen.get(label);
    if (!existing) {
      const opt: TeeOption = { label, yards: t.yards };
      seen.set(label, opt);
      tees.push(opt);
    } else if (t.yards != null && (existing.yards ?? 0) < t.yards) {
      existing.yards = t.yards;
    }
  });

  return {
    number,
    par,
    handicap,
    viewBox,
    features: rendered,
    labels,
    tees,
    clip,
    arcs,
  };
}

export function compile(course: OpenCourse): RenderModel {
  const byHole = new Map<number, GolfFeature[]>();
  const unassignedFeatures: GolfFeature[] = [];

  for (const f of course.features.features as GolfFeature[]) {
    const h = f.properties.hole;
    if (h == null) {
      unassignedFeatures.push(f);
      continue;
    }
    if (!byHole.has(h)) byHole.set(h, []);
    byHole.get(h)!.push(f);
  }

  const holeMeta = new Map(course.holes.map((h) => [h.number, h]));
  const holes: RenderHole[] = [];
  for (const [number, features] of [...byHole.entries()].sort((a, b) => a[0] - b[0])) {
    const meta = holeMeta.get(number);
    const normalized = pruneHoleOutliers(normalizeHoleFeatures(number, features));
    if (normalized.length === 0) continue;
    holes.push(compileHole(number, meta?.par, meta?.handicap, normalized));
  }

  const unassigned =
    holes.length === 0
      ? unassignedFeatures.filter(countsAsUnrenderedSourceFeature).length
      : unassignedFeatures.filter(countsAsUnassignedWarning).length;

  return {
    course: { name: course.name, slug: course.slug },
    holes,
    unassignedCount: unassigned,
  };
}
