import { NextResponse } from "next/server";
import { CORS_HEADERS, corsJson, corsOptions } from "@/lib/api/cors";
import { compile } from "@/lib/compiler";
import { loadCourse } from "@/lib/opencourse/storage";
import {
  DISTANCE_UNITS,
  type DistanceUnit,
} from "@/lib/renderer/RenderModel";
import { renderCourseSvg } from "@/lib/renderer/svgString";
import { getTheme, themes } from "@/lib/renderer/themes";

export const runtime = "nodejs";

export const OPTIONS = corsOptions;

/**
 * Standalone themed graphic for a full course overview.
 * GET /api/v1/courses/:slug/course.svg?theme=normal|minimal|dark|livid|caddie&width=1600&tee=yellow
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const url = new URL(request.url);

  const themeId = url.searchParams.get("theme") ?? undefined;
  if (themeId && !themes[themeId]) {
    return corsJson(
      { error: `Unknown theme. Available: ${Object.keys(themes).join(", ")}` },
      { status: 400 }
    );
  }

  const widthParam = url.searchParams.get("width");
  const width = widthParam ? Number(widthParam) : undefined;
  if (width !== undefined && (!Number.isFinite(width) || width < 16 || width > 8192)) {
    return corsJson({ error: "width must be 16-8192" }, { status: 400 });
  }

  const course = await loadCourse(slug);
  if (!course) {
    return corsJson({ error: "Course not found" }, { status: 404 });
  }

  const theme = getTheme(themeId);
  const model = compile(course);
  const selectedTee = url.searchParams.get("tee");
  const distanceUnit =
    url.searchParams.get("distanceUnit") ??
    url.searchParams.get("unit") ??
    "yards";
  if (!(DISTANCE_UNITS as readonly string[]).includes(distanceUnit)) {
    return corsJson(
      { error: `distanceUnit must be one of: ${DISTANCE_UNITS.join(", ")}` },
      { status: 400 }
    );
  }
  const transparentBackground = url.searchParams.get("transparent") === "1";
  const includeLabels = url.searchParams.get("includeLabels") !== "0";
  const svg = renderCourseSvg(model.holes, theme, {
    width,
    selectedTee,
    distanceUnit: distanceUnit as DistanceUnit,
    transparentBackground,
    includeLabels,
    attribution: `${course.name} — ${course.metadata.attribution}`,
  });

  return new NextResponse(svg, {
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${course.slug}-${theme.id}-course.svg"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
