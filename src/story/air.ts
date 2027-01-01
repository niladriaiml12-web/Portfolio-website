// The air in front of the opening video, drawn in code: a swinging lamp, smoke, a red glow and dust.
// It never touches the video itself. All strengths are in LOOK.

const LOOK = {
  lamp: 0.3, // the beam from above
  smoke: 0.34,
  red: 0.19, // the red light on the right
  dust: 1,
};

export type Air = {
  /** `dive` goes from 0 to 1 while the camera flies into the photo. */
  frame: (dt: number, dive: number, pointer: { x: number; y: number }) => void;
  resize: () => void;
  dispose: () => void;
};

const HEAD = `#version 300 es
precision highp float;
uniform float time, dive, aspect;
uniform vec2 mouse;
// how much lamp light reaches a point: a wide shaft from the upper left that swings slowly behind the head
float beam(vec2 uv) {
  vec2 d = (uv - vec2(0.2 + mouse.x * 0.05, 1.42)) * vec2(aspect, 1.0);
  float turn = 0.52 + sin(time * 0.42) * 0.13 + mouse.x * 0.2;
  float cone = smoothstep(0.34, 0.0, abs(atan(d.x, -d.y) - turn));
  return cone * smoothstep(1.9, 0.45, length(d)) * (0.94 + 0.06 * sin(time * 1.7) * sin(time * 0.6));
}
float redLight(vec2 uv) {
  float d = length((uv - vec2(1.06, 0.55)) * vec2(aspect * 0.75, 1.0));
  return smoothstep(0.95, 0.0, d) * (0.62 + 0.38 * sin(time * 0.8));
}
`;

const FULL = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

// smoke and light are soft, so they are worked out on a very small picture and stretched
const SMOKE = `${HEAD}
uniform vec4 look;
in vec2 uv;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
void main() {
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) / (1.0 + dive * 1.6) * 2.1 + mouse * vec2(-0.12, 0.08);
  float t = time * 0.045;
  vec2 bend = vec2(cloud(p + vec2(t, -t * 1.6)), cloud(p + vec2(5.2 - t, 1.3 - t)));
  float d = cloud(p + bend * 1.9 + vec2(t * 0.8, -t * 1.2));
  float s = smoothstep(0.36, 0.78, d);
  // thicker near the floor and the sides, thin in front of the face
  vec2 f = (uv - vec2(0.48, 0.7)) * vec2(aspect, 1.0);
  float face = 1.0 - 0.85 * exp(-dot(f, f) * 7.0);
  float room = mix(1.0, 0.4, smoothstep(0.0, 0.75, uv.y)) * face;
  float b = beam(uv) * face, r = redLight(uv);
  vec3 c = vec3(0.86, 0.94, 1.0) * b * look.x * (0.35 + 1.5 * s);
  c += mix(vec3(0.34, 0.52, 0.62), vec3(0.5, 0.36, 0.38), smoothstep(0.45, 0.95, uv.x)) * s * room * look.y;
  c += vec3(1.0, 0.05, 0.08) * r * look.z * (0.2 + 1.7 * s);
  color = vec4(sqrt(c), 1.0); // the root keeps more steps in the dark tones
}`;

const AIR = `#version 300 es
precision highp float;
uniform float time;
uniform sampler2D smoke;
in vec2 uv;
out vec4 color;
void main() {
  vec3 c = texture(smoke, uv).rgb;
  c *= c;
  // a little film grain, which also hides steps in the dark tones
  float g = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  c = max(c + g * 0.016, 0.0);
  color = vec4(c, max(c.r, max(c.g, c.b)));
}`;

const DUST_POINT = `${HEAD}
layout(location = 0) in vec4 seed;
uniform float px;
out vec4 tint;
void main() {
  float deep = 0.25 + seed.z * 0.75; // 1 is close to the camera
  bool near = seed.w > 0.965;
  vec2 p = seed.xy + vec2(0.010, -0.014) * time * (0.4 + deep) + 0.02 * vec2(sin(time * 0.5 + seed.w * 40.0), cos(time * 0.37 + seed.z * 40.0));
  p = fract(p) * 1.2 - 0.1;
  p += mouse * vec2(-0.06, 0.05) * deep;
  float rush = 1.0 + dive * dive * 9.0 * deep;
  p = (p - 0.5) * rush + 0.5;
  float light = 0.3 + 2.4 * beam(p) + 0.5 * redLight(p);
  float shine = 0.65 + 0.35 * sin(time * (0.7 + seed.w * 1.4) + seed.x * 60.0);
  vec3 c = mix(vec3(1.0, 0.95, 0.86), vec3(1.0, 0.24, 0.22), smoothstep(0.06, 0.4, redLight(p)));
  tint = vec4(c * light * shine * (near ? 0.13 : 0.45 + 0.55 * deep), near ? 1.0 : 0.0);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = px * (near ? 16.0 + seed.x * 26.0 : 2.2 + deep * deep * 4.0) * mix(1.0, rush, 0.35);
}`;

