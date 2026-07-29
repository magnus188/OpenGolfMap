import type { Theme } from "./types";

/** Minimal: greyscale, high contrast — suits e-ink / low-power DIY displays. */
export const minimalTheme: Theme = {
  id: "minimal",
  name: "Minimal",
  background: "#ffffff",
  corridor: "#efefeb",
  highlight: "#111111",
  arc: { stroke: "rgba(60,60,60,0.6)", strokeWidth: 1, dash: "4 4" },
  distanceMarker: {
    outline: "#ffffff",
    shadow: "rgba(0,0,0,0.18)",
    arcHalo: "rgba(255,255,255,0.88)",
    tones: {
      "100": { fill: "#373737", text: "#ffffff", arc: "#4a4a4a" },
      "150": { fill: "#ffffff", text: "#252525", unitText: "#666666", arc: "#777777" },
      "200": { fill: "#6b6b67", text: "#ffffff", arc: "#747470" },
      "250": { fill: "#b9b9b1", text: "#222222", unitText: "#555550", arc: "#8c8c86" },
    },
    fallback: { fill: "#555552", text: "#ffffff", arc: "#666662" },
  },
  features: {
    rough: { fill: "#e9e9e4" },
    wood: { fill: "#dcdcd4" },
    water: { fill: "#d8e4ec", stroke: "#9bb3c2", strokeWidth: 1 },
    path: { stroke: "#cccccc", strokeWidth: 1, dash: "2 2" },
    fairway: { fill: "#dededa", stroke: "#c2c2ba", strokeWidth: 0.8 },
    bunker: { fill: "#f7f1df", stroke: "#cfc3a0", strokeWidth: 0.8 },
    green: { fill: "#cfcfc7", stroke: "#9a9a92", strokeWidth: 1.2 },
    tee: { fill: "#7a7a72", stroke: "#ffffff", strokeWidth: 1 },
    hole_line: { stroke: "#555555", strokeWidth: 1.2, dash: "4 4" },
    pin: { fill: "#222222", stroke: "#ffffff", strokeWidth: 0.6, poleColor: "#333333" },
  },
  labels: {
    hole: {
      fill: "#111111",
      fontSize: 24,
      fontWeight: 800,
      stroke: "#ffffff",
      strokeWidth: 3,
    },
    par: {
      fill: "#333333",
      fontSize: 11,
      fontWeight: 600,
      stroke: "#ffffff",
      strokeWidth: 2.4,
    },
    distance: {
      fill: "#444444",
      fontSize: 10,
      fontWeight: 600,
      stroke: "#ffffff",
      strokeWidth: 2.2,
    },
    arc: {
      fill: "#333333",
      fontSize: 10,
      fontWeight: 700,
      stroke: "#ffffff",
      strokeWidth: 2.2,
    },
  },
};
