import { notFound } from "next/navigation";
import { CourseEditor, type EditorFeature } from "@/components/CourseEditor";
import { compile } from "@/lib/compiler";
import { fairwayMapperUrl } from "@/lib/fairwaymapper";
import { loadCourse } from "@/lib/opencourse/storage";

export const dynamic = "force-dynamic";

export default async function CourseEditPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await loadCourse(slug);
  if (!course) notFound();

  const model = compile(course);

  const features: EditorFeature[] = course.features.features
    .filter((f) => f.properties.osmId)
    .map((f) => ({
      osmId: f.properties.osmId!,
      kind: f.properties.kind,
      hole: f.properties.hole ?? null,
      source: f.properties.source ?? "osm",
      name:
        f.properties.tags?.name ??
        f.properties.tags?.ref ??
        f.properties.tags?.description,
    }));

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 py-10">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          Edit — {course.name}
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Fix classifications locally (they survive re-imports). Geometry edits
          belong in OpenStreetMap — use the editor links, then re-import.
        </p>
      </header>

      <CourseEditor
        slug={course.slug}
        lat={course.location.lat}
        lng={course.location.lng}
        fairwayMapperUrl={fairwayMapperUrl(course)}
        model={model}
        features={features}
        overrides={course.overrides ?? {}}
      />
    </main>
  );
}
