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
          API-first golf graphics for Raspberry Pi displays, embedded clients,
          native apps, and the showcase website. Built on OpenStreetMap data;
          all v1 endpoints allow cross-origin requests.
        </p>
        <p className="mt-3 text-sm">
          <a
            href="/api/v1/openapi.json"
            className="font-medium text-green-700 hover:underline"
          >
            OpenAPI 3.1 contract
          </a>
          {" · "}
          <a
            href="/api/v1/graphics"
            className="font-medium text-green-700 hover:underline"
          >
            Builder capabilities
          </a>
          {" · "}
          <a
            href="https://github.com/magnus188/Opengolf"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-green-700 hover:underline"
          >
            GitHub source
          </a>
          {" · "}
          <a
            href="https://github.com/magnus188/Opengolf/releases"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-green-700 hover:underline"
          >
            Releases
          </a>
        </p>
      </header>

      <Endpoint method="POST" path="/api/v1/graphics">
        <p>
          The main graphics builder. Give it an imported slug or a course name,
          a style, and an output type; the response body is the requested SVG,
          PNG, render-model JSON, or ZIP. Unknown course names are searched and
          imported automatically unless <code>autoImport</code> is false.
        </p>
        <Code>{`curl -X POST http://localhost:3000/api/v1/graphics \\
  -H "Content-Type: application/json" \\
  -d '{
    "course": "Augusta National Golf Club",
    "style": "garmin",
    "fileType": "png",
    "scope": "hole",
    "hole": 1,
    "distanceUnit": "meters",
    "includeLabels": false,
    "colors": {
      "fairway": "#54a84f",
      "green": "#91d66f",
      "water": "#3b9ed8"
    },
    "width": 480,
    "transparent": false
  }' \\
  -o hole-1.png`}</Code>
        <p>
          <code>scope</code> is <code>hole</code>, <code>course</code>, or{" "}
          <code>bundle</code>. <code>fileType</code> is <code>svg</code>,{" "}
          <code>png</code>, <code>json</code>, or <code>zip</code>. A ZIP uses{" "}
          <code>assetFormat</code> (<code>svg</code> or <code>png</code>) and
          contains an overview, individual hole files, and{" "}
          <code>manifest.json</code>. Optional controls include{" "}
          <code>holes</code>, <code>tee</code>, <code>width</code>, and{" "}
          <code>transparent</code> and <code>includeLabels</code> to hide the
          hole, par, yardage, and distance-marker text. Set{" "}
          <code>distanceUnit</code> to <code>yards</code> or <code>meters</code>.
          A semantic{" "}
          <code>colors</code> object can override the preset&apos;s background,
          turf, hazards, labels, pin, distance marks, and selected-tee color.
        </p>
        <Code>{`# Reusable transparent SVG library:
curl -X POST http://localhost:3000/api/v1/graphics \\
  -H "Content-Type: application/json" \\
  -d '{
    "course": "augusta-national-golf-club",
    "style": "minimal",
    "fileType": "zip",
    "assetFormat": "svg",
    "distanceUnit": "yards",
    "colors": {
      "background": "#ffffff",
      "fairway": "#4f9d55",
      "green": "#84d26a",
      "water": "#358fc4"
    },
    "transparent": true,
    "autoImport": false
  }' \\
  -o augusta-assets.zip`}</Code>
      </Endpoint>

      <section className="rounded-lg border border-violet-200 bg-violet-50 p-5 text-sm text-violet-950">
        <h3 className="font-semibold">Local units and styling</h3>
        <p className="mt-2">
          JSON output is styling-independent and contains canonical metres,
          both tee-distance units, and accurate <code>arcsByUnit</code> data.
          This lets a Pi switch yards/metres and draw its own colors without
          fetching the course again. SVG output carries semantic classes such
          as <code>.ogm-fairway</code>, <code>.ogm-green</code>,{" "}
          <code>.ogm-water</code>, and <code>.ogm-label</code> for local CSS
          overrides. <code>GET /api/v1/graphics</code> lists the full color
          schema and preset palettes.
        </p>
      </section>

      <Endpoint method="GET" path="/api/v1/graphics">
        <p>
          Capability discovery for clients: styles, formats, scopes, defaults,
          and an example request.
        </p>
        <Code>{`curl http://localhost:3000/api/v1/graphics`}</Code>
      </Endpoint>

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
          units), pin flag, and hole number / par / distance. Query params:{" "}
          <code>theme</code> (garmin | minimal | dark | livid, default garmin),{" "}
          <code>distanceUnit</code> (yards | meters),{" "}
          <code>includeLabels=0</code>, and <code>width</code>{" "}
          (pixel width, 16–4096). Use <code>.png</code> for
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

      <Endpoint method="GET" path="/api/v1/health">
        <p>
          Service and storage readiness check for Docker, reverse proxies, and
          monitors.
        </p>
        <Code>{`curl http://localhost:3000/api/v1/health
# → { "status": "ok", "service": "opengolfmap", ... }`}</Code>
      </Endpoint>

      <section className="rounded-lg border border-sky-200 bg-sky-50 p-5 text-sm text-sky-950">
        <h3 className="font-semibold">Raspberry Pi usage</h3>
        <p className="mt-2">
          PNG is the simplest display-ready response. SVG keeps assets small and
          scalable if the Pi app uses CairoSVG, Qt SVG, a browser view, or
          another SVG-capable renderer. JSON is the styling-independent path
          data for a custom graphics library, including both unit systems. The
          dependency-free client example supports <code>--distance-unit</code>{" "}
          and repeatable <code>--color KEY=#RRGGBB</code> options and lives at{" "}
          <code>examples/rpi/fetch_graphic.py</code>.
        </p>
      </section>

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
