// Five places, far apart along x: 0 Fuse Tag, 1 the hub, 2–4 the maps of Be the Monster. Each is a list of solid shapes used for both collision (signed distance) and drawing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const hyp = Math.hypot, max = Math.max, min = Math.min, abs = Math.abs;
const vec = (x, y, z) => new THREE.Vector3(x, y, z), rgb = h => new THREE.Color(h);
const place = (k, R, spawn, look) => ({ k, ox: k * 200, R, spawn: vec(k * 200 + spawn[0], spawn[1], spawn[2]), prims: [], lamps: [], nodes: [], doors: [], lanterns: [], group: new THREE.Group(), ...look });
export const TAG = 0, HUB = 1, MON = 2;
export const Z = [
  place(0, 24, [0, 1.1, 18], { sun: vec(-.55, .5, -.67), sunCol: 0xffb070, sunPow: 1.5, amb: 0x8c7fe0, bounce: 0x9a4a78, ground: 0x4a7f6d, wall: 0x7a5a9a, far: 0x6b3f86, fog: 0xe0708a, sky: [0xff9a6a, 0xd4588f, 0x2c2063], disc: 0xffe9b0, hemi: 2.2, dir: 2.4 }),
  place(1, 20, [0, 1.1, 11], { sun: vec(.5, .7, -.5), sunCol: 0xffe2a8, sunPow: 1.35, amb: 0x86c8e0, bounce: 0xd8a070, ground: 0xe0b878, wall: 0x3f9fa8, far: 0x58b0b8, fog: 0xa8e0dc, sky: [0xffe6bc, 0x7fd6dc, 0x2a86c0], disc: 0xfffbe0, hemi: 2.6, dir: 2.6 }),
  place(2, 24, [0, 1.1, 18], { sun: vec(.45, .6, -.66), sunCol: 0x86b4ff, sunPow: 1.05, amb: 0x4a7298, bounce: 0x24304e, ground: 0x365a58, wall: 0x37406a, far: 0x1c2c4c, fog: 0x16283f, sky: [0x2c5a6c, 0x16283f, 0x070d1e], disc: 0xe4f2ff, hemi: 1.5, dir: 1.3, fogNear: 7, fogFar: 55 }),
  place(3, 23, [0, 1.1, 18], { sun: vec(-.5, .55, -.6), sunCol: 0xd8e8ff, sunPow: .8, amb: 0x6a8cd0, bounce: 0x4a4a98, ground: 0xd4e2f2, wall: 0x5f86c0, far: 0x3a5490, fog: 0x3c5a98, sky: [0x58d8b0, 0x2c4490, 0x0c1038], disc: 0xffffff, hemi: 1.9, dir: 1.6, fogNear: 9, fogFar: 60 }),
  place(4, 22, [0, 1.1, 18], { sun: vec(.6, .6, -.5), sunCol: 0xffc070, sunPow: 1.15, amb: 0x9a6a70, bounce: 0x7a4030, ground: 0x9a6a44, wall: 0x8a5a44, far: 0, fog: 0x4a2a2c, sky: [0x6a3a2c, 0x40222c, 0x1c1020], disc: 0xffe6a8, hemi: 1.8, dir: 1.8, fogNear: 10, fogFar: 60 }),
];
Z.forEach(z => z.sun.normalize());
export const zoneAt = x => max(0, min(4, Math.round(x / 200)));
export const MAPS = ['Lantern Hollow', 'Shiver Bay', 'The Big Attic'], MAPPAD = { x: 394.7, z: 17.6, yaw: 1.5 }, KINDPAD = { x: 405.3, z: 17.6, yaw: -1.5 }, DRESS = { x: 205.8, z: 10.9, yaw: -1.6 }, SHOP = { x: 200, z: -5, yaw: 0 };
export const BELL = vec(.8, 1.15, 16), MASK = vec(399.4, 1.25, 15.4), DEN = vec(400, 1.1, -19);
export const BOOTH = { x: 193.4, z: 9.6, yaw: 1.36 }; // where private rooms are made
export const CHIMES = [], DRUM = vec(200, .7, 0);
let cur = Z[0];
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const mat = new THREE.Matrix4();

