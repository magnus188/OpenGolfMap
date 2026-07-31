import { corsJson, corsOptions } from "@/lib/api/cors";
import { searchGolfCourses } from "@/lib/photon";
import { createEmptyCourse, slugify } from "@/lib/opencourse/create";
import { importCourse } from "@/lib/opencourse/importCourse";
import { listCourses, loadCourse, saveCourse } from "@/lib/opencourse/storage";
import type { GolfSearchResult } from "@/lib/photon";
import {
  ImportValidationError,
  isCountry,
  isCourseName,
  isImportBbox,
  isLatitude,
  isLongitude,
} from "@/lib/opencourse/validation";

export const runtime = "nodejs";
export const maxDuration = 120;

export const OPTIONS = corsOptions;

function linksFor(origin: string, slug: string) {
  const base = `${origin}/api/v1/courses/${slug}`;
  return {
    render: `${base}/render.json`,
    quality: `${base}/quality`,
    holeSvg: `${base}/holes/{n}.svg?theme=garmin&distanceUnit=yards`,
    courseSvg: `${base}/course.svg?theme=garmin&distanceUnit=yards`,
    graphicsBuilder: `${origin}/api/v1/graphics`,
  };
}

/** List imported courses. */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const courses = await listCourses();
  return corsJson({
    courses: courses.map((c) => ({ ...c, links: linksFor(origin, c.slug) })),
  });
}

interface PostBody {
  /** Search mode: find + import an existing OSM golf course. */
  query?: string;
  /** Create mode: register a course that isn't in OSM yet. */
  name?: string;
  lat?: number;
  lng?: number;
  country?: string;
  /** Exact result returned by GET /api/v1/courses/search. */
  candidate?: GolfSearchResult;
}

function validCandidate(value: unknown): value is GolfSearchResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Partial<GolfSearchResult>;
  const bbox = candidate.bbox;
  return (
    typeof candidate.id === "string" &&
    candidate.id === `${candidate.osmType}/${candidate.osmId}` &&
    typeof candidate.name === "string" &&
    candidate.name.trim().length >= 2 &&
    typeof candidate.lat === "number" &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    typeof candidate.lng === "number" &&
    candidate.lng >= -180 &&
    candidate.lng <= 180 &&
    (candidate.osmType === "node" ||
      candidate.osmType === "way" ||
      candidate.osmType === "relation") &&
    Number.isSafeInteger(candidate.osmId) &&
    isImportBbox(bbox) &&
    isCountry(candidate.country)
  );
}

/**
 * Search mode — {"query": "augusta national"}: find + import from OSM.
 * Create mode — {"name": "...", "lat": .., "lng": ..}: register a course that
 * OSM doesn't have yet (empty doc; map it in OSM, then re-import).
 */
export async function POST(request: Request) {
  let body: PostBody;
  try {
    body = (await request.json()) as PostBody;
  } catch {
    return corsJson({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.candidate !== undefined) {
    if (!validCandidate(body.candidate)) {
      return corsJson(
        {
          error:
            "candidate must be an unmodified result from GET /api/v1/courses/search",
        },
        { status: 400 }
      );
    }
    try {
      const selected = body.candidate;
      const result = await importCourse({
        name: selected.name,
        lat: selected.lat,
        lng: selected.lng,
        bbox: selected.bbox,
        country: selected.country,
        osmType: selected.osmType,
        osmId: selected.osmId,
      });
      const origin = new URL(request.url).origin;
      return corsJson({
        ...result,
        selected: {
          id: selected.id,
          displayName: selected.displayName,
        },
        links: linksFor(origin, result.slug),
      });
    } catch (error) {
      return corsJson(
        { error: (error as Error).message },
        { status: error instanceof ImportValidationError ? 400 : 502 }
      );
    }
  }

  // Create mode: a named course at explicit coordinates.
  if (
    body.name !== undefined ||
    body.lat !== undefined ||
    body.lng !== undefined ||
    body.country !== undefined
  ) {
    if (
      !isCourseName(body.name) ||
      !isLatitude(body.lat) ||
      !isLongitude(body.lng) ||
      !isCountry(body.country)
    ) {
      return corsJson(
        { error: "name, lat, and lng must describe a valid course location" },
        { status: 400 }
      );
    }

    const name = body.name.trim();
    const slug = slugify(name);
    const origin = new URL(request.url).origin;
    const d = 0.008; // ~900m half-box around the point
    const bbox: [number, number, number, number] = [
      body.lat - d,
      body.lng - d,
      body.lat + d,
      body.lng + d,
    ];

    try {
      // OSM may still have partial data (e.g. an unnamed course) — try it.
      const result = await importCourse({
        name,
        slug,
        lat: body.lat,
        lng: body.lng,
        bbox,
        country: body.country,
      });
      return corsJson({ ...result, links: linksFor(origin, slug) });
    } catch {
      // Overpass down or nothing there: save an empty document anyway.
      const existing = await loadCourse(slug);
      if (!existing) {
        const course = createEmptyCourse({
          name,
          slug,
          lat: body.lat,
          lng: body.lng,
          country: body.country,
        });
        course.source.osm = { queriedAt: new Date().toISOString(), bbox };
        await saveCourse(course);
      }
      return corsJson({
        slug,
        name,
        holes: 0,
        features: 0,
        created: existing == null,
        links: linksFor(origin, slug),
      });
    }
  }

  if (body.query !== undefined && typeof body.query !== "string") {
    return corsJson({ error: "query must be a string" }, { status: 400 });
  }
  const query = body.query?.trim() ?? "";
  if (query.length < 2 || query.length > 160) {
    return corsJson(
      { error: "query must be between 2 and 160 characters" },
      { status: 400 }
    );
  }

  try {
    const results = await searchGolfCourses(query);
    if (results.length === 0) {
      return corsJson(
        { error: `No golf course found for "${query}"` },
        { status: 404 }
      );
    }

    const top = results[0];
    const result = await importCourse({
      name: top.name,
      lat: top.lat,
      lng: top.lng,
      bbox: top.bbox,
      country: top.country,
      osmType: top.osmType,
      osmId: top.osmId,
    });

    const origin = new URL(request.url).origin;
    return corsJson({
      ...result,
      matched: top.displayName,
      alternatives: results.slice(1, 4).map((r) => r.displayName),
      links: linksFor(origin, result.slug),
    });
  } catch (err) {
    return corsJson({ error: (err as Error).message }, { status: 502 });
  }
}
