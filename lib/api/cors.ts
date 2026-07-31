import { NextResponse } from "next/server";

/** Public-API CORS headers (v1 routes are open to any origin). */
export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
  "Access-Control-Expose-Headers":
    "Content-Disposition, ETag, X-OpenGolfMap-Course, X-OpenGolfMap-Course-Slug, X-OpenGolfMap-Style, X-OpenGolfMap-Format, X-OpenGolfMap-Scope, X-OpenGolfMap-Distance-Unit",
};

export function corsJson(data: unknown, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, {
    ...init,
    headers: { ...CORS_HEADERS, ...(init?.headers as Record<string, string>) },
  });
}

/** Shared OPTIONS handler for all v1 routes. */
export function corsOptions(): NextResponse {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
