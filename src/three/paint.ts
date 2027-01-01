// Small helpers to draw papers, prints and labels on a 2D canvas. Units are board pixels.
import { DIN } from "@/lib/art";

export type Ctx = CanvasRenderingContext2D;
export const TYPE = '"Courier Prime", monospace';
export const PEN = '"Reenie Beanie", cursive';
export const MARKER = '"Permanent Marker", cursive';
export { DIN };
export const BLUE_PEN = "#1f3563";

export type Line = { t: string; size: number; lh: number; font?: string; weight?: number; color?: string; gap?: number; indent?: number };

let ruler: Ctx;
export const measure = () => (ruler ??= document.createElement("canvas").getContext("2d")!);
const fontOf = (l: Line) => `${l.weight ?? 400} ${l.size}px ${l.font ?? TYPE}`;

const wrapped = new Map<string, string[]>(); // measuring text is slow, and every text is measured first and written later
function wrap(c: Ctx, text: string, width: number) {
  const key = `${c.font}|${width}|${text}`, known = wrapped.get(key);
  if (known) return known;
  const all = text.split("\n").flatMap((part) => {
    const rows: string[] = [];
    let row = "";
    for (const word of part.split(" ")) {
      const next = row ? `${row} ${word}` : word;
      if (row && c.measureText(next).width > width) {
        rows.push(row);
        row = word;
      } else row = next;
    }
    return [...rows, row];
  });
  wrapped.set(key, all);
  return all;
}

/** Writes lines below each other and returns where they end. With `dry` it only measures. */
export function write(c: Ctx, lines: Line[], x: number, y: number, width: number, align: "left" | "center" = "left", dry = false) {
  for (const l of lines) {
    c.font = fontOf(l);
    y += l.gap ?? 0;
    for (const row of wrap(c, l.t, width - (l.indent ?? 0))) {
      if (!dry) {
        c.fillStyle = l.color ?? "#1c1f1d";
        c.textAlign = align;
        c.fillText(row, align === "center" ? x + width / 2 : x + (l.indent ?? 0), y + (l.size * l.lh) / 2 + l.size * 0.31);
      }
      y += l.size * l.lh;
    }
  }
  c.textAlign = "left";
  return y;
}

export const heightOf = (lines: Line[], width: number) => write(measure(), lines, 0, 0, width, "left", true);
export const widthOf = (t: string, size: number, font: string, weight = 400) => {
  const c = measure();
  c.font = `${weight} ${size}px ${font}`;
  return c.measureText(t).width;
};
/** The biggest size, up to `max`, at which the text fits in one row. */
export const fitSize = (t: string, max: number, width: number, font: string, weight: number) => Math.min(max, (max * width) / widthOf(t, max, font, weight));

export const short = (t: string, max: number) => (t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "")}…`);

export function fill(c: Ctx, w: number, h: number, color: string | CanvasGradient, grain?: CanvasImageSource) {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  if (!grain) return;
  c.globalCompositeOperation = "multiply";
  c.fillStyle = c.createPattern(grain, "repeat")!;
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "source-over";
}

export function down(c: Ctx, h: number, ...stops: [number, string][]) {
  const g = c.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}

/** Fills the box with a picture. A tall picture in a wide box (or the other way round) is shown whole, on a dark ground. */
export function picture(c: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number, focusY = 0.5) {
  const a = img.naturalWidth / img.naturalHeight, b = w / h;
  const whole = a / b > 1.9 || b / a > 1.9;
  const k = (whole ? Math.min : Math.max)(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = "#17191b";
  c.fillRect(x, y, w, h);
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) * (whole ? 0.5 : focusY), iw, ih);
  c.restore();
}
