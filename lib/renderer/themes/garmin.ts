import type { Theme } from "./types";

/**
 * Garmin Golf-style: everything inside the corridor sits on a rough-green
 * base; fairway brighter, putting green brighter still, pale sand, blue water.
 * Outside the corridor is a quiet neutral. Every zone carries a bold 2D
 * texture — alternating mowing bands on green and fairway, canopy blobs in
 * the woods, grain in the sand, ripples on water, mottle in the rough — plus
 * a soft sheen on the green, bunkers and water so nothing reads as a flat
 * fill. The pin is a full icon (pole + windswept pennant), not a coloured
 * dot; see svgParts.buildPinIcon.
 */
export const garminTheme: Theme = {
  id: "garmin",
  name: "Garmin",
  background: "#e9e5d8",
  corridor: "#87a557",
  corridorTexture: "mottle",
  patterns: [
    {
      // Two-tone mottle for the rough: sparse dark/light specks plus a few
      // short blade strokes at irregular positions and sizes so no grid
      // reads through; the rotation breaks up any residual row alignment.
      id: "mottle",
      width: 31,
      height: 29,
      rotate: 17,
      elements: [
        { tag: "circle", attrs: { cx: 5, cy: 6, r: 1.7, fill: "rgba(0,0,0,0.045)" } },
        { tag: "circle", attrs: { cx: 21, cy: 3, r: 1.2, fill: "rgba(0,0,0,0.04)" } },
        { tag: "circle", attrs: { cx: 27, cy: 17, r: 2.1, fill: "rgba(0,0,0,0.038)" } },
        { tag: "circle", attrs: { cx: 11, cy: 21, r: 1.5, fill: "rgba(0,0,0,0.04)" } },
        { tag: "circle", attrs: { cx: 16, cy: 12, r: 1.1, fill: "rgba(255,255,255,0.05)" } },
        { tag: "circle", attrs: { cx: 2, cy: 25, r: 1.4, fill: "rgba(255,255,255,0.045)" } },
        { tag: "circle", attrs: { cx: 25, cy: 26, r: 1, fill: "rgba(255,255,255,0.05)" } },
        { tag: "line", attrs: { x1: 8, y1: 15, x2: 9, y2: 10.5, stroke: "rgba(0,0,0,0.055)", "stroke-width": 0.8, "stroke-linecap": "round" } },
        { tag: "line", attrs: { x1: 23, y1: 23, x2: 24, y2: 18.5, stroke: "rgba(255,255,255,0.055)", "stroke-width": 0.8, "stroke-linecap": "round" } },
      ],
    },
    {
      // Fairway mowing bands at 45° to the play axis: alternating light/dark
      // passes like a real diagonal cut pattern, not a single faint wash.
      id: "mow",
      width: 40,
      height: 40,
      rotate: 45,
      elements: [
        { tag: "rect", attrs: { x: 0, y: 0, width: 40, height: 20, fill: "rgba(255,255,255,0.16)" } },
        { tag: "rect", attrs: { x: 0, y: 20, width: 40, height: 20, fill: "rgba(0,0,0,0.06)" } },
      ],
    },
    {
      // Narrow alternating mowing stripes on the putting green, at 45°.
      id: "stripes",
      width: 12,
      height: 12,
      rotate: 45,
      elements: [
        { tag: "rect", attrs: { x: 0, y: 0, width: 12, height: 6, fill: "rgba(255,255,255,0.26)" } },
        { tag: "rect", attrs: { x: 0, y: 6, width: 12, height: 6, fill: "rgba(0,0,0,0.07)" } },
      ],
    },
    {
      // Tree canopies: staggered crown blobs, each with an offset light side.
      // Crowns are small and dense so the area reads as woodland texture, not
      // individual bubbles.
      id: "canopy",
      width: 30,
      height: 30,
      elements: [
        { tag: "circle", attrs: { cx: 7, cy: 6, r: 4.2, fill: "#4d7034" } },
        { tag: "circle", attrs: { cx: 6.2, cy: 5.2, r: 3, fill: "#6b9349" } },
        { tag: "circle", attrs: { cx: 21, cy: 11, r: 3.6, fill: "#4d7034" } },
        { tag: "circle", attrs: { cx: 20.3, cy: 10.3, r: 2.5, fill: "#679048" } },
        { tag: "circle", attrs: { cx: 12, cy: 20, r: 3.9, fill: "#4d7034" } },
        { tag: "circle", attrs: { cx: 11.2, cy: 19.2, r: 2.7, fill: "#689148" } },
        { tag: "circle", attrs: { cx: 25, cy: 25, r: 3.2, fill: "#557a3a" } },
        { tag: "circle", attrs: { cx: 27, cy: 3, r: 2.4, fill: "#557a3a" } },
        { tag: "circle", attrs: { cx: 2, cy: 27, r: 2.6, fill: "#557a3a" } },
      ],
    },
    {
      // Sand grain: sparse darker + lighter dots on the bunker fill.
      id: "sand",
      width: 10,
      height: 10,
      elements: [
        { tag: "circle", attrs: { cx: 2.5, cy: 2.5, r: 0.75, fill: "rgba(148,124,62,0.3)" } },
        { tag: "circle", attrs: { cx: 7.5, cy: 7.5, r: 0.65, fill: "rgba(148,124,62,0.26)" } },
        { tag: "circle", attrs: { cx: 7, cy: 2, r: 0.5, fill: "rgba(255,255,255,0.45)" } },
        { tag: "circle", attrs: { cx: 3.5, cy: 8, r: 0.45, fill: "rgba(255,255,255,0.35)" } },
        { tag: "circle", attrs: { cx: 5.2, cy: 5, r: 0.4, fill: "rgba(148,124,62,0.22)" } },
      ],
    },
    {
      // Water ripples: short broken horizontal strokes.
      id: "ripple",
      width: 26,
      height: 16,
      elements: [
        {
          tag: "line",
          attrs: { x1: 3, y1: 4.5, x2: 10, y2: 4.5, stroke: "rgba(255,255,255,0.32)", "stroke-width": 0.9, "stroke-linecap": "round" },
        },
        {
          tag: "line",
          attrs: { x1: 15, y1: 12, x2: 22, y2: 12, stroke: "rgba(255,255,255,0.26)", "stroke-width": 0.9, "stroke-linecap": "round" },
        },
      ],
    },
  ],
  gradients: [
    // Soft dome on the green, brightest at the flag: turns a flat fill into
    // a subtle putting surface instead of a solid colour swatch.
    { id: "greenSheen", type: "radial", stops: [
      { offset: 0, color: "#e2f5ae" },
      { offset: 1, color: "#b9dd6e" },
    ] },
    // Shallow bowl for bunkers, pale centre fading to the rimmed edge.
    { id: "bunkerScoop", type: "radial", stops: [
      { offset: 0, color: "#faf3d9" },
      { offset: 1, color: "#ecdfae" },
    ] },
    // Water gets a top-to-bottom depth gradient under its ripple texture.
    { id: "waterDepth", type: "linear", stops: [
      { offset: 0, color: "#8ecdec" },
      { offset: 1, color: "#4f93c2" },
    ] },
  ],
  highlight: "#ffffff",
  arc: { stroke: "rgba(255,255,255,0.9)", strokeWidth: 1.1, dash: "5 4" },
  features: {
    rough: { fill: "#82a052", opacity: 0.9, texture: "mottle" },
    wood: { fill: "#5f8542", texture: "canopy" },
    water: { fill: "#6cb7e3", gradient: "waterDepth", stroke: "#4d98c6", strokeWidth: 1, texture: "ripple" },
    path: { stroke: "#a9a9a2", strokeWidth: 2.2 },
    fairway: { fill: "#a9d05e", stroke: "#96bd4e", strokeWidth: 0.8, texture: "mow" },
    bunker: { fill: "#f3ecc6", gradient: "bunkerScoop", stroke: "#dbcc98", strokeWidth: 0.8, texture: "sand" },
    green: { fill: "#c6e77f", gradient: "greenSheen", stroke: "#a9cd60", strokeWidth: 1, texture: "stripes" },
    tee: { fill: "#41611f", stroke: "#ffffff", strokeWidth: 1 },
    hole_line: { stroke: "#ffffff", strokeWidth: 1.4, dash: "5 4", opacity: 0.95 },
    pin: { fill: "#e5322e", stroke: "#ffffff", strokeWidth: 0.9, poleColor: "#ffffff" },
  },
  labels: {
    hole: {
      fill: "#ffffff",
      fontSize: 24,
      fontWeight: 800,
      stroke: "#3d5a22",
      strokeWidth: 3,
    },
    par: {
      fill: "#ffffff",
      fontSize: 11,
      fontWeight: 600,
      stroke: "#3d5a22",
      strokeWidth: 2.4,
    },
    distance: {
      fill: "#f2f7e4",
      fontSize: 10,
      fontWeight: 600,
      stroke: "#3d5a22",
      strokeWidth: 2.2,
    },
    arc: {
      fill: "#ffffff",
      fontSize: 10,
      fontWeight: 700,
      stroke: "#4a6b2e",
      strokeWidth: 2.2,
    },
  },
};