function add(type, x, y, z, a, b, c, col, euler) {
  const p = { type, x: x + cur.ox, y, z, a, b, c, col, m: null, e: euler };
  p.br = type === 'ball' ? a : type === 'cyl' ? hyp(a, b) : hyp(a, b, c);
  if (euler) { mat.makeRotationFromEuler(new THREE.Euler(...euler)).transpose(); p.m = [...mat.elements]; }
  cur.prims.push(p); return p;
}
const cyl = (x, y, z, r, h, q, col, e) => add('cyl', x, y, z, r, h, q, col, e);   // radius, half height, rounding
const ball = (x, y, z, r, col) => add('ball', x, y, z, r, 0, 0, col);
const box = (x, y, z, a, b, c, col, e) => add('box', x, y, z, a, b, c, col, e);    // half sizes

const CAPS = [0xff6b4a, 0xf2477c, 0xffa62e, 0x2fb7a8, 0x8a5be0], STEM = 0xf3dcc0, WOOD = 0x8a5140, ROCK = 0x6d5a9c;
function mush(x, z, h, r, c, glow) {
  const t = min(.42, h * .3), s = max(.2, r * .2), col = CAPS[c % 5];
  if (h > 2 * t) cyl(x, (h - t) / 2, z, s, (h - t) / 2, .04, STEM);
  cyl(x, h - t, z, r, t, t * .8, col);
  if (glow) cur.lamps.push({ x: x + cur.ox, y: h - 2 * t - .4, z, r: s, col: new THREE.Color(col), power: r * 1.5 });
}
function log(x1, y1, z1, x2, y2, z2, r) {
  const d = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1), L = d.length();
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  cyl((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, r, L / 2, .06, WOOD, [e.x, e.y, e.z]);
}

/** A doorway that carries players to another place. */
function door(x, z, yaw, to, col, label) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const k of [-1, 1]) cyl(x + c * 1.25 * k, 1.35, z - s * 1.25 * k, .2, 1.35, .08, col);
  box(x, 2.85, z, 1.6, .18, .26, col, [0, yaw, 0]);
  cur.doors.push({ x: x + cur.ox, z, yaw, to, col, label });
}
const board = (x, z, w, yaw) => box(x, 1.3, z, w, .8, .06, WOOD, [0, yaw, 0]);

// ==== Fuse Tag: mushroom canyon ====
// Middle: great stump with a towering mushroom spiral
cyl(0, 1.2, 0, 4.2, 1.2, .25, WOOD);
cyl(0, 6, 0, .9, 4.6, .05, STEM); cyl(0, 10.2, 0, 5, .55, .45, CAPS[0]);
cur.lamps.push({ x: 0, y: 8.9, z: 0, r: .9, col: new THREE.Color(0xffa060), power: 10 });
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
  if (hyp(x, z - 18) < 7.5 || cur.prims.some(p => hyp(p.x - x, p.z - z) < min(p.br, 3.2) + 1.3)) continue;
  n % 3 ? mush(x, z, .7 + rnd() * 1.5, .7 + rnd() * .6, n, n % 4 === 1) : ball(x, .2, z, .6 + rnd() * .7, ROCK); n++;
}
const start = (bx) => { cyl(bx, .4, 16, .09, .4, .02, WOOD); board(-2.6, 14.9, 1.25, .5); board(4, 14.7, 1.05, -.5); door(0, 21.6, 0, HUB, 0x3f9fa8, 'Back to the hub'); };
start(.8);

