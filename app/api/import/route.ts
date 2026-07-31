import { NextResponse } from "next/server";
import {
  importCourse,
  type ImportParams,
} from "@/lib/opencourse/importCourse";
import { ImportValidationError } from "@/lib/opencourse/validation";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  let body: ImportParams;
  try {
    body = (await request.json()) as ImportParams;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    return NextResponse.json(await importCourse(body));
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: err instanceof ImportValidationError ? 400 : 502 }
    );
  }
}
