import type {
  DistanceUnit,
  RenderHole,
  RenderModel,
} from "./RenderModel";

const METERS_TO_YARDS = 1.0936133;

export function distanceFromMeters(
  meters: number,
  unit: DistanceUnit
): number {
  return Math.round(unit === "yards" ? meters * METERS_TO_YARDS : meters);
}

export function distanceUnitLabel(unit: DistanceUnit): "yds" | "m" {
  return unit === "yards" ? "yds" : "m";
}

export function formatDistance(
  meters: number,
  unit: DistanceUnit
): string {
  return `${distanceFromMeters(meters, unit)} ${distanceUnitLabel(unit)}`;
}

export function arcsForUnit(
  hole: RenderHole,
  unit: DistanceUnit
) {
  return hole.arcsByUnit?.[unit] ?? hole.arcs;
}

/** Select display fields while retaining canonical metres and both arc sets. */
export function renderModelForUnit(
  model: RenderModel,
  unit: DistanceUnit
): RenderModel {
  return {
    ...model,
    distanceUnit: unit,
    holes: model.holes.map((hole) => ({
      ...hole,
      labels: hole.labels.map((label) =>
        label.role === "distance" && hole.lengthMeters
          ? { ...label, text: formatDistance(hole.lengthMeters, unit) }
          : label
      ),
      arcs: arcsForUnit(hole, unit),
      tees: hole.tees.map((tee) => ({
        ...tee,
        distance: unit === "yards" ? tee.yards : tee.meters,
        unit,
      })),
    })),
  };
}
