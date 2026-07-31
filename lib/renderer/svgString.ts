import type { DistanceUnit, RenderHole } from "./RenderModel";
import { buildSvgElements, type SvgElement } from "./svgParts";
import type { Theme } from "./themes";

export interface SvgStringOptions {
  /** Output pixel width; height follows the hole's aspect ratio. */
  width?: number;
  /** Attribution embedded as an SVG comment. */
  attribution?: string;
  /** Label of the tee to highlight, when present on the hole. */
  selectedTee?: string | null;
  /** Omit the page background rect so the SVG stays transparent. */
  transparentBackground?: boolean;
  /** Distance labels and arcs; defaults to yards for backwards compatibility. */
  distanceUnit?: DistanceUnit;
  /** Include hole, par, yardage, and distance-marker labels. */
  includeLabels?: boolean;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function svgComment(value: string): string {
  // XML comments cannot contain "--". Course names may come from external OSM
  // data, so make the attribution safe before placing it in the document.
  return esc(value).replace(/--/g, "—");
}

function attrsToString(attrs: Record<string, string | number | undefined>): string {
  return Object.entries(attrs)
    .filter(([, v]) => v !== undefined)
    .map(([key, v]) => `${key}="${esc(String(v))}"`)
    .join(" ");
}

function elToString(el: SvgElement, indent: string): string {
  return el.content !== undefined
    ? `${indent}<${el.tag} ${attrsToString(el.attrs)}>${esc(el.content)}</${el.tag}>`
    : `${indent}<${el.tag} ${attrsToString(el.attrs)}/>`;
}

function svgBodyToString(
  hole: RenderHole,
  theme: Theme,
  selectedTee?: string | null,
  distanceUnit: DistanceUnit = "yards",
  transparentBackground = false,
  includeLabels = true
): string[] {
  const doc = buildSvgElements(
    hole,
    theme,
    selectedTee,
    distanceUnit,
    includeLabels
  );
  const parts: string[] = [];

  if (doc.clip || doc.patterns.length > 0 || doc.gradients.length > 0) {
    parts.push("  <defs>");
    if (doc.clip) {
      parts.push(
        `    <clipPath id="${doc.clip.id}"><path d="${esc(doc.clip.d)}"/></clipPath>`
      );
    }
    for (const p of doc.patterns) {
      parts.push(
        `    <pattern id="${p.id}" patternUnits="userSpaceOnUse" ` +
          `width="${p.width}" height="${p.height}" patternTransform="${esc(p.transform)}">`
      );
      for (const el of p.elements) parts.push(elToString(el, "      "));
      parts.push("    </pattern>");
    }
    for (const g of doc.gradients) {
      const tag = g.type === "radial" ? "radialGradient" : "linearGradient";
      const dir = g.type === "linear" ? ` x1="0" y1="0" x2="0" y2="1"` : "";
      parts.push(`    <${tag} id="${g.id}"${dir}>`);
      for (const s of g.stops) {
        const opacity = s.opacity != null ? ` stop-opacity="${s.opacity}"` : "";
        parts.push(`      <stop offset="${s.offset}" stop-color="${esc(s.color)}"${opacity}/>`);
      }
      parts.push(`    </${tag}>`);
    }
    parts.push("  </defs>");
  }
  for (const el of doc.base) {
    if (
      transparentBackground &&
      el.attrs.class === "ogm-background"
    ) {
      continue;
    }
    parts.push(elToString(el, "  "));
  }
  if (doc.clip) {
    parts.push(`  <g clip-path="url(#${doc.clip.id})">`);
    for (const el of doc.clipped) parts.push(elToString(el, "    "));
    parts.push("  </g>");
  } else {
    for (const el of doc.clipped) parts.push(elToString(el, "  "));
  }
  for (const el of doc.overlay) parts.push(elToString(el, "  "));

  return parts;
}

/**
 * Render a hole to a standalone SVG document string (for the public API).
 * Shares its element-building core with the React SvgRenderer via svgParts.
 */
export function renderHoleSvg(
  hole: RenderHole,
  theme: Theme,
  opts: SvgStringOptions = {}
): string {
  const parts = svgBodyToString(
    hole,
    theme,
    opts.selectedTee,
    opts.distanceUnit,
    opts.transparentBackground,
    opts.includeLabels
  );
  const [minX, minY, width, height] = hole.viewBox;

  let size = "";
  if (opts.width) {
    const [, , vw, vh] = hole.viewBox;
    size = ` width="${opts.width}" height="${Math.round((opts.width * vh) / vw)}"`;
  }

  const comment = opts.attribution
    ? `<!-- ${svgComment(opts.attribution)} -->\n`
    : "";

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    comment +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}"${size} ` +
    `preserveAspectRatio="xMidYMid meet" role="img" aria-label="Hole ${hole.number}">\n` +
    parts.join("\n") +
    "\n</svg>\n"
  );
}

