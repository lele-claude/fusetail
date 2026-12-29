// Fusetails: big-eared, long-armed fluffballs with a lamp on the end of the tail.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, orb, wearGeo, NOTHING } from './cosmetics.js';
import { arc, clear, field, nearest, rnd, BODY } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const skin = new THREE.MeshLambertMaterial({ vertexColors: true });

export function makeHand(hex, side) {
  const c = new THREE.Color(hex), dark = c.clone().multiplyScalar(.45).getHex();
  const g = [paint(orb(.075, 0, 0, 0, 1, .7, 1.1), hex), paint(orb(.045, -side * .07, 0, .02, 1.2, .7, .8), hex), paint(orb(.05, 0, -.03, -.005, 1, .5, 1.1), dark)];
  for (let i = -1; i <= 1; i++) g.push(paint(orb(.032, i * .042, 0, -.085, 1, .8, 1.3), hex));
  return new THREE.Mesh(mergeGeometries(g), skin);
}
export function makeArm(hex) { return new THREE.Mesh(paint(new THREE.CylinderGeometry(.035, .055, 1, 8, 1).rotateX(Math.PI / 2), hex), skin); }
export function stretch(arm, a, b) { arm.position.lerpVectors(a, b, .5); arm.up.set(0, 1, .01); arm.lookAt(b); arm.scale.set(1, 1, Math.max(.01, a.distanceTo(b))); }

const darkMat = new THREE.MeshLambertMaterial({ color: 0x4a2a66 }), ghostMat = new THREE.MeshLambertMaterial({ color: 0xa8d8ff, transparent: true, opacity: .35, depthWrite: false });
export function dress(hand, arm, k) { hand.material = arm.material = k === 1 ? darkMat : k === 2 ? ghostMat : skin; hand.scale.setScalar(k === 1 ? 1.55 : 1); }
let beast; // the Grumblemaw: a shaggy heap, mostly mouth
function beastGeo() {
  if (beast) return beast; const fur = 0x4a2a66, g = [paint(orb(.62, 0, .12, .05, 1, 1.02, .9), fur), paint(orb(.42, 0, -.02, -.3, 1.05, .62, .7), 0x1c0a20), paint(orb(.24, 0, -.16, -.45, 1.1, .35, .8), 0xff4f6e)];
  const cone = (r, h, m, hex) => g.push(paint(new THREE.ConeGeometry(r, h, 6).applyMatrix4(m), hex)), up = V(0, 1, 0), qn = new THREE.Quaternion(), one = V(1, 1, 1), d = V();
  for (let i = 0; i < 80; i++) { const y = 1 - 2 * (i + .5) / 80, a = i * 2.4, r = Math.sqrt(1 - y * y); d.set(Math.cos(a) * r, y, Math.sin(a) * r); if (d.z < -.5 && y < .5) continue; const p = V(d.x * .6, .12 + d.y * .6, .05 + d.z * .53); d.y -= .7; qn.setFromUnitVectors(up, d.normalize()); cone(.09, .26, new THREE.Matrix4().compose(p, qn, one), i % 3 ? fur : 0x6a3f8c); }
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { qn.setFromEuler(new THREE.Euler(s > 0 ? Math.PI : 0, 0, 0)); cone(.045, .15, new THREE.Matrix4().compose(V(i * .105, s * (.2 - i * i * .012) - .02, -.6 + i * i * .012), qn, one), 0xfff0d0); }
  for (const [x, y, r] of [[-.2, .46, .1], [.02, .56, .125], [.24, .44, .085]]) { g.push(paint(orb(r, x, y, -.4), 0xd8ff5a), paint(orb(r * .45, x, y, -.4 - r * .8, .5, 1.3, .6), 0x1c0a20)); }
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V(s * .25, .6, 0), V(s * .5, .82, .05), V(s * .5, 1.12, 0), V(s * .3, 1.22, -.06)]); g.push(paint(new THREE.TubeGeometry(c, 10, .045, 6), 0xe8d2a8)); g.push(paint(orb(.17, s * .3, -.42, -.15, 1, .5, 1.4), 0x6a3f8c)); }
  return beast = mergeGeometries(g);
}

