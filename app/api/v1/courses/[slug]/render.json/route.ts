import { corsJson, corsOptions } from "@/lib/api/cors";
import { compile } from "@/lib/compiler";
import { loadCourse } from "@/lib/opencourse/storage";

export const runtime = "nodejs";

export const OPTIONS = corsOptions;

/** Full render model (pure geometry + labels, no styling) for a course. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) {
    return corsJson({ error: "Course not found" }, { status: 404 });
  }

  const model = compile(course);
  return corsJson(
    { model, attribution: course.metadata.attribution },
    { headers: { "Cache-Control": "public, max-age=300" } }
  );
}
