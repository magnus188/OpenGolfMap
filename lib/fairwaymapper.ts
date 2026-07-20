import type { OpenCourse } from "@/lib/opencourse/schema";

const FAIRWAYMAPPER_BASE = "https://www.fairwaymapper.com";

/**
 * Deep link into the FairwayMapper editor. Its /map/:clubSlug route resolves
 * slugs shaped `{n|w|r}{osmId}` (e.g. "w26663922") to the club with that OSM
 * element, so when we know the course's element the editor opens directly on
 * the right course; without it we can only open the world map.
 */
export function fairwayMapperUrl(course: OpenCourse): string {
  const el = course.source.osm?.element;
  if (!el) return `${FAIRWAYMAPPER_BASE}/map`;
  return `${FAIRWAYMAPPER_BASE}/map/${el.type[0]}${el.id}`;
}
