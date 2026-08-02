import type { Theme } from "./types";

/**
 * Caddie: a high-contrast cart-navigation map inspired by modern golf GPS
 * displays. The almost-black canvas lets the emerald course geometry carry
 * the hierarchy, while restrained texture keeps the map readable at a glance.
 */
export const caddieTheme: Theme = {
  id: "caddie",
  name: "Caddie",
  background: "#020504",
  corridor: "#0d3b20",
  corridorTexture: "nightRough",
  patterns: [
    {
      id: "nightRough",
      width: 34,
      height: 30,
      rotate: 14,
      elements: [
        { tag: "circle", attrs: { cx: 6, cy: 7, r: 2.3, fill: "rgba(255,255,255,0.025)" } },
        { tag: "circle", attrs: { cx: 25, cy: 10, r: 3.1, fill: "rgba(0,0,0,0.08)" } },
        { tag: "circle", attrs: { cx: 14, cy: 24, r: 2.6, fill: "rgba(255,255,255,0.018)" } },
        { tag: "line", attrs: { x1: 4, y1: 19, x2: 7, y2: 14, stroke: "rgba(91,177,89,0.08)", "stroke-width": 0.9, "stroke-linecap": "round" } },
        { tag: "line", attrs: { x1: 28, y1: 27, x2: 30, y2: 22, stroke: "rgba(0,0,0,0.12)", "stroke-width": 1, "stroke-linecap": "round" } },
      ],
    },
    {
      id: "nightMow",
      width: 42,
      height: 42,
      rotate: 45,
      elements: [
        { tag: "rect", attrs: { x: 0, y: 0, width: 42, height: 21, fill: "rgba(255,255,255,0.075)" } },
        { tag: "rect", attrs: { x: 0, y: 21, width: 42, height: 21, fill: "rgba(0,0,0,0.045)" } },
      ],
    },
    {
      id: "nightGreen",
      width: 14,
      height: 14,
      rotate: 45,
      elements: [
        { tag: "rect", attrs: { x: 0, y: 0, width: 14, height: 7, fill: "rgba(255,255,255,0.075)" } },
        { tag: "rect", attrs: { x: 0, y: 7, width: 14, height: 7, fill: "rgba(0,0,0,0.035)" } },
      ],
    },
    {
      id: "nightCanopy",
      width: 30,
      height: 28,
      elements: [
        { tag: "circle", attrs: { cx: 6, cy: 7, r: 6.8, fill: "#193f22" } },
        { tag: "circle", attrs: { cx: 19, cy: 5, r: 6.2, fill: "#214b29" } },
        { tag: "circle", attrs: { cx: 28, cy: 13, r: 6.4, fill: "#173a1f" } },
        { tag: "circle", attrs: { cx: 7, cy: 21, r: 6.5, fill: "#214b29" } },
        { tag: "circle", attrs: { cx: 20, cy: 20, r: 7.1, fill: "#193f22" } },
        { tag: "circle", attrs: { cx: 13, cy: 12, r: 5.8, fill: "#28562e" } },
        { tag: "circle", attrs: { cx: 5, cy: 6, r: 2.7, fill: "#315f35" } },
        { tag: "circle", attrs: { cx: 18, cy: 5, r: 2.5, fill: "#2b5931" } },
        { tag: "circle", attrs: { cx: 20, cy: 19, r: 2.9, fill: "#2f6035" } },
      ],
    },
    {
      id: "nightSand",
      width: 11,
      height: 11,
      elements: [
        { tag: "circle", attrs: { cx: 3, cy: 3, r: 0.65, fill: "rgba(93,69,24,0.3)" } },
        { tag: "circle", attrs: { cx: 8.5, cy: 7.5, r: 0.55, fill: "rgba(255,255,255,0.2)" } },
        { tag: "circle", attrs: { cx: 4.5, cy: 9, r: 0.45, fill: "rgba(93,69,24,0.24)" } },
      ],
    },
    {
      id: "nightWater",
      width: 24,
      height: 14,
      elements: [
        { tag: "line", attrs: { x1: 2, y1: 4, x2: 10, y2: 4, stroke: "rgba(82,181,224,0.22)", "stroke-width": 0.8, "stroke-linecap": "round" } },
        { tag: "line", attrs: { x1: 14, y1: 10, x2: 22, y2: 10, stroke: "rgba(255,255,255,0.12)", "stroke-width": 0.8, "stroke-linecap": "round" } },
      ],
    },
  ],
  gradients: [
    {
      id: "nightGreenGlow",
      type: "radial",
      stops: [
        { offset: 0, color: "#82dc4c" },
        { offset: 1, color: "#5bc43a" },
      ],
    },
    {
      id: "nightSandDepth",
      type: "radial",
      stops: [
        { offset: 0, color: "#edca77" },
        { offset: 1, color: "#cfa653" },
      ],
    },
    {
      id: "nightWaterDepth",
      type: "linear",
      stops: [
        { offset: 0, color: "#1777a8" },
        { offset: 1, color: "#07557e" },
      ],
    },
  ],
  highlight: "#ffffff",
  arc: { stroke: "#ffffff", strokeWidth: 1.35, opacity: 0.98 },
  distanceMarker: {
    presentation: "waypoint",
    showArcs: false,
    waypointFill: "#f7f7f5",
    outline: "#050706",
    shadow: "rgba(0,0,0,0.55)",
    arcHalo: "rgba(0,0,0,0.72)",
    tones: {
      "100": { fill: "#15371f", text: "#ffffff", arc: "#ffffff" },
      "150": { fill: "#15371f", text: "#ffffff", arc: "#ffffff" },
      "200": { fill: "#15371f", text: "#ffffff", arc: "#ffffff" },
      "250": { fill: "#15371f", text: "#ffffff", arc: "#ffffff" },
    },
    fallback: { fill: "#15371f", text: "#ffffff", arc: "#ffffff" },
  },
  features: {
    rough: { fill: "#0d3b20", texture: "nightRough" },
    wood: { fill: "#17391f", texture: "nightCanopy" },
    water: { fill: "#0b6390", gradient: "nightWaterDepth", texture: "nightWater" },
    path: { stroke: "#747171", strokeWidth: 2.2 },
    fairway: { fill: "#2ca142", texture: "nightMow" },
    bunker: { fill: "#d8b25e", stroke: "#4c3c1b", strokeWidth: 0.75, gradient: "nightSandDepth", texture: "nightSand" },
    green: { fill: "#68cc40", gradient: "nightGreenGlow", texture: "nightGreen" },
    tee: { fill: "#67bd49", stroke: "#12351b", strokeWidth: 0.8 },
    hole_line: { stroke: "#ffffff", strokeWidth: 1.45, opacity: 0.98 },
    pin: { fill: "#ff4b35", stroke: "#ffffff", strokeWidth: 0.8, poleColor: "#ffffff" },
  },
  labels: {
    hole: {
      fill: "#f7f7f5",
      fontSize: 24,
      fontWeight: 760,
      stroke: "#030706",
      strokeWidth: 3,
    },
    par: {
      fill: "#d7dbd8",
      fontSize: 11,
      fontWeight: 560,
      stroke: "#030706",
      strokeWidth: 2.4,
    },
    distance: {
      fill: "#d7dbd8",
      fontSize: 10,
      fontWeight: 560,
      stroke: "#030706",
      strokeWidth: 2.2,
    },
    arc: {
      fill: "#ffffff",
      fontSize: 10,
      fontWeight: 650,
      stroke: "#030706",
      strokeWidth: 2.2,
    },
  },
};
