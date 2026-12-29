// Things to wear, bought with coins. Only ever add to the end of ITEMS: saved purchases use the position in the list.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const paint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(hex), A = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < A.length; i += 3) c.toArray(A, i); g.setAttribute('color', new THREE.BufferAttribute(A, 3)); return g; };
export const orb = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z);
const tube = (a, b, h, y, n = 18) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, -.06), ring = (r, t, x, y, z) => new THREE.TorusGeometry(r, t, 8, 22).translate(x, y, z);
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i * Math.PI * 2 / n, i)).flat();
const star = (r, x, y, z, hex) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r * .5 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return paint(new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: false }).translate(x, y, z), hex); };

export const SLOTS_WORN = 3; // 0 head, 1 face, 2 body
export const ITEMS = [
  { name: 'Party cone', cost: 100, slot: 0, make: () => [paint(tube(.005, .15, .34, .6), 0xf2477c), paint(orb(.05, 0, .78, -.06), 0xffe066), ...around(6, (a, i) => paint(orb(.022, Math.cos(a) * .1, .52 + i % 2 * .09, -.06 + Math.sin(a) * .1), 0x3fc4b4))] },
  { name: 'Flower ring', cost: 200, slot: 0, make: () => around(9, (a, i) => { const x = Math.cos(a) * .2, z = -.06 + Math.sin(a) * .2; return [paint(orb(.055, x, .43, z, 1.15, .6, 1.15), [0xf58ab8, 0xfff4e0, 0xb08af5][i % 3]), paint(orb(.028, x, .465, z), 0xffc64a)]; }) },
  { name: 'Top hat', cost: 300, slot: 0, make: () => [paint(tube(.26, .26, .03, .455), 0x2a2238), paint(tube(.18, .16, .3, .61), 0x2a2238), paint(tube(.17, .168, .06, .5), 0xff6b4a)] },
  { name: 'Toadstool', cost: 300, slot: 0, make: () => [paint(new THREE.SphereGeometry(.3, 18, 8, 0, 6.2832, 0, 1.5708).scale(1, .75, 1).translate(0, .47, -.06), 0x2fb7a8), paint(tube(.29, .22, .04, .455), 0xfff0d8), ...around(6, (a, i) => { const e = i % 2 ? .5 : 1; return paint(orb(.045, Math.cos(a) * Math.cos(e) * .29, .47 + Math.sin(e) * .215, -.06 + Math.sin(a) * Math.cos(e) * .29, 1, .7, 1), 0xfff0d8); })] },
  { name: 'Whirly cap', cost: 400, slot: 0, make: () => [paint(new THREE.SphereGeometry(.21, 16, 8, 0, 6.2832, 0, 1.5708).translate(0, .43, -.06), 0x4a90f0), paint(tube(.215, .215, .035, .44), 0xffc64a), paint(tube(.012, .012, .1, .68), 0x3a2a48), paint(orb(.17, .16, .73, -.06, 1, .08, .3), 0xff5a5a), paint(orb(.17, -.16, .73, -.06, 1, .08, .3), 0xb7d84a)] },
  { name: 'Gold crown', cost: 1000, slot: 0, make: () => [paint(tube(.2, .18, .1, .5), 0xffc62e), ...around(7, (a, i) => { const x = Math.cos(a) * .185, z = -.06 + Math.sin(a) * .185; return [paint(new THREE.ConeGeometry(.055, .15, 5).translate(x, .61, z), 0xffc62e), paint(orb(.028, x * 1.06, .505, -.06 + Math.sin(a) * .2), [0xe8433f, 0x4a90f0, 0x5cb85c][i % 3])]; })] },
  { name: 'Round specs', cost: 100, slot: 1, make: () => [-1, 1].flatMap(s => [paint(ring(.098, .015, s * .125, .305, -.375), 0x3a2a48), paint(new THREE.CylinderGeometry(.011, .011, .24, 6).rotateX(Math.PI / 2).translate(s * .235, .32, -.26), 0x3a2a48)]).concat(paint(new THREE.BoxGeometry(.05, .018, .018).translate(0, .31, -.38), 0x3a2a48)) },
  { name: 'Moustache', cost: 200, slot: 1, make: () => [-1, 1].flatMap(s => [paint(orb(.06, s * .055, .135, -.4, 1.2, .65, .5), 0x5a3420), paint(orb(.045, s * .13, .15, -.37, 1.3, .55, .5), 0x5a3420), paint(orb(.026, s * .19, .185, -.34), 0x5a3420)]) },
  { name: 'Star shades', cost: 300, slot: 1, make: () => [star(.15, -.13, .3, -.41, 0xff4f8e), star(.15, .13, .3, -.41, 0xff4f8e), star(.09, -.13, .3, -.42, 0x40204a), star(.09, .13, .3, -.42, 0x40204a), paint(new THREE.BoxGeometry(.08, .02, .02).translate(0, .31, -.4), 0xff4f8e)] },
  { name: 'Snug scarf', cost: 200, slot: 2, make: () => [paint(ring(.27, .07, 0, 0, 0).rotateX(Math.PI / 2).translate(0, .06, -.03), 0xe8433f), paint(new THREE.BoxGeometry(.13, .3, .05).rotateZ(.12).translate(.13, -.1, -.33), 0xe8433f), paint(new THREE.BoxGeometry(.135, .05, .055).rotateZ(.12).translate(.145, -.2, -.33), 0xfff4e0)] },
  { name: 'Hero cape', cost: 500, slot: 2, make: () => [paint(new THREE.CylinderGeometry(.33, .52, .72, 16, 3, true, -1.15, 2.3).scale(1, 1, .85).translate(0, -.2, .06), 0x6a4ae0), paint(new THREE.CylinderGeometry(.325, .51, .72, 16, 3, true, -1.15, 2.3).scale(-1, 1, .85).translate(0, -.2, .06), 0xffc64a), paint(ring(.29, .03, 0, 0, 0).rotateX(Math.PI / 2).translate(0, .13, -.01), 0xffc64a)] },
  { name: 'Moth wings', cost: 800, slot: 2, make: () => [-1, 1].flatMap(s => [paint(orb(.36, 0, 0, 0, 1, .62, .06).rotateZ(s * .55).translate(s * .5, .22, .34), 0x8fe0d0), paint(orb(.2, 0, 0, 0, 1, .6, .07).rotateZ(s * .55).translate(s * .55, .25, .34), 0xf58ab8), paint(orb(.25, 0, 0, 0, 1, .65, .06).rotateZ(-s * .5).translate(s * .42, -.2, .34), 0x5fb8d8), paint(orb(.07, s * .6, .28, .34, 1, 1, .4), 0xfff4e0)]) },
];
const made = []; export const wearGeo = i => made[i] ??= mergeGeometries(ITEMS[i].make());
export const NOTHING = [-1, -1, -1];
/** Tidy a worn list from storage or another player. */
export const goodWear = w => NOTHING.map((_, s) => Array.isArray(w) && Number.isInteger(w[s]) && ITEMS[w[s]]?.slot === s ? w[s] : -1);
