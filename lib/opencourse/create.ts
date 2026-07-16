import {
  OPENCOURSE_FORMAT_VERSION,
  OSM_ATTRIBUTION,
  type OpenCourse,
} from "./schema";

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "course";
}

export interface CreateCourseInput {
  name: string;
  slug?: string;
  lat: number;
  lng: number;
  country?: string;
}

export function createEmptyCourse(input: CreateCourseInput): OpenCourse {
  const now = new Date().toISOString();
  return {
    version: OPENCOURSE_FORMAT_VERSION,
    id: crypto.randomUUID(),
    name: input.name,
    slug: input.slug ?? slugify(input.name),
    location: { lat: input.lat, lng: input.lng, country: input.country },
    source: {},
    holes: [],
    features: { type: "FeatureCollection", features: [] },
    metadata: {
      updatedAt: now,
      license: "ODbL",
      attribution: OSM_ATTRIBUTION,
    },
  };
}
