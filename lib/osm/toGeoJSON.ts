import osmtogeojson from "osmtogeojson";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import type { OverpassResponse } from "@/lib/overpass";

/**
 * Convert a raw Overpass JSON response into a GeoJSON FeatureCollection.
 * We use flatProperties so `id` and OSM tags land directly on feature.properties.
 */
export function overpassToGeoJSON(
  osm: OverpassResponse
): FeatureCollection<Geometry, Record<string, unknown>> {
  const fc = osmtogeojson(osm, { flatProperties: false });
  return fc as FeatureCollection<Geometry, Record<string, unknown>>;
}

/** osmtogeojson keeps the source id at feature.id like "way/123". */
export function osmIdOf(f: Feature): string | undefined {
  return typeof f.id === "string" || typeof f.id === "number"
    ? String(f.id)
    : undefined;
}