// ==== The hub: a sunny cove to hang about in ====
cur = Z[HUB];
cyl(0, .35, 0, 2.1, .35, .2, CAPS[0]); cyl(0, .12, 0, 2.6, .12, .05, STEM);
door(-6.5, -6.5, .72, TAG, 0xff6b4a, 'Fuse Tag'); door(6.5, -6.5, -.72, MON, 0x5b4a9c, 'Be the Monster');
board(-3.6, 7.6, 1.25, .6); box(5.8, .95, 10.9, 1.02, .9, .06, 0x8a5be0, [0, DRESS.yaw, 0]); box(-6.6, .95, 9.6, 1, .9, .06, 0xf2477c, [0, BOOTH.yaw, 0]); board(3.6, 7.6, 1.25, -.6);
cyl(0, 4.4, -13, 1.2, 4.4, .1, WOOD); cyl(0, 9, -13, 4.6, .4, .35, 0x3fae7c); cyl(1.5, 10.6, -13.6, 2.6, .5, .45, 0x57c08a);
for (let i = 0; i < 9; i++) { const a = i * .9 + 1.2; cyl(Math.cos(a) * 2.2, .9 + i * .88, -13 + Math.sin(a) * 2.2, .85, .14, .1, CAPS[i % 5]); }
for (const s of [-1, 1]) { mush(s * 9.5, -12.5, 5.6, 2.2, s < 0 ? 2 : 3, true); log(s * 1, 7, -13, s * 8.6, 5.4, -12.6, .3); mush(s * 13, -8.6, 3.6, 1.6, 1); mush(s * 15, -4.6, 1.9, 1.4, 4); }
for (let i = 0; i < 7; i++) { const a = i * .898; mush(-11 + Math.cos(a) * 2.6, 5 + Math.sin(a) * 2.6, .55, .55, i); }  // seats round a fire
cyl(-11, .1, 5, .8, .1, .05, ROCK); cur.lamps.push({ x: 189, y: .2, z: 5, r: .3, col: rgb(0xff8a3a), power: 5 });
for (let i = 0; i < 8; i++) { // slap these to play a tune
  const a = -1.1 + i * .34, x = 7 + Math.cos(a) * 5, z = 4 + Math.sin(a) * 5, h = 1.5 - i * .1; cyl(x, h / 2, z, .22, h / 2, .08, CAPS[i % 5]); CHIMES.push(vec(x + 200, h / 2, z)); }
box(0, 1.02, -5, 2.08, 1.02, .06, WOOD); // the cosmetic wall
ball(-6, -2.6, 15.5, 4, 0x4fae8c); ball(8, -3, 14.5, 4.4, 0x4fae8c);

// ==== Be the Monster: three maps, all with the same starting corner ====
function lantern(x, z, h, step, col, turn) { // a lantern on a platform, with steps winding up to it
  cyl(x, h / 2 + .1, z, 1.7, h / 2 + .1, .1, col); const top = h + .2; cyl(x, top + .35, z, .07, .35, .02, WOOD);
  cur.lanterns.push(vec(x + cur.ox, top + .95, z)); cur.lamps.push({ x: x + cur.ox, y: top + .95, z, r: 0, col: rgb(0x6090ff), power: 2 });
  for (let k = 1, b = turn; k * 1.3 < h; k++, b += .9) step(x + Math.cos(b) * 2.7, z + Math.sin(b) * 2.7, k * 1.1);
}
function scatter(count, make) {
  for (let n = 0, tries = 0; n < count && tries < 900; tries++) {
    const a = rnd() * 6.283, r = 6 + rnd() * (cur.R - 8), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (hyp(x, z - 18) < 7 || hyp(x, z + 19) < 3 || cur.prims.some(p => hyp(p.x - cur.ox - x, p.z - z) < min(p.br, 3) + 1.3)) continue;
    make(x, z, n++);
  }
}
function corner(stone) { start(.8); cyl(-.6, .5, 15.4, .3, .5, .08, stone); box(-5.3, .95, 17.6, .95, .9, .06, WOOD, [0, MAPPAD.yaw, 0]); box(5.3, .95, 17.6, 1, .9, .06, WOOD, [0, KINDPAD.yaw, 0]); }

// Lantern Hollow: a mossy hollow at night
cur = Z[MON]; corner(ROCK);
cyl(0, 1.5, -2, 5, 1.5, .3, 0x4d5686); cyl(0, 5.5, -2, 1.1, 2.6, .1, 0x5c6796); cyl(0, 8.3, -2, 3.2, .35, .3, 0x2f8a86); cur.lamps.push({ x: 400, y: 7.4, z: -2, r: .9, col: rgb(0x58ffd8), power: 7 });
for (let i = 0; i < 6; i++) { const a = i * 1.05 + .5, r = 6.1 - i * .55; cyl(Math.cos(a) * r, .5 + i * 1.15, -2 + Math.sin(a) * r, 1, .5, .15, 0x5c6796); }
[[14, 6, 0], [9.5, -14, 3], [-9.5, -14, .6], [-15.5, .5, 4.2], [-9, 9, 1.4]].forEach(([x, z, h], i) => lantern(x, z, h, (a, b, t) => cyl(a, t / 2, b, .95, t / 2, .12, 0x4d5686), 0x5c6796, i * 1.7));
log(-14.2, 4.3, 0, -4, 2.9, -2, .32); log(8.5, 3.1, -12.8, 3, 2.9, -5, .32);
for (const [x, z, w, h, yaw] of [[7, 11, 2.2, 1.5, .4], [-4, 7.5, 2, 1.3, -.3], [6.5, 3.5, 1.8, 1.8, 1.2], [15, -5, 2.4, 1.6, 1.4], [-15, -8, 2.2, 1.7, .7], [0, -12, 2.6, 1.4, 0], [-14, 14, 1.8, 1.5, .8], [18, 1, 1.6, 2, .2]]) box(x, h, z, w, h, .4, 0x424b7a, [0, yaw, 0]);
scatter(16, (x, z, n) => n % 2 ? mush(x, z, 1 + rnd() * 2, .8 + rnd() * .6, 3 + n % 2, n % 4 === 1) : ball(x, .2, z, .7 + rnd() * .8, 0x4d5686));

