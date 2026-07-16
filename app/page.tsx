import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { listCourses } from "@/lib/opencourse/storage";

export const dynamic = "force-dynamic";

export default async function Home() {
  const courses = await listCourses();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          OpenGolfMap
        </h1>
        <p className="mt-2 text-neutral-600">
          Search a golf course, import its OpenStreetMap data, and render
          Garmin-style hole maps.
        </p>
      </header>

      <SearchBox />

      {courses.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Imported courses
          </h2>
          <ul className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white">
            {courses.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/course/${c.slug}`}
                  className="flex items-center justify-between px-4 py-3 hover:bg-neutral-50"
                >
                  <span className="font-medium text-neutral-900">{c.name}</span>
                  <span className="text-xs text-neutral-500">
                    {c.holes} holes
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-auto flex items-center justify-between pt-8 text-xs text-neutral-400">
        <span>Course data © OpenStreetMap contributors (ODbL).</span>
        <Link href="/docs" className="text-green-700 hover:underline">
          API docs
        </Link>
      </footer>
    </main>
  );
}
