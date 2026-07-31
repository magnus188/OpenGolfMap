import type { Geometry } from "geojson";

/**
 * The compiler expects finite WGS84 coordinates. OSM data is normally clean,
 * but a partially assembled relation or a hand-edited OpenCourse document
 * should never make an entire course graphic fail to render.
 */

type PositionLike = unknown[];

function isPosition(value: unknown): value is PositionLike {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    value[1] >= -90 &&
    value[1] <= 90
  );
}

function isLine(value: unknown, minimumPositions = 2): value is PositionLike[] {
  if (!Array.isArray(value) || value.length < minimumPositions) return false;
  if (!value.every(isPosition)) return false;

  const [firstLng, firstLat] = value[0];
  return value.some(([lng, lat]) => lng !== firstLng || lat !== firstLat);
}

function isPolygon(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    // A ring needs at least three distinct vertices plus the closing point.
    value.every((ring) => isLine(ring, 4))
  );
}

/** True for the geometry types the renderer can safely project and draw. */
export function isUsableGeometry(value: unknown): value is Geometry {
  if (!value || typeof value !== "object") return false;
  const geometry = value as { type?: unknown; coordinates?: unknown };

  switch (geometry.type) {
    case "Point":
      return isPosition(geometry.coordinates);
    case "LineString":
      return isLine(geometry.coordinates);
    case "MultiLineString":
      return (
        Array.isArray(geometry.coordinates) &&
        geometry.coordinates.length > 0 &&
        geometry.coordinates.every((line) => isLine(line))
      );
    case "Polygon":
      return isPolygon(geometry.coordinates);
    case "MultiPolygon":
      return (
        Array.isArray(geometry.coordinates) &&
        geometry.coordinates.length > 0 &&
        geometry.coordinates.every(isPolygon)
      );
    default:
      return false;
  }
}
