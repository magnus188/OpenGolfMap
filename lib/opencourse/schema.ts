import type { FeatureCollection, Geometry } from "geojson";

/**
 * Geometry-first OpenCourse format.
 *
 * The official OpenCourse standard (opensourcegolf.com) is non-geometric — it
 * stores par / distances / hazards but no polygon outlines. Rendering hole maps
 * needs the geometry that lives in OpenStreetMap, so this PoC keeps the useful
 * metadata fields but makes a GeoJSON FeatureCollection first-class.
 *
 * Geometry is stored in WGS84 (lng/lat). Projection to a planar coordinate
 * system happens in the compiler, never on disk — keeping the data
 * render/theme-independent.
 */

export const OPENCOURSE_FORMAT_VERSION = "0.1.0-geo";

/** Feature classification used by the compiler + renderer. */
export type GolfKind =
  | "green"
  | "fairway"
  | "bunker"
  | "tee"
  | "rough"
  | "water"
  | "wood"
  | "path"
  | "hole_line"
  | "pin";

export interface GolfProps {
  kind: GolfKind;
  /** Hole number this feature belongs to, assigned during merge. */
  hole?: number;
  /** Source OSM element id, e.g. "way/123". */
  osmId?: string;
  /** Original OSM tags, kept for debugging / future use. */
  tags?: Record<string, string>;
  /** Where the geometry came from. Absent on files predating provenance = OSM. */
  source?: "osm" | "ai";
  /** Extraction confidence (0–1) for source:"ai" features. */
  confidence?: number;
}

export interface Hole {
  number: number;
  par?: number;
  handicap?: number;
  ref?: string;
}

export type CourseFeatureCollection = FeatureCollection<Geometry, GolfProps>;

/**
 * A manual correction to one feature, keyed by its OSM id. Overrides live in
 * the course document and are re-applied on every OSM re-import, so local
 * fixes survive refreshes. Geometry edits belong in OSM itself (via
 * FairwayMapper / the OSM iD editor) and flow back on re-import.
 */
export interface FeatureOverride {
  /** Reassign to a hole; null forces the feature off every hole. */
  hole?: number | null;
  /** Reclassify (e.g. a mistagged bunker that is really a green). */
  kind?: GolfKind;
  /** Hide from rendering entirely. */
  hidden?: boolean;
}

export interface OpenCourse {
  version: string;
  id: string;
  name: string;
  slug: string;
  location: { lat: number; lng: number; country?: string };
  source: {
    osm?: {
      queriedAt: string;
      /** [south, west, north, east] */
      bbox: [number, number, number, number];
      /**
       * The course's own OSM element (its leisure=golf_course node/way/
       * relation). Enables area-scoped re-imports and deep links into
       * external editors (FairwayMapper).
       */
      element?: { type: "node" | "way" | "relation"; id: number };
    };
  };
  /** May be sparse where OSM lacks per-hole data. */
  holes: Hole[];
  /** All geometry, WGS84 lng/lat. */
  features: CourseFeatureCollection;
  /** Manual corrections by OSM id; re-applied on every re-import. */
  overrides?: Record<string, FeatureOverride>;
  metadata: {
    updatedAt: string;
    license: "ODbL";
    attribution: string;
  };
}

export const OSM_ATTRIBUTION = "© OpenStreetMap contributors (ODbL)";
