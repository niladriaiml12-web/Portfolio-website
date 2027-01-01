import type { Scene } from "@/three/scene";

/**
 * Reading the wall up close: click or tap a paper, pinch, or hold Ctrl and scroll. Drag to look around.
 * The browser's own zoom would only stretch the picture. This moves the camera instead, and the papers are drawn again in full detail.
 */
export function bindReading(canvas: HTMLCanvasElement, scene: () => Scene | null, open: (slug: string) => void, awake: () => void) {
  let fingers: { x: number; y: number; d: number } | null = null; // where they were in the last touchmove
  let drag: { x: number; y: number; moved: boolean } | null = null, dragged = false, scale = 1;
  const off = new AbortController(), on = { signal: off.signal }, active = { signal: off.signal, passive: false };

  const look = (t: TouchList) => {
    const [a, b] = [t[0], t[1] ?? t[0]];
    return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
  };
  const touch = (e: TouchEvent) => {
    if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    fingers = e.touches.length ? look(e.touches) : null;
  };
  canvas.addEventListener("touchstart", touch, active);
  canvas.addEventListener("touchend", touch, active);
  canvas.addEventListener("touchcancel", touch, active);
  canvas.addEventListener("touchmove", (e) => {
    const s = scene(), was = fingers, two = e.touches.length > 1;
    if (!s || !was || !e.cancelable || !(two || s.reading())) return; // one finger scrolls the story, as always
    e.preventDefault();
    fingers = look(e.touches);
    awake();
    s.zoom(fingers.x, fingers.y, two && was.d ? fingers.d / was.d : 1, fingers.x - was.x, fingers.y - was.y);
  }, active);

  // mouse wheel with Ctrl. A trackpad pinch arrives here too
  canvas.addEventListener("wheel", (e) => {
    const s = scene();
    if (!e.ctrlKey || !s) return;
    e.preventDefault();
    awake();
    s.zoom(e.clientX, e.clientY, Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.01));
  }, active);
  // Safari has its own events for a trackpad pinch. On iPhones they come on top of the touches, which did the work already
  canvas.addEventListener("gesturestart", (e) => (e.preventDefault(), (scale = 1)), active);
  canvas.addEventListener("gesturechange", (e) => {
    e.preventDefault();
    const g = e as MouseEvent & { scale: number };
    if (fingers || !g.scale) return;
    awake();
    scene()?.zoom(g.clientX, g.clientY, g.scale / scale);
    scale = g.scale;
  }, active);

  canvas.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (e.pointerType === "mouse" && e.button === 0 && scene()?.reading()) drag = { x: e.clientX, y: e.clientY, moved: false };
  }, on);
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    drag = { x: e.clientX, y: e.clientY, moved: true };
    awake();
    scene()?.zoom(e.clientX, e.clientY, 1, dx, dy);
  }, on);
  addEventListener("pointerup", () => void (drag = null), on);
  addEventListener("keydown", (e) => e.key === "Escape" && scene()?.release(), on);

  canvas.addEventListener("click", (e) => {
    const s = scene(), hit = s?.pick(e.clientX, e.clientY);
    if (!s || dragged) return;
    awake();
    if (hit?.slug) open(hit.slug);
    else if (hit && !hit.close) s.read(hit.n);
    else if (s.reading()) s.release();
    else if (s.far()) s.zoom(e.clientX, e.clientY, 3); // the whole wall is in view and the papers are small: come closer anyway
  }, on);

  return () => off.abort();
}
