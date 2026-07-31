import { NextResponse } from "next/server";
import { matchesEtag, strongEtag } from "@/lib/api/cache";
import { CORS_HEADERS, corsJson, corsOptions } from "@/lib/api/cors";
import {
  buildGraphic,
  GraphicsBuilderError,
  graphicsCapabilities,
  parseGraphicBuildRequest,
} from "@/lib/graphics/builder";

export const runtime = "nodejs";
export const maxDuration = 120;

export const OPTIONS = corsOptions;

/** Discover supported styles, formats, scopes, defaults, and an example. */
export async function GET() {
  return corsJson(graphicsCapabilities(), {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}

/**
 * Build a directly usable graphic from a course slug or course name.
 * Unknown names are searched and imported from OpenStreetMap by default.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const buildRequest = parseGraphicBuildRequest(body);
    const asset = await buildGraphic(buildRequest);
    const responseBody =
      typeof asset.body === "string"
        ? asset.body
        : Uint8Array.from(asset.body).buffer;
    const etag = strongEtag(asset.body);
    if (matchesEtag(request, etag)) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ...CORS_HEADERS,
          ETag: etag,
          "Cache-Control": "public, max-age=300",
        },
      });
    }

    return new NextResponse(responseBody, {
      headers: {
        ...CORS_HEADERS,
        "Content-Type": asset.contentType,
        "Content-Disposition": `attachment; filename="${asset.filename}"`,
        "Cache-Control": "public, max-age=300",
        ETag: etag,
        "X-OpenGolfMap-Course": encodeURIComponent(asset.courseName),
        "X-OpenGolfMap-Course-Slug": asset.courseSlug,
        "X-OpenGolfMap-Style": asset.style,
        "X-OpenGolfMap-Format": asset.format,
        "X-OpenGolfMap-Scope": asset.scope,
        "X-OpenGolfMap-Distance-Unit": asset.distanceUnit,
      },
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return corsJson({ error: "Invalid JSON body" }, { status: 400 });
    }
    if (error instanceof GraphicsBuilderError) {
      return corsJson({ error: error.message }, { status: error.status });
    }
    console.error("Graphics builder failed", error);
    return corsJson(
      { error: "Graphics builder failed unexpectedly" },
      { status: 500 }
    );
  }
}
