import { NextResponse } from "next/server";
import { searchGolfCourses, searchPlaces } from "@/lib/photon";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  if (!q || q.length < 2) {
    return NextResponse.json({ results: [] });
  }
  try {
    const results = await searchGolfCourses(q);
    // No golf course found: offer general places so the user can create the
    // course at the right location. Course names often prefix the place
    // ("Foo Golf Club Lillehammer"), so fall back to the trailing words.
    let places: Awaited<ReturnType<typeof searchPlaces>> = [];
    if (results.length === 0) {
      places = await searchPlaces(q);
      const words = q.split(/\s+/);
      for (const n of [2, 1]) {
        if (places.length > 0 || words.length <= n) break;
        places = await searchPlaces(words.slice(-n).join(" "));
      }
    }
    return NextResponse.json({ results, places });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 502 }
    );
  }
}
