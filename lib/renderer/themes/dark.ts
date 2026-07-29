import type { Theme } from "./types";

/** Dark: night-mode cart display — deep background, muted turf, bright accents. */
export const darkTheme: Theme = {
  id: "dark",
  name: "Dark",
  background: "#12161a",
  corridor: "#2b4527",
  highlight: "#8fd0ff",
  arc: { stroke: "rgba(255,255,255,0.75)", strokeWidth: 1.1, dash: "5 4" },
  distanceMarker: {
    outline: "rgba(255,255,255,0.9)",
    shadow: "rgba(0,0,0,0.58)",
    arcHalo: "rgba(0,0,0,0.72)",
    tones: {
      "100": { fill: "#f0525d", text: "#ffffff", arc: "#ff6b73" },
      "150": { fill: "#f5f6ed", text: "#18301d", unitText: "#46604b", arc: "#ffffff" },
      "200": { fill: "#3b8ee8", text: "#ffffff", arc: "#65adf5" },
      "250": { fill: "#f4c04c", text: "#30270c", unitText: "#61501c", arc: "#ffd267" },
    },
    fallback: { fill: "#3e806d", text: "#ffffff", arc: "#6eb69f" },
  },
  features: {
    rough: { fill: "#294323", opacity: 0.9 },
    wood: { fill: "#1e3319", opacity: 0.95 },
    water: { fill: "#2b6f9e", stroke: "#3f8dc2", strokeWidth: 1 },
    path: { stroke: "#4a4030", strokeWidth: 1.5, dash: "3 3" },
    fairway: { fill: "#4a7a38", stroke: "#5c9346", strokeWidth: 0.8 },
    bunker: { fill: "#d9c98d", stroke: "#b8a86e", strokeWidth: 0.8 },
    green: { fill: "#74b657", stroke: "#8fd06f", strokeWidth: 1 },
    tee: { fill: "#63a03f", stroke: "#eaf5e2", strokeWidth: 1 },
    hole_line: { stroke: "#e8f2ff", strokeWidth: 1.4, dash: "5 4", opacity: 0.9 },
    pin: { fill: "#ff5252", stroke: "#ffffff", strokeWidth: 0.9, poleColor: "#ffffff" },
  },
  labels: {
    hole: {
      fill: "#ffffff",
      fontSize: 24,
      fontWeight: 800,
      stroke: "#0e1a0a",
      strokeWidth: 3,
    },
    par: {
      fill: "#e8f2df",
      fontSize: 11,
      fontWeight: 600,
      stroke: "#0e1a0a",
      strokeWidth: 2.4,
    },
    distance: {
      fill: "#cfe3f5",
      fontSize: 10,
      fontWeight: 600,
      stroke: "#0e1a0a",
      strokeWidth: 2.2,
    },
    arc: {
      fill: "#ffffff",
      fontSize: 10,
      fontWeight: 700,
      stroke: "#12240d",
      strokeWidth: 2.2,
    },
  },
};