// Shiver Bay: a frozen lake ringed with ice
cur = Z[3]; corner(0x7fa8d8);
const ICE = 0x9fd4ee, DEEP = 0x5f8fd0, SNOW = 0xeaf4fc;
cyl(0, .05, 0, 8.5, .05, .04, 0x8fdcec);
cyl(0, .9, -1, 3.4, .9, .3, ICE); cyl(.5, 2.7, -1.3, 2.1, .95, .3, SNOW); cyl(.7, 6, -1.4, .75, 2.6, .3, DEEP); cur.lamps.push({ x: 600.7, y: 3.9, z: -1.4, r: .7, col: rgb(0x70f0ff), power: 7 });
[[14.5, 5, 2.4], [8.5, -14.5, 0], [-9.5, -13, 3.6], [-16, 2, .5], [-7.5, 9.5, 1.5]].forEach(([x, z, h], i) => lantern(x, z, h, (a, b, t) => cyl(a, t / 2, b, 1, t / 2, .2, ICE), DEEP, i * 1.3 + .6));
for (const s of [-1, 1]) { box(s * 11, 1.5, -5.5, .6, 1.5, .6, DEEP, [0, .3, 0]); box(s * 11, 1.5, -2.3, .6, 1.5, .6, DEEP, [0, .1, 0]); box(s * 11, 3.3, -3.9, .8, .35, 2.6, SNOW); }
for (let i = 0; i < 9; i++) { const a = 5.1 + i * .22, r = 20.2; cyl(Math.cos(a) * r, .5 + i * .42, Math.sin(a) * r, 1.5, .5 + i * .42, .2, i % 2 ? ICE : SNOW); }
for (const [x, z, w, h, yaw] of [[5.5, 10.5, 2.2, 1.4, .3], [0, -9.5, 2.4, 1.5, .1], [16.5, -7, 2, 1.7, 1.2], [-13, 13, 2, 1.4, .8], [9, 1, 1.4, 1.3, 1.5]]) box(x, h, z, w, h, .45, DEEP, [0, yaw, 0]);
scatter(20, (x, z, n) => { if (n % 3 === 2) return ball(x, 0, z, .8 + rnd() * .7, SNOW); const h = 1.2 + rnd() * 1.4; cyl(x, h * .8, z, .45 + rnd() * .3, h, .2, n % 3 ? ICE : DEEP, [(rnd() - .5) * .7, 0, (rnd() - .5) * .7]); });

