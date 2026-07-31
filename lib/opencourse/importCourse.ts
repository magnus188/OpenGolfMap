import {
  areaIdFor,
  buildAreaQuery,
  buildBboxQuery,
  fetchOverpass,
} from "@/lib/overpass";
import { overpassToGeoJSON } from "@/lib/osm/toGeoJSON";
import { createEmptyCourse, slugify } from "./create";
import { mergeOsm } from "./merge";
import { loadCourse, saveCourse } from "./storage";
import { validateImportParams } from "./validation";

export interface ImportParams {
  name: string;
  slug?: string;
  lat: number;
  lng: number;
  /** [south, west, north, east] */
  bbox: [number, number, number, number];
  country?: string;
  osmType?: "node" | "way" | "relation";
  osmId?: number;
}

export interface ImportResult {
  slug: string;
  name: string;
  holes: number;
  features: number;
  created: boolean;
}

/**
 * Full import pipeline: fetch OSM (area-scoped, bbox fallback) → load-or-create
 * the OpenCourse doc → merge → save. Shared by the web UI import route and the
 * public v1 API.
 */
export async function importCourse(params: ImportParams): Promise<ImportResult> {
  validateImportParams(params);
  const slug = params.slug ?? slugify(params.name);

  // Prefer an area-scoped query (excludes neighbouring courses); fall back to
  // the bbox if that yields nothing.
  const areaId =
    params.osmType && params.osmId != null
      ? areaIdFor(params.osmType, params.osmId)
      : null;

  let geo: ReturnType<typeof overpassToGeoJSON> | null = null;
  if (areaId != null) {
    geo = overpassToGeoJSON(await fetchOverpass(buildAreaQuery(areaId)));
  }
  if (!geo || geo.features.length === 0) {
    geo = overpassToGeoJSON(await fetchOverpass(buildBboxQuery(params.bbox)));
  }

  const existing = await loadCourse(slug);
  const base =
    existing ??
    createEmptyCourse({
      name: params.name,
      slug,
      lat: params.lat,
      lng: params.lng,
      country: params.country,
    });

  const merged = mergeOsm(base, geo, params.bbox);
  // The caller-supplied element (user-picked search result) beats merge-time
  // detection — a bbox can contain a neighbouring course's polygon.
  if (params.osmType && params.osmId != null) {
    merged.source.osm!.element = { type: params.osmType, id: params.osmId };
  }
  await saveCourse(merged);

  return {
    slug: merged.slug,
    name: merged.name,
    holes: merged.holes.length,
    features: merged.features.features.length,
    created: existing == null,
  };
}
