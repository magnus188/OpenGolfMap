import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "API documentation — OpenGolfMap",
  description:
    "A practical reference for the OpenGolfMap graphics API, powered by OpenStreetMap golf data.",
};

type Parameter = {
  name: string;
  type: string;
  description: ReactNode;
};

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-neutral-900 p-4 text-xs leading-relaxed text-neutral-100">
      <code>{children}</code>
    </pre>
  );
}

function Method({ children }: { children: "GET" | "POST" | "OPTIONS" }) {
  const color =
    children === "GET"
      ? "bg-sky-600"
      : children === "POST"
        ? "bg-green-600"
        : "bg-neutral-500";

  return (
    <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold text-white ${color}`}>
      {children}
    </span>
  );
}

function Endpoint({
  id,
  method,
  path,
  children,
}: {
  id?: string;
  method: "GET" | "POST";
  path: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-8 border-t border-neutral-200 pt-8">
      <h3 className="flex flex-wrap items-center gap-2 font-mono text-sm font-medium text-neutral-900">
        <Method>{method}</Method>
        <span>{path}</span>
      </h3>
      <div className="mt-4 space-y-4 text-sm leading-6 text-neutral-700">{children}</div>
    </section>
  );
}

function ParameterTable({ rows }: { rows: Parameter[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-neutral-200">
      <table className="min-w-full border-collapse text-left text-xs leading-5">
        <thead className="bg-neutral-50 text-neutral-500">
          <tr>
            <th className="px-3 py-2 font-semibold">Field</th>
            <th className="px-3 py-2 font-semibold">Type</th>
            <th className="px-3 py-2 font-semibold">Description</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 bg-white text-neutral-700">
          {rows.map((row) => (
            <tr key={row.name} className="align-top">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-neutral-900">
                {row.name}
              </td>
              <td className="whitespace-nowrap px-3 py-2 font-mono text-neutral-500">
                {row.type}
              </td>
              <td className="px-3 py-2">{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const builderParameters: Parameter[] = [
  {
    name: "course",
    type: "string · required",
    description:
      "An imported slug or a human-readable course name, 2–160 characters.",
  },
  {
    name: "style",
    type: "string",
    description:
      "Graphic preset. Ask GET /api/v1/graphics for the currently supported styles. theme is accepted as an alias.",
  },
  {
    name: "fileType",
    type: "svg | png | json | zip",
    description:
      "Response representation; defaults to svg. format is accepted as an alias.",
  },
  {
    name: "scope",
    type: "hole | course | bundle",
    description:
      "What to build. Defaults to bundle for ZIP, hole when hole is supplied, otherwise course.",
  },
  {
    name: "hole / holes",
    type: "integer / integer[]",
    description:
      "hole selects one hole (defaults to 1 for hole scope). holes selects a unique subset in a ZIP bundle.",
  },
  {
    name: "assetFormat",
    type: "svg | png",
    description: "The encoding inside a ZIP; defaults to svg.",
  },
  {
    name: "width",
    type: "integer",
    description:
      "16–8192 pixels. PNG defaults to 480px for a hole and 1600px for a course; SVG has no default pixel width.",
  },
  {
    name: "tee",
    type: "string",
    description: "Selects the tee used for displayed course distance.",
  },
  {
    name: "distanceUnit",
    type: "yards | meters",
    description: "Controls rendered labels and distance arcs; defaults to yards. unit is an alias.",
  },
  {
    name: "includeLabels",
    type: "boolean",
    description: "Include hole, par, yardage, and distance-marker labels; defaults to true.",
  },
  {
    name: "transparent",
    type: "boolean",
    description: "Remove the background in SVG and PNG output; defaults to false.",
  },
  {
    name: "colors",
    type: "object",
    description:
      "Optional semantic hex-color overrides, applied over the chosen style. See Color overrides below.",
  },
  {
    name: "autoImport",
    type: "boolean",
    description:
      "Search and import an unknown course name automatically; defaults to true. Set false when using only known imported slugs.",
  },
  {
    name: "includeRenderModel / includeNavigation",
    type: "boolean",
    description: "Include render-model.json and navigation.json in a ZIP bundle; both default to true.",
  },
];

export default function DocsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 sm:py-14">
      <header className="border-b border-neutral-200 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <Link href="/" className="font-medium text-neutral-500 hover:text-green-700">
            ← Back to OpenGolfMap
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/demo" className="font-medium text-green-700 hover:underline">
              Open demo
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
        </div>
        <h1 className="mt-10 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
          OpenGolfMap API documentation
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-neutral-600">
          Build golf-course SVGs, PNGs, JSON render models, and reusable asset
          bundles from OpenStreetMap data. This guide starts with the shortest
          route from a search to a graphic, then covers every public v1 endpoint.
        </p>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <a href="/api/v1/openapi.json" className="font-medium text-green-700 hover:underline">
            OpenAPI 3.1 contract
          </a>
          <a href="/api/v1/graphics" className="font-medium text-green-700 hover:underline">
            Builder capabilities
          </a>
          <a href="/api/v1/health" className="font-medium text-green-700 hover:underline">
            Service health
          </a>
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-8 lg:h-fit">
          <nav aria-label="Documentation sections" className="text-sm">
            <p className="mb-3 font-semibold text-neutral-900">On this page</p>
            <div className="grid gap-2 text-neutral-600">
              <a href="#quick-start" className="hover:text-green-700">Quick start</a>
              <a href="#concepts" className="hover:text-green-700">Core concepts</a>
              <a href="#search" className="hover:text-green-700">Search & import</a>
              <a href="#graphics" className="hover:text-green-700">Graphics builder</a>
              <a href="#direct-assets" className="hover:text-green-700">Direct assets</a>
              <a href="#data" className="hover:text-green-700">Data & quality</a>
              <a href="#platform" className="hover:text-green-700">Platform behavior</a>
              <a href="#errors" className="hover:text-green-700">Errors & attribution</a>
            </div>
          </nav>
        </aside>

        <article className="min-w-0 space-y-12">
          <section id="quick-start" className="scroll-mt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Quick start</h2>
            <p className="mt-3 text-sm leading-6 text-neutral-700">
              The public API lives below <code>/api/v1</code>. For local work,
              use <code>http://localhost:3000</code>; when deployed, replace it
              with your own OpenGolfMap origin. There are no API keys in the
              current API, and v1 responses allow cross-origin requests.
            </p>
            <Code>{`export BASE_URL=http://localhost:3000

# 1. Check that the server can read its course store.
curl "$BASE_URL/api/v1/health"

# 2. Search OpenStreetMap without changing anything.
curl -s "$BASE_URL/api/v1/courses/search?q=augusta%20national" > search.json

# 3. Inspect search.json, choose a result, and wrap it as a candidate.
# This uses jq; any JSON tool can produce the same { "candidate": result } body.
jq '{ candidate: .results[0] }' search.json > import.json
curl -X POST "$BASE_URL/api/v1/courses" \\
  -H "Content-Type: application/json" \\
  --data-binary @import.json

# 4. Build a display-ready PNG using that slug.
curl -X POST "$BASE_URL/api/v1/graphics" \\
  -H "Content-Type: application/json" \\
  -d '{
    "course": "augusta-national-golf-club",
    "scope": "hole",
    "hole": 5,
    "style": "normal",
    "fileType": "png",
    "width": 480,
    "autoImport": false
  }' \\
  -o augusta-hole-5.png`}</Code>
            <p className="mt-3 text-sm leading-6 text-neutral-700">
              The web <Link href="/demo" className="font-medium text-green-700 hover:underline">demo</Link> follows the same search and import flow. Use the API when you want to fetch graphics from an app, script, display, or backend.
            </p>
          </section>

          <section id="concepts" className="scroll-mt-8 border-t border-neutral-200 pt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Core concepts</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
                <h3 className="font-semibold text-neutral-900">Course candidate</h3>
                <p className="mt-1 leading-6">A real golf course returned by search. Import the exact object you select; this avoids ambiguous name matching.</p>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
                <h3 className="font-semibold text-neutral-900">Course slug</h3>
                <p className="mt-1 leading-6">The stable identifier returned after import, such as <code>augusta-national-golf-club</code>.</p>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
                <h3 className="font-semibold text-neutral-900">Render model</h3>
                <p className="mt-1 leading-6">Style-free geometry, labels, and tee data for clients that draw their own maps.</p>
              </div>
              <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-700">
                <h3 className="font-semibold text-neutral-900">Asset bundle</h3>
                <p className="mt-1 leading-6">A ZIP containing a course overview, hole files, a manifest, and optionally model and navigation JSON.</p>
              </div>
            </div>
          </section>

          <section id="search" className="scroll-mt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Search and import courses</h2>
            <p className="mt-3 text-sm leading-6 text-neutral-700">
              For new integrations, search first and post the selected candidate. This is more reliable than letting a name-only import choose the first match.
            </p>

            <Endpoint method="GET" path="/api/v1/courses/search?q={query}">
              <p>Searches OpenStreetMap without importing. <code>q</code> is required and must be 2–160 characters.</p>
              <Code>{`curl "$BASE_URL/api/v1/courses/search?q=augusta%20national"

# 200 response shape
{
  "query": "augusta national",
  "results": [
    {
      "id": "relation/123456",
      "name": "Augusta National Golf Club",
      "displayName": "Augusta National Golf Club, Augusta, Georgia, United States",
      "lat": 33.503,
      "lng": -82.020,
      "bbox": [33.49, -82.04, 33.51, -82.00],
      "osmType": "relation",
      "osmId": 123456,
      "country": "United States"
    }
  ]
}`}</Code>
              <p>A 400 response means the query is invalid; a 502 response means the upstream search provider failed.</p>
            </Endpoint>

            <Endpoint method="POST" path="/api/v1/courses">
              <p>
                Imports a selected candidate and returns the slug, feature and hole counts, plus links to rendering resources. Posting the same candidate refreshes the imported course.
              </p>
              <Code>{`# search.json was downloaded from /api/v1/courses/search
# Choose the result you want instead of relying on a name-only match.
jq '{ candidate: .results[0] }' search.json > import.json

curl -X POST "$BASE_URL/api/v1/courses" \\
  -H "Content-Type: application/json" \\
  --data-binary @import.json`}</Code>
              <p>
                Copy a candidate exactly as returned by search. The API validates its ID, OSM type and ID, coordinates, and bounding box before importing.
              </p>
              <p>
                Two advanced modes are also supported: <code>{'{"query":"..."}'}</code> performs legacy name-first import, while <code>{'{"name":"...","lat":...,"lng":...}'}</code> registers a named location when a course has not yet been mapped in OSM.
              </p>
            </Endpoint>

            <Endpoint method="GET" path="/api/v1/courses">
              <p>Lists imported course summaries. Each entry includes links for its render model, quality report, hole SVGs, course overview, and graphics builder.</p>
              <Code>{`curl "$BASE_URL/api/v1/courses"`}</Code>
            </Endpoint>
          </section>

          <section id="graphics" className="scroll-mt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Graphics builder</h2>
            <p className="mt-3 text-sm leading-6 text-neutral-700">
              The builder is the most flexible endpoint. Give it an imported slug or a course name, choose a style and output, and save the binary or JSON response. An unknown course name is searched and imported automatically unless <code>autoImport</code> is false.
            </p>

            <Endpoint method="GET" path="/api/v1/graphics">
              <p>Returns current styles, accepted color keys, formats, scopes, defaults, and a request example. Read this at startup instead of hard-coding preset names.</p>
              <Code>{`curl "$BASE_URL/api/v1/graphics"`}</Code>
            </Endpoint>

            <Endpoint method="POST" path="/api/v1/graphics">
              <p>The response body is the requested SVG, PNG, JSON, or ZIP. Save it with <code>curl -o</code>; do not attempt to parse an image or ZIP as JSON.</p>
              <Code>{`# One SVG hole map
curl -X POST "$BASE_URL/api/v1/graphics" \\
  -H "Content-Type: application/json" \\
  -d '{
    "course": "augusta-national-golf-club",
    "scope": "hole",
    "hole": 5,
    "style": "minimal",
    "fileType": "svg",
    "distanceUnit": "meters",
    "transparent": true,
    "autoImport": false
  }' \\
  -o hole-5.svg

