// Everything that hangs on the wall: papers, photos, tags, pins and threads.
// Positions are board pixels, measured from the top-left corner. The board is 3 x 3 areas of 2400 x 1350:
//
//   Project 2 | Project 3 | Skills
//   Project 1 | SUSPECT   | History
//   open cases| Record    | find him
import { leetcode } from "@/content/activity";
import type { Live } from "@/lib/github";
import { awards, history } from "@/content/history";
import { profile } from "@/content/profile";
import { projects, type Project } from "@/content/projects";
import { skills } from "@/content/skills";
import { drawArt, seeded } from "@/lib/art";
import { BLUE_PEN, type Ctx, DIN, down, fill, fitSize, heightOf, type Line, MARKER, PEN, picture, short, TYPE, widthOf, write } from "./paint";

export const BOARD_W = 7200;
export const BOARD_H = 4050;

export type Images = { paper: HTMLImageElement; get: (src: string) => HTMLImageElement | undefined };
export type Activity = { levels: number[]; sample: true } | (Live & { sample?: undefined });

export type Item = {
  stop: number;
  layer: "title" | "print" | "paper" | "note";
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  lift: number; // extra distance from the wall, so overlapping papers don't touch
  curl: number;
  slug?: string; // clicking it opens this case file
  paint: (c: Ctx) => void;
};
export type Pin = { x: number; y: number; color: "red" | "white" | "gold"; stop: number };
export type Point = [number, number];
/** travel: drawn while the camera flies to this stop. The others are drawn after it has arrived. */
export type Thread = { a: Point; b: Point; sag: number; w: number; level: "deep" | "under" | "over"; stop: number; travel: boolean };