const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(.3, 'rgba(255,150,60,.55)'); g.addColorStop(1, 'rgba(255,90,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export const makeGlow = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));

const bubbleTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff4e0'; x.beginPath(); x.roundRect(8, 14, 112, 76, 34); x.fill(); x.beginPath(); x.moveTo(44, 84); x.lineTo(40, 118); x.lineTo(76, 86); x.fill(); x.fillStyle = '#3a1c4a'; for (const i of [38, 64, 90]) { x.beginPath(); x.arc(i, 52, 9, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

function furGeo(hex) {
    const cream = 0xffe8c8, dark = 0x2a1838, light = new THREE.Color(hex).lerp(new THREE.Color(0xffffff), .35).getHex();
    const tail = new THREE.CatmullRomCurve3([V(0, -.18, .28), V(0, -.1, .55), V(0, .25, .72), V(0, .6, .6), V(0, .72, .42)]);
    const g = [paint(orb(.36, 0, -.08, 0, 1, 1.05, .92), hex), paint(orb(.27, 0, -.13, -.13, .95, 1, .85), cream), paint(orb(.27, 0, .24, -.06, 1.12, .9, 1), hex),
      paint(orb(.1, 0, .17, -.31, 1.2, .8, .8), cream), paint(orb(.035, 0, .215, -.395), dark), paint(new THREE.TubeGeometry(tail, 14, .045, 7), hex)];
    for (const s of [-1, 1]) {
      g.push(paint(orb(.08, s * .13, .3, -.27), 0xffffff), paint(orb(.05, s * .125, .305, -.325), dark), paint(orb(.016, s * .11, .33, -.372), 0xffffff));
      g.push(paint(orb(.2, 0, .2, 0, .55, 1.25, .28).rotateZ(-s * .75).translate(s * .2, .35, 0), hex), paint(orb(.14, 0, .2, -.045, .5, 1.2, .2).rotateZ(-s * .75).translate(s * .2, .36, 0), light));
      g.push(paint(orb(.11, s * .19, -.42, -.12, 1, .6, 1.5), hex));
    }
    return mergeGeometries(g);
}

export class Critter {
  /** w: which item is on the head, face and body, or -1 */
  wear(w = NOTHING) {
    this.worn ??= [null, null, null]; w.forEach((i, s) => { const m = this.worn[s]; if ((m?.userData.i ?? -1) === i) return; if (m) this.body.remove(m); this.worn[s] = null; if (i >= 0) { const n = this.worn[s] = new THREE.Mesh(wearGeo(i), skin); n.userData.i = i; n.visible = !this.look; this.body.add(n); } }); this.lift = w[0] >= 0 ? .2 : 0; if (this.tag) this.tag.position.y = .86 + this.lift; this.bubble.position.y = 1.05 + this.lift;
  }
  recolour(hex) {
    if (hex === this.hex) return; this.hex = hex; const swap = (m, g) => { m.geometry.dispose(); m.geometry = g; };
    swap(this.body, furGeo(hex)); for (const h of this.hands) { swap(h.h, makeHand(hex, h.s).geometry); swap(h.a, makeArm(hex).geometry); }
  }
  constructor(scene, hex, nodes, at) {
    this.hex = hex;
    this.nodes = nodes; this.at = at; this.pos = nodes[at].p.clone(); this.from = this.pos.clone(); this.to = this.pos.clone();
    this.t = 1; this.dur = 1; this.wait = rnd(); this.yaw = rnd() * 6; this.age = rnd() * 9; this.next = at; this.lunge = false;
    this.root = new THREE.Group(); this.body = new THREE.Mesh(furGeo(hex), skin); this.root.add(this.body);
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 8), new THREE.MeshBasicMaterial({ color: 0x7fd8d0 })); this.bulb.position.set(0, .72, .4); this.body.add(this.bulb);
    this.glow = makeGlow(); this.glow.scale.setScalar(1.5); this.glow.position.copy(this.bulb.position); this.glow.visible = false; this.body.add(this.glow);
    this.hands = [-1, 1].map(s => { const h = makeHand(hex, s), a = makeArm(hex); this.root.add(h, a); return { s, h, a, p: V(s * .5, -.45, -.2), sh: V(s * .28, .05, -.03) }; });
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, fog: false })); this.bubble.scale.setScalar(.34); this.bubble.position.set(0, 1.05, 0); this.bubble.visible = false; this.root.add(this.bubble);
    this.hopId = 0; scene.add(this.root);
  }
  /** 0 ordinary, 1 the monster, 2 a caught ghost */
  setLook(k) {
    if (k === this.look) return; this.look = k; if (k === 1 && !this.beast) { this.beast = new THREE.Mesh(beastGeo(), skin); this.root.add(this.beast); }
    this.body.visible = k !== 1; if (this.beast) this.beast.visible = k === 1; this.body.material = k === 2 ? ghostMat : skin; this.bulb.visible = k === 0; this.worn?.forEach(m => m && (m.visible = !k));
    for (const h of this.hands) dress(h.h, h.a, k);
  }
  setTag(text) {
    if (text === this.tagText) return; this.tagText = text; if (!text) { if (this.tag) this.tag.visible = false; return; }
    if (!this.tag) { this.tagC = document.createElement('canvas'); this.tagC.width = 384; this.tagC.height = 72; this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(this.tagC), fog: false })); this.tag.material.map.colorSpace = THREE.SRGBColorSpace; this.tag.scale.set(.96, .18, 1); this.tag.position.y = .86 + (this.lift || 0); this.root.add(this.tag); }
    const x = this.tagC.getContext('2d'); x.clearRect(0, 0, 384, 72); x.font = '800 44px "Trebuchet MS",system-ui,sans-serif'; x.textAlign = 'center'; const w = Math.min(380, x.measureText(text).width + 40); x.fillStyle = '#2a1c4d'; x.beginPath(); x.roundRect(192 - w / 2, 4, w, 64, 32); x.fill(); x.fillStyle = '#fff4e0'; x.fillText(text, 192, 52, 350); this.tag.material.map.needsUpdate = true; this.tag.visible = true;
  }
  put(i) { this.at = i; this.pos.copy(this.nodes[i].p); this.from.copy(this.pos); this.to.copy(this.pos); this.hop(this.nodes[i].p, i, 9); }
  setLit(on) { this.glow.visible = on; this.bulb.material.color.setHex(on ? 0xfff0b0 : 0x7fd8d0); this.bulb.scale.setScalar(on ? 1.5 : 1); }
  hop(to, node, speed) { this.hopId++; this.from.copy(this.pos); this.to.copy(to); this.t = 0; this.next = node; this.lunge = node < 0; this.dur = Math.max(.32, this.from.distanceTo(to) / speed); }
  /** goal: {chase:Vector3} | {flee:Vector3} | {} */
  think(goal) {
    const nodes = this.nodes;
    if (this.lunge) { // after a pounce, drop to the closest perch
      this.lunge = false; const i = nearest(nodes, this.pos); this.hop(nodes[i].p, i, 6); return;
    }
    const n = nodes[this.at]; let best = n.out[0], score = 1e9;
    if (goal.chase) {
      if (this.pos.distanceTo(goal.chase) < 4 && goal.chase.y > BODY * .6 && clear(this.pos, goal.chase)) { this.hop(goal.chase, -1, 6.2); return; }
      const f = field(nodes, nearest(nodes, goal.chase), 'rev');
      for (const k of n.out) { const s = f[k] * 3 + nodes[k].p.distanceTo(goal.chase) * .3 + rnd(); if (s < score) { score = s; best = k; } }
    } else if (goal.flee && this.pos.distanceTo(goal.flee) < (goal.near ?? 11)) {
      const f = field(nodes, nearest(nodes, goal.flee), 'out');
      for (const k of n.out) { const s = -f[k] * 2 - nodes[k].p.distanceTo(goal.flee) * .5 - Math.min(4, nodes[k].out.length) * .4 + rnd() * 3; if (s < score) { score = s; best = k; } }
    } else if (goal.seek) {
      if (this.pos.distanceTo(goal.seek) < 1.7) { this.wait = .6; return; }
      const f = field(nodes, nearest(nodes, goal.seek), 'rev');
      for (const k of n.out) { const s = f[k] * 3 + nodes[k].p.distanceTo(goal.seek) * .4 + rnd(); if (s < score) { score = s; best = k; } }
    } else best = n.out[rnd() * n.out.length | 0];
    this.hop(nodes[best].p, best, goal.chase ? 6.2 : goal.flee ? 5.6 : 4.2);
  }
  /** A friend's body: pose is head x y z, head turn (4), then x y z and turn for each hand. */
  follow(dt, a, snap) {
    const k = snap ? 1 : 1 - Math.exp(-14 * dt); this.age += dt; this.t = 1;
    q.set(a[0], a[1] - .28, a[2]); if (this.pos.distanceTo(q) > 4) this.pos.copy(q); else this.pos.lerp(q, k);
    rot.set(a[3], a[4], a[5], a[6]); eul.setFromQuaternion(rot, 'YXZ'); let d = (eul.y - this.yaw) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; this.yaw += d * k;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; this.body.rotation.x = eul.x * .5; this.body.scale.set(1, 1, 1);
    inv.setFromAxisAngle(t.set(0, 1, 0), -this.yaw);
    this.hands.forEach((h, i) => { const o = 7 + i * 7; t.set(a[o], a[o + 1], a[o + 2]).sub(this.pos).applyQuaternion(inv).clampLength(0, 1.6); h.p.lerp(t, k); h.h.position.copy(h.p); h.h.quaternion.set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]).premultiply(inv); stretchLocal(h.a, h.sh, h.p); });
  }
  /** Back to a computer-controlled creature, starting with a drop to the nearest perch. */
  free() { this.t = 1; this.lunge = true; this.wait = .3; this.hands.forEach(h => h.h.quaternion.identity()); this.bubble.visible = false; }
  pack() { const r = v => Math.round(v * 100) / 100; return [this.hopId, ...this.from.toArray().map(r), ...this.to.toArray().map(r), r(this.dur), r(this.t)]; }
  unpack(a) { if (a[0] === this.netHop) return; this.netHop = a[0]; this.from.set(a[1], a[2], a[3]); this.to.set(a[4], a[5], a[6]); this.dur = Math.max(.1, a[7]); this.t = Math.min(.999, Math.max(0, a[8])); this.next = -1; this.lunge = false; }
  update(dt, goal, frozen, onLand) {
    this.age += dt;
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.dur); arc(this.from, this.to, this.t, this.pos);
      const a = Math.atan2(this.from.x - this.to.x, this.from.z - this.to.z); let d = (a - this.yaw) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; this.yaw += d * Math.min(1, dt * 12);
      if (this.t === 1) { if (this.next >= 0) this.at = this.next; this.wait = this.lunge ? .1 : goal.chase ? .12 + (goal.rest || 0) + rnd() * .3 : goal.flee ? .25 + rnd() * .6 : .8 + rnd() * 2.2; onLand(this); }
    } else if (!frozen && (this.wait -= dt) <= 0) this.think(goal);
    const air = this.t < 1, u = this.t, breathe = Math.sin(this.age * 4) * .02;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    const sq = air ? 1 + .12 * Math.sin(u * Math.PI) : 1 + breathe - Math.max(0, .12 - Math.max(0, this.age - this.landed) * .5);
    if (!air && this.wasAir) this.landed = this.age; this.wasAir = air; this.landed ??= 0;
    this.body.scale.set(2 - sq, sq, 2 - sq); this.body.rotation.x = air ? -.45 * Math.cos(u * Math.PI) : 0; if (this.beast) { this.beast.scale.copy(this.body.scale); this.beast.rotation.x = this.body.rotation.x * .5; }
    for (const h of this.hands) {
      if (air) t.set(h.s * .4, u < .4 ? -.4 : .15 - u * .5, u < .4 ? .35 : -.55); else t.set(h.s * .48, -.45, -.22);
      h.p.lerp(t, Math.min(1, dt * 14)); h.h.position.copy(h.p); stretchLocal(h.a, h.sh, h.p);
    }
  }
}
const t = V(), q = V(), Z = V(0, 0, 1), rot = new THREE.Quaternion(), inv = new THREE.Quaternion(), eul = new THREE.Euler();
function stretchLocal(a, s, e) { a.position.lerpVectors(s, e, .5); q.subVectors(e, s); const L = q.length(); a.quaternion.setFromUnitVectors(Z, q.divideScalar(L)); a.scale.set(1, 1, L); }
