/**
 * Golf-course search via Nominatim (nominatim.openstreetmap.org) — freshness
 * fallback for when Photon finds nothing. Photon's public index lags OSM by
 * days, while Nominatim ingests edits within minutes, so a freshly mapped
 * course is findable here first. Unlike Photon it only matches whole words,
 * so it's a fallback, not a type-ahead replacement. Server-side only; the
 * usage policy caps traffic at 1 req/s, hence the throttle below.
 */

import type { GolfSearchResult } from "./photon";

const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";

interface NominatimPlace {
  osm_type?: "node" | "way" | "relation";
  osm_id?: number;
  lat: string;
  lon: string;
  category?: string;
  type?: string;
  name?: string;
  display_name?: string;
  /** [minLat, maxLat, minLon, maxLon] as strings */
  boundingbox?: [string, string, string, string];
  address?: { country?: string };
}

// Nominatim's usage policy allows at most 1 request per second.
let nextAllowedAt = 0;

async function throttle(): Promise<void> {
  const wait = nextAllowedAt - Date.now();
  nextAllowedAt = Math.max(nextAllowedAt, Date.now()) + 1_000;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}

export async function searchGolfCoursesNominatim(
  query: string
): Promise<GolfSearchResult[]> {
  const url = new URL(NOMINATIM_ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "10");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "en");

  await throttle();
  const res = await fetch(url, {
    headers: { "User-Agent": "OpenGolfMap/0.1 (PoC; contact via repo)" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`Nominatim request failed (${res.status})`);

  const places = (await res.json()) as NominatimPlace[];

  return places
    .filter(
      (p) =>
        p.osm_id != null &&
        p.osm_type != null &&
        p.category === "leisure" &&
        p.type === "golf_course"
    )
    .map((p) => {
      const lat = parseFloat(p.lat);
      const lng = parseFloat(p.lon);
      return {
        id: `${p.osm_type!}/${p.osm_id!}`,
        name: p.name || p.display_name || "Golf course",
        displayName: p.display_name ?? p.name ?? "",
        lat,
        lng,
        bbox: bboxOf(p, lat, lng),
        osmType: p.osm_type!,
        osmId: p.osm_id!,
        country: p.address?.country,
      } satisfies GolfSearchResult;
    });
}

function bboxOf(
  p: NominatimPlace,
  lat: number,
  lng: number
): [number, number, number, number] {
  if (p.boundingbox) {
    const [minLat, maxLat, minLon, maxLon] = p.boundingbox.map(Number);
    return [minLat, minLon, maxLat, maxLon]; // south, west, north, east
  }
  // No extent: build a ~1km box around the point.
  const d = 0.007;
  return [lat - d, lng - d, lat + d, lng + d];
}
