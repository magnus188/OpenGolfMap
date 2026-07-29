import type { DistanceUnit, RenderHole } from "./RenderModel";
import { buildSvgElements, type SvgElement } from "./svgParts";
import type { Theme } from "./themes";

interface Props {
  hole: RenderHole;
  theme: Theme;
  /** Label of the tee to highlight (see RenderHole.tees). */
  selectedTee?: string | null;
  distanceUnit?: DistanceUnit;
  includeLabels?: boolean;
  className?: string;
}

/** Map kebab-case SVG attributes to React prop names. */
const REACT_ATTR: Record<string, string> = {
  "stroke-width": "strokeWidth",
  "stroke-dasharray": "strokeDasharray",
  "stroke-linejoin": "strokeLinejoin",
  "stroke-linecap": "strokeLinecap",
  "font-size": "fontSize",
  "font-weight": "fontWeight",
  "paint-order": "paintOrder",
  "text-anchor": "textAnchor",
  "font-family": "fontFamily",
  "letter-spacing": "letterSpacing",
  class: "className",
};

function reactProps(el: SvgElement): Record<string, string | number> {
  const props: Record<string, string | number> = {};
  for (const [key, v] of Object.entries(el.attrs)) {
    if (v === undefined) continue;
    props[REACT_ATTR[key] ?? key] = v;
  }
  return props;
}

function renderEl(el: SvgElement, i: number) {
  const props = reactProps(el);
  switch (el.tag) {
    case "rect":
      return <rect key={i} {...props} />;
    case "path":
      return <path key={i} {...props} />;
    case "circle":
      return <circle key={i} {...props} />;
    case "line":
      return <line key={i} {...props} />;
    case "text":
      return (
        <text key={i} {...props}>
          {el.content}
        </text>
      );
  }
}

/**
 * Renders a single hole to SVG in the browser. The element list comes from the
 * shared svgParts core (also used by the public API's string serializer), so
 * UI and API output stay identical.
 */
export function SvgRenderer({
  hole,
  theme,
  selectedTee,
  distanceUnit = "yards",
  includeLabels = true,
  className,
}: Props) {
  const doc = buildSvgElements(
    hole,
    theme,
    selectedTee,
    distanceUnit,
    includeLabels
  );

  return (
    <svg
      viewBox={doc.viewBox}
      className={className}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Hole ${hole.number}`}
    >
      {(doc.clip || doc.patterns.length > 0 || doc.gradients.length > 0) && (
        <defs>
          {doc.clip && (
            <clipPath id={doc.clip.id}>
              <path d={doc.clip.d} />
            </clipPath>
          )}
          {doc.patterns.map((p) => (
            <pattern
              key={p.id}
              id={p.id}
              patternUnits="userSpaceOnUse"
              width={p.width}
              height={p.height}
              patternTransform={p.transform}
            >
              {p.elements.map(renderEl)}
            </pattern>
          ))}
          {doc.gradients.map((g) =>
            g.type === "radial" ? (
              <radialGradient key={g.id} id={g.id}>
                {g.stops.map((s, i) => (
                  <stop key={i} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
                ))}
              </radialGradient>
            ) : (
              <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="0" y2="1">
                {g.stops.map((s, i) => (
                  <stop key={i} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />
                ))}
              </linearGradient>
            )
          )}
        </defs>
      )}
      {doc.base.map(renderEl)}
      {doc.clip ? (
        <g clipPath={`url(#${doc.clip.id})`}>{doc.clipped.map(renderEl)}</g>
      ) : (
        doc.clipped.map(renderEl)
      )}
      {doc.overlay.map(renderEl)}
    </svg>
  );
}
