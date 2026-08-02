import { NextResponse } from "next/server";
import { CORS_HEADERS, corsJson, corsOptions } from "@/lib/api/cors";
import { compile } from "@/lib/compiler";
import { loadCourse } from "@/lib/opencourse/storage";
import {
  DISTANCE_UNITS,
  type DistanceUnit,
} from "@/lib/renderer/RenderModel";
import { renderHoleSvg } from "@/lib/renderer/svgString";
import { getTheme, themes } from "@/lib/renderer/themes";

export const runtime = "nodejs";

export const OPTIONS = corsOptions;

/**
 * Standalone themed graphic for one hole.
 * GET /api/v1/courses/:slug/holes/:n.svg?theme=normal|minimal|dark|livid|caddie&width=800
 * GET /api/v1/courses/:slug/holes/:n.png?width=480   (for RPi/embedded clients)
 * (suffix optional; ?format=png also works)
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string; hole: string }> }
) {
  const { slug, hole } = await params;
  const url = new URL(request.url);

  const wantsPng =
    /\.png$/i.test(hole) || url.searchParams.get("format") === "png";
  const holeNumber = Number(hole.replace(/\.(svg|png)$/i, ""));
  if (!Number.isInteger(holeNumber) || holeNumber < 1) {
    return corsJson({ error: "Invalid hole number" }, { status: 400 });
  }

  const themeId = url.searchParams.get("theme") ?? undefined;
  if (themeId && !themes[themeId]) {
    return corsJson(
      { error: `Unknown theme. Available: ${Object.keys(themes).join(", ")}` },
      { status: 400 }
    );
  }

  const widthParam = url.searchParams.get("width");
  const width = widthParam ? Number(widthParam) : undefined;
  if (width !== undefined && (!Number.isFinite(width) || width < 16 || width > 4096)) {
    return corsJson({ error: "width must be 16-4096" }, { status: 400 });
  }

  const course = await loadCourse(slug);
  if (!course) {
    return corsJson({ error: "Course not found" }, { status: 404 });
  }

  const model = compile(course);
  const renderHole = model.holes.find((h) => h.number === holeNumber);
  if (!renderHole) {
    return corsJson(
      {
        error: `Hole ${holeNumber} not found`,
        availableHoles: model.holes.map((h) => h.number),
      },
      { status: 404 }
    );
  }

  const theme = getTheme(themeId);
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
  const svg = renderHoleSvg(renderHole, theme, {
    // PNG rasterization needs an explicit pixel size.
    width: width ?? (wantsPng ? 480 : undefined),
    selectedTee,
    distanceUnit: distanceUnit as DistanceUnit,
    transparentBackground,
    includeLabels,
    attribution: `${course.name} hole ${holeNumber} — ${course.metadata.attribution}`,
  });

  if (wantsPng) {
    const { default: sharp } = await import("sharp");
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    return new NextResponse(new Uint8Array(png), {
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  return new NextResponse(svg, {
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${course.slug}-hole-${holeNumber}-${theme.id}.svg"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
