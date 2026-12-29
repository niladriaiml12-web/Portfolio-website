// When things happen, measured in screens of scrolling. One place for all timing.

export const STOPS = ["suspect", "project1", "project2", "project3", "skills", "history", "record", "overview"] as const;

/** The camera stands still between ARRIVE[i] and LEAVE[i], and flies between LEAVE[i] and ARRIVE[i + 1]. */
export const ARRIVE = [1.0, 2.7, 4.5, 6.3, 8.1, 9.9, 11.6, 13.4];
export const LEAVE = [1.9, 3.7, 5.5, 7.3, 9.1, 10.8, 12.4, 14.2];
export const DIVE = [0.25, 1.0]; // the opening video zooms into the photo
export const DESK = 15.2; // the contact desk has fully covered the wall
export const STORY_SCREENS = DESK + 1;

/** Where a menu link lands: a little after the camera has arrived. */
export const ANCHORS: Record<string, number> = {
  suspect: ARRIVE[0] + 0.35,
  projects: ARRIVE[1] + 0.35,
  "project-2": ARRIVE[2] + 0.35,
  "project-3": ARRIVE[3] + 0.35,
  skills: ARRIVE[4] + 0.35,
  history: ARRIVE[5] + 0.35,
  record: ARRIVE[6] + 0.3,
  overview: ARRIVE[7] + 0.2,
  contact: DESK,
};

export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (x: number) => ((x = clamp(x)), x * x * x * (x * (6 * x - 15) + 10));
export const easeOut = (x: number) => 1 - (1 - clamp(x)) ** 3;

/** Which stop the camera is at or leaving, and how far it is on the way to the next one. */
export function where(s: number) {
  let i = 0;
  while (i < ARRIVE.length - 1 && s > ARRIVE[i + 1]) i++;
  const u = i < ARRIVE.length - 1 ? ease((s - LEAVE[i]) / (ARRIVE[i + 1] - LEAVE[i])) : 0;
  return { i, u };
}
