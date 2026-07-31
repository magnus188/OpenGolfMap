import * as turf from "@turf/turf";
import type {
  Feature,
  Geometry,
  LineString,
  Polygon,
} from "geojson";
import type {
  GolfProps,
  OpenCourse,
} from "@/lib/opencourse/schema";
import type { RenderModel } from "@/lib/renderer/RenderModel";
import { projectWgs84ToLocal } from "@/lib/compiler/project";

type GolfFeature = Feature<Geometry, GolfProps>;
type Wgs84Point = [number, number];

export interface NavigationHole {
  number: number;
  par?: number;
  handicap?: number;
  projection: NonNullable<RenderModel["holes"][number]["projection"]>;
  viewBox: [number, number, number, number];
  playLine: Wgs84Point[] | null;
  green: {
    polygon: Wgs84Point[][] | null;
    centre: Wgs84Point | null;
    localCentre: [number, number] | null;
  };
  tees: Array<{
    label: string;
    centre: Wgs84Point;
    localCentre: [number, number];
  }>;
}

function pointOf(feature: GolfFeature): Wgs84Point | null {
  try {
    const point = turf.centerOfMass(feature as Feature);
    const [lng, lat] = point.geometry.coordinates;
    return Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : null;
  } catch {
    return null;
  }
}

function playLineOf(features: GolfFeature[]): Wgs84Point[] | null {
  const line = features.find(
    (feature): feature is Feature<LineString, GolfProps> =>
      feature.properties.kind === "hole_line" &&
      feature.geometry.type === "LineString"
  );
  return line
    ? line.geometry.coordinates.map(([lng, lat]) => [lng, lat])
    : null;
}

function greenPolygonOf(features: GolfFeature[]): Wgs84Point[][] | null {
  const green = features.find(
    (feature): feature is Feature<Polygon, GolfProps> =>
      feature.properties.kind === "green" &&
      feature.geometry.type === "Polygon"
  );
  return green
    ? green.geometry.coordinates.map((ring) =>
        ring.map(([lng, lat]) => [lng, lat])
      )
    : null;
}

function teeLabel(feature: GolfFeature, index: number): string {
  const tags = feature.properties.tags ?? {};
  return (
    tags.tee ??
    tags.name ??
    tags.colour ??
    tags.color ??
    `Tee ${index + 1}`
  );
}

export function navigationDocument(course: OpenCourse, model: RenderModel) {
  const features = course.features.features as GolfFeature[];
  const holes: NavigationHole[] = model.holes.flatMap((renderHole) => {
    if (!renderHole.projection) return [];
    const holeFeatures = features.filter(
      (feature) => feature.properties.hole === renderHole.number
    );
    const greenFeature = holeFeatures.find(
      (feature) => feature.properties.kind === "green"
    );
    const greenCentre = greenFeature ? pointOf(greenFeature) : null;
    const tees = holeFeatures
      .filter((feature) => feature.properties.kind === "tee")
      .flatMap((feature, index) => {
        const centre = pointOf(feature);
        if (!centre) return [];
        return [
          {
            label: teeLabel(feature, index),
            centre,
            localCentre: projectWgs84ToLocal(
              centre[0],
              centre[1],
              renderHole.projection!
            ),
          },
        ];
      });

    return [
      {
        number: renderHole.number,
        par: renderHole.par,
        handicap: renderHole.handicap,
        projection: renderHole.projection,
        viewBox: renderHole.viewBox,
        playLine: playLineOf(holeFeatures),
        green: {
          polygon: greenPolygonOf(holeFeatures),
          centre: greenCentre,
          localCentre: greenCentre
            ? projectWgs84ToLocal(
                greenCentre[0],
                greenCentre[1],
                renderHole.projection
              )
            : null,
        },
        tees,
      },
    ];
  });

  return {
    schemaVersion: "1",
    coordinateReferenceSystem: "WGS84",
    localUnits: "meters",
    course: {
      name: course.name,
      slug: course.slug,
      location: course.location,
    },
    holes,
    attribution: course.metadata.attribution,
  };
}
