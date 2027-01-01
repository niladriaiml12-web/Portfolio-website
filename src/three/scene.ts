// The 3D wall. Nothing here decides *when* things happen: it draws the wall for a given scroll position.
import * as THREE from "three";
import { projects } from "@/content/projects";
import { ARRIVE, clamp, easeOut, LEAVE, mix } from "@/story/timeline";
import { type Activity, BOARD_H, BOARD_W, buildBoard, type Item, type Thread } from "./board";
import { FOV, viewAt } from "./camera";

export type Scene = {
  frame: (s: number, dt: number, pointer: { x: number; y: number }) => void;
  resize: () => void;
  /** The case file under this point of the screen, if there is one. */
  pick: (x: number, y: number) => string | undefined;
  dispose: () => void;
};

const U = 0.01; // board pixels to 3D units
const LOWEST = 0.75; // never fewer drawn pixels per screen pixel than this
const LAYER = { title: 0.02, print: 0.06, paper: 0.2, note: 0.24 };
const LEVEL = { deep: 0.045, under: 0.14, over: 0.36 };
// Soft shadows with four fixed samples. The library's own version turns its samples at random for every pixel,
// which costs small graphics chips almost half of each frame. If a later version of three changes, its own version stays.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s+shadow = \([\s\S]*?vogelDiskSample\( 4, 5[\s\S]*?\* 0\.2;/,
  `shadow = 0.25 * (${["-.35,-.9", ".9,-.35", ".35,.9", "-.9,.35"].map((o) => `texture( shadowMap, vec3( shadowCoord.xy + vec2( ${o} ) * radius, shadowCoord.z ) )`).join(" + ")});`,
);

const nextTurn = () => new Promise((r) => setTimeout(r));
/** Lets the page breathe while the wall is being built: stops for a moment whenever the work has taken this many milliseconds. */
const breather = (ms: number) => {
  let from = performance.now();
  return async () => {
    if (performance.now() - from < ms) return;
    await nextTurn();
    from = performance.now();
  };
};

const loadImage = (src: string) =>
  new Promise<[string, HTMLImageElement | undefined]>((resolve) => {
    const done = (im?: HTMLImageElement) => (clearTimeout(wait), resolve([src, im]));
    const ask = (url: string, failed: () => void) => {
      const im = new Image();
      im.src = url;
      // decode() unpacks the picture in the background, so drawing it later doesn't stop the page
      im.decode().then(() => done(im), failed);
    };
    // no answer, or a broken one: ask once more, so one stuck download can't hold the whole wall back
    let asked = false;
    const again = () => {
      if (asked) return;
      asked = true;
      ask(`${src}?again`, () => done());
    };
    const wait = setTimeout(again, 5000);
    ask(src, again);
  });

