/**
 * One wave of colour, drawn as a loose curtain: it leads where it was tapped, noise pulls its edge
 * about as it crosses the card, and the hue drifts across it, so no circle or ellipse ever shows.
 * It is all soft gradients, so it is drawn tiny and scaled up, which keeps it cheap on a phone.
 */
const MS = 1350;
const SHRINK = 2;

const VERTEX = "attribute vec2 p; varying vec2 uv; void main() { uv = vec2(p.x, -p.y) * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform vec2 from;    // where it starts, 0 to 1
uniform vec2 way;     // which way it flows: right, left, down or up
uniform float room;   // how far the card reaches that way, 0 to 1
uniform float aspect; // the card's length along the flow / across it
uniform float t;      // 0 to 1
uniform float seed;
uniform vec3 a, b, c; // near the start, on the way, leading edge

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  // y runs along the flow, x across it.
  float x = dot(uv - from, way.yx) * 0.7;
  float y = dot(uv - from, way) / room;

  // How far along the wave this point is. The edges lag the start, then level off.
  vec2 q = vec2(x * 2.6, y * max(1.5, aspect * 0.22) - t * 1.1) + seed;
  float drift = noise(q) - 0.5;
  float curl = noise(q * 2.1 + drift * 1.6 + 7.0) - 0.5;
  float lag = 0.3 * (1.0 - exp(-x * x * 9.0));
  float s = y + lag + drift * 0.62 + curl * 0.2;

  // Behind the edge the colour builds, holds, then clears.
  float front = mix(-0.12, 2.75, 1.0 - (1.0 - t) * (1.0 - t));
  float d = front - s;
  float alpha = smoothstep(0.0, 0.42, d) * (1.0 - smoothstep(0.55, 1.45, d));

  float hue = d + (noise(q * 0.8 + 21.0) - 0.5) * 0.5;
  vec3 colour = mix(mix(c, b, smoothstep(0.22, 0.5, hue)), a, smoothstep(0.46, 0.85, hue));
  alpha = clamp(alpha * 0.95 + (hash(gl_FragCoord.xy) - 0.5) / 128.0 * step(0.004, alpha), 0.0, 1.0);
  gl_FragColor = vec4(colour * alpha, alpha);
}`;

type Setup = { gl: WebGLRenderingContext; at: (name: string) => WebGLUniformLocation | null };
const ready = new WeakMap<HTMLCanvasElement, Setup | null>();

function setup(canvas: HTMLCanvasElement): Setup | null {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  return { gl, at: (name) => gl.getUniformLocation(program, name) };
}

/** Plays once. Returns the animation that carries its clock; cancelling that stops the drawing too. */
export function drawWave(canvas: HTMLCanvasElement, x: number, y: number): Animation | null {
  // A phone can drop the context while the app is in the background; start again if so.
  let it = ready.get(canvas);
  if (it === undefined) {
    it = setup(canvas);
    ready.set(canvas, it);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready.set(canvas, null); });
    canvas.addEventListener("webglcontextrestored", () => ready.set(canvas, setup(canvas)));
  }
  if (!it) return null;
  const { gl, at } = it;

  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.ceil(w / SHRINK);
  canvas.height = Math.ceil(h / SHRINK);
  gl.viewport(0, 0, canvas.width, canvas.height);
  const style = getComputedStyle(canvas);
  for (const name of ["a", "b", "c"]) {
    const n = Number.parseInt(style.getPropertyValue(`--${name}`).trim().slice(1), 16);
    gl.uniform3f(at(name), (n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }
  gl.uniform2f(at("from"), x, y);
  // Away from the checkbox, towards the far side; up a tall card whose checkbox is at its foot.
  const up = h > w * 1.2 && Math.abs(x - 0.5) < 0.25;
  const left = !up && x > 0.5;
  gl.uniform2f(at("way"), up ? 0 : left ? -1 : 1, up ? -1 : 0);
  gl.uniform1f(at("room"), Math.max(up ? y : left ? x : 1 - x, 0.05));
  gl.uniform1f(at("aspect"), up ? h / w : w / h);
  // A new shape every time
  gl.uniform1f(at("seed"), Math.random() * 40);

  const clock = canvas.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: MS });
  const time = at("t");
  const draw = () => {
    if (clock.playState === "finished" || clock.playState === "idle" || !canvas.isConnected) return;
    gl.uniform1f(time, Math.min(Number(clock.currentTime ?? 0) / MS, 1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(draw);
  };
  draw();
  return clock;
}
