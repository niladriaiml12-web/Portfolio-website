/**
 * The opening video. It plays outside the page and is drawn onto a canvas, picture by picture.
 * Some phone browsers put their own download and player buttons on every video they find in a page. This way there is none to find.
 * `wanted` is asked before every picture, so the video rests while nobody can see it.
 */
export function playReel(canvas: HTMLCanvasElement, wanted: () => boolean) {
  const pen = canvas.getContext("2d", { alpha: false });
  if (!pen) return () => {};
  const v = document.createElement("video");
  v.muted = v.loop = v.playsInline = v.disablePictureInPicture = true;
  v.setAttribute("muted", ""); // iPhones read the attributes
  v.setAttribute("playsinline", "");
  v.src = innerWidth * Math.min(devicePixelRatio, 2) >= 1600 ? "/video/intro-1440.mp4" : "/video/intro-1080.mp4"; // fits this screen

  // measured only when it changes, because asking in every picture makes the browser lay out the page again
  let cw = canvas.clientWidth, ch = canvas.clientHeight;
  const size = new ResizeObserver(() => ([cw, ch] = [canvas.clientWidth, canvas.clientHeight]));
  size.observe(canvas);

  let raf = 0, shown = -1, starting = false, blocked = false;
  const start = () => {
    starting = true;
    v.play()
      .catch((e: Error) => void (blocked = e.name === "NotAllowedError")) // iPhone in Low Power Mode: wait for the first touch
      .finally(() => void (starting = false));
  };
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const run = wanted();
    if (run && v.paused && !starting && !blocked) start();
    if (!run && !v.paused) v.pause();
    const now = Math.floor(v.currentTime * 30); // 30 pictures a second in the file, so no need to draw more
    if (!run || v.readyState < 2 || now === shown) return;
    shown = now;
    const fit = Math.min(1, Math.max(cw / v.videoWidth, ch / v.videoHeight) * devicePixelRatio);
    const w = Math.round(v.videoWidth * fit), h = Math.round(v.videoHeight * fit);
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    pen.drawImage(v, 0, 0, w, h);
    canvas.style.opacity = "1";
  };
  raf = requestAnimationFrame(loop);

  // must call play() inside the touch itself, otherwise the browser does not count it
  const onTouch = () => {
    if (!blocked) return;
    blocked = false;
    if (wanted()) start();
  };
  const touches = ["pointerup", "touchend", "click", "keydown"];
  touches.forEach((e) => addEventListener(e, onTouch));
  return () => {
    cancelAnimationFrame(raf);
    size.disconnect();
    touches.forEach((e) => removeEventListener(e, onTouch));
    v.pause();
    v.removeAttribute("src");
    v.load();
  };
}