# All course assets, including manifest and render model
curl -X POST "$BASE_URL/api/v1/graphics" \\
  -H "Content-Type: application/json" \\
  -d '{
    "course": "augusta-national-golf-club",
    "fileType": "zip",
    "assetFormat": "png",
    "style": "normal",
    "width": 800,
    "includeRenderModel": true,
    "includeNavigation": true,
    "autoImport": false
  }' \\
  -o augusta-assets.zip`}</Code>
              <ParameterTable rows={builderParameters} />
              <div className="rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950">
                <h4 className="font-semibold">Response headers</h4>
                <p className="mt-1 leading-6">Every builder response includes <code>Content-Disposition</code>, <code>ETag</code>, and <code>X-OpenGolfMap-Course-Slug</code>. It also describes the selected style, format, scope, and distance unit in <code>X-OpenGolfMap-*</code> headers.</p>
              </div>
            </Endpoint>

            <section className="rounded-lg border border-neutral-200 bg-white p-5 text-sm text-neutral-700">
              <h3 className="font-semibold text-neutral-900">Output guide</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <p><code>png</code> — ready for displays, carts, e-ink, and native UI image views.</p>
                <p><code>svg</code> — compact, scalable, and easy to recolor with embedded semantic CSS classes.</p>
                <p><code>json</code> — render model only; use it when your client draws its own graphics.</p>
                <p><code>zip</code> — overview, per-hole files, <code>manifest.json</code>, and optional model/navigation data.</p>
              </div>
            </section>

            <section className="rounded-lg border border-neutral-200 bg-white p-5 text-sm text-neutral-700">
              <h3 className="font-semibold text-neutral-900">Color overrides</h3>
              <p className="mt-2 leading-6">Pass hex colors in <code>colors</code> to override a preset. Supported keys are <code>background</code>, <code>rough</code>, <code>fairway</code>, <code>green</code>, <code>tee</code>, <code>bunker</code>, <code>water</code>, <code>trees</code>, <code>path</code>, <code>holeLine</code>, <code>pin</code>, <code>text</code>, <code>textHalo</code>, <code>distanceArc</code>, <code>distanceBadge</code>, <code>distanceText</code>, and <code>highlight</code>.</p>
              <Code>{`{
  "colors": {
    "fairway": "#54a84f",
    "green": "#91d66f",
    "water": "#3b9ed8",
    "background": "#ffffff"
  }
}`}</Code>
            </section>
          </section>

          <section id="direct-assets" className="scroll-mt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Direct SVG and PNG assets</h2>
            <p className="mt-3 text-sm leading-6 text-neutral-700">Use these GET routes when the course has already been imported and you need one predictable resource URL.</p>

            <Endpoint method="GET" path="/api/v1/courses/{slug}/holes/{n}.svg">
              <p>Renders one hole as SVG. Replace <code>.svg</code> with <code>.png</code> or add <code>?format=png</code> for PNG.</p>
              <Code>{`curl "$BASE_URL/api/v1/courses/augusta-national-golf-club/holes/5.png?theme=dark&width=480&distanceUnit=meters" \\
  -o hole-5.png`}</Code>
              <p>Query parameters: <code>theme</code>, <code>width</code> (16–4096), <code>tee</code>, <code>distanceUnit</code> or <code>unit</code>, <code>transparent=1</code>, and <code>includeLabels=0</code>.</p>
            </Endpoint>

            <Endpoint method="GET" path="/api/v1/courses/{slug}/course.svg">
              <p>Renders a full course overview as SVG.</p>
              <Code>{`curl "$BASE_URL/api/v1/courses/augusta-national-golf-club/course.svg?theme=normal&width=1600" \\
  -o augusta-course.svg`}</Code>
              <p>Query parameters are <code>theme</code>, <code>width</code> (16–8192), <code>tee</code>, <code>distanceUnit</code> or <code>unit</code>, <code>transparent=1</code>, and <code>includeLabels=0</code>.</p>
            </Endpoint>
          </section>

          <section id="data" className="scroll-mt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Render data and quality</h2>

            <Endpoint method="GET" path="/api/v1/courses/{slug}/render.json">
              <p>Returns pure render geometry, labels, selectable tees, view boxes, SVG path data, and attribution. It is style-independent and works well for custom map renderers.</p>
              <Code>{`curl "$BASE_URL/api/v1/courses/augusta-national-golf-club/render.json?distanceUnit=meters"`}</Code>
            </Endpoint>

            <Endpoint method="GET" path="/api/v1/courses/{slug}/quality">
              <p>Returns a 0–100 data-quality report plus per-hole missing features. Check it before showing incomplete source data as a finished course map.</p>
              <Code>{`curl "$BASE_URL/api/v1/courses/augusta-national-golf-club/quality"`}</Code>
            </Endpoint>

            <Endpoint method="GET" path="/api/v1/openapi.json">
              <p>Returns the machine-readable OpenAPI 3.1 contract for generated SDKs, API clients, or contract validation.</p>
              <Code>{`curl "$BASE_URL/api/v1/openapi.json" -o opengolfmap-openapi.json`}</Code>
            </Endpoint>
          </section>

          <section id="platform" className="scroll-mt-8 border-t border-neutral-200 pt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Platform behavior</h2>
            <div className="mt-4 space-y-3 text-sm leading-6 text-neutral-700">
              <p><strong className="text-neutral-900">CORS:</strong> all <code>/api/v1</code> routes allow cross-origin <code>GET</code>, <code>POST</code>, and <code>OPTIONS</code> requests. Send JSON with <code>Content-Type: application/json</code>.</p>
              <p><strong className="text-neutral-900">Caching:</strong> search and render data use short public cache lifetimes; the graphics builder exposes strong ETags and accepts <code>If-None-Match</code>. A matching builder request can return <code>304 Not Modified</code>.</p>
              <p><strong className="text-neutral-900">Side effects:</strong> search does not write data. Importing a candidate, posting a query, or using a builder request with <code>autoImport: true</code> can fetch from OpenStreetMap and persist the course in the server&apos;s course store.</p>
              <p><strong className="text-neutral-900">Non-v1 routes:</strong> <code>/api/search</code>, <code>/api/import</code>, and <code>/api/courses</code> support the web app. They are not part of the public versioned contract; build external clients against <code>/api/v1</code>.</p>
            </div>
          </section>

          <section id="errors" className="scroll-mt-8 border-t border-neutral-200 pt-8">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Errors, attribution, and support</h2>
            <div className="mt-4 space-y-4 text-sm leading-6 text-neutral-700">
              <p>Errors are JSON objects with an <code>error</code> message. Common responses are <code>400</code> for invalid input, <code>404</code> for a missing course or hole, <code>422</code> when a course has no renderable holes for a bundle, <code>502</code> when an upstream search or OSM import fails, and <code>500</code> for unexpected builder errors.</p>
              <Code>{`{
  "error": "Hole 19 not found. Available holes: 1, 2, 3, ..."
}`}</Code>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950">
                <h3 className="font-semibold">OpenStreetMap attribution is required</h3>
                <p className="mt-1">Course data is © OpenStreetMap contributors and licensed under ODbL. Display a visible attribution anywhere you show a rendered map. Generated SVGs include it as a comment, but your product is still responsible for presenting the credit.</p>
              </div>
              <p>For implementation details, examples, and releases, visit the <a href="https://github.com/magnus188/Opengolf" target="_blank" rel="noreferrer" className="font-medium text-green-700 hover:underline">OpenGolfMap GitHub repository</a>.</p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
