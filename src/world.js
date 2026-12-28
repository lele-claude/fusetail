// The level: a list of solid shapes used for both collision (signed distance) and drawing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const RADIUS = 24, SPAWN = new THREE.Vector3(0, 1.1, 18);
export const BELL = new THREE.Vector3(.8, 1.15, 16);
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const prims = [], lamps = [];
const mat = new THREE.Matrix4(), hyp = Math.hypot, max = Math.max, min = Math.min, abs = Math.abs;

function add(type, x, y, z, a, b, c, col, euler) {
  const p = { type, x, y, z, a, b, c, col, m: null, e: euler };
  p.br = type === 'ball' ? a : type === 'cyl' ? hyp(a, b) : hyp(a, b, c);
  if (euler) { mat.makeRotationFromEuler(new THREE.Euler(...euler)).transpose(); p.m = [...mat.elements]; }
  prims.push(p); return p;
}
const cyl = (x, y, z, r, h, q, col, e) => add('cyl', x, y, z, r, h, q, col, e);   // radius, half height, rounding
const ball = (x, y, z, r, col) => add('ball', x, y, z, r, 0, 0, col);
const box = (x, y, z, a, b, c, col, e) => add('box', x, y, z, a, b, c, col, e);    // half sizes

const CAPS = [0xff6b4a, 0xf2477c, 0xffa62e, 0x2fb7a8, 0x8a5be0], STEM = 0xf3dcc0, WOOD = 0x8a5140, ROCK = 0x6d5a9c;
function mush(x, z, h, r, c, glow) {
  const t = min(.42, h * .3), s = max(.2, r * .2), col = CAPS[c % 5];
  if (h > 2 * t) cyl(x, (h - t) / 2, z, s, (h - t) / 2, .04, STEM);
  cyl(x, h - t, z, r, t, t * .8, col);
  if (glow) lamps.push({ x, y: h - 2 * t - .4, z, r: s, col: new THREE.Color(col), power: r * 1.5 });
}
function log(x1, y1, z1, x2, y2, z2, r) {
  const d = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  cyl((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, r, L / 2, .06, WOOD, [e.x, e.y, e.z]);
}

// Middle: great stump with a towering mushroom spiral
cyl(0, 1.2, 0, 4.2, 1.2, .25, WOOD);
cyl(0, 6, 0, .9, 4.6, .05, STEM); cyl(0, 10.2, 0, 5, .55, .45, CAPS[0]);
lamps.push({ x: 0, y: 8.9, z: 0, r: .9, col: new THREE.Color(0xffa060), power: 10 });
for (let i = 0; i < 8; i++) { const a = i * .85, r = 2.5; cyl(Math.cos(a) * r, 3.2 + i * .82, Math.sin(a) * r, .95, .16, .12, CAPS[(i % 4) + 1]); }
// Four groves, each a staircase of caps joined to the next by logs
for (let g = 0; g < 4; g++) {
  const a = Math.PI / 4 + g * Math.PI / 2, cx = Math.cos(a) * 14, cz = Math.sin(a) * 14;
  mush(cx, cz, 6.2, 2.7, g + 1, true);
  [[2.9, .3, .9, 1.1], [3.1, 1.5, 1.8, 1.2], [3.2, 2.7, 2.9, 1.2], [3.1, 3.9, 4, 1.25], [3, 5.1, 5.1, 1.2]]
    .forEach(([r, b, h, s], i) => mush(cx + Math.cos(a + b) * r, cz + Math.sin(a + b) * r, h, s, g + i, i === 2));
  const b = a + Math.PI / 2;
  if (g !== 0) log(Math.cos(a) * 14 + Math.cos(b) * 2, 5.9, Math.sin(a) * 14 + Math.sin(b) * 2, Math.cos(b) * 14 - Math.cos(b - 1.57) * -2, 5.9, Math.sin(b) * 14 - Math.sin(b - 1.57) * -2, .32);
  log(cx * .82, 6, cz * .82, Math.cos(a) * 3.4, 2.6, Math.sin(a) * 3.4, .34);
}
// Stone gates on two sides, for swinging under and over
for (const s of [-1, 1]) {
  box(s * 14, 1.6, -1.8, .55, 1.6, .55, ROCK, [0, .2, 0]); box(s * 14, 1.6, 1.8, .55, 1.6, .55, ROCK, [0, -.15, 0]);
  box(s * 14, 3.5, 0, .7, .35, 2.8, ROCK, [.04, 0, 0]);
}
box(0, 1, -14, 3.2, 1, .5, ROCK, [0, .1, 0]); box(-4.6, 1.6, -15, .5, 1.6, 1.8, ROCK, [0, .5, 0]); box(4.4, 1.6, -15, .5, 1.6, 1.8, ROCK, [0, -.5, 0]);
// Mounds, boulders and loose toadstools in the gaps
for (const [x, z, r, up] of [[19, 7, 5, 1.3], [-19, -7, 6, 1.6], [7, -19, 5, 1.2], [-8, 19.5, 4, 1]]) ball(x, up - r, z, r, 0x4a7f6d);
for (let n = 0, tries = 0; n < 22 && tries < 900; tries++) {
  const a = rnd() * 6.283, r = 6 + rnd() * 16.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
  if (hyp(x - SPAWN.x, z - SPAWN.z) < 7.5 || prims.some(p => hyp(p.x - x, p.z - z) < min(p.br, 3.2) + 1.3)) continue;
  n % 3 ? mush(x, z, .7 + rnd() * 1.5, .7 + rnd() * .6, n, n % 4 === 1) : ball(x, .2, z, .6 + rnd() * .7, ROCK); n++;
}
// Bell post and notice boards by the start
cyl(BELL.x, .4, BELL.z, .09, .4, .02, WOOD);
box(-2.6, 1.3, 14.9, 1.25, .8, .06, WOOD, [0, .5, 0]); box(4, 1.3, 14.7, 1.05, .8, .06, WOOD, [0, -.5, 0]);

/** Signed distance from a point to the nearest solid. */
export function sdf(x, y, z) {
  let d = min(y, RADIUS - hyp(x, z));
  for (let i = 0; i < prims.length; i++) {
    const p = prims[i]; let a = x - p.x, b = y - p.y, c = z - p.z;
    const lim = d + p.br;
    if (lim < 0 || a * a + b * b + c * c > lim * lim) continue;
    const m = p.m;
    if (m) { const u = m[0] * a + m[4] * b + m[8] * c, v = m[1] * a + m[5] * b + m[9] * c; c = m[2] * a + m[6] * b + m[10] * c; a = u; b = v; }
    let e;
    if (p.type === 'ball') e = hyp(a, b, c) - p.a;
    else if (p.type === 'cyl') { const q = p.c, u = hyp(a, c) - p.a + q, v = abs(b) - p.b + q; e = min(max(u, v), 0) + hyp(max(u, 0), max(v, 0)) - q; }
    else { const u = abs(a) - p.a, v = abs(b) - p.b, w = abs(c) - p.c; e = min(max(u, v, w), 0) + hyp(max(u, 0), max(v, 0), max(w, 0)); }
    if (e < d) d = e;
  }
  return d;
}
export function normal(x, y, z, out) {
  const h = .004, a = sdf(x + h, y - h, z - h), b = sdf(x - h, y - h, z + h), c = sdf(x - h, y + h, z - h), d = sdf(x + h, y + h, z + h);
  return out.set(a - b - c + d, -a - b + c + d, -a + b - c + d).normalize();
}

// ---- Drawing: all light is worked out once per corner at load, so the headset draws one flat mesh ----
function shape(p) {
  let g;
  if (p.type === 'ball') g = new THREE.IcosahedronGeometry(p.a, p.a > 3 ? 9 : 3);
  else if (p.type === 'box') g = new THREE.BoxGeometry(p.a * 2, p.b * 2, p.c * 2, ...[p.a, p.b, p.c].map(s => max(1, Math.ceil(s * 1.6))));
  else {
    const q = p.c, P = [], rings = max(1, Math.round((p.a - q) / 1.1)), rows = max(1, Math.round((p.b - q) / .6));
    for (let i = 0; i <= rings; i++) P.push([(p.a - q) * i / rings, -p.b]);
    for (let i = 1; i <= 4; i++) { const t = i * Math.PI / 8; P.push([p.a - q + Math.sin(t) * q, -p.b + q - Math.cos(t) * q]); }
    for (let i = 1; i <= rows; i++) P.push([p.a, (p.b - q) * (2 * i / rows - 1)]);
    for (let i = 1; i <= 4; i++) { const t = i * Math.PI / 8; P.push([p.a - q + Math.cos(t) * q, p.b - q + Math.sin(t) * q]); }
    for (let i = rings - 1; i >= 0; i--) P.push([(p.a - q) * i / rings, p.b]);
    g = new THREE.LatheGeometry(P.map(v => new THREE.Vector2(...v)), p.a > 2 ? 30 : p.a > .6 ? 18 : 10);
  }
  if (p.e) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.e)));
  return g.translate(p.x, p.y, p.z);
}
const SUN = new THREE.Vector3(-.55, .5, -.67).normalize(), SUNC = new THREE.Color(0xffb070), SKY = new THREE.Color(0x8c7fe0), BOUNCE = new THREE.Color(0x9a4a78);
const cache = new Map();
function light(x, y, z, n) {
  const k = `${x * 50 | 0},${y * 50 | 0},${z * 50 | 0},${n.x * 9 | 0},${n.y * 9 | 0},${n.z * 9 | 0}`;
  let c = cache.get(k); if (c) return c;
  let ao = 0; for (const h of [.15, .5, 1.2]) ao += max(0, h - sdf(x + n.x * h, y + n.y * h, z + n.z * h)) / h;
  ao = max(.25, 1 - ao * .33);
  let s = max(0, n.dot(SUN));
  if (s > 0) for (let i = 0, t = .12; i < 16 && t < 16; i++) {
    const X = x + n.x * .05 + SUN.x * t, Y = y + n.y * .05 + SUN.y * t, Z = z + n.z * .05 + SUN.z * t;
    if (hyp(X, Z) > RADIUS - .3) break;
    const d = sdf(X, Y, Z); if (d < .02) { s = 0; break; } t += max(d, .15);
  }
  c = new THREE.Color().copy(SKY).lerp(BOUNCE, .5 - n.y * .5).multiplyScalar(ao * .85);
  c.r += SUNC.r * s * 1.5; c.g += SUNC.g * s * 1.5; c.b += SUNC.b * s * 1.5;
  for (const l of lamps) {
    const a = l.x - x, b = l.y - y, e = l.z - z, d = hyp(a, b, e); if (d > 7) continue;
    const w = l.power * ao * (.35 + .65 * max(0, (a * n.x + b * n.y + e * n.z) / (d + .01))) / (2 + d * d * 1.4) * (1 - d / 7);
    c.r += l.col.r * w; c.g += l.col.g * w; c.b += l.col.b * w;
  }
  cache.set(k, c); return c;
}
function bake(g, hex, centre, flipIn) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const P = g.attributes.position.array, C = new Float32Array(P.length), base = new THREE.Color(hex);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < P.length; i += 9) {
    a.fromArray(P, i); b.fromArray(P, i + 3); c.fromArray(P, i + 6);
    n.subVectors(b, a).cross(m.subVectors(c, a)); if (n.lengthSq() < 1e-12) continue; n.normalize();
    m.copy(a).add(b).add(c).divideScalar(3);
    const out = m.clone().sub(centre).dot(n) * (flipIn ? -1 : 1);
    if (out < 0) { n.negate(); b.toArray(P, i + 6); c.toArray(P, i + 3); }
    const tint = .92 + .16 * abs(Math.sin(m.x * 12.9 + m.y * 7.1 + m.z * 78.2));
    for (let k = 0; k < 9; k += 3) {
      const l = light(P[i + k], P[i + k + 1], P[i + k + 2], n);
      C[i + k] = base.r * l.r * tint; C[i + k + 1] = base.g * l.g * tint; C[i + k + 2] = base.b * l.b * tint;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
export function buildWorld(scene) {
  const parts = prims.map(p => bake(shape(p), p.col, new THREE.Vector3(p.x, p.y, p.z)));
  const ground = new THREE.PlaneGeometry(50, 50, 66, 66).rotateX(-Math.PI / 2);
  parts.push(bake(ground, 0x4a7f6d, new THREE.Vector3(0, -9, 0)));
  const cliff = new THREE.CylinderGeometry(RADIUS, RADIUS, 15, 80, 9, true).translate(0, 7.5, 0), q = cliff.attributes.position;
  for (let i = 0; i < q.count; i++) { const a = Math.round(Math.atan2(q.getZ(i), q.getX(i)) * 40), y = q.getY(i), k = 1 + .008 * (1 + Math.sin(a * 3.7 + y * 2.3)); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); }
  parts.push(bake(cliff, 0x7a5a9a, new THREE.Vector3(0, 7.5, 0), true));
  // glowing gills under the lamp caps
  for (const l of lamps) {
    const g = new THREE.SphereGeometry(l.r + .16, 10, 6).scale(1, .5, 1).translate(l.x, l.y + .35, l.z).toNonIndexed();
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    const c = l.col.clone().lerp(new THREE.Color(1, 1, .8), .6), A = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < A.length; i += 3) c.toArray(A, i);
    g.setAttribute('color', new THREE.BufferAttribute(A, 3)); parts.push(g);
  }
  // far giants beyond the rim
  for (let i = 0; i < 14; i++) {
    const a = i * .449 + rnd() * .2, r = 42 + rnd() * 26, h = 20 + rnd() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const g = mergeGeometries([new THREE.CylinderGeometry(1.2, 2, h, 8, 1), new THREE.SphereGeometry(6 + rnd() * 5, 14, 5, 0, 6.3, 0, 1.57).scale(1, .5, 1).translate(0, h / 2, 0)]).toNonIndexed();
    g.translate(x, h / 2 - 2, z); g.deleteAttribute('uv'); g.deleteAttribute('normal');
    const c = new THREE.Color(0x6b3f86), A = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < A.length; k += 3) c.toArray(A, k);
    g.setAttribute('color', new THREE.BufferAttribute(A, 3)); parts.push(g);
  }
  scene.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  scene.fog = new THREE.Fog(0xe0708a, 14, 95);
  const sky = new THREE.SphereGeometry(150, 32, 24), S = sky.attributes.position, A = new Float32Array(S.count * 3), v = new THREE.Vector3();
  const lo = new THREE.Color(0xff9a6a), md = new THREE.Color(0xd4588f), hi = new THREE.Color(0x2c2063), c = new THREE.Color();
  for (let i = 0; i < S.count; i++) { v.fromBufferAttribute(S, i).normalize(); const y = max(0, v.y); y < .3 ? c.lerpColors(lo, md, y / .3) : c.lerpColors(md, hi, min(1, (y - .3) / .5)); c.toArray(A, i * 3); }
  sky.setAttribute('color', new THREE.BufferAttribute(A, 3));
  scene.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
  const sun = new THREE.Mesh(new THREE.CircleGeometry(11, 40), new THREE.MeshBasicMaterial({ color: 0xffe9b0, fog: false }));
  sun.position.copy(SUN).multiplyScalar(140); sun.lookAt(0, 0, 0); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xb8a8ff, 0x9a4a78, 2.2));
  const d = new THREE.DirectionalLight(0xffc090, 2.4); d.position.copy(SUN); scene.add(d);
  cache.clear();
}

