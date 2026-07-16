import { corsJson, corsOptions } from "@/lib/api/cors";
import { courseQuality } from "@/lib/opencourse/quality";
import { loadCourse } from "@/lib/opencourse/storage";

export const runtime = "nodejs";

export const OPTIONS = corsOptions;

/** Per-hole data-completeness report for a course. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) {
    return corsJson({ error: "Course not found" }, { status: 404 });
  }
  return corsJson(courseQuality(course));
}
