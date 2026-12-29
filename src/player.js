// Arm movement: a hand that meets a surface sticks there, and the body is moved instead.
// Real arms slow down before they leave the ground, so once a push fades the body flies on at the push's best speed.
import * as THREE from 'three';
import { sdf, normal } from './world.js';

export const BOOST = 1.65, TOP_SPEED = 8.5;
const GRAVITY = 9, HAND_R = .06, REACH = 1.2, LAUNCH = .9, CARRY = .55, FADE = .4, TOP_RISE = 5.6, WALL_GRIP = 1.6;
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const n = V(), t1 = V(), t2 = V(), step = V(), total = V(), prev = V(), best = V(), avg = V(), face = V();

export class Player {
  constructor(rig) {
    this.rig = rig; this.vel = V(); this.head = V(); this.headLocal = V().set(0, 1.5, 0); this.hist = []; this.held = false; this.clock = 0; this.since = 0; this.carry = V(); this.free = 0;
    this.hands = [0, 1].map(() => ({ local: V(), target: V(), pos: V(), push: V(), on: false, n: V(), was: V(), move: V(), live: false, speed: 0 }));
    this.onTouch = () => {}; this.placed = false; this.home = V(); this.boost = BOOST; this.top = TOP_SPEED; this.locked = false; this.drag = 1;
  }
  world(l, out) { return out.copy(l).applyAxisAngle(UP, this.rig.rotation.y).add(this.rig.position); }
  /** Put the head at the start point, whatever the player's real height or place in the room. */
  spawn() {
    this.rig.position.set(0, 0, 0); this.world(this.headLocal, this.head);
    this.rig.position.copy(this.home).sub(this.head); this.vel.set(0, 0, 0); this.letGo(); this.placed = true;
  }
  /** Thrown through the air, whatever the hands are holding. */
  fling(v) { this.letGo(); this.vel.copy(v); for (const h of this.hands) h.loose = this.clock + .3; }
  letGo() { this.held = false; for (const h of this.hands) h.was.copy(h.local).applyAxisAngle(UP, this.rig.rotation.y); this.hist.length = 0; for (const h of this.hands) { h.on = false; this.aim(h); h.pos.copy(h.target); } this.world(this.headLocal, this.head); }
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
    if (h.loose) { // just launched: this hand lets go until it lifts off, or a new push begins
      const d = sdf(T.x, T.y, T.z); if (d > HAND_R + .012 || this.clock > h.loose) h.loose = 0; else { h.pos.copy(T); if (d < HAND_R) this.settle(h.pos); return; }
    }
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
    h.n.copy(n); h.push.subVectors(h.pos, T);
    if (n.y < .45) { // steep: grip only as well as the hand is pressed in, else slide
      const press = Math.max(0, h.push.dot(n)); t1.copy(h.push).addScaledVector(n, -h.push.dot(n));
      const slip = t1.length() - press * WALL_GRIP - .0005;
      if (slip > 0) { h.pos.addScaledVector(t1.normalize(), -slip); this.settle(h.pos); h.push.subVectors(h.pos, T); }
    }
    if (!was) this.onTouch(i, h);
  }
  settle(p) { for (let k = 0; k < 3; k++) { const d = sdf(p.x, p.y, p.z); if (Math.abs(d - HAND_R) < .001) break; normal(p.x, p.y, p.z, t1); p.addScaledVector(t1, HAND_R - d); } }
  /** avg: the push's speed right now. best: its strongest sideways speed, and its strongest upward speed less what gravity has since taken. */
  pushSpeed() {
    const H = this.hist; best.set(0, 0, 0);
    for (let e = 0; e < H.length; e++) {
      let time = 0; avg.set(0, 0, 0); for (let k = e; k >= 0 && time < .035; k--) { avg.addScaledVector(H[k].v, H[k].dt); time += H[k].dt; } avg.divideScalar(time);
      if (Math.hypot(avg.x, avg.z) > Math.hypot(best.x, best.z)) { best.x = avg.x; best.z = avg.z; }
      best.y = Math.max(best.y, avg.y - GRAVITY * (this.clock - H[e].t));
    }
    if (best.y <= 0) best.y = Math.min(0, avg.y);
    return avg.length();
  }
  launch() {
    const s = best.length(); this.vel.copy(best); this.hist.length = 0; if (s < .6) return;
    this.vel.multiplyScalar(this.boost * this.drag); if (this.vel.y > 0) this.vel.y *= 1 - .4 * Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 5); // running strides stay low
    // a quick push while already moving adds to the speed instead of replacing it
    if (this.clock - this.since < .4 && this.vel.x * this.carry.x + this.vel.z * this.carry.z > 0) this.vel.addScaledVector(this.carry, CARRY);
    this.vel.clampLength(0, this.top * this.drag); this.vel.y = Math.min(this.vel.y, TOP_RISE * this.top / TOP_SPEED);
  }
  update(dt) {
    if (this.locked) { this.vel.set(0, 0, 0); for (const h of this.hands) { h.on = false; this.aim(h); h.pos.copy(h.target); } this.held = false; this.world(this.headLocal, this.head); return; }
    this.clock += dt; prev.copy(this.rig.position);
    this.vel.y -= GRAVITY * dt; total.copy(this.vel).multiplyScalar(dt); t2.copy(this.vel); const inX = t2.x, inZ = t2.z;
    // how each hand moves relative to the player: this, not the body's jolts on landing, is what counts as a push
    for (const h of this.hands) { t1.copy(h.local).applyAxisAngle(UP, this.rig.rotation.y); h.move.subVectors(t1, h.was).divideScalar(dt).clampLength(0, 9); h.was.copy(t1); }
    let count = 0;
    this.hands.forEach((h, i) => { this.aim(h); h.target.add(total); this.touch(h, i); if (h.on) count++; });
    if (count) { step.set(0, 0, 0); for (const h of this.hands) if (h.on) step.add(h.push); total.addScaledVector(step, 1 / count); }
    const L = total.length(), k = Math.min(40, Math.max(1, Math.ceil(L / .1)));
    for (let s = 0; s < k; s++) { this.rig.position.addScaledVector(total, 1 / k); this.collide(dt / k); }
    if (count) {
      if (!this.held) { this.hist.length = 0; this.since = this.clock; this.carry.set(inX, 0, inZ); this.pushing = false; this.least = 1e9; }
      this.hist.push({ t: this.clock, dt, v: this.hands.reduce((v, h) => h.on ? v.addScaledVector(h.move, -1 / count) : v, V()) });
      while (this.hist.length > 2 && this.clock - this.hist[0].t > .22) this.hist.shift();
      this.vel.set(0, 0, 0);
      let now = this.pushSpeed();
      if (!this.pushing) { // a hand being planted only slows down; a push speeds up, or drives downwards
        if ((avg.y > .75 * now && now > .5) || now > this.least * 1.25 + .3) this.pushing = true;
        else { this.least = Math.min(this.least, now); while (this.hist.length > 1 && this.clock - this.hist[0].t > .03) this.hist.shift(); now = this.pushSpeed(); }
      }
      const top = best.length(); // best: strongest moment of this push; avg: right now
      face.set(0, 0, 0); for (const h of this.hands) if (h.on) face.addScaledVector(h.n, 1 / count);
      const away = face.y > .45 ? best.y > -.35 * top : face.length() > .5 && best.dot(face) > .6 * top; // on a wall only a real shove lets go, so climbing keeps its grip
      if (this.pushing && top > LAUNCH && this.clock - this.since > .06 && now < Math.max(.7, top * FADE) && away) { this.launch(); count = 0; for (const h of this.hands) if (h.on) { h.on = false; h.loose = this.clock + .22; } }
    } else if (this.held && this.hist.length) { this.pushSpeed(); this.launch(); }
    this.held = count > 0;
    for (const h of this.hands) if (!h.on) { this.aim(h); if (sdf(h.target.x, h.target.y, h.target.z) > HAND_R) h.pos.copy(h.target); }
    this.world(this.headLocal, this.head);
    if (this.head.y < -4 || !isFinite(this.head.y)) this.spawn();
  }
}
