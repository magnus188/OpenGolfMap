import type { Theme } from "./types";

/**
 * Garmin Golf-style: everything inside the corridor sits on a rough-green
 * base; fairway brighter, putting green brighter still, pale sand, blue water.
 * Outside the corridor is a quiet neutral.
 */
export const garminTheme: Theme = {
  id: "garmin",
  name: "Garmin",
  background: "#e9e5d8",
  corridor: "#87a557",
  highlight: "#ffffff",
  arc: { stroke: "rgba(255,255,255,0.9)", strokeWidth: 1.1, dash: "5 4" },
  features: {
    rough: { fill: "#82a052", opacity: 0.9 },
    wood: { fill: "#5f8542", opacity: 0.95 },
    water: { fill: "#6cb7e3", stroke: "#4d98c6", strokeWidth: 1 },
    path: { stroke: "#c9ba93", strokeWidth: 2, dash: "3 3" },
    fairway: { fill: "#a9d05e", stroke: "#96bd4e", strokeWidth: 0.8 },
    bunker: { fill: "#f3ecc6", stroke: "#dbcc98", strokeWidth: 0.8 },
    green: { fill: "#c6e77f", stroke: "#a9cd60", strokeWidth: 1 },
    tee: { fill: "#41611f", stroke: "#ffffff", strokeWidth: 1 },
    hole_line: { stroke: "#ffffff", strokeWidth: 1.4, dash: "5 4", opacity: 0.95 },
    pin: { fill: "#e5322e", stroke: "#ffffff", strokeWidth: 0.9 },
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
