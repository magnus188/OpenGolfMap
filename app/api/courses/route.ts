import { NextResponse } from "next/server";
import { listCourses } from "@/lib/opencourse/storage";

export const runtime = "nodejs";

export async function GET() {
  const courses = await listCourses();
  return NextResponse.json({ courses });
}
