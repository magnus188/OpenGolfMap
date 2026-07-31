import { NextResponse } from "next/server";
import { matchesEtag, strongEtag } from "@/lib/api/cache";
import {
  CORS_HEADERS,
  corsJson,
  corsOptions,
} from "@/lib/api/cors";
import { searchGolfCoursesNominatim } from "@/lib/nominatim";
import { searchGolfCourses } from "@/lib/photon";

export const runtime = "nodejs";
export const OPTIONS = corsOptions;

/** Search without importing. Clients POST the selected result to /courses. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2 || q.length > 160) {
    return corsJson(
      { error: "q must be between 2 and 160 characters" },
      { status: 400 }
    );
  }

  try {
    let results = await searchGolfCourses(q);
    if (results.length === 0) {
      try {
        results = await searchGolfCoursesNominatim(q);
      } catch {
        // Photon is authoritative for this response; Nominatim is best-effort.
      }
    }
    const body = JSON.stringify({ query: q, results });
    const etag = strongEtag(body);
    if (matchesEtag(request, etag)) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ...CORS_HEADERS,
          ETag: etag,
          "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
        },
      });
    }
    return new NextResponse(body, {
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        ETag: etag,
        "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    return corsJson({ error: (error as Error).message }, { status: 502 });
  }
}
