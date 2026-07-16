# OpenGolfMap (PoC)

Search a golf course, import its **OpenStreetMap** data, compile it into a
render model, and draw **Garmin-style hole maps** — with switchable themes.

## Pipeline

```
Search (Nominatim) → OSM import (Overpass) → OpenCourse JSON
        → merge → compile → RenderModel → themed SVG
```

## Stack

Next.js (App Router) · React · TypeScript · Tailwind · Turf.js ·
`osmtogeojson` · SVG renderer.

## Data model

This PoC uses a **geometry-first** OpenCourse format. The published OpenCourse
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

The product is an API: course in → Garmin-style vector graphics out. All v1
endpoints are CORS-open. Full docs with examples at [/docs](http://localhost:3000/docs).

| Endpoint | Purpose |
| --- | --- |
| `POST /api/v1/courses` `{"query":"augusta national"}` | One-shot: search worldwide, import OSM, save OpenCourse doc |
| `GET /api/v1/courses` | List imported courses with resource links |
| `GET /api/v1/courses/:slug/holes/:n.svg?theme=garmin&width=800` | Garmin-style hole graphic: corridor-clipped, distance arcs, pin flag |
| `GET /api/v1/courses/:slug/holes/:n.png?width=480` | Same as PNG — for RPi / e-ink / cart displays without an SVG rasterizer |
| `GET /api/v1/courses/:slug/render.json` | Full render model (pure geometry, no styling) for custom renderers |
| `GET /api/v1/courses/:slug/quality` | Per-hole completeness report (OSM quality varies — check this) |

The SVG string serializer and the web UI's React renderer share one core
([lib/renderer/svgParts.ts](lib/renderer/svgParts.ts)), so API and UI output
cannot drift apart.

## Project layout

| Path | Responsibility |
| --- | --- |
| [`lib/photon.ts`](lib/photon.ts) | Fuzzy golf-course search (Photon, type-ahead) |
| [`lib/overpass.ts`](lib/overpass.ts) | Overpass query (area-scoped, bbox fallback) |
| [`lib/osm/toGeoJSON.ts`](lib/osm/toGeoJSON.ts) | Overpass JSON → GeoJSON |
| [`lib/opencourse/`](lib/opencourse/) | Schema, create, merge, file storage |
| [`lib/compiler/`](lib/compiler/) | OpenCourse → `RenderModel` (project, draw order, labels) |
| [`lib/renderer/`](lib/renderer/) | `SvgRenderer` + themes (Garmin / Minimal / Dark) |
| [`app/api/`](app/api/) | `search`, `import`, `courses` route handlers |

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
  per-tee yardage to the green.
- Course data © OpenStreetMap contributors (ODbL).

## Out of scope (PoC)

Auth, a database, an official-OpenCourse exporter, and all AI features
(polygon improvement, bunker/green detection, corrections).
