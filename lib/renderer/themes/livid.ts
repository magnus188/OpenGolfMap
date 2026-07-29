import type { Theme } from "./types";

/**
 * Livid: saturated golf cartography with vivid turf, clear blue water, and
 * high-contrast labels. Keeps the existing Garmin-like texture vocabulary but
 * pushes the course features harder without introducing novelty colors.
 */
export const lividTheme: Theme = {
  id: "livid",
  name: "Livid",
  background: "#e7e2cc",
  corridor: "#7cab3e",
  corridorTexture: "mottle",
  patterns: [
    {
      id: "mottle",
      width: 31,
      height: 29,
      rotate: 17,
      elements: [
        { tag: "circle", attrs: { cx: 5, cy: 6, r: 1.7, fill: "rgba(0,0,0,0.08)" } },
        { tag: "circle", attrs: { cx: 21, cy: 3, r: 1.2, fill: "rgba(0,0,0,0.07)" } },
        { tag: "circle", attrs: { cx: 27, cy: 17, r: 2.1, fill: "rgba(0,0,0,0.06)" } },
        { tag: "circle", attrs: { cx: 11, cy: 21, r: 1.5, fill: "rgba(0,0,0,0.07)" } },
        { tag: "circle", attrs: { cx: 16, cy: 12, r: 1.1, fill: "rgba(255,255,255,0.08)" } },
        { tag: "circle", attrs: { cx: 2, cy: 25, r: 1.4, fill: "rgba(255,255,255,0.07)" } },
        { tag: "circle", attrs: { cx: 25, cy: 26, r: 1, fill: "rgba(255,255,255,0.08)" } },
        { tag: "line", attrs: { x1: 8, y1: 15, x2: 9, y2: 10.5, stroke: "rgba(0,0,0,0.08)", "stroke-width": 0.8, "stroke-linecap": "round" } },
        { tag: "line", attrs: { x1: 23, y1: 23, x2: 24, y2: 18.5, stroke: "rgba(255,255,255,0.08)", "stroke-width": 0.8, "stroke-linecap": "round" } },
      ],
    },
    {
      id: "mow",
      width: 40,
      height: 40,
      rotate: 45,
      elements: [
        { tag: "rect", attrs: { x: 0, y: 0, width: 40, height: 20, fill: "rgba(255,255,255,0.2)" } },
        { tag: "rect", attrs: { x: 0, y: 20, width: 40, height: 20, fill: "rgba(0,0,0,0.08)" } },
      ],
    },
    {
      id: "stripes",
      width: 12,
      height: 12,
      rotate: 45,
      elements: [
        { tag: "rect", attrs: { x: 0, y: 0, width: 12, height: 6, fill: "rgba(255,255,255,0.3)" } },
        { tag: "rect", attrs: { x: 0, y: 6, width: 12, height: 6, fill: "rgba(0,0,0,0.08)" } },
      ],
    },
    {
      id: "canopy",
      width: 26,
      height: 26,
      elements: [
        { tag: "circle", attrs: { cx: 6, cy: 6, r: 6.4, fill: "#2e7131" } },
        { tag: "circle", attrs: { cx: 19, cy: 4, r: 5.8, fill: "#25602b" } },
        { tag: "circle", attrs: { cx: 4, cy: 19, r: 5.6, fill: "#25602b" } },
        { tag: "circle", attrs: { cx: 18, cy: 18, r: 6.2, fill: "#2e7131" } },
        { tag: "circle", attrs: { cx: 12, cy: 12, r: 5, fill: "#3b8934" } },
        { tag: "circle", attrs: { cx: 25, cy: 12, r: 4.6, fill: "#25602b" } },
        { tag: "circle", attrs: { cx: 12, cy: 25, r: 4.6, fill: "#25602b" } },
        { tag: "circle", attrs: { cx: 5.5, cy: 6.5, r: 3.2, fill: "#59b847" } },
        { tag: "circle", attrs: { cx: 18.5, cy: 4.5, r: 2.9, fill: "#4aa63e" } },
        { tag: "circle", attrs: { cx: 18, cy: 18, r: 3.1, fill: "#59b847" } },
        { tag: "circle", attrs: { cx: 3.5, cy: 19, r: 2.7, fill: "#4aa63e" } },
        { tag: "circle", attrs: { cx: 12, cy: 12, r: 2.3, fill: "#8ce36a" } },
      ],
    },
    {
      id: "sand",
      width: 10,
      height: 10,
      elements: [
        { tag: "circle", attrs: { cx: 2.5, cy: 2.5, r: 0.75, fill: "rgba(201,108,0,0.34)" } },
        { tag: "circle", attrs: { cx: 7.5, cy: 7.5, r: 0.65, fill: "rgba(201,108,0,0.3)" } },
        { tag: "circle", attrs: { cx: 7, cy: 2, r: 0.5, fill: "rgba(255,255,255,0.48)" } },
        { tag: "circle", attrs: { cx: 3.5, cy: 8, r: 0.45, fill: "rgba(255,255,255,0.38)" } },
        { tag: "circle", attrs: { cx: 5.2, cy: 5, r: 0.4, fill: "rgba(201,108,0,0.24)" } },
      ],
    },
    {
      id: "ripple",
      width: 26,
      height: 16,
      elements: [
        {
          tag: "line",
          attrs: { x1: 3, y1: 4.5, x2: 10, y2: 4.5, stroke: "rgba(255,255,255,0.38)", "stroke-width": 0.9, "stroke-linecap": "round" },
        },
        {
          tag: "line",
          attrs: { x1: 15, y1: 12, x2: 22, y2: 12, stroke: "rgba(255,255,255,0.3)", "stroke-width": 0.9, "stroke-linecap": "round" },
        },
      ],
    },
  ],
  gradients: [
    {
      id: "greenSheen",
      type: "radial",
      stops: [
        { offset: 0, color: "#e9ff87" },
        { offset: 1, color: "#86d93b" },
      ],
    },
    {
      id: "bunkerScoop",
      type: "radial",
      stops: [
        { offset: 0, color: "#fff0a6" },
        { offset: 1, color: "#d99b2b" },
      ],
    },
    {
      id: "waterDepth",
      type: "linear",
      stops: [
        { offset: 0, color: "#7be4ff" },
        { offset: 1, color: "#1684db" },
      ],
    },
  ],
  highlight: "#45cdbd",
  arc: { stroke: "rgba(255,255,255,0.95)", strokeWidth: 1.2, dash: "5 4" },
  distanceMarker: {
    outline: "rgba(255,255,255,0.98)",
    shadow: "rgba(20,58,29,0.36)",
    arcHalo: "rgba(18,67,35,0.46)",
    tones: {
      "100": { fill: "#f13f55", text: "#ffffff", arc: "#ff5367" },
      "150": { fill: "#fffdf0", text: "#174e2a", unitText: "#3d744d", arc: "#ffffff" },
      "200": { fill: "#147fe5", text: "#ffffff", arc: "#36a0ff" },
      "250": { fill: "#ffc12e", text: "#3f2e00", unitText: "#6e5300", arc: "#ffd45f" },
    },
    fallback: { fill: "#0a957b", text: "#ffffff", arc: "#38c1a7" },
  },
  features: {
    rough: { fill: "#6fa83f", texture: "mottle" },
    wood: { fill: "#2f7130", texture: "canopy" },
    water: { fill: "#2aaee8", gradient: "waterDepth", texture: "ripple" },
    path: { stroke: "#b28450", strokeWidth: 2.3 },
    fairway: { fill: "#8fd33e", texture: "mow" },
    bunker: { fill: "#edc85a", gradient: "bunkerScoop", texture: "sand" },
    green: { fill: "#b9e85a", gradient: "greenSheen", texture: "stripes" },
    tee: { fill: "#2f8f37", stroke: "#ffffff", strokeWidth: 1.7 },
    hole_line: { stroke: "#ffffff", strokeWidth: 1.7, dash: "5 4", opacity: 0.98 },
    pin: { fill: "#e84b2c", stroke: "#ffffff", strokeWidth: 1.1, poleColor: "#ffffff" },
  },
  labels: {
    hole: {
      fill: "#ffffff",
      fontSize: 24,
      fontWeight: 800,
      stroke: "#163f2a",
      strokeWidth: 3,
    },
    par: {
      fill: "#f7fae7",
      fontSize: 11,
      fontWeight: 700,
      stroke: "#163f2a",
      strokeWidth: 2.4,
    },
    distance: {
      fill: "#f7fae7",
      fontSize: 10,
      fontWeight: 700,
      stroke: "#163f2a",
      strokeWidth: 2.2,
    },
    arc: {
      fill: "#ffffff",
      fontSize: 10,
      fontWeight: 700,
      stroke: "#163f2a",
      strokeWidth: 2.2,
    },
  },
};
