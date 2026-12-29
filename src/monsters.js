// The monsters: what each looks like and what its power does. The rules for the powers are in games.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, orb } from './cosmetics.js';

export const POUNCE = 0, GOO = 1, VANISH = 2, QUAKE = 3;
// cool: seconds between uses. last: how long it lasts. hide: colour of its arms.
// rest: seconds a computer-run one catches its breath after each leap, set so matches come out fair.
export const KINDS = [
  { name: 'Grumblemaw', power: 'Pounce', about: 'Leap far, the way you look', cool: 8, last: 1.5, rest: 1.5, hide: 0x4a2a66 },
  { name: 'Gloopus', power: 'Goo', about: 'Drop a puddle that slows people', cool: 9, last: 0, rest: 1, hide: 0x86c832 },
  { name: 'Hushwing', power: 'Vanish', about: 'Almost invisible for 5 seconds', cool: 15, last: 5, rest: 1.4, hide: 0x39407a },
  { name: 'Boomshell', power: 'Quake', about: 'Toss people, dim part-lit lanterns', cool: 13, last: 0, rest: 1.05, hide: 0x8a5a48 },
];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), up = V(0, 1, 0), one = V(1, 1, 1);
const spike = (r, h, p, dir, hex, n = 6) => paint(new THREE.ConeGeometry(r, h, n).applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize()), one)), hex);
const tube = (pts, r, hex) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 7), hex);

