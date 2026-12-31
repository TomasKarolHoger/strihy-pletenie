/*
 * Draws yarn as it really runs: one long tube through all the loops, spun of plies and those of
 * fibres. Everything is worked out on the graphics card for every pixel, so the same thread is
 * sharp in a small picture and close by, and nothing is put together from pieces.
 */
import type { Spin } from './yarn-fibres';
import { rgb, shaded } from './yarn-fibres';

/** Numbers for one point of the thread. */
const POINT = 8;
/** Numbers for one stitch with loose fibres. */
const TUFT = 4;

export interface Thread {
  /** x, y (down), z (to the eye), length so far; shade, flag, radius, length to the next one. */
  points: Float32Array<ArrayBuffer>;
  /** x, y, z of a stitch and its seed. */
  tufts: Float32Array<ArrayBuffer>;
  /** Width of a stitch, the measure for shadows and fibres. */
  unit: number;
  radius: number;
  spin: Spin;
  color: string;
  /** How far apart may be the edges of a hole, in widths of a stitch. */
  gap: number;
  /** Below this line the section before shows through. */
  floor: number;
}

const NOISE = `
uint mixed(uint n) { n = (n ^ (n >> 13)) * 1274126177u; return n ^ (n >> 16); }
float rnd(ivec3 p) {
  uint n = uint(p.x) * 374761393u ^ uint(p.y) * 668265263u ^ uint(p.z) * 2147483647u;
  return float(mixed(mixed(n + 7u)) >> 8) / 16777216.0;
}
float soft(float x, int s) {
  float f = fract(x);
  int i = int(floor(x));
  return mix(rnd(ivec3(i, s, 5)), rnd(ivec3(i + 1, s, 5)), f * f * (3.0 - 2.0 * f));
}`;

