import type { RenderHole } from "./RenderModel";
import { buildSvgElements, type SvgElement } from "./svgParts";
import type { Theme } from "./themes";

interface Props {
  hole: RenderHole;
  theme: Theme;
  /** Label of the tee to highlight (see RenderHole.tees). */
  selectedTee?: string | null;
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
export function SvgRenderer({ hole, theme, selectedTee, className }: Props) {
  const doc = buildSvgElements(hole, theme, selectedTee);

  return (
    <svg
      viewBox={doc.viewBox}
      className={className}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Hole ${hole.number}`}
    >
      {doc.clip && (
        <defs>
          <clipPath id={doc.clip.id}>
            <path d={doc.clip.d} />
          </clipPath>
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
