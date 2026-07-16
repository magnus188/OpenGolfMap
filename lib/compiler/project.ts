/**
 * Local planar projection for a single hole.
 *
 * OSM coordinates are WGS84 (lng/lat). For rendering one hole we project to a
 * local metres grid using an equirectangular approximation about an origin
 * latitude, then flip Y so that north is up in SVG (SVG y grows downward).
 */

const EARTH_RADIUS_M = 6_378_137;
const DEG2RAD = Math.PI / 180;

export interface Projector {
  /** [lng, lat] -> [x, y] in metres, Y already flipped for SVG. */
  project(lng: number, lat: number): [number, number];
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
  };
}