const TUBE = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 p0;
layout(location=2) in vec4 p1;
layout(location=3) in vec4 p2;
layout(location=4) in vec4 p3;
layout(location=5) in vec4 more;
uniform vec4 view; /* left, top, pixels in one, - */
uniform vec2 size;
uniform float steps;
out vec4 at; /* across, along, height, shade */
out vec3 way;
out float fat;
out vec3 face;
flat out float ghost;
void main() {
  float t = corner.x / steps, t2 = t * t, t3 = t2 * t;
  vec3 a = p0.xyz, b = p1.xyz, c = p2.xyz, d = p3.xyz;
  vec3 m = 0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t2 + (3.0 * b - a - 3.0 * c + d) * t3);
  vec3 q = 0.5 * ((c - a) + 2.0 * (2.0 * a - 5.0 * b + 4.0 * c - d) * t + 3.0 * (3.0 * b - a - 3.0 * c + d) * t2);
  way = normalize(q + vec3(0.0, 1e-5, 0.0));
  /* the side of the thread to the eye, and the one across it */
  face = normalize(vec3(-way.z * way.xy, 1.0 - way.z * way.z) + vec3(0.0, 0.0, 1e-4));
  vec3 across = vec3(normalize(vec2(-way.y, way.x) + vec2(1e-5, 0.0)), 0.0);
  fat = more.z;
  float turn = corner.y * 1.5708;
  at = vec4(turn, p1.w + more.w * t, m.z, more.x);
  ghost = more.y;
  vec2 xy = m.xy + (across.xy * sin(turn) * 1.06 + face.xy * cos(turn)) * fat;
  vec2 px = (xy - view.xy) * view.z / size * 2.0 - 1.0;
  gl_Position = more.y == 1.0 ? vec4(9.0, 9.0, 9.0, 1.0) : vec4(px.x, -px.y, 0.0, 1.0);
}`;

const FIBRE = `#version 300 es
precision highp float;
precision highp int;
in vec4 at;
in vec3 way;
in float fat;
in vec3 face;
flat in float ghost;
uniform float plies, twist, fibres, loose, crimp, mixed_, slub, shine, gloss, deep, px;
out vec4 color;
${NOISE}
const float TAU = 6.2831853;
const vec3 L = vec3(-0.4, -0.56, 0.725);
const vec3 H = vec3(-0.215, -0.301, 0.929);
void main() {
  float s = at.y;
  float thick = 1.0 + slub * (sin(s * 1.7 + 1.0) * 0.5 + sin(s * 0.63 + 2.0) * 0.6 + sin(s * 4.1) * 0.25);
  float v = sin(at.x) * 1.06 / thick;
  float rp = plies < 1.5 ? 1.0 : 1.0 / (1.0 + 1.0 / sin(3.14159265 / max(2.0, plies))) + 0.05;
  float off = plies < 1.5 ? 0.0 : 1.0 - rp;
  float turn = s * twist * TAU;
  /* from far away single fibres are not seen */
  bool near = fat * px > 5.0;
  float best = -9.0, side = 0.0, up = 0.0;
  int ply = 0;
  for (int p = 0; p < 6; p++) {
    if (float(p) >= plies) break;
    float th = turn + float(p) * TAU / plies;
    /* the surface is not smooth, fibres wander in and out */
    float r = near ? rp * (1.0 + (0.05 + 0.32 * loose) * (soft(s * 7.0, p + 11) + 0.6 * soft(s * 19.0, p + 31) - 0.8)) : rp;
    float d = v - off * sin(th), q = r * r - d * d;
    if (q <= 0.0) continue;
    float u = off * cos(th) + sqrt(q);
    if (u > best) { best = u; side = d; up = sqrt(q); ply = p; }
  }
  if (best < -8.0) discard;
  float phi = atan(side, up);
  float light1 = 1.0, ends = 0.5, lean = phi;
  if (near) {
    /* single fibres, wound round their ply */
    /* as many as can still be told apart */
    float many = max(7.0, floor(min(fibres * 2.6 / plies, rp * fat * px * TAU / 2.7)));
    float wander = (0.05 + loose) * 1.5 * (soft(s * 2.3 + phi * 0.7, ply + 51) + 0.5 * soft(s * 6.1 - phi, ply + 61) - 0.75)
      + crimp * 0.22 * sin(s * 17.0 + phi * 3.0 + float(ply));
    float psi = (phi + turn * 0.8 + wander) / TAU * many;
    /* they are not equally thick */
    psi += 0.45 * sin(psi * 1.9 + float(ply)) + 0.25 * sin(psi * 0.73 + 1.0);
    float seen = smoothstep(0.7, 2.4, rp * fat * px * TAU / many * max(0.25, cos(phi)));
    int id = int(floor(psi));
    float f = fract(psi) - 0.5;
    /* a fibre comes up, runs a while on the surface and dives again */
    ends = soft(s * 1.4 + 37.0 * rnd(ivec3(id, ply, 3)), id * 7 + ply);
    float tone = (rnd(ivec3(id, ply, 1)) - 0.5) * (0.42 + 1.9 * mixed_) + (ends - 0.5) * 0.5;
    /* a second, coarser set seen also from far away */
    float broad = (soft(psi * 0.23, ply + 71) - 0.5) * (0.22 + 1.1 * mixed_);
    float crack = seen * smoothstep(0.28, 0.5, abs(f)) * (0.2 + 0.6 * ends * ends);
    lean = phi + f * 1.1 * seen;
    light1 = (1.0 + tone * seen + broad) * (1.0 - crack);
  }
  float u = best, far = max(length(vec2(u, v)), 1e-4);
  vec2 n2 = normalize(0.42 * vec2(u, v) / far + 0.58 * vec2(cos(lean), sin(lean)));
  vec3 T = normalize(way);
  vec3 N = normalize(face), B = vec3(normalize(vec2(-T.y, T.x) + vec2(1e-5, 0.0)), 0.0);
  vec3 A = N * n2.x + B * n2.y;
  float tl = dot(T, L), th2 = dot(T, H);
  float along = sqrt(max(0.0, 1.0 - tl * tl));
  float glint = pow(max(0.0, 1.0 - th2 * th2), gloss * 0.5);
  float lit = max(0.0, (dot(A, L) + 0.28) / 1.28);
  float open = clamp((far - 0.4) * 2.0, 0.0, 1.0);
  float light = (0.36 + 0.78 * lit * (0.62 + 0.38 * along)) * (0.55 + 0.45 * open);
  light *= light1 * at.w;
  float g = shine * pow(max(0.0, dot(A, H)), gloss) * (0.35 + 0.65 * glint) * open * (0.6 + 0.8 * ends);
  color = vec4(light * 0.5, g, 0.0, ghost > 1.5 ? 0.5 : 1.0);
  gl_FragDepth = clamp(0.5 - (at.z + u * thick * N.z * fat) / deep, 0.0, 1.0);
}`;

const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0.0, 1.0); }`;

