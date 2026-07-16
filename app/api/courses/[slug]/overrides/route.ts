import { NextResponse } from "next/server";
import { applyOverrides } from "@/lib/opencourse/merge";
import type { FeatureOverride } from "@/lib/opencourse/schema";
import { loadCourse, saveCourse } from "@/lib/opencourse/storage";

export const runtime = "nodejs";

interface Body {
  overrides: Record<string, FeatureOverride | null>;
}

/**
 * Save manual corrections. Body: { overrides: { "way/123": {kind, hole,
 * hidden} | null } } — null clears an override. Applied immediately to the
 * stored features and re-applied automatically on future OSM re-imports.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.overrides || typeof body.overrides !== "object") {
    return NextResponse.json({ error: "overrides required" }, { status: 400 });
  }

  const merged: Record<string, FeatureOverride> = { ...course.overrides };
  for (const [osmId, ov] of Object.entries(body.overrides)) {
    if (ov === null) delete merged[osmId];
    else merged[osmId] = { ...merged[osmId], ...ov };
  }

  course.overrides = merged;
  course.features.features = applyOverrides(course.features.features, merged);
  // Overridden features may reference holes that don't exist yet.
  const known = new Set(course.holes.map((h) => h.number));
  for (const f of course.features.features) {
    const h = f.properties.hole;
    if (h != null && !known.has(h)) {
      course.holes.push({ number: h, ref: String(h) });
      known.add(h);
    }
  }
  course.holes.sort((a, b) => a.number - b.number);
  course.metadata.updatedAt = new Date().toISOString();
  await saveCourse(course);

  return NextResponse.json({
    ok: true,
    overrides: Object.keys(merged).length,
    features: course.features.features.length,
  });
}
