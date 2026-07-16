import type { RenderHole } from "./RenderModel";
import { buildSvgElements, type SvgElement } from "./svgParts";
import type { Theme } from "./themes";

export interface SvgStringOptions {
  /** Output pixel width; height follows the hole's aspect ratio. */
  width?: number;
  /** Attribution embedded as an SVG comment. */
  attribution?: string;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

/**
 * Render a hole to a standalone SVG document string (for the public API).
 * Shares its element-building core with the React SvgRenderer via svgParts.
 */
export function renderHoleSvg(
  hole: RenderHole,
  theme: Theme,
  opts: SvgStringOptions = {}
): string {
  const doc = buildSvgElements(hole, theme);

  const parts: string[] = [];
  if (doc.clip) {
    parts.push(
      `  <defs><clipPath id="${doc.clip.id}"><path d="${esc(doc.clip.d)}"/></clipPath></defs>`
    );
  }
  for (const el of doc.base) parts.push(elToString(el, "  "));
  if (doc.clip) {
    parts.push(`  <g clip-path="url(#${doc.clip.id})">`);
    for (const el of doc.clipped) parts.push(elToString(el, "    "));
    parts.push("  </g>");
  } else {
    for (const el of doc.clipped) parts.push(elToString(el, "  "));
  }
  for (const el of doc.overlay) parts.push(elToString(el, "  "));

  let size = "";
  if (opts.width) {
    const [, , vw, vh] = hole.viewBox;
    size = ` width="${opts.width}" height="${Math.round((opts.width * vh) / vw)}"`;
  }

  const comment = opts.attribution ? `<!-- ${esc(opts.attribution)} -->\n` : "";

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    comment +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${doc.viewBox}"${size} ` +
    `preserveAspectRatio="xMidYMid meet" role="img" aria-label="Hole ${hole.number}">\n` +
    parts.join("\n") +
    "\n</svg>\n"
  );
}