// The Big Attic: toys and boxes, and everyone the size of a mouse
cur = Z[4]; corner(0xd8b48a);
const CARD = 0xc09060, BLOCK = [0xe8584a, 0x3f8fd0, 0xf0b840, 0x5aa86a, 0x9a6ac0];
const books = (x, z, n, yaw) => { for (let i = 0; i < n; i++) box(x + Math.sin(i * 2.1) * .15, .22 + i * .44, z, 1.35, .22, .95, BLOCK[(i + n) % 5], [0, yaw + Math.sin(i * 1.7) * .25, 0]); };
box(0, 1.2, -2, 3.2, 1.2, 2.2, 0x7a4030); cyl(-1, 3, -2.2, 1.3, .6, .08, 0xf0b840); box(1.5, 3.2, -2, .8, .8, .8, BLOCK[0], [0, .4, 0]); cur.lamps.push({ x: 799, y: 4.4, z: -2.2, r: .35, col: rgb(0xffb060), power: 9 });
[[14.5, 4, 2.4], [9, -13.5, 3.4], [-8.5, -14.5, 0], [-15, -.5, 3.2], [-8, 9.5, 1.3]].forEach(([x, z, h], i) => lantern(x, z, h, (a, b, t) => box(a, t / 2, b, .95, t / 2, .95, BLOCK[(i + (t | 0)) % 5], [0, i + t, 0]), CARD, [.8, 2.3, 3.8, 2, 6.8][i]));
books(5.2, 1.5, 3, .5); books(-5.5, -1.5, 4, 1.2); books(3.5, -8, 2, .2); books(-14, 7, 3, 1.4); books(16, -4, 4, 1.5);
log(-5.5, 2, -1.5, -13.6, 3.3, -.8, .24); log(3.2, 2.5, -3.4, 8, 3.5, -12.2, .24); // giant pencils
for (const [x, z, w, h, d, yaw] of [[6, 10.5, 1.9, 1.3, 1.1, .3], [-14.5, 13.5, 1.7, 1.5, 1.4, .6], [17.5, 10, 1.5, 1.6, 1.3, .2], [0, -13, 2, 1.7, 1.2, .1], [-16, -8, 1.6, 1.2, 1.6, .5], [15, -11, 1.5, 1.8, 1.5, .9]]) box(x, h, z, w, h, d, CARD, [0, yaw, 0]);
const spool = (x, z) => { cyl(x, .15, z, 1, .15, .06, 0xe0c090); cyl(x, .8, z, .7, .6, .05, BLOCK[(x * 3 | 0) % 5 + 0] ?? BLOCK[1]); cyl(x, 1.45, z, 1, .15, .06, 0xe0c090); };
spool(10.5, 1); spool(-4, 5); spool(12, -8);
scatter(14, (x, z, n) => { const s = .5 + rnd() * .5; n % 4 === 3 ? ball(x, s, z, s, BLOCK[n % 5]) : box(x, s, z, s, s, s, BLOCK[n % 5], [0, rnd() * 3, 0]); });

