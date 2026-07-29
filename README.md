# OpenGolfMap

An API-first golf graphics builder with a showcase website. Give the service a
course name or stored slug, a style, and an output format; get standalone SVG,
PNG, render-model JSON, or a ZIP library of course graphics back. It is designed
to be self-hosted and consumed by Raspberry Pi displays, e-ink screens, cart
interfaces, native apps, and the included web UI.

## Pipeline

```
RPi / app / website → Graphics Builder API
                       ↓
Course resolver → OSM import → OpenCourse JSON → compiler → RenderModel
                                                    ↓
                                      SVG / PNG / JSON / ZIP
```

## Stack

Next.js (App Router) · React · TypeScript · Tailwind · Turf.js ·
`osmtogeojson` · SVG renderer.

## Data model

This project uses a **geometry-first** OpenCourse format. The published OpenCourse
standard (opensourcegolf.com) is non-geometric — it stores par/distances/hazards
but no polygon outlines — so we keep the useful metadata fields and make a
GeoJSON `FeatureCollection` first-class (see [`lib/opencourse/schema.ts`](lib/opencourse/schema.ts)).
Geometry is stored in WGS84; projection to a planar grid happens only in the
compiler, keeping stored data render-independent.

## Getting started

```bash
npm install
npm run dev
# open http://localhost:3000
```

Search a well-mapped course (e.g. *Augusta National Golf Club*), select it, and
the app imports OSM data, saves an OpenCourse document under
`data/courses/<slug>.opencourse.json`, then renders each hole.

## Public API (v1)

