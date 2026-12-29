import { mix, where } from "@/story/timeline";
import { BOARD_H, BOARD_W } from "./board";

export const FOV = 27.6;
type Rect = [x: number, y: number, w: number, h: number];

// What the camera frames at each stop, in board pixels, and how much the wall is tilted (degrees).
const wide: Rect[] = [[2385, 1326, 2430, 1367], [0, 1326, 2430, 1367], [-20, -34, 2430, 1367], [2390, -34, 2430, 1367], [4800, -34, 2430, 1367], [4775, 1316, 2430, 1367], [2375, 2676, 2430, 1367], [-90, 0, BOARD_W + 180, BOARD_H]];
// Phones look at the most important thing only. The words are in a sheet below it.
const tall: Rect[] = [[2790, 1650, 760, 900], [90, 1690, 1260, 920], [720, 340, 880, 730], [3120, 320, 1260, 770], [6420, 290, 720, 720], [4930, 1650, 1420, 900], [2500, 2990, 1330, 950], [-60, -60, BOARD_W + 120, BOARD_H + 120]];
const tilt = [[1.5, 0], [1, 5], [-2, 4], [-2, -1], [-2, -4], [1, -5], [2, 1], [1, 0]];

export type View = { x: number; y: number; dist: number; rx: number; ry: number };

/** Where the camera is after `s` screens of scrolling. Board units: 1 = 100 board pixels, y up. */
export function viewAt(s: number, aspect: number, phone: boolean, height: number): View {
  const tan = Math.tan((FOV * Math.PI) / 360);
  const stop = (i: number) => {
    let [x, y, w, h] = (phone ? tall : wide)[i];
    if (!phone && i === 7) {
      // the whole wall, between the menu above and the headline below
      const full = (BOARD_H + 190) / (1 - 190 / height);
      y = -95 - (80 / height) * full;
      h = full;
    } else if (!phone) {
      // on low screens the menu takes more of the picture, so leave more room above the titles
      const bar = 86 / height, more = Math.max(0, (bar * h - 114) / (1 - bar));
      y -= more;
      h += more;
    }
    // the part of the screen that is free for the picture: all of it, or the upper half on phones
    const rw = phone ? 0.92 : 1, rh = phone ? 0.5 : 1, cy = phone ? 0.36 : 0.5;
    const screenH = Math.max(h / rh, w / rw / aspect);
    return { x: (x + w / 2) / 100, y: -(y + h / 2 + (0.5 - cy) * screenH) / 100, dist: screenH / 200 / tan };
  };
  const { i, u } = where(s);
  const a = stop(i), b = stop(Math.min(i + 1, wide.length - 1)), last = i >= wide.length - 2;
  const arc = Math.sin(Math.PI * u);
  let dist = last ? Math.exp(mix(Math.log(a.dist), Math.log(b.dist), u)) : mix(a.dist, b.dist, u) / (1 - 0.34 * arc);
  if (s < 1) dist /= mix(0.62, 1, u0(s)); // still arriving from the opening video
  const j = Math.min(i + 1, wide.length - 1);
  return {
    x: mix(a.x, b.x, u),
    y: mix(a.y, b.y, u),
    dist,
    rx: mix(tilt[i][0], tilt[j][0], u) + (last ? 0 : ((a.y - b.y) / 13.5) * -6 * arc),
    ry: mix(tilt[i][1], tilt[j][1], u) - (last ? 0 : ((b.x - a.x) / 24) * 9 * arc),
  };
}
const u0 = (s: number) => { const x = Math.max(0, Math.min(1, (s - 0.3) / 0.7)); return x * x * (3 - 2 * x); };
