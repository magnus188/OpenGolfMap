import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";

export default function DemoPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-16">
      <header>
        <div className="flex items-center justify-between gap-4 text-sm">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-medium text-neutral-500 transition hover:text-green-700"
          >
            <span aria-hidden="true">←</span>
            Back to OpenGolfMap
          </Link>
          <a
            href="https://github.com/magnus188/Opengolf"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-green-700 hover:underline"
          >
            View on GitHub
          </a>
        </div>
        <h1 className="mt-8 text-3xl font-bold tracking-tight text-neutral-900">
          OpenGolfMap demo
        </h1>
        <p className="mt-2 max-w-2xl text-neutral-600">
          Search for a golf course to open its interactive map and graphics.
        </p>
      </header>

      <SearchBox />

      <footer className="mt-auto pt-8 text-xs text-neutral-400">
        Course data © OpenStreetMap contributors (ODbL).
      </footer>
    </main>
  );
}
