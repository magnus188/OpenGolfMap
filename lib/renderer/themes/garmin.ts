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
 *
 * Cartoonish styling: saturated, punchy flat fills with no outline between
 * zones — fairway/green/bunker/water butt straight up against the rough,
 * exactly like Garmin Golf's own course view (a white die-cut border was
 * tried and looked wrong; real Garmin has none). The one exception is
 * woodland, which is drawn almost entirely out of big overlapping "canopy"
 * circles rather than a bordered fill, the way Garmin renders tree cover.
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
      // Tree canopies: dense, overlapping "pom-pom" crowns that cover almost
      // the whole tile, the way Garmin renders woodland as a mass of round
      // treetops rather than a flat fill with a border.
      id: "canopy",
      width: 26,
      height: 26,
      elements: [
        { tag: "circle", attrs: { cx: 6, cy: 6, r: 6.4, fill: "#428134" } },
        { tag: "circle", attrs: { cx: 19, cy: 4, r: 5.8, fill: "#3c7830" } },
        { tag: "circle", attrs: { cx: 4, cy: 19, r: 5.6, fill: "#3c7830" } },
        { tag: "circle", attrs: { cx: 18, cy: 18, r: 6.2, fill: "#428134" } },
        { tag: "circle", attrs: { cx: 12, cy: 12, r: 5, fill: "#4d9040" } },
        { tag: "circle", attrs: { cx: 25, cy: 12, r: 4.6, fill: "#3c7830" } },
        { tag: "circle", attrs: { cx: 12, cy: 25, r: 4.6, fill: "#3c7830" } },
        { tag: "circle", attrs: { cx: 5.5, cy: 6.5, r: 3.2, fill: "#5fa64e" } },
        { tag: "circle", attrs: { cx: 18.5, cy: 4.5, r: 2.9, fill: "#57a046" } },
        { tag: "circle", attrs: { cx: 18, cy: 18, r: 3.1, fill: "#5fa64e" } },
        { tag: "circle", attrs: { cx: 3.5, cy: 19, r: 2.7, fill: "#57a046" } },
        { tag: "circle", attrs: { cx: 12, cy: 12, r: 2.3, fill: "#6bb35a" } },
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
      { offset: 0, color: "#e8ffb0" },
      { offset: 1, color: "#a9de5a" },
    ] },
    // Shallow bowl for bunkers, pale centre fading to the golden rimmed edge.
    { id: "bunkerScoop", type: "radial", stops: [
      { offset: 0, color: "#fff6da" },
      { offset: 1, color: "#eccb7e" },
    ] },
    // Water gets a top-to-bottom depth gradient under its ripple texture.
    { id: "waterDepth", type: "linear", stops: [
      { offset: 0, color: "#7dd0f5" },
      { offset: 1, color: "#2f86c2" },
    ] },
  ],
  highlight: "#ffffff",
  arc: { stroke: "rgba(255,255,255,0.9)", strokeWidth: 1.1, dash: "5 4" },
  distanceMarker: {
    outline: "rgba(255,255,255,0.96)",
    shadow: "rgba(32,50,21,0.32)",
    arcHalo: "rgba(40,65,24,0.42)",
    tones: {
      "100": { fill: "#e4474f", text: "#ffffff", arc: "#f05a61" },
      "150": { fill: "#fffdf4", text: "#315126", unitText: "#567249", arc: "#ffffff" },
      "200": { fill: "#2878d1", text: "#ffffff", arc: "#4f9ae9" },
      "250": { fill: "#f2bd3f", text: "#3b3214", unitText: "#67571f", arc: "#f5ca61" },
    },
    fallback: { fill: "#315f49", text: "#ffffff", arc: "#5c9878" },
  },
  features: {
    rough: { fill: "#7ea84a", texture: "mottle" },
    wood: { fill: "#3c7830", texture: "canopy" },
    water: { fill: "#4fb3e8", gradient: "waterDepth", texture: "ripple" },
    path: { stroke: "#a9a9a2", strokeWidth: 2.2 },
    fairway: { fill: "#94cf47", texture: "mow" },
    bunker: { fill: "#f2d68f", gradient: "bunkerScoop", texture: "sand" },
    green: { fill: "#bce860", gradient: "greenSheen", texture: "stripes" },
    tee: { fill: "#3a611c", stroke: "#ffffff", strokeWidth: 1.6 },
    hole_line: { stroke: "#ffffff", strokeWidth: 1.6, dash: "5 4", opacity: 0.95 },
    pin: { fill: "#f0342c", stroke: "#ffffff", strokeWidth: 1.1, poleColor: "#ffffff" },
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