/** `breathe` is called between the areas, so the page can answer a scroll in the middle of the work. */
export async function buildBoard(img: Images, days: Activity, breathe: () => Promise<void>) {
  const items: Item[] = [], pins: Pin[] = [], threads: Thread[] = [];
  let stop = 0;

  const add = (layer: Item["layer"], x: number, y: number, w: number, h: number, rot: number, paint: Item["paint"], more: Partial<Item> = {}) =>
    void items.push({ stop, layer, x, y, w, h, rot, lift: 0, curl: layer === "note" ? 0.3 : layer === "paper" ? 0.14 : 0.07, paint, ...more });
  const pin = (x: number, y: number, color: Pin["color"] = "red"): Point => (pins.push({ x, y, color, stop }), [x, y]);
  const tie = (a: Point, b: Point, sag = 0.03, w = 7, level: Thread["level"] = "under", travel = false) => void threads.push({ a, b, sag, w, level, stop, travel });
  const go = (a: Point, b: Point, sag = 0.02, level: Thread["level"] = "under") => tie(a, b, sag, 7, level, true);

  // ---- kinds of evidence ----
  const title = (x: number, y: number, text: string, width: number, sub?: string, subWidth = 1000) => {
    const rows = text.split("\n");
    const size = Math.min(...rows.map((r) => fitSize(r, 150, width, DIN, 700)));
    const lines: Line[] = [{ t: text, size, lh: 0.94, font: DIN, weight: 700, color: "#f4f1ec" }];
    if (sub) lines.push({ t: short(sub, 130), size: 40, lh: 1.3, font: DIN, weight: 500, color: "#cbc6bf", gap: 16 });
    const w = Math.max(width, sub ? subWidth : 0) + 40;
    add("title", x, y, w, heightOf(lines, w - 20) + 24, 0, (c) => write(c, lines, 6, 4, w - 20), { curl: 0 });
  };

  const sheet = (x: number, y: number, w: number, rot: number, lines: Line[], more: Partial<Item> & { pad?: number[]; height?: number; color?: string; under?: Item["paint"]; over?: (c: Ctx, end: number) => void } = {}) => {
    const { pad = [62, 46, 46, 46], height, color = "#e2ddd2", under, over, ...rest } = more;
    const inner = w - pad[1] - pad[3];
    const h = height ?? heightOf(lines, inner) + pad[0] + pad[2];
    add("paper", x, y, w, h, rot, (c) => {
      fill(c, w, h, color, img.paper);
      under?.(c);
      const end = write(c, lines, pad[3], pad[0], inner);
      over?.(c, end);
    }, rest);
    return h;
  };
  const h3 = (t: string, gapAfter = 22): Line[] => [{ t, size: 32, lh: 1.2, weight: 700 }, { t: "", size: gapAfter, lh: 1 }];
  const p = (t: string, gap = 20, weight = 400): Line => ({ t, size: 28, lh: 1.42, gap, weight });
  const pen = (t: string, size: number, lh: number, gap = 0): Line => ({ t, size, lh, gap, font: PEN, color: BLUE_PEN });

  const print = (x: number, y: number, w: number, innerH: number, rot: number, paint: (c: Ctx, w: number, h: number) => void, more: Partial<Item> & { caption?: string; capX?: number; capW?: number } = {}) => {
    const { caption, capX = 6, capW = w - 60 - capX, ...rest } = more;
    const h = 22 + innerH + (caption ? 74 : 22);
    add("print", x, y, w, h, rot, (c) => {
      fill(c, w, h, "#f1f0ea");
      c.save();
      c.translate(22, 22);
      paint(c, w - 44, innerH);
      c.restore();
      if (caption) write(c, [{ t: short(caption, 60), size: Math.min(46, fitSize(short(caption, 60), 46, capW, PEN, 400)), lh: 1, font: PEN, color: "#23303f" }], 22 + capX, innerH + 34, w);
    }, rest);
    return h;
  };
  const photo = (name: string, focusY = 0.5) => (c: Ctx, w: number, h: number) => { const i = img.get(name); if (i) picture(c, i, 0, 0, w, h, focusY); };

  const notes = { mustard: ["#cdb75c", "#dcc86f", "#d0bb62", "#1c1f1d"], red: ["#a80c14", "#c4111a", "#b30f17", "#fff3ee"], bone: ["#d9d2c3", "#e8e2d5", "#ddd6c8", "#1c1f1d"] };
  const note = (x: number, y: number, w: number, h: number, rot: number, text: string, color: keyof typeof notes = "mustard", more: Partial<Item> = {}) => {
    const [a, b, d, ink] = notes[color];
    const line: Line = { t: text, size: 36, lh: 1.2, font: MARKER, color: ink };
    const tall = heightOf([line], w - 44);
    if (tall > h - 40) line.size = 29;
    add("note", x, y, w, h, rot, (c) => {
      fill(c, w, h, down(c, h, [0, a], [0.7, b], [1, d]), img.paper);
      write(c, [line], 22, (h - heightOf([line], w - 44)) / 2, w - 44, "center");
    }, more);
  };

  /** A kraft label. Gives back the middle of its hole, so a thread can be pinned exactly there. */
  const tag = (x: number, y: number, rot: number, name: string, sub: string, holeRight = false): Point => {
    const w = Math.max(230, Math.max(widthOf(name, 38, DIN, 600), widthOf(sub, 25, TYPE)) + 90), h = 108;
    add("paper", x, y, w, h, rot, (c) => {
      fill(c, w, h, "#d2bd8f", img.paper);
      write(c, [{ t: name, size: 38, lh: 1.05, font: DIN, weight: 600 }, { t: sub, size: 25, lh: 1.2, gap: 4, color: "#41392a" }], holeRight ? 26 : 62, 18, w);
    }, { curl: 0.03 });
    const a = (rot * Math.PI) / 180, dx = (holeRight ? 1 : -1) * (w / 2 - 31);
    return pin(x + w / 2 + dx * Math.cos(a), y + h / 2 + dx * Math.sin(a));
  };

  // ---- project parts ----
  const shot = (pr: Project, i: number) => (c: Ctx, w: number, h: number) => {
    const file = pr.photos[i], pic = file && img.get(`/projects/${pr.slug}/${file.file}`);
    if (pic) return picture(c, pic, 0, 0, w, h, 0);
    if (pr.kind !== "app" || h > w) return drawArt(c, pr.kind, w, h, i);
    c.fillStyle = "#17323a";
    c.fillRect(0, 0, w, h);
    const ph = h * 0.86, pw = ph / 2.03, gap = (w - pw * 3) / 4;
    [0, 1, 2].forEach((n) => { c.save(); c.translate(gap + n * (pw + gap), h * 0.07); drawArt(c, "app", pw, ph, n); c.restore(); });
  };
  const caption = (pr: Project, i = 0) => pr.photos[i]?.caption ?? (i ? "Sample picture" : "Sample picture. Add yours here.");
  const [p1, p2, p3] = projects;
  const shared = (a?: Project, b?: Project) => a?.stack.find((s) => b?.stack.some((t) => t.name === s.name))?.name;
  const link12 = shared(p1, p2), link23 = shared(p2, p3);
  /** The first four tools, with the shared ones moved to the slot closest to the neighbour. */
  const arrange = (pr: Project, want: [number, string | undefined][]) => {
    const list: (Project["stack"][number] | undefined)[] = pr.stack.slice(0, 4);
    while (list.length < 4) list.push(undefined);
    for (const [slot, name] of want) {
      const from = pr.stack.find((s) => s.name === name);
      if (!from) continue;
      const at = list.findIndex((s) => s?.name === name);
      if (at >= 0) [list[at], list[slot]] = [list[slot], list[at]];
      else list[slot] = from;
    }
    return list;
  };
  const report = (pr: Project, x: number, y: number, w: number, rot: number) =>
    sheet(x, y, w, rot, [...h3("What happened"), p(short(pr.problem, 120), 0), p(short(pr.result, 110)), p("Open the file to see how it was built.", 20, 700)], { pad: [62, 38, 44, 38], slug: pr.slug });

  // ================= THE SUSPECT (middle) =================
  title(2530, 1440, "The suspect", 1150);
  print(2510, 1830, 440, 498, -3, photo("/wall/mountain.jpg"), { curl: 0.02 });
  print(3400, 1840, 440, 498, 2.6, photo("/wall/front.jpg"), { curl: 0.02 });
  print(2860, 1690, 620, 718, 0.6, photo("/wall/river.jpg"), { caption: `${profile.name}, caught smiling`, capX: 30, curl: 0.03, lift: 0.07 });
  sheet(3900, 1450, 760, 1.2, [...h3("Statement of the suspect"), ...profile.statement.map((t, i) => p(t, i ? 20 : 0)), pen(profile.name, 84, 1, 34)]);
  note(3990, 2290, 300, 270, -4, "AI/ML and web. Works both sides.");
  note(4340, 2330, 290, 250, 3, "Ask him about the prizes", "red");
  const s = pin(3170, 1706), sq = pin(2730, 1850, "white"), sl = pin(3620, 1860, "white"), st = pin(3930, 1476, "gold"), sIn = pin(2885, 2474), sBack = pin(3450, 2480);
  tie(s, sq, 0.06);
  tie(s, sl, 0.06);
  tie(s, st, 0.05);

  // ================= PROJECT 1 (left) =================
  await breathe();
  stop = 1;
  title(130, 1440, p1.title, 1180, p1.summary, 1180);
  print(130, 1740, 1180, 720, -1.2, shot(p1, 0), { caption: caption(p1), slug: p1.slug });
  const t1 = arrange(p1, [[0, link12]]);
  const at1: [number, number, number][] = [[1440, 1590, 2], [1500, 1850, -2], [1430, 2110, 1.5], [1500, 2370, -2.5]];
  const holes1 = t1.map((k, i) => k && tag(...at1[i], k.name, k.use));
  report(p1, 1850, 1450, 480, 1.6);
  pin(2090, 1464, "gold");
  note(1960, 2140, 300, 270, -3, p1.note, "bone");
  const p1In = pin(1280, 2524), p1Out = pin(1240, 1748);
  ([[1130, 1806], [1200, 2206], [760, 2330], [240, 2350]] as Point[]).forEach((q, i) => { const hole = holes1[i]; if (hole) tie(pin(...q, "white"), hole, i === 3 ? 0.03 : 0.05, 5, "over"); });
  go(sIn, p1In);

  // ================= PROJECT 2 (top left) =================
  await breathe();
  stop = 2;
  title(1210, 110, p2.title, 1130, p2.summary, 1130);
  report(p2, 130, 130, 560, -1.4);
  pin(410, 142, "gold");
  print(760, 390, 800, 525, -1.6, shot(p2, 0), { caption: caption(p2), capX: 46, capW: 450, slug: p2.slug });
  print(1600, 440, 600, 540, 2.4, shot(p2, 1), { caption: caption(p2, 1), slug: p2.slug });
  const t2 = arrange(p2, [[3, link12], [link12 === link23 ? 3 : 2, link23]]);
  const at2: [number, number, number, boolean][] = [[170, 880, 2, true], [400, 1110, -2, true], [880, 1160, 1.5, true], [1420, 1150, -1, false]];
  const holes2 = t2.map((k, i) => k && tag(at2[i][0], at2[i][1], at2[i][2], k.name, k.use, at2[i][3]));
  note(1990, 940, 280, 250, 4, link12 ? `Same ${link12} again!` : p2.note);
  const p2In = pin(1330, 988), p2L = pin(792, 990), p2R = pin(1536, 560), p2M = pin(1630, 570), p2Out = pin(2176, 500);
  if (holes1[0] && holes2[3] && link12) tie(holes1[0], holes2[3], 0.03, 5, "over");
  holes2.forEach((hole, i) => hole && tie(i < 2 ? p2L : p2In, hole, 0.05, 5, "over"));
  tie(p2R, p2M, 0.12);
  go(p1Out, p2In);

  // ================= PROJECT 3 (top middle) =================
  await breathe();
  stop = 3;
  title(2530, 110, p3.title, 1500, p3.summary, 1500);
  report(p3, 2550, 420, 520, -1.2);
  pin(2810, 434, "gold");
  const holeAt: Point[] = [];
  if (p3.kind === "app") {
    [3160, 3570, 3980].forEach((x, i) => {
      print(x, 350 + (i % 2) * 26, 360, 640, [-1.6, 0.8, 2][i], shot(p3, i), { slug: p3.slug, caption: p3.photos[i]?.caption ?? ["First screen", "Second screen", "Third screen"][i], capX: 66 });
    });
    holeAt.push([3194, 1066], [3490, 1072], [3902, 1098], [4306, 1072]);
  } else {
    print(3160, 350, 1140, 640, 0.8, shot(p3, 0), { slug: p3.slug, caption: caption(p3) });
    holeAt.push([3194, 1066], [3490, 1070], [3902, 1074], [4270, 1078]);
  }
  const t3 = arrange(p3, [[0, link23]]);
  const at3: [number, number, number, boolean][] = [[2860, 1160, 1.5, true], [3460, 1186, -1.5, false], [3872, 1190, 1.2, false], [4274, 1146, -2, false]];
  const holes3 = t3.map((k, i) => k && tag(at3[i][0], at3[i][1], at3[i][2], k.name, k.use, at3[i][3]));
  note(2590, 990, 270, 240, -4, link23 ? `${link23} again!` : p3.note, "red");
  const p3In = pin(3186, 392), p3Out = pin(4306, 560);
  holes3.forEach((hole, i) => hole && tie(pin(...holeAt[i], "white"), hole, 0.06, 5, "over"));
  const from23 = holes2.find((_, i) => t2[i]?.name === link23);
  if (from23 && holes3[0] && link23) tie(from23, holes3[0], 0.03, 5);
  go(p2Out, p3In, 0.01);

  // ================= SKILLS (top right) =================
  await breathe();
  stop = 4;
  title(4930, 110, "What he\nworks with", 640);
  sheet(4940, 520, 620, -1.8, [{ t: "Front end", size: 50, lh: 1, font: MARKER }, { t: "", size: 296, lh: 1 }, pen(skills.frontend.join(", "), 62, 0.95)], {
    pad: [40, 40, 40, 40],
    color: "#eef0ea",
    under: (c) => {
      c.strokeStyle = "#9fb9c466";
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 1; i < 620; i += 38) { c.moveTo(i, 0); c.lineTo(i, 800); c.moveTo(0, i); c.lineTo(620, i); }
      for (let i = 621; i < 800; i += 38) { c.moveTo(0, i); c.lineTo(620, i); }
      c.stroke();
      c.save();
      c.translate(40, 116);
      c.strokeStyle = "#26343c";
      c.lineWidth = 5;
      c.lineJoin = "round";
      c.stroke(new Path2D("M8 10 532 6 536 242 6 246Z M8 52 534 48 M150 52 152 242 M180 80 510 78 508 142 182 144Z M182 168 330 166 M182 192 300 192 M182 216 316 215 M400 170 506 168 506 214 402 216Z"));
      c.restore();
    },
  });
  sheet(5710, 130, 500, 1.4, [...h3("Languages, back end"), p(skills.backend.join("\n"), 0)]);
  const card = (x: number, y: number, rot: number, lift: number, lines: Line[]) =>
    sheet(x, y, 520, rot, lines, {
      pad: [26, 36, 20, 36], height: 330, lift, curl: 0.05,
      under: (c) => { c.fillStyle = "#b5121b"; c.fillRect(0, 74, 520, 3); c.fillStyle = "#7fa1b066"; for (let i = 128; i < 330; i += 52) c.fillRect(0, i, 520, 2); },
    });
  card(5870, 860, 2, 0, []);
  card(5840, 840, -1.6, 0.03, []);
  card(5820, 820, 0.6, 0.06, [...h3("Databases", 14), pen(skills.databases.slice(0, 4).join("\n"), 66, 0.8)]);
  const plan = [{ t: "AI and machine learning", size: 48, lh: 1, font: DIN, weight: 700, color: "#e4f0f4" }, { t: "", size: 386, lh: 1 }, { t: skills.ai.join(", "), size: 36, lh: 1.35, font: DIN, weight: 500, color: "#e4f0f4" }] as Line[];
  sheet(6470, 330, 620, -1.2, plan, {
    pad: [40, 40, 40, 40],
    color: "#1f5470",
    under: (c) => {
      c.save();
      c.translate(40, 116);
      const L = [3, 5, 5, 2], P = L.map((n, i) => Array.from({ length: n }, (_, j) => [50 + i * 146, 165 + (j - (n - 1) / 2) * 62]));
      c.strokeStyle = "#cfe6ee88";
      c.lineWidth = 2.5;
      c.beginPath();
      P.slice(1).forEach((l, i) => l.forEach((b) => P[i].forEach((a) => { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); })));
      c.stroke();
      c.strokeStyle = "#cfe6ee";
      c.fillStyle = "#1c4c65";
      c.lineWidth = 4;
      P.flat().forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill(); c.stroke(); });
      c.restore();
    },
  });
  note(6710, 1010, 280, 250, 4, "This is how he did it");
  const k = pin(5590, 440), kf = pin(5250, 534), kb = pin(5736, 170), kd = pin(6080, 834), ka = pin(6500, 362), kOut = pin(7050, 900);
  [kf, kb, kd, ka].forEach((q) => tie(k, q, 0.04));
  go(p3Out, k, 0.01);

  // ================= HISTORY (right) =================
  await breathe();
  stop = 5;
  title(4930, 1460, "Where he’s been", 1300);
  add("print", 4940, 1680, 1400, 840, -0.8, (c) => {
    const rnd = seeded(5);
    fill(c, 1400, 840, "#d9d6c4", img.paper);
    c.fillStyle = "#a9c2c4";
    c.fill(new Path2D("M-20 640C260 560 380 790 700 700S1120 480 1420 560V720C1150 650 1040 830 720 850H-20Z"));
    c.fillStyle = "#b9c79c";
    c.fill(new Path2D("M880 60 1190 30 1230 290 930 330Z M150 300 380 270 400 470 170 500Z"));
    const roads = new Path2D(Array.from({ length: 15 }, (_, i) => {
      const o = 60 + i * 72;
      return i % 2 ? `M${o * 1.25} 0Q${o * 1.25 + rnd() * 120 - 60} 420 ${o * 1.25 + rnd() * 200 - 100} 840` : `M0 ${o * 0.78}Q700 ${o * 0.78 + rnd() * 160 - 80} 1400 ${o * 0.78 + rnd() * 160 - 80}`;
    }).join(""));
    c.strokeStyle = "#fbf9f0"; c.lineWidth = 15; c.stroke(roads);
    c.strokeStyle = "#b9b39a"; c.lineWidth = 2; c.stroke(roads);
    c.strokeStyle = "#8c887280"; c.lineWidth = 3; c.stroke(new Path2D("M467 0V840M933 0V840M0 420H1400"));
  }, { curl: 0.02 });
  const spots: [number, number, number, number][] = [[4990, 2120, 430, -2], [5480, 1790, 450, 1.6], [6000, 2150, 430, -1.4]];
  history.slice(0, 3).forEach((e, i) => sheet(...spots[i], [...h3(e.title, 8), p(e.lines.join("\n"), 0)], { pad: [30, 28, 26, 32] }));
  sheet(6490, 1540, 570, 1.8, [...h3("Awards"), ...awards.slice(0, 4).map((a, i) => p(a, i ? 12 : 0)), pen("Two events, two prizes.", 58, 0.95, 20)]);
  print(6450, 1960, 680, 424, -1.6, photo("/wall/hackolution.jpg"), { caption: "Hackolution 2026, 1st runner-up", capX: 10, capW: 430, curl: 0.02 });
  note(6930, 2345, 230, 200, 4, "Team of four!", "red");
  const e1 = pin(5200, 2120), e2 = pin(5700, 1794), e3 = pin(6210, 2152), ec = pin(6520, 1564, "gold"), eh = pin(6790, 1976);
  go(kOut, ec, 0.03);
  tie(e1, e2, 0.05);
  tie(e2, e3, 0.05);
  tie(e3, ec, 0.05);
  tie(ec, eh, 0.06);

  // ================= THE RECORD (bottom middle) =================
  await breathe();
  stop = 6;
  title(2530, 2790, "Caught on record", 1300);
  const cells = days.levels, cols = Math.ceil(cells.length / 7);
  const greens = ["#eff2f5", "#aceebb", "#4ac26b", "#2da44e", "#116329"]; // GitHub's own colours, quiet day to busy day
  sheet(2530, 3030, 1270, -1, [...h3("GitHub activity, last 9 months", 252), p(days.sample ? "Sample pattern. GitHub could not be read." : `${days.total.toLocaleString("en")} contributions.${days.push ? ` Last push: ${days.push.repo.slice(0, 24)}, ${days.push.day}.` : ""}`, 0)], {
    pad: [58, 74, 40, 74],
    under: (c) => {
      c.fillStyle = "#1b1d1f";
      for (let y = 30; y < 520; y += 44) for (const x of [30, 1240]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); }
      const step = Math.min(30, 1122 / cols);
      cells.forEach((v, i) => { c.fillStyle = greens[v]; c.beginPath(); c.roundRect(74 + Math.floor(i / 7) * step, 122 + (i % 7) * 30, step - 6, 24, 5); c.fill(); });
    },
  });
  print(2590, 3560, 620, 340, 1.8, photo("/wall/side.jpg", 0.12));
  note(3290, 3620, 300, 270, -3, "Still coding at 2 am");
  const tally = (c: Ctx, n: number, y: number) => {
    const rnd = seeded(n + 3), k = Math.min(1, 590 / (Math.ceil(n / 5) * 88));
    c.save();
    c.translate(46, y);
    c.scale(k, 1);
    c.strokeStyle = BLUE_PEN;
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 5) * 88, j = i % 5;
      if (j < 4) { c.moveTo(g + 10 + j * 15, 6 + rnd() * 5); c.lineTo(g + 8 + j * 15, 48 + rnd() * 4); }
      else { c.moveTo(g + 2, 42); c.lineTo(g + 66, 14); }
    }
    c.stroke();
    c.restore();
  };
  const big = [leetcode.easy, leetcode.medium, leetcode.hard];
  const count = Math.max(...big) > 60; // too many for tally marks: write the numbers instead
  const lc = ["Easy", "Medium", "Hard"].flatMap((t, i): Line[] => [p(t, 4), count ? pen(String(big[i]), 72, 0.86) : { t: "", size: 62, lh: 1 }]);
  if (leetcode.sample) sheet(3930, 2870, 700, 1.6, [...h3("Tools found at the scene"), pen(skills.tools.join("\n"), 78, 0.95)]);
  else sheet(3930, 2870, 700, 1.6, [...h3("LeetCode log"), ...lc, p("Problems solved so far.", 24)], {
    over: (c) => { if (!count) big.forEach((n, i) => tally(c, n, 122 + 44 + i * 105.8)); },
  });
  const gh = tag(3930, 3700, -2, profile.github || "GitHub", "on GitHub");
  const g2 = pin(3962, 2892), g1 = pin(3772, 3042), gb = pin(3020, 3446), gt = pin(3690, 3434), g4 = pin(2900, 3584);
  go(e1, g2);
  tie(g2, g1, 0.1);
  tie(gb, g4, 0.08);
  tie(gt, gh, 0.06, 5, "over");

  // ================= BOTTOM CORNERS: open cases, and where to find him =================
  const more = projects.slice(3);
  print(150, 2860, 760, 640, -2.4, photo("/wall/quarter.jpg", 0.1), { caption: "Seen holding his own case file", capX: 10 });
  title(1010, 2800, "Next cases", 1200);
  const next = sheet(1040, 3060, 620, 1.4, [...h3(more.length ? "Also on file" : "Still open"), ...(more.length ? more.slice(0, 5).map((m, i) => p(m.title, i ? 8 : 0)) : [p("The next project gets pinned right here.", 0)])]);
  note(1760, 3080, 300, 270, -4, "He is not done yet");
  note(1220, 3140 + next, 290, 250, 3, "Room for more", "bone");
  const c1 = pin(520, 2882), c2 = pin(1072, 3084);
  title(4930, 2800, "Where to find him", 1300);
  sheet(4960, 3040, 700, -1.4, [...h3("Known contacts"), p([profile.github && `GitHub: ${profile.github}`, profile.instagram && `Instagram: @${profile.instagram}`, profile.linkedin && "LinkedIn", profile.email && "Email", profile.whatsapp && "WhatsApp"].filter(Boolean).join("\n") || "Coming soon", 0), pen("The desk is one scroll away.", 58, 0.95, 24)]);
  note(5110, 3520, 300, 270, 4, "Go on, ask him", "red");
  print(5800, 3060, 700, 780, 2, photo("/wall/side.jpg", 0.3), { caption: "Last seen at his desk", capX: 10 });
  note(6620, 3130, 300, 270, -3, "Free to work?");
  const f1 = pin(5000, 3066), f2 = pin(6150, 3078);

  // ================= THE WHOLE WALL: every thread leads back to him =================
  await breathe();
  stop = 7;
  go(g1, sBack);
  tie(c2, c1, 0.08);
  tie(f2, f1, 0.04);
  tie(c1, sIn, 0.02, 7, "deep");
  tie(p2Out, s, 0.02, 7, "deep");
  tie(p3In, s, -0.02, 7, "deep");
  tie(k, s, 0.02, 7, "deep");
  tie(e1, s, 0.03, 7, "deep");
  tie(f1, s, 0.02, 7, "deep");

  return { items, pins, threads };
}
