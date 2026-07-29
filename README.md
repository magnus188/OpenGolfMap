# OpenGolfMap

[![Deploy project site](https://github.com/magnus188/Opengolf/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/magnus188/Opengolf/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![OpenStreetMap](https://img.shields.io/badge/data-OpenStreetMap-7ebc6f.svg)](https://www.openstreetmap.org/copyright)

OpenGolfMap is an open source, API-first golf graphics builder. It turns
OpenStreetMap course geometry into standalone SVG, PNG, render-model JSON, or
ZIP libraries for Raspberry Pi displays, e-ink screens, golf carts, native
apps, and the included web UI.

**[Visit the project site](https://magnus188.github.io/Opengolf/)** ·
**[Browse the source](https://github.com/magnus188/Opengolf)** ·
**[See releases](https://github.com/magnus188/Opengolf/releases)**

## What lives where

The [GitHub Pages site](https://magnus188.github.io/Opengolf/) is a static
project homepage and contributor entry point. The full Next.js app is a
self-hosted service: its importer, API routes, and course storage need a Node
runtime and are not executable inside GitHub Pages.

| Use case | Start here |
| --- | --- |
| Learn about the project | [Project site](https://magnus188.github.io/Opengolf/) |
| Run the importer and API | [Quick start](#quick-start) |
| Read endpoint docs | Run the app, then open [`/docs`](http://localhost:3000/docs) |
| Download a version | [GitHub Releases](https://github.com/magnus188/Opengolf/releases) |
| Improve the code or docs | [Contributing](CONTRIBUTING.md) |

## Why this project is open

- **Open source code:** the application is released under the MIT License.
- **Open source map data:** course data comes from OpenStreetMap and remains
  subject to the [ODbL attribution and share-alike terms](https://www.openstreetmap.org/copyright).
- **Portable outputs:** clients can consume SVG, PNG, JSON, or ZIP assets
  without adopting the web UI.
- **Community corrections:** geometry fixes belong in OpenStreetMap; local
  classification overrides survive re-imports.

## Quick start

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
# open http://localhost:3000
```

Search a well-mapped course such as *Augusta National Golf Club*. The app
imports OSM data, saves an OpenCourse document under
`data/courses/<slug>.opencourse.json`, and renders each hole.

For a production-like local instance:

```bash
docker compose up --build -d
curl http://localhost:3000/api/v1/health
```

## Public API (v1)

The website showcases the same API intended for external clients. All v1
endpoints allow cross-origin requests. The human-readable docs are available at
`/docs`; the machine-readable contract is at `/api/v1/openapi.json`.

| Endpoint | Purpose |
| --- | --- |
| `POST /api/v1/graphics` | Course + style + file type → SVG, PNG, JSON, or ZIP |
| `GET /api/v1/graphics` | Discover supported styles, formats, scopes, and defaults |
| `GET /api/v1/health` | Readiness check for Docker and service monitors |
| `POST /api/v1/courses` | Search worldwide, import OSM data, and save an OpenCourse document |
| `GET /api/v1/courses` | List imported courses with resource links |
| `GET /api/v1/courses/:slug/holes/:n.svg` | Garmin-style hole graphic |
| `GET /api/v1/courses/:slug/holes/:n.png` | Display-ready PNG for Pi, e-ink, or cart clients |
| `GET /api/v1/courses/:slug/render.json` | Styling-independent render model |
| `GET /api/v1/courses/:slug/quality` | Per-hole completeness report |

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

Use `fileType: "json"` for a styling-independent render model, or
`fileType: "zip"` with `assetFormat: "svg"` or `"png"` for a reusable course
library. Set `distanceUnit` to `yards` or `meters`; SVG/PNG labels and arcs
follow that choice while JSON keeps both units available.

### Raspberry Pi client

The included example has no third-party Python dependencies:

```bash
python3 examples/rpi/fetch_graphic.py \
  --api http://your-opengolfmap-host:3000 \
  --course "Augusta National Golf Club" \
  --scope hole --hole 1 --file-type png --width 480 \
  --distance-unit meters --output /tmp/hole-1.png
```

## Self-hosting

The production image uses Next.js standalone output and persists imported
course documents in a named Docker volume. Put a reverse proxy with TLS,
authentication, and rate limiting in front before exposing the service publicly.
First-time imports call external geocoding and OpenStreetMap services and should
not be left unbounded.

To use hosted storage instead of local JSON files, create a free
[Supabase](https://supabase.com) project, run the SQL in
[`.env.example`](.env.example), and set `SUPABASE_URL` plus
`SUPABASE_SERVICE_ROLE_KEY` in the container.

## Project layout

| Path | Responsibility |
| --- | --- |
| [`website/`](website/) | Static GitHub Pages project site |
| [`lib/opencourse/`](lib/opencourse/) | Schema, creation, merging, and storage |
| [`lib/compiler/`](lib/compiler/) | OpenCourse → `RenderModel` |
| [`lib/renderer/`](lib/renderer/) | SVG renderer and themes |
| [`lib/graphics/builder.ts`](lib/graphics/builder.ts) | Framework-independent request validation and rendering |
| [`app/api/`](app/api/) | Search, import, and v1 API route handlers |
| [`examples/rpi/`](examples/rpi/) | Dependency-free Raspberry Pi API client |
| [`.github/`](.github/) | Pages deployment, tagged releases, and contribution templates |

## Editing courses

Each course page has an **Edit** view (`/course/:slug/edit`):

- Classification fixes (wrong hole, wrong kind, hide a feature) are saved as
  overrides in the course document and survive re-imports.
- Geometry fixes belong in OpenStreetMap. Use the built-in FairwayMapper or OSM
  iD links, then re-import so everyone benefits from the correction.
- A course that is not mapped yet can be created, then completed in OSM.

## Releases

Releases are created from version tags such as `v0.1.0`. The release workflow
generates GitHub release notes and source archives automatically. Keep notable
changes in [`CHANGELOG.md`](CHANGELOG.md), and use the release page as the
stable download link for clients and self-hosters.

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request. Bug
reports and ideas are welcome through [GitHub Issues](https://github.com/magnus188/Opengolf/issues).

## Attribution and licensing

Code and original project assets are MIT-licensed; see [`LICENSE`](LICENSE).
Course data © OpenStreetMap contributors and is licensed under ODbL. If you
display rendered maps, credit OpenStreetMap. Rendered SVGs embed attribution as
a comment.

Nominatim and Overpass are called server-side to avoid CORS and respect their
usage policies. OSM quality varies by course, so clients should check the
`/quality` endpoint before treating a course as complete.

## Out of scope

Auth, a database, an official OpenCourse exporter, and AI features such as
polygon improvement, bunker/green detection, or automatic corrections.
