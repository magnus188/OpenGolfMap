import type { OpenCourse } from "@/lib/opencourse/schema";

export const completeCourse: OpenCourse = {
  version: "0.1.0-geo",
  id: "fixture-course",
  name: "Fixture Golf Club",
  slug: "fixture-golf-club",
  location: { lat: 59.95, lng: 10.62, country: "Norway" },
  source: {
    osm: {
      queriedAt: "2026-07-20T12:00:00.000Z",
      bbox: [59.948, 10.618, 59.952, 10.622],
      element: { type: "way", id: 12345 },
    },
  },
  holes: [{ number: 1, par: 4, handicap: 7 }],
  features: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { kind: "hole_line", hole: 1, osmId: "way/1" },
        geometry: {
          type: "LineString",
          coordinates: [
            [10.62, 59.9488],
            [10.6202, 59.95],
            [10.6201, 59.9512],
          ],
        },
      },
      {
        type: "Feature",
        properties: { kind: "fairway", hole: 1, osmId: "way/2" },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [10.6197, 59.9489],
              [10.6197, 59.951],
              [10.6205, 59.951],
              [10.6204, 59.9489],
              [10.6197, 59.9489],
            ],
          ],
        },
      },
      {
        type: "Feature",
        properties: { kind: "green", hole: 1, osmId: "way/3" },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [10.61985, 59.95105],
              [10.61985, 59.9513],
              [10.6203, 59.9513],
              [10.6203, 59.95105],
              [10.61985, 59.95105],
            ],
          ],
        },
      },
      {
        type: "Feature",
        properties: {
          kind: "tee",
          hole: 1,
          osmId: "way/4",
          tags: { colour: "yellow" },
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [10.6199, 59.94872],
              [10.6199, 59.94882],
              [10.6201, 59.94882],
              [10.6201, 59.94872],
              [10.6199, 59.94872],
            ],
          ],
        },
      },
    ],
  },
  metadata: {
    updatedAt: "2026-07-20T12:00:00.000Z",
    license: "ODbL",
    attribution: "© OpenStreetMap contributors (ODbL)",
  },
};

export const malformedCourse: OpenCourse = {
  ...completeCourse,
  id: "malformed-course",
  name: "Malformed Golf Club",
  slug: "malformed-golf-club",
  holes: [],
  features: { type: "FeatureCollection", features: [] },
};