const LIGHT = `#version 300 es
precision highp float;
uniform sampler2D tex, depth;
uniform float unit, radius, scale, deep, gain, floorY, hole, far;
uniform vec3 base, back;
out vec4 color;
ivec2 top;
float high(ivec2 p) {
  return (0.5 - texelFetch(depth, clamp(p, ivec2(0), top), 0).r) * deep;
}
void main() {
  top = textureSize(tex, 0) - 1;
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(tex, p, 0);
  if (c.a < 0.1) {
    /* a hole in the fabric shows its back, beside the fabric there is nothing */
    float shut = 0.0;
    for (int k = 0; k < 12; k++) {
      float a = float(k) * 0.5236;
      for (float q = 0.1; q < far; q += far / 4.5)
        if (texelFetch(tex, clamp(p + ivec2(vec2(cos(a), sin(a)) * q * unit), ivec2(0), top), 0).a > 0.1) { shut += 1.0; break; }
    }
    float a = gl_FragCoord.y > floorY ? step(11.5, shut) * hole : 0.0;
    color = vec4(back * a, a);
    return;
  }
  bool ghost = c.a < 0.75;
  float h = high(p), hid = 0.0, shut = 0.0;
  for (int k = 0; k < 12; k++) {
    float q = k < 6 ? 0.11 : 0.27, a = float(k % 6) * 1.047 + q;
    ivec2 o = p + ivec2(vec2(cos(a), sin(a)) * q * unit);
    /* on the section below only this one throws a shadow, it has its own already */
    if (!ghost || texelFetch(tex, clamp(o, ivec2(0), top), 0).a > 0.75) hid += clamp((high(o) - h) / radius, 0.0, 1.6);
  }
  for (int k = 0; k < 5; k++) {
    float q = 0.05 + 0.055 * float(k);
    ivec2 o = p + ivec2(vec2(-0.4, 0.56) * q * unit);
    if (ghost && texelFetch(tex, clamp(o, ivec2(0), top), 0).a < 0.75) continue;
    float up = high(o) - h - 0.725 * q * unit / scale - 0.14 * radius;
    shut = max(shut, clamp(up / (radius * 0.5), 0.0, 1.0));
  }
  float dark = exp(-hid * 0.15) * (1.0 - 0.32 * shut);
  if (ghost) { color = vec4(0.0, 0.0, 0.0, 0.6 * (1.0 - dark)); return; }
  float l = c.r * 2.0 * dark * gain, g = min(0.9, c.g * dark * (1.0 - 0.7 * shut));
  vec3 m = l < 1.0 ? l * pow(base, vec3(1.0 + 0.4 * (1.0 - l))) : base + (1.0 - base) * min(1.0, (l - 1.0) * 0.36);
  color = vec4(m + (1.0 - m) * g, 1.0);
}`;

