/**
 * Overpass API helpers. Called server-side only.
 */

/** Public Overpass mirrors, tried in order — they get busy and return 429/504. */
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

/** Minimal shape of the Overpass JSON response (osmtogeojson consumes this). */
export interface OverpassResponse {
  version?: number;
  generator?: string;
  elements: OverpassElement[];
}

export interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  members?: unknown[];
  tags?: Record<string, string>;
}

/**
 * Build a query fetching all golf + relevant natural/path features inside a
 * bounding box. bbox is [south, west, north, east].
 */
export function buildBboxQuery(
  bbox: [number, number, number, number],
  timeoutSec = 60
): string {
  const bb = bbox.join(",");
  return `[out:json][timeout:${timeoutSec}];
(
  nwr["golf"](${bb});
  nwr["leisure"="golf_course"](${bb});
  nwr["natural"="water"](${bb});
  nwr["natural"="wood"](${bb});
  way["highway"="path"](${bb});
);
out body geom;
>;
out skel qt;`;
}

/**
 * Overpass area id for an OSM element: ways add 2400000000, relations add
 * 3600000000. Nodes have no area. Returns null when no area is possible.
 */
export function areaIdFor(
  osmType: "node" | "way" | "relation",
  osmId: number
): number | null {
  if (osmType === "way") return 2_400_000_000 + osmId;
  if (osmType === "relation") return 3_600_000_000 + osmId;
  return null;
}

/** Build a query scoped to a single golf_course area. */
export function buildAreaQuery(areaId: number, timeoutSec = 60): string {
  return `[out:json][timeout:${timeoutSec}];
area(${areaId})->.a;
(
  nwr["golf"](area.a);
  nwr["natural"="water"](area.a);
  nwr["natural"="wood"](area.a);
  way["highway"="path"](area.a);
);
out body geom;
>;
out skel qt;`;
}

export async function fetchOverpass(query: string): Promise<OverpassResponse> {
  let lastErr: Error | null = null;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "OpenGolfMap/0.1 (PoC; contact via repo)",
        },
        body: "data=" + encodeURIComponent(query),
        signal: AbortSignal.timeout(90_000),
      });

      if (res.ok) return (await res.json()) as OverpassResponse;

      // 429/504 are transient — try the next mirror; other codes too.
      const text = await res.text().catch(() => "");
      lastErr = new Error(
        `Overpass ${endpoint} failed (${res.status}): ${text.slice(0, 200)}`
      );
    } catch (err) {
      lastErr = err as Error;
    }
  }

  throw lastErr ?? new Error("Overpass request failed on all mirrors");
}