The website is a showcase for the same API intended for external clients. All
v1 endpoints are CORS-open. Human-readable docs are at
[/docs](http://localhost:3000/docs); the machine-readable contract is at
[/api/v1/openapi.json](http://localhost:3000/api/v1/openapi.json).

| Endpoint | Purpose |
| --- | --- |
| `POST /api/v1/graphics` | Main builder: course + style + file type → SVG, PNG, JSON, or ZIP |
| `GET /api/v1/graphics` | Discover supported styles, formats, scopes, and defaults |
| `GET /api/v1/health` | Readiness check for Docker and service monitors |
| `POST /api/v1/courses` `{"query":"augusta national"}` | One-shot: search worldwide, import OSM, save OpenCourse doc |
| `GET /api/v1/courses` | List imported courses with resource links |
| `GET /api/v1/courses/:slug/holes/:n.svg?theme=garmin&width=800` | Garmin-style hole graphic: corridor-clipped, distance arcs, pin flag |
| `GET /api/v1/courses/:slug/holes/:n.png?width=480` | Same as PNG — for RPi / e-ink / cart displays without an SVG rasterizer |
| `GET /api/v1/courses/:slug/render.json` | Full render model (pure geometry, no styling) for custom renderers |
| `GET /api/v1/courses/:slug/quality` | Per-hole completeness report (OSM quality varies — check this) |

The SVG string serializer and the web UI's React renderer share one core
([lib/renderer/svgParts.ts](lib/renderer/svgParts.ts)), so API and UI output
cannot drift apart.

### Build a graphic in one request

```bash
curl -X POST http://localhost:3000/api/v1/graphics \
  -H "Content-Type: application/json" \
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
    "width": 480
  }' \
  -o hole-1.png
```

Set `"includeLabels": false` to download clean map artwork without hole, par,
yardage, or distance-marker text. It defaults to `true`.

`course` can be an imported slug or a human-readable name. If it is not stored,
the builder searches and imports it from OpenStreetMap on the first request.
For a display loop, import once and send `"autoImport": false` so a typo never
triggers network work.

Use `"fileType": "zip"` and `"assetFormat": "svg"` (or `"png"`) to get a
reusable library containing `course.svg`, `holes/1.svg`, … and
`manifest.json`. Use `"fileType": "json"` for the styling-independent render
model if the client draws with its own graphics library.

### Units and custom themes

Set `"distanceUnit": "yards"` or `"meters"`. Rendered SVG/PNG labels and
distance arcs use that system. The JSON model remains portable: it includes
canonical `lengthMeters`, tee distances in both `yards` and `meters`, and
`arcsByUnit` for accurate local switching without another API request.

Use the optional flat `colors` object to override semantic parts of any preset:

```json
{
  "style": "garmin",
  "distanceUnit": "meters",
  "colors": {
    "background": "#101820",
    "rough": "#315c35",
    "fairway": "#4f9d55",
    "green": "#84d26a",
    "bunker": "#dfc98e",
    "water": "#358fc4",
    "text": "#ffffff"
  }
}
```

`GET /api/v1/graphics` returns every supported color key and each preset's
semantic palette. Standalone SVGs also include stable classes such as
`.ogm-fairway`, `.ogm-green`, `.ogm-water`, `.ogm-label`, and
`.ogm-distance-arc`, so an inline SVG can be recolored locally with CSS. For
complete renderer control on a Pi, fetch `fileType: "json"` and style the
geometry locally; colors are intentionally not baked into that data response.

### Raspberry Pi client

The example has no third-party Python dependencies:

```bash
python3 examples/rpi/fetch_graphic.py \
  --api http://your-opengolfmap-host:3000 \
  --course "Augusta National Golf Club" \
  --scope hole --hole 1 --file-type png --width 480 \
  --distance-unit meters \
  --color fairway=#54a84f --color water=#3b9ed8 \
  --output /tmp/hole-1.png
```

For an offline asset directory, request the full bundle:

```bash
python3 examples/rpi/fetch_graphic.py \
  --api http://your-opengolfmap-host:3000 \
  --course "Augusta National Golf Club" \
  --file-type zip --asset-format svg --scope bundle \
  --output course-assets.zip
```

## Self-hosting

The production image uses Next.js standalone output and persists imported course
documents in a named Docker volume:

```bash
docker compose up --build -d
curl http://localhost:3000/api/v1/health
```

To use hosted storage instead of the volume, set `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in the container (see `.env.example`). Put a reverse
proxy with TLS, authentication, and rate limiting in front before exposing the
service publicly; first-time course imports call external geocoding and
OpenStreetMap services and should not be left unbounded.

## Project layout

| Path | Responsibility |
| --- | --- |
| [`lib/photon.ts`](lib/photon.ts) | Fuzzy golf-course search (Photon, type-ahead) |
| [`lib/overpass.ts`](lib/overpass.ts) | Overpass query (area-scoped, bbox fallback) |
| [`lib/osm/toGeoJSON.ts`](lib/osm/toGeoJSON.ts) | Overpass JSON → GeoJSON |
| [`lib/opencourse/`](lib/opencourse/) | Schema, create, merge, file storage |
| [`lib/compiler/`](lib/compiler/) | OpenCourse → `RenderModel` (project, draw order, labels) |
| [`lib/renderer/`](lib/renderer/) | `SvgRenderer` + themes (Garmin / Minimal / Dark / Livid) |
| [`lib/graphics/builder.ts`](lib/graphics/builder.ts) | Framework-independent request validation, course resolution, rendering, rasterization, and bundles |
| [`app/api/`](app/api/) | `search`, `import`, `courses` route handlers |
| [`examples/rpi/`](examples/rpi/) | Dependency-free Raspberry Pi API client |

## Editing courses

Each course page has an **Edit** view (`/course/:slug/edit`):

- **Classification fixes** (wrong hole, wrong kind, hide a feature) are saved as
  *overrides* in the course document and **survive re-imports**.
- **Geometry fixes** (draw/move polygons) belong in OpenStreetMap — use the
  built-in links to [FairwayMapper](https://fairwaymapper.com) or the OSM iD
  editor, then hit **Re-import from OSM**. Everyone benefits from OSM edits.
- Searching a course that isn't in OSM offers a **create** flow: pick the
  place, get an empty course document, map it in OSM, re-import.

## Hosted storage (Supabase)

By default courses are JSON files under `data/courses/`. To host them, create a
free [Supabase](https://supabase.com) project, run the SQL from
[.env.example](.env.example), and set `SUPABASE_URL` +
`SUPABASE_SERVICE_ROLE_KEY`. The storage layer
([lib/opencourse/storage.ts](lib/opencourse/storage.ts)) switches automatically.

## Notes

- Nominatim and Overpass are called **server-side** to avoid CORS and respect
  each endpoint's usage policy. Public Overpass mirrors occasionally return
  `504` under load — just retry the import.
- Hole assignment prefers **explicit OSM hole tags** on each feature (`ref=7`,
  `description="Hole 7 greenside bunker"`, …) which most detailed courses carry.
  Features without such tags fall back to spatial assignment (nearest play-line);
  courses with no `golf=hole` lines *and* no hole tags (e.g. Bogstad) fall back to
  green-based clustering with inferred numbering. Each hole is deduped to a single
  green.
- OSM golf mapping quality varies. Where a bbox contains a second course sharing
  hole numbers (e.g. Augusta's separate Par-3 course), the merge keeps the
  **longest** play-line per hole number as canonical, and corridor pruning drops
  features too far from a hole's line/green (tees anchor to the line start, pins
  to the green end; displaced tees/pins reattach to the correct neighbour hole).
- Holes render **green-up / tee-down** (Garmin convention) via a per-hole
  rotation of the tee→green axis. Tees are selectable — named from OSM
  (`tee=championship`, colours) when tagged, else "Tee 1..n" by length — with
  per-tee distances in both yards and metres.
- Course data © OpenStreetMap contributors (ODbL).

## Out of scope

Auth, a database, an official-OpenCourse exporter, and all AI features
(polygon improvement, bunker/green detection, corrections).
