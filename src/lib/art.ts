import type { Project } from "@/content/projects";

type Ctx = CanvasRenderingContext2D;
export const DIN = '"Barlow Semi Condensed", sans-serif';

export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Draws a stand-in picture for a project that has no photos yet. The picture always fills w x h. */
export function drawArt(ctx: Ctx, kind: Project["kind"], w: number, h: number, variant = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  if (kind === "app") phone(ctx, w, h, variant);
  else {
    // designed at 1140 x 720, scaled to cover
    const k = Math.max(w / 1140, h / 720);
    ctx.translate(variant ? 0 : (w - 1140 * k) / 2, (h - 720 * k) / 2);
    ctx.scale(k, k);
    if (kind === "ai") ai(ctx);
    else browser(ctx, variant);
  }
  ctx.restore();
}

const box = (c: Ctx, x: number, y: number, w: number, h: number, fill: string, r = 6) => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const text = (c: Ctx, s: string, x: number, y: number, size: number, fill: string, weight = 600) => {
  c.fillStyle = fill;
  c.font = `${weight} ${size}px ${DIN}`;
  c.fillText(s, x, y);
};

function ai(c: Ctx) {
  const rnd = seeded(11);
  box(c, 0, 0, 1140, 720, "#f7f6f1", 0);
  text(c, "Model training", 60, 82, 44, "#1b1a1c", 700);
  c.lineWidth = 2;
  c.strokeStyle = "#d9d6cc";
  for (const y of [180, 280, 380, 480]) c.strokeRect(70, y, 560, 0);
  c.strokeStyle = "#1b1a1c";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(70, 140);
  c.lineTo(70, 580);
  c.lineTo(640, 580);
  c.stroke();
  for (const [color, k, jitter] of [["#17323a", 1, 8], ["#c20d16", 0.86, 24]] as const) {
    c.strokeStyle = color;
    c.lineWidth = 6;
    c.beginPath();
    for (let i = 0; i <= 60; i++) c.lineTo(72 + i * 9.2, 578 - 400 * (1 - Math.exp(-i / 13)) * k + (rnd() - 0.5) * jitter);
    c.stroke();
  }
  text(c, "training", 520, 168, 28, "#17323a");
  text(c, "validation", 520, 300, 28, "#c20d16");
  text(c, "training rounds", 70, 630, 28, "#55514a", 500);
  for (let r = 0; r < 4; r++)
    for (let q = 0; q < 4; q++) {
      const v = r === q ? 0.8 + rnd() * 0.15 : 0.04 + rnd() * 0.18;
      box(c, 710 + q * 93, 140 + r * 93, 87, 87, `rgba(23,50,58,${v})`, 2);
    }
  text(c, "where it gets confused", 710, 560, 28, "#55514a", 500);
}

function browser(c: Ctx, variant: number) {
  box(c, 0, 0, 1140, 720, "#f7f6f1", 0);
  box(c, 0, 0, 1140, 58, "#1b1a1c", 0);
  [34, 62, 90].forEach((x, i) => { c.fillStyle = ["#e50914", "#d0a33a", "#8c8a84"][i]; c.beginPath(); c.arc(x, 29, 8, 0, 7); c.fill(); });
  box(c, 140, 14, 620, 30, "#3a383a", 15);
  if (variant) {
    text(c, "Second screen", 60, 150, 50, "#1b1a1c", 700);
    for (let r = 0; r < 4; r++) { box(c, 60, 200 + r * 118, 1020, 98, "#e6e2d7"); box(c, 84, 222 + r * 118, 54, 54, "#c9c3b3", 27); box(c, 166, 226 + r * 118, 360 - r * 40, 18, "#8c877b", 4); box(c, 166, 256 + r * 118, 560 + r * 30, 14, "#c0bbad", 4); box(c, 930, 230 + r * 118, 120, 38, r ? "#1b1a1c" : "#c20d16", 4); }
    return;
  }
  text(c, "Your website", 70, 190, 70, "#1b1a1c", 700);
  [470, 420, 300].forEach((w, i) => box(c, 72, 228 + i * 34, w, 16, "#b7b2a5", 4));
  box(c, 72, 350, 170, 54, "#c20d16", 4);
  box(c, 262, 350, 150, 54, "#d8d4c8", 4);
  box(c, 640, 110, 430, 300, "#17323a");
  c.fillStyle = "#2f5a66"; c.beginPath(); c.moveTo(640, 410); c.lineTo(780, 230); c.lineTo(890, 340); c.lineTo(960, 270); c.lineTo(1070, 410); c.fill();
  c.fillStyle = "#dcb64f"; c.beginPath(); c.arc(960, 180, 32, 0, 7); c.fill();
  [0, 1, 2].forEach((i) => { box(c, 72 + i * 336, 470, 316, 210, "#e6e2d7"); box(c, 92 + i * 336, 490, 276, 96, "#c9c3b3", 4); box(c, 92 + i * 336, 606, 190, 18, "#8c877b", 4); box(c, 92 + i * 336, 636, 250, 14, "#c0bbad", 4); });
}

function phone(c: Ctx, w: number, h: number, variant: number) {
  const k = w / 360;
  c.scale(k, k);
  const H = h / k;
  const dark = variant === 1;
  box(c, 0, 0, 360, H, dark ? "#1d1b1e" : "#f7f6f1", 0);
  const ink = dark ? "#f4f1ec" : "#1b1a1c", soft = dark ? "#3a373c" : "#e2ded3", mid = dark ? "#5a565d" : "#bdb8ab";
  text(c, ["Home", "Details", "Profile"][variant] ?? "Screen", 28, 74, 42, ink, 700);
  if (variant === 0) {
    box(c, 28, 104, 304, 150, "#c20d16", 14);
    box(c, 50, 196, 150, 14, "#ffffffcc", 4); box(c, 50, 222, 96, 12, "#ffffff88", 4);
    for (let y = 280, i = 0; y < H - 110; y += 84, i++) { box(c, 28, y, 304, 70, soft, 12); box(c, 44, y + 14, 42, 42, mid, 21); box(c, 102, y + 18, 150 - i * 12, 13, mid, 4); box(c, 102, y + 40, 190, 10, dark ? "#4a464d" : "#cfcabd", 4); }
  } else if (variant === 1) {
    box(c, 28, 104, 304, 220, "#17323a", 14);
    c.strokeStyle = "#e6eef0"; c.lineWidth = 5; c.beginPath(); [250, 220, 236, 180, 196, 150, 168].forEach((y, i) => c.lineTo(52 + i * 43, y)); c.stroke();
    [0, 1, 2, 3].forEach((i) => box(c, 28, 352 + i * 34, 304 - i * 46, 14, mid, 4));
    box(c, 28, H - 170, 304, 58, "#c20d16", 12);
  } else {
    box(c, 126, 108, 108, 108, mid, 54); box(c, 104, 240, 152, 18, ink, 4); box(c, 124, 272, 112, 12, mid, 4);
    [0, 1, 2].forEach((i) => box(c, 28 + i * 104, 312, 96, 84, soft, 12));
    for (let y = 420, i = 0; y < H - 110; y += 62, i++) { box(c, 28, y, 304, 48, soft, 10); box(c, 46, y + 18, 120 + i * 14, 12, mid, 4); }
  }
  box(c, 0, H - 76, 360, 76, dark ? "#29262b" : "#ebe7dc", 0);
  [0, 1, 2, 3].forEach((i) => box(c, 50 + i * 76, H - 52, 28, 28, i === variant ? "#c20d16" : mid, 8));
}
