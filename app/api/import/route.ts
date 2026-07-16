import { NextResponse } from "next/server";
import {
  importCourse,
  type ImportParams,
} from "@/lib/opencourse/importCourse";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  let body: ImportParams;
  try {
    body = (await request.json()) as ImportParams;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.name || !body.bbox || body.bbox.length !== 4) {
    return NextResponse.json(
      { error: "name and bbox are required" },
      { status: 400 }
    );
  }

  try {
    return NextResponse.json(await importCourse(body));
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 502 }
    );
  }
}