export async function createScene(canvas: HTMLCanvasElement, activity: Promise<Activity>, isDead: () => boolean): Promise<Scene | null> {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const fonts = ['500 20px "Barlow Semi Condensed"', '600 20px "Barlow Semi Condensed"', '700 20px "Barlow Semi Condensed"', '400 20px "Courier Prime"', '700 20px "Courier Prime"', '400 20px "Reenie Beanie"', '400 20px "Permanent Marker"'];
  const files = ["/textures/paper.jpg", "/textures/felt.jpg", "/textures/concrete.jpg", ...["front", "mountain", "river", "side", "quarter", "hackolution"].map((n) => `/wall/${n}.jpg`), ...projects.slice(0, 3).flatMap((p) => p.photos.slice(0, 3).map((f) => `/projects/${p.slug}/${f.file}`))];
  const [loaded, days] = await Promise.all([Promise.all(files.map(loadImage)), activity, Promise.all(fonts.map((f) => document.fonts.load(f)))]);
  if (isDead()) return null;
  const images = new Map(loaded);
  const breathe = breather(7);
  await nextTurn();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor("#070606");
  let ratio = Math.min(devicePixelRatio, 1.75);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);
  const rig = new THREE.Group(); // tilts
  const world = new THREE.Group(); // moves under the camera
  rig.add(world);
  scene.add(rig);
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => (trash.push(x), x);

  // ---- light ----
  scene.add(new THREE.HemisphereLight("#c9d4e2", "#5b4a4a", 1.35));
  const key = new THREE.DirectionalLight("#fff3e2", 2.05);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 1536);
  key.shadow.radius = 1.4;
  key.shadow.autoUpdate = false;
  key.shadow.bias = -0.0012;
  scene.add(key, key.target);
  const red = new THREE.PointLight("#ff1a26", 9, 8, 1.7);
  world.add(red);

  // ---- wall, board and frame ----
  const tiled = (src: string, x: number, y: number) => {
    const t = keep(new THREE.Texture(images.get(src)));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(x, y);
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  const lambert = (o: THREE.MeshLambertMaterialParameters) => keep(new THREE.MeshLambertMaterial(o));
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cast = false) => {
    const o = new THREE.Mesh(keep(g), m);
    o.position.set(x, y, z);
    o.castShadow = cast;
    o.receiveShadow = true;
    world.add(o);
    return o;
  };
  const W = BOARD_W * U, H = BOARD_H * U, cx = W / 2, cy = -H / 2, edge = 0.6;
  mesh(new THREE.PlaneGeometry(260, 170), lambert({ map: tiled("/textures/concrete.jpg", 17, 11), color: "#9aa0a6" }), cx, cy, -0.7);
  mesh(new THREE.PlaneGeometry(W + edge * 2, H + edge * 2), lambert({ map: tiled("/textures/felt.jpg", (W + 1.2) / 7.6, (H + 1.2) / 7.6) }), cx, cy, 0);
  const metal = keep(new THREE.MeshStandardMaterial({ color: "#5d5b5b", metalness: 0.55, roughness: 0.5 }));
  for (const [w, h, x, y] of [[W + 2.1, 0.46, cx, edge + 0.2], [W + 2.1, 0.46, cx, -H - edge - 0.2], [0.46, H + 1.2, -edge - 0.2, cy], [0.46, H + 1.2, W + edge + 0.2, cy]])
    mesh(new THREE.BoxGeometry(w, h, 0.9), metal, x, y, -0.1, true);

  // ---- papers, prints, notes and titles ----
  for (const t of trash) if (t instanceof THREE.Texture) {
    await breathe();
    if (isDead()) return void cleanup(), null;
    renderer.initTexture(t);
  }
  await nextTurn();
  const { items, pins, threads } = await buildBoard({ paper: images.get("/textures/paper.jpg")!, get: (k) => images.get(k) }, days, breathe);
  if (isDead()) return void cleanup(), null;
  const res = small ? 0.72 : 1.12;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texture = (it: Item, scale: number) => {
    const c = document.createElement("canvas");
    c.width = Math.round(it.w * scale);
    c.height = Math.round(it.h * scale);
    const ctx = c.getContext("2d")!;
    ctx.scale(c.width / it.w, c.height / it.h);
    it.paint(ctx);
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    renderer.initTexture(t);
    c.width = c.height = 0; // the picture is on the graphics card now, so free the memory
    return t;
  };
  const sheetGeometry = (w: number, h: number, curl: number) => {
    const g = new THREE.PlaneGeometry(w, h, curl ? 10 : 1, curl ? 10 : 1);
    const p = g.attributes.position;
    for (let i = 0; curl && i < p.count; i++) {
      const u = (p.getX(i) / w) * 2, v = 0.5 - p.getY(i) / h;
      p.setZ(i, curl * (v * v * 0.65 + v ** 3 * u * u * 0.6));
    }
    g.computeVertexNormals();
    return g;
  };
  /** When something lands: while the camera is on its way there. Things of the first stop are already up. */
  const order: Record<number, number> = {};
  const landing = (stop: number) => {
    const n = (order[stop] = (order[stop] ?? 0) + 1);
    return stop === 0 ? -9 : stop > 6 ? 0 : mix(LEAVE[stop - 1], ARRIVE[stop], 0.42) + n * 0.055;
  };
  const cards: { o: THREE.Mesh; it: Item; z: number; at: number; now: number; spin: number }[] = [];
  for (const [n, it] of items.entries()) {
    const flat = it.layer === "title";
    const map = texture(it, res);
    const o = mesh(sheetGeometry(it.w * U, it.h * U, it.curl), lambert({ map, transparent: flat, side: THREE.DoubleSide, depthWrite: !flat }), (it.x + it.w / 2) * U, -(it.y + it.h / 2) * U, 0, !flat);
    // the two bottom corners go up together with the record, so the last pull back shows a full wall
    cards.push({ o, it, z: LAYER[it.layer] + it.lift, at: landing(it.stop), now: -1, spin: (n % 2 ? 1 : -1) * (0.25 + (n % 5) * 0.06) });
    await breathe();
    if (isDead()) return void cleanup(), null;
  }
  const clickable = cards.filter((c) => c.it.slug).map((c) => ((c.o.userData.slug = c.it.slug), c.o));

  // ---- threads ----
  const stripe = document.createElement("canvas");
  stripe.width = stripe.height = 32;
  const sc = stripe.getContext("2d")!;
  sc.fillStyle = "#8a060d";
  sc.fillRect(0, 0, 32, 32);
  sc.strokeStyle = "#ff2630";
  sc.lineWidth = 13;
  for (const d of [-32, 0, 32]) { sc.beginPath(); sc.moveTo(d - 4, 36); sc.lineTo(d + 36, -4); sc.stroke(); }
  const twist = keep(new THREE.CanvasTexture(stripe));
  twist.colorSpace = THREE.SRGBColorSpace;
  twist.wrapS = twist.wrapT = THREE.RepeatWrapping;
  const threadMat = lambert({ map: twist, emissive: "#ff0a16", emissiveIntensity: 0.22 });
  const nth: Record<number, number> = {};
  const string = (t: Thread) => {
    const [ax, ay] = t.a, [bx, by] = t.b, len = Math.hypot(bx - ax, by - ay) * U, z = LEVEL[t.level];
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ax * U, -ay * U, z),
      new THREE.Vector3(((ax + bx) / 2) * U, -((ay + by) / 2) * U - len * t.sag * 2, z + (t.level === "over" ? 0.12 : 0)),
      new THREE.Vector3(bx * U, -by * U, z),
    );
    const seg = Math.max(12, Math.min(160, Math.round(len * 5))), ring = small ? 5 : 7;
    const g = new THREE.TubeGeometry(curve, seg, (t.w * U) / 2, ring);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len * 7);
    const o = mesh(g, threadMat, 0, 0, 0, true);
    let from: number, to: number;
    if (t.travel) [from, to] = [LEAVE[t.stop - 1], ARRIVE[t.stop]];
    else {
      const n = (nth[t.stop] = (nth[t.stop] ?? 0) + 1);
      from = t.stop === 7 ? ARRIVE[7] - 0.62 + n * 0.09 : ARRIVE[t.stop] - 0.15 + n * 0.09;
      to = from + 0.34;
    }
    return { o, curve, seg, ring, from, to, now: -1 };
  };
  const lines: ReturnType<typeof string>[] = [];
  for (const t of threads) {
    lines.push(string(t));
    await breathe();
  }

  // ---- pins ----
  const tint = { red: "#e50914", white: "#e6e6e0", gold: "#d9a72c" };
  const heads = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.19, small ? 14 : 22, small ? 10 : 16)), keep(new THREE.MeshPhongMaterial({ shininess: 90, specular: "#8a8a8a" })), pins.length);
  const needles = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.03, 0.02, 0.4, 6).rotateX(Math.PI / 2)), metal, pins.length);
  heads.castShadow = true;
  heads.frustumCulled = needles.frustumCulled = false;
  world.add(heads, needles);
  const color = new THREE.Color(), m4 = new THREE.Matrix4();
  const pinAt = pins.map((p, i) => {
    heads.setColorAt(i, color.set(tint[p.color]));
    const mine = lines.filter((_, n) => [threads[n].a, threads[n].b].some((q) => Math.abs(q[0] - p.x) < 1 && Math.abs(q[1] - p.y) < 1)).map((l) => l.from);
    if (p.stop === 0) return -9;
    const early = p.stop > 6 ? 0 : mix(LEAVE[p.stop - 1], ARRIVE[p.stop], 0.6);
    return Math.max(early, Math.min(ARRIVE[p.stop], ...mine) - 0.08);
  });
  const pinNow = pins.map(() => -1);

  // ---- the glowing dot that leads the thread ----
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const gc = glowCanvas.getContext("2d")!;
  const gg = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, "rgba(255,255,255,1)"], [0.1, "rgba(255,190,190,.95)"], [0.2, "rgba(255,40,50,.7)"], [0.45, "rgba(229,9,20,.22)"], [1, "rgba(229,9,20,0)"]].forEach(([o, c]) => gg.addColorStop(o as number, c as string));
  gc.fillStyle = gg;
  gc.fillRect(0, 0, 128, 128);
  const glowMap = keep(new THREE.CanvasTexture(glowCanvas));
  glowMap.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })));
  const bead = new THREE.Mesh(keep(new THREE.SphereGeometry(0.15, 16, 12)), keep(new THREE.MeshBasicMaterial({ color: "#ff8d90" })));
  world.add(glow, bead);
  const dot = new THREE.Vector3(pins[0].x * U, -pins[0].y * U, 0.5), aim = dot.clone();

  // ---- lamps over the board ----
  const shade = keep(new THREE.MeshStandardMaterial({ color: "#1b1a1b", metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide }));
  const bulb = keep(new THREE.MeshBasicMaterial({ color: "#fff1d2" }));
  // a soft cone of light, painted once and shown on a flat sheet in front of the wall
  const beamCanvas = document.createElement("canvas");
  beamCanvas.width = beamCanvas.height = 256;
  const bc = beamCanvas.getContext("2d")!, rays = bc.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const v = y / 255, half = 0.07 + v * 0.43, u = Math.abs(x / 255 - 0.5) / half, fade = u < 1 ? Math.cos((u * Math.PI) / 2) ** 2 : 0;
      rays.data.set([255, 230, 190, 255 * fade * (1 - v) ** 1.7 * Math.min(1, v * 14 + 0.3)], (y * 256 + x) * 4);
    }
  bc.putImageData(rays, 0, 0);
  const beam = keep(new THREE.MeshBasicMaterial({ map: keep(new THREE.CanvasTexture(beamCanvas)), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  for (const x of [W * 0.17, W * 0.5, W * 0.83]) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 2.9, 5);
    lamp.rotation.x = 0.35;
    const part = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(keep(g), m); o.position.y = y; lamp.add(o); };
    part(new THREE.CylinderGeometry(0.05, 0.05, 14, 6), shade, 7.4);
    part(new THREE.CylinderGeometry(0.35, 1.7, 1.1, 28, 1, true), shade, 0);
    part(new THREE.SphereGeometry(0.5, 16, 10), bulb, -0.35);
    part(new THREE.PlaneGeometry(22, 24), beam, -12.4);
    world.add(lamp);
  }

  // ---- dust in the light ----
  const N = small ? 90 : 220, dust = new Float32Array(N * 3), seeds = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const dustG = keep(new THREE.BufferGeometry());
  dustG.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const motes = new THREE.Points(dustG, keep(new THREE.PointsMaterial({ map: glowMap, color: "#ffe6c4", size: 0.13, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })));
  motes.frustumCulled = false;
  scene.add(motes);

  // ---- drawing one frame ----
  let aspect = 1, phone = false, high = 0, wide = 0, sharp = 0, time = 0, px = 0, py = 0, seen = 0, before = 0, was = 0, wait = 0, lastT = 0, lastS = -1, lastX = 0, lastY = 0, still = 0;
  const gaps: number[] = [];
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    // phones report a new size every time their address bar hides. The wall itself didn't change then, so don't rebuild it
    if (!w || !h || (w === wide && h === high && ratio === sharp)) return;
    [wide, high, sharp] = [w, h, ratio];
    aspect = w / h;
    phone = aspect < 0.85;
    renderer.setDrawingBufferSize(w, h, ratio);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };
  resize();

  const frame: Scene["frame"] = (s, dt, pointer) => {
    time += dt / 1000;
    const follow = 1 - Math.exp(-dt / 220);
    px += (pointer.x - px) * follow;
    py += (pointer.y - py) * follow;
    const calm = Math.abs(s - lastS) + Math.abs(px - lastX) + Math.abs(py - lastY) < 0.00004;
    if (!calm || still < 3) key.shadow.needsUpdate = true; // nothing moves: the shadows can stay as they are
    still = calm ? still + 1 : 0;
    // too slow for the full sharpness: draw fewer pixels, step by step, each after about half a second of slow movement.
    // where that doesn't help, something else is slow, so the sharpness comes back
    const t = performance.now(), gap = t - lastT;
    lastT = t;
    if (!calm && s > 1.1 && gap < 1000 && ++seen > 0) gaps.push(gap);
    if (gaps.length === 24) {
      const now = gaps.sort((a, b) => a - b).slice(0, 21).reduce((a, b) => a + b) / 21; // without the three longest, which are accidents
      if (before && now > before * 0.9) { ratio = was; resize(); before = 0; wait = 12; }
      else if (now > 20 && ratio > LOWEST && --wait < 0) { before = now; was = ratio; ratio = Math.max(LOWEST, ratio * (now > 40 ? 0.6 : 0.8)); resize(); }
      else before = 0;
      gaps.length = 0;
      seen = -3; // the first pictures after a change don't count
    }
    const v = viewAt(s, aspect, phone, high);
    rig.rotation.set(THREE.MathUtils.degToRad(-v.rx + py * 2.4), THREE.MathUtils.degToRad(v.ry + px * 3.4), 0);
    world.position.set(-v.x, -v.y, 0);
    camera.position.set(0, 0, v.dist);

    const halfH = v.dist * Math.tan((FOV * Math.PI) / 360), halfW = halfH * aspect;
    key.position.set(-v.dist * 0.2, v.dist * 0.36, v.dist * 0.8);
    const sh = key.shadow.camera;
    sh.left = -halfW * 1.2; sh.right = halfW * 1.2; sh.top = halfH * 1.3; sh.bottom = -halfH * 1.25;
    sh.near = v.dist * 0.4; sh.far = v.dist * 1.5;
    sh.updateProjectionMatrix();

    for (const c of cards) {
      const o = +easeOut((s - c.at) / 0.42).toFixed(4);
      if (o === c.now) continue;
      c.now = o;
      const k = 1 - o, swing = Math.sin(o * 9) * k * 0.35;
      c.o.visible = o > 0;
      c.o.position.set((c.it.x + c.it.w / 2) * U, -(c.it.y + c.it.h / 2) * U + k * 1.6, c.z + k * k * 9);
      c.o.rotation.set(-k * 0.9, k * c.spin, THREE.MathUtils.degToRad(-c.it.rot) + k * c.spin * 0.5 + swing * 0.12);
    }
    // on phones the titles are in the text below, so the wall only shows them from far away
    for (const c of cards) if (c.it.layer === "title") c.o.visible = c.now > 0 && (!phone || v.dist > 90);
    let lead: (typeof lines)[number] | null = null;
    for (const l of lines) {
      const o = +clamp((s - l.from) / (l.to - l.from)).toFixed(4);
      if (o !== l.now) {
        l.now = o;
        l.o.visible = o > 0;
        l.o.geometry.setDrawRange(0, Math.ceil(o * l.seg) * l.ring * 6);
      }
      if (o > 0 && (!lead || l.from >= lead.from)) lead = l;
    }
    let moved = false;
    pins.forEach((p, i) => {
      const o = +easeOut((s - pinAt[i]) / 0.2).toFixed(3);
      if (o === pinNow[i]) return;
      pinNow[i] = o;
      moved = true;
      const z = 0.44 + (1 - o) * 7;
      heads.setMatrixAt(i, m4.makeTranslation(p.x * U, -p.y * U, z).scale(o ? one : none));
      needles.setMatrixAt(i, m4.makeTranslation(p.x * U, -p.y * U, z - 0.22).scale(o ? one : none));
    });
    if (moved) heads.instanceMatrix.needsUpdate = needles.instanceMatrix.needsUpdate = true;

    if (lead) lead.curve.getPoint(Math.ceil(lead.now * lead.seg) / lead.seg, aim);
    aim.z += 0.12;
    dot.lerp(aim, lead ? 1 - Math.exp(-dt / 70) : 0);
    const beat = 1 + Math.sin(time * 3.2) * 0.08, size = Math.max(1, v.dist / 34);
    bead.position.copy(dot);
    bead.scale.setScalar(size);
    glow.position.copy(dot);
    glow.scale.setScalar(2.5 * beat * size);
    red.position.set(dot.x, dot.y, dot.z + 1.1);
    red.intensity = 9 * beat;

    beam.opacity = clamp((v.dist - 24) / 50) * 0.5 + 0.1; // the beams show best from far away
    const depth = Math.min(v.dist * 0.6, 24);
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = seeds[i], drift = time * (0.004 + d * 0.01);
      dust[i * 3] = (((a + drift * 0.6 - v.x * 0.012 + 40) % 1) * 2 - 1) * halfW;
      dust[i * 3 + 1] = (((b - drift - v.y * 0.012 + 40) % 1) * 2 - 1) * halfH;
      dust[i * 3 + 2] = 1 + c * depth;
    }
    dustG.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  };
  const one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0);

  const ray = new THREE.Raycaster(), at = new THREE.Vector2();
  const pick: Scene["pick"] = (x, y) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(at.set(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera);
    return ray.intersectObjects(clickable.filter((o) => o.visible), false)[0]?.object.userData.slug;
  };

  function cleanup() {
    trash.forEach((x) => x.dispose());
    renderer.dispose();
  }
  const shaders: Promise<unknown>[] = [];
  for (const o of [...world.children, motes]) {
    shaders.push(renderer.compileAsync(o, camera, scene));
    await breathe();
    if (isDead()) return cleanup(), null;
  }
  await Promise.all(shaders);
  if (isDead()) return cleanup(), null;
  // draw the wall once, hidden behind the video, so the first scroll doesn't stutter. A few things at a time
  const all = [...cards.map((c) => c.o), ...lines.map((l) => l.o)];
  all.forEach((o) => o.layers.set(1));
  for (let i = 0; i < all.length; i += 5) {
    const few = all.slice(i, i + 5);
    few.forEach((o) => o.layers.set(0));
    frame(14, 16, { x: 0, y: 0 });
    few.forEach((o) => o.layers.set(1));
    await nextTurn();
    if (isDead()) return cleanup(), null;
  }
  all.forEach((o) => o.layers.set(0));
  frame(0.5, 16, { x: 0, y: 0 });
  // the graphics chip works behind: keep the loading text until it has really drawn all this, at most three seconds
  const gl = renderer.getContext() as WebGL2RenderingContext, done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  for (let i = 0; done && i < 150 && gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED; i++) await new Promise((r) => setTimeout(r, 20));
  gl.deleteSync(done);
  if (isDead()) return cleanup(), null;
  
  return { frame, resize, pick, dispose: cleanup };
}