const DUST = `#version 300 es
precision highp float;
uniform float strength;
in vec4 tint;
out vec4 color;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = tint.w > 0.5 ? smoothstep(1.0, 0.72, d) : smoothstep(1.0, 0.25, d);
  vec3 c = tint.rgb * a * strength;
  color = vec4(c, max(c.r, max(c.g, c.b)));
}`;

export function createAir(canvas: HTMLCanvasElement): Air | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const small = Math.min(innerWidth, innerHeight) < 600, count = small ? 110 : 260;

  const build = (vertex: string, fragment: string) => {
    const p = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  };
  // the graphics driver prepares these in the background. Asking for the result too early would stop the page until it is done
  const parts = [build(FULL, SMOKE), build(FULL, AIR), build(DUST_POINT, DUST)], parallel = gl.getExtension("KHR_parallel_shader_compile");
  let waits = 0, state: "wait" | "ready" | "off" = "wait";
  const program = (p: WebGLProgram) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "The air could not be drawn");
    const at = (name: string) => gl.getUniformLocation(p, name);
    return { p, time: at("time"), dive: at("dive"), aspect: at("aspect"), mouse: at("mouse"), look: at("look"), px: at("px"), strength: at("strength") };
  };
  let smoke: ReturnType<typeof program>, air: typeof smoke, dust: typeof smoke;
  const isReady = () => {
    if (state !== "wait") return state === "ready";
    if (parallel ? !parts.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) : ++waits < 30) return false;
    try {
      [smoke, air, dust] = parts.map(program);
      state = "ready";
    } catch (e) {
      if (!gl.isContextLost()) console.error(e);
      state = "off"; // the video looks fine on its own
    }
    return state === "ready";
  };

  const empty = gl.createVertexArray(), motes = gl.createVertexArray(), buffer = gl.createBuffer();
  gl.bindVertexArray(motes);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: count * 4 }, Math.random), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  const picture = gl.createTexture(), target = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, picture);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);

  let w = 0, h = 0, sw = 0, sh = 0, ratio = 1, time = 20, mx = 0, my = 0;
  const resize = () => {
    ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.25);
    const nw = Math.max(1, Math.round(canvas.clientWidth * ratio)), nh = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (nw === w && nh === h) return; // a phone's address bar moved, nothing else
    w = canvas.width = nw;
    h = canvas.height = nh;
    sh = 160;
    sw = Math.max(1, Math.round((sh * w) / h));
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
  };
  resize();

  const frame: Air["frame"] = (dt, dive, pointer) => {
    if (!isReady()) return;
    time += dt / 1000;
    const k = 1 - Math.exp(-dt / 350);
    mx += (pointer.x - mx) * k;
    my += (pointer.y - my) * k;
    const use = (g: typeof smoke) => {
      gl.useProgram(g.p);
      gl.uniform1f(g.time, time);
      gl.uniform1f(g.dive, dive);
      gl.uniform1f(g.aspect, w / h);
      gl.uniform2f(g.mouse, mx, my);
    };
    gl.disable(gl.BLEND);
    gl.bindVertexArray(empty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, sw, sh);
    use(smoke);
    gl.uniform4f(smoke.look, LOOK.lamp, LOOK.smoke, LOOK.red, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    use(air);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(motes);
    use(dust);
    gl.uniform1f(dust.px, ratio * Math.max(0.8, h / ratio / 1000));
    gl.uniform1f(dust.strength, LOOK.dust);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  const dispose = () => {
    parts.forEach((p) => gl.deleteProgram(p));
    gl.deleteBuffer(buffer);
    gl.deleteTexture(picture);
    gl.deleteFramebuffer(target);
    gl.deleteVertexArray(empty);
    gl.deleteVertexArray(motes);
  };
  return { frame, resize, dispose };
}
