import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseViewer } from "@/components/CourseViewer";
import { compile } from "@/lib/compiler";
import { loadCourse } from "@/lib/opencourse/storage";

export const dynamic = "force-dynamic";

export default async function CoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) notFound();

  const model = compile(course);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            {course.name}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {course.holes.length} holes · {course.features.features.length}{" "}
            features · imported{" "}
            {new Date(course.metadata.updatedAt).toLocaleDateString()}
          </p>
        </div>
        <Link
          href={`/course/${course.slug}/edit`}
          className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm hover:bg-neutral-50"
        >
          Edit course
        </Link>
      </header>

      <CourseViewer model={model} />

      <footer className="mt-auto pt-8 text-xs text-neutral-400">
        {course.metadata.attribution}
      </footer>
    </main>
  );
}