// ---- Perches the other creatures hop between ----
export const nodes = [];
export const BODY = .5; // height of a creature's middle above its perch
export function arc(a, b, t, out) { // hop path
  const h = .4 + .14 * a.distanceTo(b) + max(0, b.y - a.y) * .35;
  out.lerpVectors(a, b, t); out.y += 4 * h * t * (1 - t); return out;
}
export function clear(a, b) {
  const p = new THREE.Vector3();
  for (const t of [.15, .27, .4, .5, .6, .73, .85]) { arc(a, b, t, p); if (sdf(p.x, p.y, p.z) < .32) return false; }
  return true;
}
export function buildNodes() {
  const n = new THREE.Vector3(), cand = [];
  const drop = (x, z) => {
    let y = 13, free = 0;
    while (y > -.1) {
      const d = sdf(x, y, z);
      if (d < .02) {
        normal(x, y + .02, z, n);
        if (free > 1.1 && n.y > .8) cand.push(new THREE.Vector3(x, y + BODY, z));
        free = 0; y -= .25;
      } else { const s = max(d, .02); y -= s; free += s; }
    }
  };
  for (const p of prims) if (p.type !== 'box' && p.a > .6) drop(p.x + .01, p.z);
  for (let x = -22; x <= 22; x += 2.2) for (let z = -22; z <= 22; z += 2.2) if (hyp(x, z) < RADIUS - 1.2) drop(x, z);
  const list = [];
  for (const c of cand) if (!list.some(o => o.distanceTo(c) < .9)) list.push(c);
  const out = list.map(() => []), rev = list.map(() => []);
  for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
    if (i === j) continue; const a = list[i], b = list[j], dy = b.y - a.y, h = hyp(a.x - b.x, a.z - b.z);
    if (h > 4.6 || h < .4 || dy > 2.2 || dy < -5 || !clear(a, b)) continue;
    out[i].push(j); rev[j].push(i);
  }
  // keep only perches that can be both reached and left
  const flood = (adj) => { const s = new Set([start]), q = [start]; while (q.length) for (const k of adj[q.pop()]) if (!s.has(k)) { s.add(k); q.push(k); } return s; };
  let start = 0, best = 1e9; list.forEach((p, i) => { const d = p.distanceTo(SPAWN); if (d < best) { best = d; start = i; } });
  const A = flood(out), B = flood(rev), id = new Map();
  list.forEach((p, i) => { if (A.has(i) && B.has(i)) { id.set(i, nodes.length); nodes.push({ p, out: [], rev: [], i }); } });
  for (const k of nodes) { k.out = out[k.i].filter(j => id.has(j)).map(j => id.get(j)); k.rev = rev[k.i].filter(j => id.has(j)).map(j => id.get(j)); }
}
export function nearest(p) { let b = 0, d = 1e9; nodes.forEach((n, i) => { const e = n.p.distanceToSquared(p); if (e < d) { d = e; b = i; } }); return b; }
/** Hop counts to (rev) or from (out) a perch. */
export function field(from, dir) {
  const f = new Array(nodes.length).fill(99), q = [from]; f[from] = 0;
  for (let i = 0; i < q.length; i++) for (const k of nodes[q[i]][dir]) if (f[k] === 99) { f[k] = f[q[i]] + 1; q.push(k); }
  return f;
}
