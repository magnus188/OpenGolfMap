import { NextResponse } from "next/server";
import { importCourse } from "@/lib/opencourse/importCourse";
import { loadCourse } from "@/lib/opencourse/storage";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Refresh a course from OpenStreetMap using its stored location. Manual
 * overrides are re-applied automatically after the merge, so local fixes
 * survive; geometry edits made in OSM (FairwayMapper / iD) flow in.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  const bbox = course.source.osm?.bbox;
  if (!bbox || bbox.every((v) => v === 0)) {
    return NextResponse.json(
      { error: "Course has no stored OSM bbox to re-import from" },
      { status: 400 }
    );
  }

  try {
    const element = course.source.osm?.element;
    const result = await importCourse({
      name: course.name,
      slug: course.slug,
      lat: course.location.lat,
      lng: course.location.lng,
      bbox,
      country: course.location.country,
      // Stored course element makes the refresh area-scoped (excludes
      // neighbouring courses) instead of falling back to the raw bbox.
      osmType: element?.type,
      osmId: element?.id,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 502 }
    );
  }
}
