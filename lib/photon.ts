/**
 * Golf-course search via Photon (photon.komoot.io) — an OSM geocoder built for
 * type-ahead / fuzzy autocomplete. We filter to `leisure=golf_course` so partial
 * input like "bogst" or "peble" still surfaces the right course. Server-side only.
 */

const PHOTON_ENDPOINT = "https://photon.komoot.io/api/";

export interface GolfSearchResult {
  /** Stable identity for selecting this exact OSM candidate. */
  id: string;
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  /** [south, west, north, east] */
  bbox: [number, number, number, number];
  osmType: "node" | "way" | "relation";
  osmId: number;
  country?: string;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: "N" | "W" | "R";
    osm_key?: string;
    osm_value?: string;
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    /** [minLon, maxLat, maxLon, minLat] */
    extent?: [number, number, number, number];
  };
}

const OSM_TYPE: Record<string, GolfSearchResult["osmType"]> = {
  N: "node",
  W: "way",
  R: "relation",
};

function displayNameOf(p: PhotonFeature["properties"]): string {
  return [p.name, p.city, p.state, p.country].filter(Boolean).join(", ");
}

function bboxOf(f: PhotonFeature): [number, number, number, number] {
  const e = f.properties.extent;
  if (e) {
    const [minLon, maxLat, maxLon, minLat] = e;
    return [minLat, minLon, maxLat, maxLon]; // south, west, north, east
  }
  // Node with no extent: build a ~1km box around the point.
  const [lon, lat] = f.geometry.coordinates;
  const d = 0.007;
  return [lat - d, lon - d, lat + d, lon + d];
}

export async function searchGolfCourses(
  query: string
): Promise<GolfSearchResult[]> {
  return photonSearch(query, true);
}

/** General place search — used to locate a brand-new course when the golf
 *  search finds nothing (the "create it" flow). */
export async function searchPlaces(query: string): Promise<GolfSearchResult[]> {
  return photonSearch(query, false);
}

async function photonSearch(
  query: string,
  golfOnly: boolean
): Promise<GolfSearchResult[]> {
  const url = new URL(PHOTON_ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", golfOnly ? "10" : "5");
  if (golfOnly) url.searchParams.set("osm_tag", "leisure:golf_course");
  url.searchParams.set("lang", "en");

  const res = await fetch(url, {
    headers: { "User-Agent": "OpenGolfMap/0.1 (PoC; contact via repo)" },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`Photon request failed (${res.status})`);

  const data = (await res.json()) as { features?: PhotonFeature[] };
  const features = data.features ?? [];

  return features
    .filter(
      (f) =>
        f.properties.osm_id != null &&
        f.properties.osm_type != null &&
        (!golfOnly ||
          f.properties.osm_key !== "leisure" ||
          f.properties.osm_value === "golf_course")
    )
    .map((f) => {
      const [lon, lat] = f.geometry.coordinates;
      return {
        id: `${OSM_TYPE[f.properties.osm_type!]}/${f.properties.osm_id!}`,
        name: f.properties.name || displayNameOf(f.properties) || "Golf course",
        displayName: displayNameOf(f.properties),
        lat,
        lng: lon,
        bbox: bboxOf(f),
        osmType: OSM_TYPE[f.properties.osm_type!],
        osmId: f.properties.osm_id!,
        country: f.properties.country,
      } satisfies GolfSearchResult;
    });
}