export function renderCourseSvg(
  holes: RenderHole[],
  theme: Theme,
  opts: SvgStringOptions = {}
): string {
  const comment = opts.attribution
    ? `<!-- ${svgComment(opts.attribution)} -->\n`
    : "";
  if (holes.length === 0) {
    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      comment +
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 240" ${
        opts.width ? `width="${opts.width}" height="240" ` : ""
      }preserveAspectRatio="xMidYMid meet" role="img" aria-label="Course overview">\n` +
      `${opts.transparentBackground ? "" : `  <rect x="0" y="0" width="1200" height="240" fill="${esc(theme.background)}"/>\n`}` +
      `${opts.includeLabels === false ? "" : `  <text x="600" y="128" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="28" fill="#444444">No renderable holes found</text>\n`}` +
      "</svg>\n"
    );
  }

  const columns = holes.length <= 6 ? 2 : 3;
  const rows = Math.ceil(holes.length / columns);
  const pagePadding = 40;
  const cellGap = 24;
  const labelHeight = opts.includeLabels === false ? 0 : 28;
  const cellWidth = 420;
  const cellHeight = 320;
  const innerPadding = 14;
  const totalWidth = pagePadding * 2 + columns * cellWidth + (columns - 1) * cellGap;
  const totalHeight =
    pagePadding * 2 + rows * cellHeight + (rows - 1) * cellGap;

  const parts: string[] = [
    ...(opts.transparentBackground
      ? []
      : [`  <rect x="0" y="0" width="${totalWidth}" height="${totalHeight}" fill="${esc(theme.background)}"/>`]),
  ];

  const labelStyle = theme.labels.hole;

  holes.forEach((hole, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = pagePadding + col * (cellWidth + cellGap);
    const y = pagePadding + row * (cellHeight + cellGap);
    const [minX, minY, holeWidth, holeHeight] = hole.viewBox;
    const scale = Math.min(
      (cellWidth - innerPadding * 2) / holeWidth,
      (cellHeight - labelHeight - innerPadding * 2) / holeHeight
    );
    const dx = x + (cellWidth - holeWidth * scale) / 2 - minX * scale;
    const dy =
      y +
      labelHeight +
      innerPadding +
      ((cellHeight - labelHeight - innerPadding * 2) - holeHeight * scale) / 2 -
      minY * scale;

    if (opts.includeLabels !== false) {
      parts.push(
        `  <text x="${x + cellWidth / 2}" y="${y + 20}" text-anchor="middle" font-family="ui-sans-serif, system-ui, sans-serif" font-size="${labelStyle.fontSize}" font-weight="${labelStyle.fontWeight ?? 600}" fill="${esc(labelStyle.fill)}">Hole ${hole.number}${hole.par ? ` · Par ${hole.par}` : ""}</text>`
      );
    }
    parts.push(`  <g transform="translate(${dx} ${dy}) scale(${scale})">`);
    parts.push(
      ...svgBodyToString(
        hole,
        theme,
        opts.selectedTee,
        opts.distanceUnit,
        opts.transparentBackground,
        opts.includeLabels
      ).map((line) => `  ${line}`)
    );
    parts.push("  </g>");
  });

  let size = "";
  if (opts.width) {
    size = ` width="${opts.width}" height="${Math.round((opts.width * totalHeight) / totalWidth)}"`;
  }

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    comment +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${totalHeight}"${size} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Course overview">\n` +
    parts.join("\n") +
    "\n</svg>\n"
  );
}
