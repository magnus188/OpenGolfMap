export type OsmTags = Record<string, string>;

function inHoleRange(n: number): number | undefined {
  return Number.isFinite(n) && n >= 1 && n <= 36 ? n : undefined;
}

function holeNumberAtStart(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const m = value.match(/^\s*(\d{1,2})\b/);
  return m ? inHoleRange(Number(m[1])) : undefined;
}

function holeNumberFromFeatureText(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const m =
    value.match(/hole\s*(\d{1,2})/i) ??
    value.match(/^(\d{1,2})(?:st|nd|rd|th)\b/i);
  return m ? inHoleRange(Number(m[1])) : undefined;
}

function holeNumberFromHoleLineText(value: string | undefined): number | undefined {
  const n = holeNumberFromFeatureText(value);
  if (n != null) return n;
  const m = value?.match(/\b(\d{1,2})\b/);
  return m ? inHoleRange(Number(m[1])) : undefined;
}

/** Parse a hole number from a golf=hole way's own tags. */
export function holeNumberFromHoleLineTags(tags: OsmTags | undefined): number | undefined {
  if (!tags) return undefined;
  for (const key of ["ref", "hole", "golf:hole"]) {
    const n = holeNumberAtStart(tags[key]);
    if (n != null) return n;
  }
  return holeNumberFromHoleLineText(tags.name);
}

/**
 * Many OSM golf features tag their owning hole directly, e.g. `ref=7` or
 * `description="Hole 7 greenside bunker"`.
 */
export function holeRefFromFeatureTags(tags: OsmTags): number | undefined {
  for (const key of ["ref", "hole", "golf:hole"]) {
    const n = holeNumberAtStart(tags[key]);
    if (n != null) return n;
  }
  for (const key of ["description", "name"]) {
    const n = holeNumberFromFeatureText(tags[key]);
    if (n != null) return n;
  }
  return undefined;
}
