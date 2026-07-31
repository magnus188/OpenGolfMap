/**
 * Local planar projection for a single hole.
 *
 * OSM coordinates are WGS84 (lng/lat). For rendering one hole we project to a
 * local metres grid using an equirectangular approximation about an origin
 * latitude, then flip Y so that north is up in SVG (SVG y grows downward).
 */

export const EARTH_RADIUS_M = 6_378_137;
const DEG2RAD = Math.PI / 180;

export interface Projector {
  /** [lng, lat] -> [x, y] in metres, Y already flipped for SVG. */
  project(lng: number, lat: number): [number, number];
  /** [x, y] in the unrotated local grid -> [lng, lat]. */
  unproject(x: number, y: number): [number, number];
}

export function makeProjector(originLng: number, originLat: number): Projector {
  const cosLat = Math.cos(originLat * DEG2RAD);
  return {
    project(lng: number, lat: number): [number, number] {
      const x = (lng - originLng) * DEG2RAD * EARTH_RADIUS_M * cosLat;
      const y = (lat - originLat) * DEG2RAD * EARTH_RADIUS_M;
      // Flip Y for SVG (north up).
      return [x, -y];
    },
    unproject(x: number, y: number): [number, number] {
      const lng =
        originLng + x / (DEG2RAD * EARTH_RADIUS_M * cosLat);
      const lat = originLat - y / (DEG2RAD * EARTH_RADIUS_M);
      return [lng, lat];
    },
  };
}

export interface LocalProjection {
  type: "local-equirectangular";
  origin: { lng: number; lat: number };
  earthRadiusMeters: number;
  /** Clockwise-positive in SVG coordinates (where Y grows southward). */
  rotationRadians: number;
}

/** WGS84 -> the exact rotated local-metre grid used by a rendered hole. */
export function projectWgs84ToLocal(
  lng: number,
  lat: number,
  projection: LocalProjection
): [number, number] {
  const [x, y] = makeProjector(
    projection.origin.lng,
    projection.origin.lat
  ).project(lng, lat);
  const cos = Math.cos(projection.rotationRadians);
  const sin = Math.sin(projection.rotationRadians);
  return [x * cos - y * sin, x * sin + y * cos];
}

/** The inverse of projectWgs84ToLocal, useful for contract validation. */
export function unprojectLocalToWgs84(
  x: number,
  y: number,
  projection: LocalProjection
): [number, number] {
  const cos = Math.cos(projection.rotationRadians);
  const sin = Math.sin(projection.rotationRadians);
  const unrotatedX = x * cos + y * sin;
  const unrotatedY = -x * sin + y * cos;
  return makeProjector(
    projection.origin.lng,
    projection.origin.lat
  ).unproject(unrotatedX, unrotatedY);
}
