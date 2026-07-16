import Link from "next/link";

export const metadata = {
  title: "API Docs — OpenGolfMap",
};

function Endpoint({
  method,
  path,
  children,
}: {
  method: string;
  path: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-5">
      <h3 className="font-mono text-sm">
        <span
          className={`mr-2 rounded px-1.5 py-0.5 text-xs font-bold text-white ${
            method === "GET" ? "bg-sky-600" : "bg-green-600"
          }`}
        >
          {method}
        </span>
        {path}
      </h3>
      <div className="mt-3 space-y-3 text-sm text-neutral-700">{children}</div>
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-md bg-neutral-900 p-3 text-xs leading-relaxed text-neutral-100">
      {children}
    </pre>
  );
}

export default function DocsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-12">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          OpenGolfMap API
        </h1>
        <p className="mt-2 text-neutral-600">
          Golf course in → Garmin-style vector graphics out. Built on
          OpenStreetMap data. All v1 endpoints allow cross-origin requests.
        </p>
      </header>

      <Endpoint method="POST" path="/api/v1/courses">
        <p>
          One-shot import: searches worldwide for a golf course by name,
          downloads its OpenStreetMap features, and compiles an OpenCourse
          document. Re-running refreshes the course from OSM.
        </p>
        <Code>{`curl -X POST http://localhost:3000/api/v1/courses \\
  -H "Content-Type: application/json" \\
  -d '{"query": "augusta national"}'

# → { "slug": "augusta-national-golf-club", "holes": 18,
#     "features": 409, "matched": "...", "links": { ... } }`}</Code>
      </Endpoint>

      <Endpoint method="GET" path="/api/v1/courses">
        <p>List imported courses with links to their resources.</p>
        <Code>{`curl http://localhost:3000/api/v1/courses`}</Code>
      </Endpoint>

      <Endpoint method="GET" path="/api/v1/courses/:slug/holes/:n.svg | :n.png">
        <p>
          Standalone Garmin-style graphic for one hole: green-up / tee-down,
          clipped to the hole corridor, with distance arcs (100/150/200/250
          yds), pin flag, and hole number / par / yardage. Query params:{" "}
          <code>theme</code> (garmin | minimal | dark, default garmin),{" "}
          <code>width</code> (pixel width, 16–4096). Use <code>.png</code> for
          embedded clients (Raspberry Pi, e-ink, cart displays) that don&apos;t
          ship an SVG rasterizer — default 480px wide.
        </p>
        <Code>{`curl "http://localhost:3000/api/v1/courses/augusta-national-golf-club/holes/1.svg?theme=garmin&width=800" \\
  -o hole1.svg

# PNG for a Raspberry Pi cart display:
curl "http://localhost:3000/api/v1/courses/augusta-national-golf-club/holes/1.png?theme=dark&width=480" \\
  -o hole1.png`}</Code>
      </Endpoint>

      <Endpoint method="GET" path="/api/v1/courses/:slug/render.json">
        <p>
          The full render model: per-hole viewBox, SVG path data pre-sorted by
          draw order, labels, and selectable tees — pure geometry with no
          styling, for clients that render themselves.
        </p>
        <Code>{`curl http://localhost:3000/api/v1/courses/augusta-national-golf-club/render.json`}</Code>
      </Endpoint>

      <Endpoint method="GET" path="/api/v1/courses/:slug/quality">
        <p>
          Per-hole data-completeness report: which holes have a green, tees,
          fairway, and play-line, feature counts, provenance, and an overall
          0–100 score. OSM golf mapping quality varies widely — check this to
          know what you&apos;re getting.
        </p>
        <Code>{`curl http://localhost:3000/api/v1/courses/augusta-national-golf-club/quality`}</Code>
      </Endpoint>

      <section className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <h3 className="font-semibold">Attribution</h3>
        <p className="mt-2">
          Course data © OpenStreetMap contributors, licensed under ODbL. If you
          display rendered maps, you must credit OpenStreetMap. Rendered SVGs
          embed the attribution as a comment.
        </p>
      </section>

      <Link href="/" className="text-sm text-green-700 hover:underline">
        ← Back to the app
      </Link>
    </main>
  );
}
