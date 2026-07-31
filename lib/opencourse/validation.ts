/** Maximum extent accepted for one golf-course import, in degrees. */
const MAX_BBOX_LAT_SPAN = 0.5;
const MAX_BBOX_LNG_SPAN = 0.75;

export class ImportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportValidationError";
  }
}

export function isCourseName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= 2 &&
    value.trim().length <= 160
  );
}

export function isLatitude(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isLongitude(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -180 &&
    value <= 180
  );
}

export function isCountry(value: unknown): value is string | undefined {
  return value === undefined || (typeof value === "string" && value.length <= 120);
}

export function isImportBbox(
  value: unknown
): value is [number, number, number, number] {
  if (!Array.isArray(value) || value.length !== 4) return false;
  const [south, west, north, east] = value;
  return (
    isLatitude(south) &&
    isLongitude(west) &&
    isLatitude(north) &&
    isLongitude(east) &&
    south < north &&
    west < east &&
    north - south <= MAX_BBOX_LAT_SPAN &&
    east - west <= MAX_BBOX_LNG_SPAN
  );
}

/** Validate every external value before it is interpolated into an Overpass query. */
export function validateImportParams(value: unknown): void {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ImportValidationError("Import body must be an object");
  }
  const params = value as Record<string, unknown>;
  if (!isCourseName(params.name)) {
    throw new ImportValidationError("name must be between 2 and 160 characters");
  }
  if (!isLatitude(params.lat) || !isLongitude(params.lng)) {
    throw new ImportValidationError("lat and lng must be valid WGS84 coordinates");
  }
  if (!isImportBbox(params.bbox)) {
    throw new ImportValidationError(
      "bbox must be a valid [south, west, north, east] golf-course extent"
    );
  }
  if (!isCountry(params.country)) {
    throw new ImportValidationError("country must be a string up to 120 characters");
  }

  const hasType = params.osmType !== undefined;
  const hasId = params.osmId !== undefined;
  if (hasType !== hasId) {
    throw new ImportValidationError("osmType and osmId must be provided together");
  }
  if (
    hasType &&
    (params.osmType !== "node" &&
      params.osmType !== "way" &&
      params.osmType !== "relation")
  ) {
    throw new ImportValidationError("osmType must be node, way, or relation");
  }
  if (hasId && (!Number.isSafeInteger(params.osmId) || (params.osmId as number) < 1)) {
    throw new ImportValidationError("osmId must be a positive integer");
  }
}
