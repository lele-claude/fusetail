// Arm movement: a hand that meets a surface sticks there, and the body is moved instead.
import * as THREE from 'three';
import { sdf, normal } from './world.js';

const GRAVITY = 9, HAND_R = .06, REACH = 1.2, BOOST = 1.35, TOP_SPEED = 7.5, WALL_GRIP = 1.6;
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const n = V(), t1 = V(), t2 = V(), step = V(), total = V(), prev = V();

export class Player {
  constructor(rig) {
    this.rig = rig; this.vel = V(); this.head = V(); this.headLocal = V().set(0, 1.5, 0); this.hist = []; this.held = false;
    this.hands = [0, 1].map(() => ({ local: V(), target: V(), pos: V(), push: V(), on: false, live: false, speed: 0 }));
    this.onTouch = () => {}; this.placed = false; this.home = V(); this.boost = BOOST; this.top = TOP_SPEED; this.locked = false;
  }
  world(l, out) { return out.copy(l).applyAxisAngle(UP, this.rig.rotation.y).add(this.rig.position); }
  /** Put the head at the start point, whatever the player's real height or place in the room. */
  spawn() {
    this.rig.position.set(0, 0, 0); this.world(this.headLocal, this.head);
    this.rig.position.copy(this.home).sub(this.head); this.vel.set(0, 0, 0); this.letGo(); this.placed = true;
  }
  letGo() { this.held = false; this.hist.length = 0; for (const h of this.hands) { h.on = false; this.aim(h); h.pos.copy(h.target); } this.world(this.headLocal, this.head); }
  aim(h) { this.world(h.local, h.target); this.world(this.headLocal, t1); t2.subVectors(h.target, t1).clampLength(0, REACH); h.target.addVectors(t1, t2); }
  turn(a) {
    this.world(this.headLocal, this.head); this.rig.rotation.y += a;
    this.world(this.headLocal, t1); this.rig.position.add(t2.subVectors(this.head, t1));
    this.vel.applyAxisAngle(UP, a); this.letGo();
  }
  collide(dt) {
    for (const [dy, r] of [[0, .2], [-.33, .22]]) {
      this.world(this.headLocal, this.head);
      const x = this.head.x, y = this.head.y + dy, z = this.head.z, d = sdf(x, y, z);
      if (d >= r) continue;
      normal(x, y, z, n); this.rig.position.addScaledVector(n, r - d);
      const into = this.vel.dot(n); if (into < 0) this.vel.addScaledVector(n, -into);
      if (n.y > .5) { const k = Math.exp(-5 * dt); this.vel.x *= k; this.vel.z *= k; }
    }
  }
  touch(h, i) {
    h.push.set(0, 0, 0); if (!h.live) { h.on = false; return; }
    const T = h.target, was = h.on;
    if (h.on) {
      const d = sdf(T.x, T.y, T.z);
      if (d > HAND_R + .012 || h.pos.distanceTo(T) > .5) { h.on = false; if (d > HAND_R) { h.pos.copy(T); return; } }
    }
    if (!h.on) { // sweep from the last place so a fast slap cannot pass through
      t1.copy(h.pos); const L = t1.distanceTo(T), k = Math.min(60, Math.max(1, Math.ceil(L / .04)));
      let hit = L > 2.4 ? false : null;
      if (hit === null) for (let s = 1; s <= k; s++) { t2.lerpVectors(t1, T, s / k); if (sdf(t2.x, t2.y, t2.z) < HAND_R) { hit = true; break; } }
      if (!hit) { h.pos.copy(T); return; }
      this.settle(t2); h.pos.copy(t2); h.on = true;
    }
    normal(h.pos.x, h.pos.y, h.pos.z, n);
    h.push.subVectors(h.pos, T);
    if (n.y < .45) { // steep: grip only as well as the hand is pressed in, else slide
      const press = Math.max(0, h.push.dot(n)); t1.copy(h.push).addScaledVector(n, -h.push.dot(n));
      const slip = t1.length() - press * WALL_GRIP - .0005;
      if (slip > 0) { h.pos.addScaledVector(t1.normalize(), -slip); this.settle(h.pos); h.push.subVectors(h.pos, T); }
    }
    if (!was) this.onTouch(i, h);
  }
  settle(p) { for (let k = 0; k < 3; k++) { const d = sdf(p.x, p.y, p.z); if (Math.abs(d - HAND_R) < .001) break; normal(p.x, p.y, p.z, t1); p.addScaledVector(t1, HAND_R - d); } }
  update(dt) {
    if (this.locked) { this.vel.set(0, 0, 0); for (const h of this.hands) { h.on = false; this.aim(h); h.pos.copy(h.target); } this.held = false; this.world(this.headLocal, this.head); return; }
    prev.copy(this.rig.position);
    this.vel.y -= GRAVITY * dt; total.copy(this.vel).multiplyScalar(dt);
    let count = 0;
    this.hands.forEach((h, i) => { this.aim(h); h.target.add(total); this.touch(h, i); if (h.on) count++; });
    if (count) { step.set(0, 0, 0); for (const h of this.hands) if (h.on) step.add(h.push); total.addScaledVector(step, 1 / count); }
    const L = total.length(), k = Math.min(40, Math.max(1, Math.ceil(L / .1)));
    for (let s = 0; s < k; s++) { this.rig.position.addScaledVector(total, 1 / k); this.collide(dt / k); }
    if (count) {
      if (!this.held) this.hist.length = 0;
      this.hist.push(t1.subVectors(this.rig.position, prev).divideScalar(dt).clone()); if (this.hist.length > 5) this.hist.shift();
      this.vel.set(0, 0, 0);
    } else if (this.held) {
      for (const v of this.hist) this.vel.addScaledVector(v, 1 / this.hist.length);
      this.vel.multiplyScalar(this.vel.length() > .6 ? this.boost : 1).clampLength(0, this.top); this.hist.length = 0;
    }
    this.held = count > 0;
    for (const h of this.hands) if (!h.on) { this.aim(h); if (sdf(h.target.x, h.target.y, h.target.z) > HAND_R) h.pos.copy(h.target); }
    this.world(this.headLocal, this.head);
    if (this.head.y < -4 || !isFinite(this.head.y)) this.spawn();
  }
}