function grumblemaw() { // a shaggy heap, mostly mouth
  const fur = 0x4a2a66, g = [paint(orb(.62, 0, .12, .05, 1, 1.02, .9), fur), paint(orb(.42, 0, -.02, -.3, 1.05, .62, .7), 0x1c0a20), paint(orb(.24, 0, -.16, -.45, 1.1, .35, .8), 0xff4f6e)];
  for (let i = 0; i < 80; i++) { const y = 1 - 2 * (i + .5) / 80, a = i * 2.4, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z < -.5 && y < .5) continue; g.push(spike(.09, .26, V(d.x * .6, .12 + d.y * .6, .05 + d.z * .53), V(d.x, d.y - .7, d.z), i % 3 ? fur : 0x6a3f8c)); }
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) g.push(paint(new THREE.ConeGeometry(.045, .15, 6).rotateX(s > 0 ? Math.PI : 0).translate(i * .105, s * (.2 - i * i * .012) - .02, -.6 + i * i * .012), 0xfff0d0));
  for (const [x, y, r] of [[-.2, .46, .1], [.02, .56, .125], [.24, .44, .085]]) g.push(paint(orb(r, x, y, -.4), 0xd8ff5a), paint(orb(r * .45, x, y, -.4 - r * .8, .5, 1.3, .6), 0x1c0a20));
  for (const s of [-1, 1]) g.push(tube([V(s * .25, .6, 0), V(s * .5, .82, .05), V(s * .5, 1.12, 0), V(s * .3, 1.22, -.06)], .045, 0xe8d2a8), paint(orb(.17, s * .3, -.42, -.15, 1, .5, 1.4), 0x6a3f8c));
  return g;
}
function gloopus() { // a sagging pile of jelly with its eyes on stalks
  const jelly = 0x86c832, deep = 0x4f8f2a, g = [paint(orb(.62, 0, -.18, .05, 1.1, .55, 1), deep), paint(orb(.52, 0, .08, .03, 1, .85, .95), jelly), paint(orb(.36, .05, .42, .02, 1, .75, 1), 0xa4e04a)];
  for (let i = 0; i < 11; i++) { const a = i * .571, r = .5 + i % 3 * .06; g.push(paint(orb(.13, Math.cos(a) * r, -.34 + i % 2 * .05, .04 + Math.sin(a) * r, 1, .7 + i % 3 * .5, 1), i % 2 ? jelly : deep)); }
  g.push(paint(orb(.3, 0, .06, -.36, 1.15, .32, .6), 0x24401a), paint(orb(.13, .04, .0, -.5, 1.5, .4, .5), 0xff8ac0));
  for (const x of [-.2, -.02, .17]) g.push(paint(new THREE.BoxGeometry(.09, .09, .05).translate(x, .12, -.53), 0xf4ffe0));
  for (const [s, h] of [[-1, .98], [1, .84]]) g.push(tube([V(s * .14, .55, -.05), V(s * .26, .72, -.1), V(s * .22, h, -.14)], .045, jelly), paint(orb(.14, s * .22, h + .06, -.16), 0xfff6e0), paint(orb(.07, s * .2, h + .06, -.275), 0x24401a));
  for (const [x, y, z, r] of [[.38, .3, -.2, .06], [-.4, .15, -.18, .08], [.2, .62, .2, .07], [-.15, .68, .1, .05]]) g.push(paint(orb(r, x, y, z), 0xd2f58a));
  return g;
}
function hushwing() { // a moth folded up in its own wings
  const dusk = 0x39407a, pale = 0xb8c4f0, g = [paint(orb(.46, 0, .1, .05, .95, 1.35, .85), dusk), paint(orb(.4, 0, .5, -.04, 1.1, .85, .9), 0x4a5296), paint(orb(.3, 0, .02, -.2, .85, 1.3, .7), pale)];
  for (const s of [-1, 1]) {
    g.push(paint(orb(.62, 0, 0, 0, .5, 1.25, .14).rotateZ(s * .28).rotateY(s * .5).translate(s * .5, .1, .16), 0x2a2f60), paint(orb(.17, 0, 0, 0, 1, 1.1, .5).rotateY(s * .5).translate(s * .56, .3, .08), 0xe8b0ff), paint(orb(.08, 0, 0, 0, 1, 1.1, .6).rotateY(s * .5).translate(s * .57, .3, .0), 0x2a1840));
    g.push(paint(orb(.19, s * .18, .55, -.32, 1, 1, .55), 0xf6f8ff), paint(orb(.09, s * .16, .55, -.42, 1, 1, .5), 0x141833));
    for (let k = 0; k < 6; k++) { const u = k / 5; g.push(paint(orb(.075 - u * .03, s * (.18 + u * .36), .84 + u * .34 - u * u * .08, -.05, 1.6, .55, .5), k % 2 ? pale : dusk)); }
    g.push(paint(orb(.1, s * .16, -.44, -.12, 1, .5, 1.4), 0xb8906a));
  }
  g.push(spike(.055, .16, V(0, .42, -.42), V(0, -1, -.3), 0xe8b060)); for (let i = 0; i < 9; i++) g.push(paint(orb(.12, Math.cos(i * .7) * .3, .27, -.02 + Math.sin(i * .7) * .28, 1, .8, 1), pale));
  return g;
}
function boomshell() { // a walking drum of rock
  const rock = 0x8a5a48, dark = 0x5a3a38, hot = 0xffa030, g = [paint(new THREE.SphereGeometry(.68, 9, 5, 0, 6.2832, 0, 1.62).scale(1, .95, 1).translate(0, -.02, .1), rock), paint(new THREE.CylinderGeometry(.7, .62, .16, 9).translate(0, -.08, .1), dark), paint(orb(.5, 0, -.22, .06, 1, .5, 1), 0xd8a878)];
  for (let i = 0; i < 9; i++) { const a = i * .698 + .35; g.push(tube([.25, .7, 1.15].map(b => V(Math.cos(a + b * .2) * Math.cos(b) * .69, Math.sin(b) * .66 - .02, .1 + Math.sin(a + b * .2) * Math.cos(b) * .69)), .022, hot)); }
  for (const [x, y, z, r, h] of [[0, .72, .12, .14, .5], [.27, .58, .22, .11, .36], [-.28, .6, .18, .12, .4], [.05, .56, .45, .1, .32]]) g.push(spike(r, h, V(x, y, z), V(x, .8, z - .05), 0x58d8d0, 5));
  g.push(paint(orb(.3, 0, .06, -.56, 1.1, .8, .9), 0xc08868), paint(orb(.31, 0, -.08, -.6, 1.15, .45, .9), 0x9a6650));
  for (const s of [-1, 1]) g.push(paint(orb(.065, s * .14, .17, -.78), hot), paint(orb(.13, s * .15, .25, -.7, 1.2, .35, .8).rotateZ(-s * .1), dark), spike(.045, .17, V(s * .17, .02, -.84), V(s * .1, 1, -.1), 0xfff0d0), paint(orb(.2, s * .42, -.38, -.15, 1, .6, 1.2), dark));
  return g;
}
const made = []; export const beastGeo = k => made[k] ??= mergeGeometries([grumblemaw, gloopus, hushwing, boomshell][k]());
