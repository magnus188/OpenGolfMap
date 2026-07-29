import { corsJson, corsOptions } from "@/lib/api/cors";
import { searchGolfCourses } from "@/lib/photon";
import { createEmptyCourse, slugify } from "@/lib/opencourse/create";
import { importCourse } from "@/lib/opencourse/importCourse";
import { listCourses, loadCourse, saveCourse } from "@/lib/opencourse/storage";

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

  // Create mode: a named course at explicit coordinates.
  if (body.name && body.lat != null && body.lng != null) {
    const slug = slugify(body.name);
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
        name: body.name,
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
          name: body.name,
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
        name: body.name,
        holes: 0,
        features: 0,
        created: existing == null,
        links: linksFor(origin, slug),
      });
    }
  }

  const query = body.query?.trim() ?? "";
  if (query.length < 2) {
    return corsJson(
      { error: "query (or name+lat+lng) is required" },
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