/** Signed distance from a point to the nearest solid. */
export function sdf(x, y, z) {
  const Q = Z[zoneAt(x)], prims = Q.prims; let d = min(y, Q.R - hyp(x - Q.ox, z));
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
const cache = new Map();
function light(x, y, z, n) {
  const k = `${(x - cur.ox) * 50 | 0},${y * 50 | 0},${z * 50 | 0},${n.x * 9 | 0},${n.y * 9 | 0},${n.z * 9 | 0}`;
  let c = cache.get(k); if (c) return c;
  let ao = 0; for (const h of [.15, .5, 1.2]) ao += max(0, h - sdf(x + n.x * h, y + n.y * h, z + n.z * h)) / h;
  ao = max(.25, 1 - ao * .33);
  let s = max(0, n.dot(cur.sun));
  if (s > 0) for (let i = 0, t = .12; i < 16 && t < 16; i++) {
    const X = x + n.x * .05 + cur.sun.x * t, Y = y + n.y * .05 + cur.sun.y * t, W = z + n.z * .05 + cur.sun.z * t;
    if (hyp(X - cur.ox, W) > cur.R - .3) break;
    const d = sdf(X, Y, W); if (d < .02) { s = 0; break; } t += max(d, .15);
  }
  c = new THREE.Color().copy(cur.ambC).lerp(cur.bounceC, .5 - n.y * .5).multiplyScalar(ao * .85);
  c.r += cur.sunC.r * s * cur.sunPow; c.g += cur.sunC.g * s * cur.sunPow; c.b += cur.sunC.b * s * cur.sunPow;
  for (const l of cur.lamps) {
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
const flat = (g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.deleteAttribute('normal'); const c = rgb(hex), A = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < A.length; k += 3) c.toArray(A, k); g.setAttribute('color', new THREE.BufferAttribute(A, 3)); return g; };
export function buildPlace(k, scene) {
  const z = cur = Z[k], o = z.ox; z.ambC = rgb(z.amb); z.bounceC = rgb(z.bounce); z.sunC = rgb(z.sunCol);
  const parts = z.prims.map(p => bake(shape(p), p.col, vec(p.x, p.y, p.z)));
  parts.push(bake(new THREE.PlaneGeometry(z.R * 2 + 2, z.R * 2 + 2, 60, 60).rotateX(-Math.PI / 2).translate(o, 0, 0), z.ground, vec(o, -9, 0)));
  const cliff = new THREE.CylinderGeometry(z.R, z.R, 15, 80, 9, true).translate(0, 7.5, 0), q = cliff.attributes.position;
  for (let i = 0; i < q.count; i++) { const a = Math.round(Math.atan2(q.getZ(i), q.getX(i)) * 40), y = q.getY(i), m = 1 + .008 * (1 + Math.sin(a * 3.7 + y * 2.3)); q.setX(i, q.getX(i) * m); q.setZ(i, q.getZ(i) * m); }
  parts.push(bake(cliff.translate(o, 0, 0), z.wall, vec(o, 7.5, 0), true));
  for (const l of z.lamps) if (l.r) parts.push(flat(new THREE.SphereGeometry(l.r + .16, 10, 6).scale(1, .5, 1).translate(l.x, l.y + .35, l.z), l.col.clone().lerp(rgb(0xffffe0), .6)));
  if (z.far) for (let i = 0; i < 14; i++) { // far giants beyond the rim
    const a = i * .449 + rnd() * .2, r = 42 + rnd() * 26, h = 20 + rnd() * 20;
    parts.push(flat(mergeGeometries([new THREE.CylinderGeometry(1.2, 2, h, 8, 1), new THREE.SphereGeometry(6 + rnd() * 5, 14, 5, 0, 6.3, 0, 1.57).scale(1, .5, 1).translate(0, h / 2, 0)]).translate(o + Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r), z.far));
  }
  z.group.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const sky = new THREE.SphereGeometry(150, 32, 24), S = sky.attributes.position, A = new Float32Array(S.count * 3), v = vec(0, 0, 0), [lo, md, hi] = z.sky.map(rgb), c = rgb(0);
  for (let i = 0; i < S.count; i++) { v.fromBufferAttribute(S, i).normalize(); const y = max(0, v.y); y < .3 ? c.lerpColors(lo, md, y / .3) : c.lerpColors(md, hi, min(1, (y - .3) / .5)); c.toArray(A, i * 3); }
  sky.setAttribute('color', new THREE.BufferAttribute(A, 3));
  const dome = new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); dome.position.x = o; dome.renderOrder = -2; z.group.add(dome);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(k >= MON ? 8 : 11, 40), new THREE.MeshBasicMaterial({ color: z.disc, fog: false })); disc.position.copy(z.sun).multiplyScalar(140); disc.lookAt(0, 0, 0); disc.position.x += o; z.group.add(disc);
  z.group.visible = false; scene.add(z.group); cache.clear(); buildNodes(z);
}

// ---- Perches the other creatures hop between ----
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
function buildNodes(z0) {
  const { prims, ox, R, nodes, spawn } = z0;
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
  for (let x = -22; x <= 22; x += 2.2) for (let z = -22; z <= 22; z += 2.2) if (hyp(x, z) < R - 1.2) drop(x + ox, z);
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
  let start = 0, best = 1e9; list.forEach((p, i) => { const d = p.distanceTo(spawn); if (d < best) { best = d; start = i; } });
  const A = flood(out), B = flood(rev), id = new Map();
  list.forEach((p, i) => { if (A.has(i) && B.has(i)) { id.set(i, nodes.length); nodes.push({ p, out: [], rev: [], i }); } });
  for (const k of nodes) { k.out = out[k.i].filter(j => id.has(j)).map(j => id.get(j)); k.rev = rev[k.i].filter(j => id.has(j)).map(j => id.get(j)); }
}
export function nearest(nodes, p) { let b = 0, d = 1e9; nodes.forEach((n, i) => { const e = n.p.distanceToSquared(p); if (e < d) { d = e; b = i; } }); return b; }
/** The surface straight below a point. */
export function ground(p) { let y = p.y; for (let i = 0; i < 60; i++) { const d = sdf(p.x, y, p.z); if (d < .02) break; y -= d; } return new THREE.Vector3(p.x, y, p.z); }
/** Hop counts to (rev) or from (out) a perch. */
export function field(nodes, from, dir) {
  const f = new Array(nodes.length).fill(99), q = [from]; f[from] = 0;
  for (let i = 0; i < q.length; i++) for (const k of nodes[q[i]][dir]) if (f[k] === 99) { f[k] = f[q[i]] + 1; q.push(k); }
  return f;
}