const HAIR = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 stitch;
uniform vec4 view;
uniform vec2 size;
uniform float unit, radius, reach, curl, coarse, each, veil, halo, shine;
uniform int hairs;
out float lift, seen, lie;
${NOISE}
void main() {
  int n = gl_InstanceID % hairs, k = int(stitch.w);
  #define q(s) rnd(ivec3(k * 64 + n, s, 61))
  float side = q(1) < 0.5 ? -1.0 : 1.0, up = q(2);
  vec2 o = vec2(side * (0.14 + 0.2 * up) + (q(3) - 0.5) * 0.2, -up * each);
  float far = reach * (0.25 + 0.95 * q(4) * q(4) + 0.25 * q(5));
  float a = side * (0.5 + q(6) * 0.9) - 1.57 + (q(7) - 0.5) * 3.4;
  float bend = (q(8) - 0.5) * 2.6, wave = curl * (0.4 + q(9)) * 1.3, often = 3.0 + q(10) * 5.0, from = q(11) * 6.28;
  const float parts = 9.0;
  int to = int(corner.x);
  for (int e = 1; e <= to; e++) {
    a += bend / parts + wave / parts * sin(float(e) / parts * often + from) * 2.0;
    o += vec2(cos(a), sin(a)) * far / parts;
  }
  float px = view.z * unit, thick = 0.021 * coarse * (0.7 + 0.6 * q(14)) * mix(1.0, 0.45, corner.x / parts);
  float wide = max(0.6, thick * px * 0.5);
  lie = abs(sin(a + 0.95)) ;
  seen = veil * (0.45 + 0.75 * q(13)) * min(1.0, pow(thick * px / (2.0 * wide), 0.8)) * mix(1.0, 0.55, corner.x / parts);
  lie = 0.66 + 0.95 * lie + shine * 1.3 * lie * q(12);
  lift = stitch.z + radius * (1.0 + 1.4 * corner.x / parts);
  vec2 xy = ((stitch.xy + o * unit - view.xy) * view.z + vec2(-sin(a), cos(a)) * corner.y * wide) / size * 2.0 - 1.0;
  gl_Position = float(n) >= halo + q(15) - 0.5 && n > 0 ? vec4(9.0, 9.0, 9.0, 1.0) : vec4(xy.x, -xy.y, 0.0, 1.0);
}`;
const STRAY = `#version 300 es
precision highp float;
in float lift, seen, lie;
uniform sampler2D depth;
uniform float deep;
uniform vec3 base;
out vec4 color;
void main() {
  if ((0.5 - texelFetch(depth, ivec2(gl_FragCoord.xy), 0).r) * deep > lift) discard;
  vec3 m = lie < 1.0 ? lie * pow(base, vec3(1.0 + 0.4 * (1.0 - lie))) : base + (1.0 - base) * min(1.0, (lie - 1.0) * 0.6);
  color = vec4(m * seen, seen);
}`;

const SMALLER = `#version 300 es
precision highp float;
uniform sampler2D tex;
uniform int over;
uniform ivec2 skip;
out vec4 color;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * over + skip;
  vec4 c = vec4(0.0);
  for (int y = 0; y < over; y++) for (int x = 0; x < over; x++) c += texelFetch(tex, p + ivec2(x, y), 0);
  color = c / float(over * over);
}`;

/** Side of the picture in the graphics memory. */
const TILE = 2048;
/** Out of these many parts is a hair made. */
const PARTS = 9;

/* a short run of numbers in a buffer and the place it takes on the drawing */
interface Run {
  at: number;
  n: number;
  l: number;
  r: number;
  t: number;
  b: number;
}
/* a part of the piece is drawn without going through the whole yarn */
const runsOf = (data: Float32Array, size: number, most: number, more: number): Run[] => {
  const runs: Run[] = [],
    all = data.length / size - more;
  for (let at = 0; at < all; at += most) {
    const n = Math.min(most, all - at),
      run = { at, n, l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
    for (let k = at; k < at + n + more; k++) {
      const x = data[k * size],
        y = data[k * size + 1];
      run.l = Math.min(run.l, x);
      run.r = Math.max(run.r, x);
      run.t = Math.min(run.t, y);
      run.b = Math.max(run.b, y);
    }
    runs.push(run);
  }
  return runs;
};

type Program = { p: WebGLProgram; u: (name: string) => WebGLUniformLocation | null };
interface Room {
  gl: WebGL2RenderingContext;
  canvas: OffscreenCanvas;
  tube: Program;
  light: Program;
  hair: Program;
  smaller: Program;
  first: WebGLFramebuffer;
  second: WebGLFramebuffer;
  lit: WebGLTexture;
  depth: WebGLTexture;
  whole: WebGLTexture;
  strips: Map<number, WebGLBuffer>;
}

const SLOW = /swiftshader|llvmpipe|softpipe|basic render/i;
let room: Room | null = null;

function open(): Room | null {
  if (room && !room.gl.isContextLost()) return room;
  room = null;
  const canvas = new OffscreenCanvas(TILE, TILE),
    gl = canvas.getContext('webgl2', {
      antialias: false,
      depth: false,
      alpha: true,
      /* without a graphics card it would take too long */
      failIfMajorPerformanceCaveat: true,
    });
  if (!gl) return null;
  /* some browsers do not say that the processor stands in for the card */
  const info = gl.getExtension('WEBGL_debug_renderer_info'),
    card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (SLOW.test(card)) return null;
  const program = (vertex: string, fragment: string): Program => {
    const p = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(
        (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n') +
          gl.getProgramInfoLog(p),
      );
    const known = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u: (name) => {
        if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
        return known.get(name)!;
      },
    };
  };
  const texture = (kind: number) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, kind, TILE, TILE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      return t;
    },
    target = (color: WebGLTexture, depth?: WebGLTexture) => {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
      if (depth)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
      return f;
    },
    lit = texture(gl.RGBA8),
    depth = texture(gl.DEPTH_COMPONENT24),
    whole = texture(gl.RGBA8);
  return (room = {
    gl,
    canvas,
    tube: program(TUBE, FIBRE),
    light: program(FULL, LIGHT),
    hair: program(HAIR, STRAY),
    smaller: program(FULL, SMALLER),
    first: target(lit, depth),
    second: target(whole),
    lit,
    depth,
    whole,
    strips: new Map(),
  });
}

/** Can yarn be drawn on this device, and was nothing lost while it was drawn? */
export const canSpin = () => !!open();
export const cutOff = () => !room || room.gl.isContextLost();

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/** Draws a part of the thread: from the place x, y with s pixels in one, w times h pixels. */
export function spin(
  g: OffscreenCanvasRenderingContext2D,
  thread: Thread,
  { x, y, s, w, h }: { x: number; y: number; s: number; w: number; h: number },
) {
  const r = open();
  if (!r) return;
  const { gl } = r,
    { unit, radius, spin: y0 } = thread,
    wide = unit * s,
    /* small stitches are drawn bigger and then averaged, so they keep the look of the big ones */
    over = clamp(Math.ceil(24 / wide), 2, 3),
    margin = Math.ceil((unit * s * Math.max(0.65, thread.gap) * over + 2) / over) * over,
    side = Math.floor((TILE - 2 * margin) / over),
    /* from far away the shadows run together, the eye makes up for it */
    gain = 1.46 * (1 + 0.42 * clamp((26 - wide) / 18, 0, 1)),
    base = rgb(thread.color),
    back = shaded(base, 0.5),
    deep = unit * 24,
    /* how round the thread is */
    round = wide < 14 ? 2 : wide < 40 ? 4 : 10,
    steps = clamp(Math.round((wide * over) / 9), 3, 16);

  const buffer = (data: Float32Array<ArrayBuffer>) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    },
    points = buffer(thread.points),
    tufts = buffer(thread.tufts),
    runs = {
      yarn: runsOf(thread.points, POINT, 96, 3),
      hair: runsOf(thread.tufts, TUFT, 8, 0),
    };
  const strip = (n: number, round = 1) => {
    const kind = n * 100 + round;
    let b = r.strips.get(kind);
    if (!b) {
      b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        /* one strip there and back, as many beside each other as the roundness needs */
        new Float32Array(
          Array.from({ length: round }, (_, q) => {
            const side = (e: number) => (2 * (q + e)) / round - 1,
              line = Array.from({ length: n + 1 }, (_, k) => [k, side(0), k, side(1)]).flat();
            return [0, side(0), ...line, n, side(1)];
          }).flat(),
        ),
        gl.STATIC_DRAW,
      );
      r.strips.set(kind, b);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 0);
  };

  for (let v = 0; v < h; v += side)
    for (let u = 0; u < w; u += side) {
      const ow = Math.min(side, Math.ceil(w - u)),
        oh = Math.min(side, Math.ceil(h - v)),
        W = ow * over + 2 * margin,
        H = oh * over + 2 * margin,
        big = s * over,
        left = x + u / s - margin / big,
        top = y + v / s - margin / big,
        /* runs which are seen here, those after each other are drawn at once */
        seen = (runs: Run[], reach: number) => {
          const list: { at: number; n: number }[] = [];
          for (const q of runs) {
            if (q.b + reach < top || q.t - reach > top + H / big) continue;
            if (q.r + reach < left || q.l - reach > left + W / big) continue;
            const last = list[list.length - 1];
            if (last && last.at + last.n === q.at) last.n += q.n;
            else list.push({ at: q.at, n: q.n });
          }
          return list;
        },
        yarn = seen(runs.yarn, unit * 0.6),
        hair = y0.halo ? seen(runs.hair, unit * (1.2 + y0.reach * 1.3)) : [];
      if (!yarn.length && !hair.length) continue;
      const eye = (p: Program) => {
        gl.uniform4f(p.u('view'), left, top, big, 0);
        gl.uniform2f(p.u('size'), W, H);
      };
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);

      /* the yarn itself */
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.first);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      gl.clearColor(0, 0, 0, 0);
      gl.clearDepth(1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(r.tube.p);
      eye(r.tube);
      for (const [name, value] of [
        ['plies', y0.plies],
        ['twist', y0.twist],
        ['fibres', y0.fibres / Math.sqrt(y0.coarse)],
        ['loose', y0.loose],
        ['crimp', y0.crimp],
        ['mixed_', y0.mix],
        ['slub', y0.slub],
        ['shine', y0.shine],
        ['gloss', y0.gloss],
        ['deep', deep],
        ['px', big],
      ] as const)
        gl.uniform1f(r.tube.u(name), value);
      strip(steps, round);
      gl.uniform1f(r.tube.u('steps'), steps);
      gl.bindBuffer(gl.ARRAY_BUFFER, points);
      for (let k = 1; k <= 5; k++) {
        gl.enableVertexAttribArray(k);
        gl.vertexAttribDivisor(k, 1);
      }
      for (const { at, n } of yarn) {
        const step = POINT * 4;
        for (let q = 0; q < 4; q++)
          gl.vertexAttribPointer(q + 1, 4, gl.FLOAT, false, step, (at + q) * step);
        gl.vertexAttribPointer(5, 4, gl.FLOAT, false, step, (at + 1) * step + 16);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, round * (2 * steps + 4), n);
      }
      for (let k = 1; k <= 5; k++) gl.disableVertexAttribArray(k);
      gl.disable(gl.DEPTH_TEST);

      /* light and shadows */
      gl.bindFramebuffer(gl.FRAMEBUFFER, r.second);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(r.light.p);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, r.depth);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, r.lit);
      gl.uniform1i(r.light.u('tex'), 0);
      gl.uniform1i(r.light.u('depth'), 1);
      gl.uniform1f(r.light.u('unit'), unit * big);
      gl.uniform1f(r.light.u('radius'), radius);
      gl.uniform1f(r.light.u('scale'), big);
      gl.uniform1f(r.light.u('deep'), deep);
      gl.uniform1f(r.light.u('gain'), gain);
      gl.uniform1f(r.light.u('floorY'), H - (thread.floor - top) * big);
      gl.uniform1f(r.light.u('far'), thread.gap);
      gl.uniform1f(r.light.u('hole'), y0.core < 0.7 ? 0.5 : 0.85);
      gl.uniform3fv(r.light.u('base'), base);
      gl.uniform3fv(r.light.u('back'), back);
      gl.disableVertexAttribArray(0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (hair.length) {
        const hairs = Math.ceil(y0.halo);
        gl.useProgram(r.hair.p);
        eye(r.hair);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (const [name, value] of [
          ['unit', unit],
          ['radius', radius],
          ['reach', y0.reach],
          ['curl', y0.curl],
          ['coarse', y0.coarse],
          ['each', 0.75],
          ['veil', y0.veil],
          ['halo', y0.halo],
          ['shine', y0.shine],
          ['deep', deep],
        ] as const)
          gl.uniform1f(r.hair.u(name), value);
        gl.uniform1i(r.hair.u('hairs'), hairs);
        gl.uniform1i(r.hair.u('depth'), 1);
        gl.uniform3fv(r.hair.u('base'), base);
        strip(PARTS);
        gl.bindBuffer(gl.ARRAY_BUFFER, tufts);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribDivisor(1, hairs);
        for (const { at, n } of hair) {
          gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, at * TUFT * 4);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * PARTS + 4, n * hairs);
        }
        gl.disableVertexAttribArray(1);
        gl.disable(gl.BLEND);
      }

      if (r.canvas.width < ow || r.canvas.height < oh) {
        r.canvas.width = Math.max(r.canvas.width, ow);
        r.canvas.height = Math.max(r.canvas.height, oh);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, ow, oh);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(r.smaller.p);
      gl.bindTexture(gl.TEXTURE_2D, r.whole);
      gl.uniform1i(r.smaller.u('tex'), 0);
      gl.uniform1i(r.smaller.u('over'), over);
      gl.uniform2i(r.smaller.u('skip'), margin, margin);
      gl.disableVertexAttribArray(0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      g.drawImage(r.canvas, 0, r.canvas.height - oh, ow, oh, u, v, ow, oh);
    }
  gl.deleteBuffer(points);
  gl.deleteBuffer(tufts);
}
