import { corsJson, corsOptions } from "@/lib/api/cors";
import { listCourses } from "@/lib/opencourse/storage";

export const runtime = "nodejs";

export const OPTIONS = corsOptions;

/** Readiness check for Docker, reverse proxies, and service monitors. */
export async function GET() {
  try {
    const courses = await listCourses();
    return corsJson(
      {
        status: "ok",
        service: "opengolfmap",
        apiVersion: "v1",
        importedCourses: courses.length,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return corsJson(
      { status: "unavailable", service: "opengolfmap", apiVersion: "v1" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
