import { corsJson, corsOptions } from "@/lib/api/cors";
import { compile } from "@/lib/compiler";
import { loadCourse } from "@/lib/opencourse/storage";
import { renderModelForUnit } from "@/lib/renderer/distance";
import {
  DISTANCE_UNITS,
  type DistanceUnit,
} from "@/lib/renderer/RenderModel";

export const runtime = "nodejs";

export const OPTIONS = corsOptions;

/** Full render model (pure geometry + labels, no styling) for a course. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) {
    return corsJson({ error: "Course not found" }, { status: 404 });
  }

  const distanceUnit =
    new URL(request.url).searchParams.get("distanceUnit") ??
    new URL(request.url).searchParams.get("unit") ??
    "yards";
  if (!(DISTANCE_UNITS as readonly string[]).includes(distanceUnit)) {
    return corsJson(
      { error: `distanceUnit must be one of: ${DISTANCE_UNITS.join(", ")}` },
      { status: 400 }
    );
  }

  const model = renderModelForUnit(
    compile(course),
    distanceUnit as DistanceUnit
  );
  return corsJson(
    { model, attribution: course.metadata.attribution },
    { headers: { "Cache-Control": "public, max-age=300" } }
  );
}
