// The rules of both games. Only the room's host runs these; everyone else is sent the results.
import { rnd, ground } from './world.js';
import { KINDS, POUNCE, GOO, VANISH, QUAKE } from './monsters.js';

export const PEOPLE = 8, TOTAL = 21;              // 0–7 players, 8–12 tag bots, 13–17 monster bots, 18–20 hub wanderers
export const FUSE = 40, NIGHT = 90, TAG_ROUNDS = 5, MON_ROUNDS = 4;
export const PUDDLE = 1.8, SHAKE = 8; // reach of a goo puddle and of a quake
/** k: kind of monster. a: seconds its power still lasts. c: seconds until it is ready. n: powers used. goo: puddles, x y z and seconds left. */
/** mode: free, count, round, rest. h: who is lit / the monster. l: who fizzled / how the night ended. */
export const blank = () => ({ mode: 'free', h: -1, f: 0, w: 0, r: 0, l: -1, s: Array(TOTAL).fill(0), out: 0, lamps: [0, 0, 0, 0, 0], map: 0, k: 0, a: 0, c: 0, n: 0, goo: [] });
export const inGoo = (g, p) => g.goo.some(q => Math.hypot(p.x - q[0], p.z - q[2]) < PUDDLE && Math.abs(p.y - q[1]) < 1.4);
export const isOut = (g, i) => !!(g.out >> i & 1);
const any = a => a[rnd() * a.length | 0];

class Game {
  constructor(env) { this.env = env; this.g = blank(); this.safe = -1; this.safeT = 0; this.had = new Set(); }
  reset() { Object.assign(this.g, blank(), { map: this.g.map }); this.safe = -1; this.had.clear(); }
  /** env: list() of who is playing, isBot(i), pos(i), touch(i, point, reach), place(i, where) */
  step(dt) {
    const g = this.g, all = this.env.list(); this.safeT -= dt;
    if (!all.some(i => !this.env.isBot(i))) { if (g.mode !== 'free' || g.r) this.reset(); return; }
    if (g.mode === 'count') { if (!all.includes(g.h)) return this.lost(all); if ((g.w -= dt) <= 0) g.mode = 'round'; }
    else if (g.mode === 'round') { if (!all.includes(g.h)) return this.lost(all); this.play(dt, all); }
    else if (g.mode === 'rest' && (g.w -= dt) <= 0) this.next(all);
  }
}

export class TagGame extends Game {
  give(i, from) { this.g.h = i; this.safe = from; this.safeT = 2; }
  start() { this.reset(); this.round(this.env.list()); }
  round(all) { const g = this.g, b = all.filter(this.env.isBot); g.r++; g.mode = 'count'; g.w = 3; g.f = FUSE; this.give(g.r === 1 && b.length ? any(b) : any(all), -1); }
  lost(all) { this.give(any(all), -1); }
  next(all) { if (this.g.r < TAG_ROUNDS) this.round(all); else this.g.mode = 'free'; }
  canHit(i) { return i !== this.g.h && !(i === this.safe && this.safeT > 0); }
  play(dt, all) {
    const g = this.g, e = this.env; g.f -= dt;
    if (g.f <= 0) { g.f = 0; g.l = g.h; for (const i of all) if (i !== g.h) g.s[i]++; g.h = -1; g.mode = 'rest'; g.w = 5; return; }
    if (this.safeT < 1.2 && e.isBot(g.h)) for (const i of all) if (this.canHit(i) && e.pos(g.h).distanceTo(e.pos(i)) < (e.isBot(i) ? .95 : .85)) return this.give(i, g.h);
  }
  hit(from, i) { if (this.g.mode === 'round' && this.g.h === from && this.env.list().includes(i) && this.canHit(i) && this.env.pos(from).distanceTo(this.env.pos(i)) < 3) this.give(i, from); }
  goal(i) {
    const g = this.g, e = this.env; if (g.mode !== 'round' && g.mode !== 'count') return {};
    if (i !== g.h) return { flee: e.pos(g.h) }; if (g.mode === 'count') return null;
    let b = 1e9, p = null; for (const k of e.list()) if (this.canHit(k)) { const d = e.pos(k).distanceTo(e.pos(i)) * (e.isBot(k) ? 1 : .85); if (d < b) { b = d; p = e.pos(k); } } return p ? { chase: p } : {};
  }
}

export class MonsterGame extends Game {
  /** who: the player who put on the mask, or -1 when the bell was rung */
  start(who) { const all = this.env.list(), b = all.filter(this.env.isBot); this.reset(); this.round(all, who >= 0 ? who : b.length ? any(b) : any(all)); }
  round(all, who) {
    const g = this.g; g.r++; g.mode = 'count'; g.w = 6; g.f = NIGHT; g.h = who; g.out = 0; g.l = -1; g.lamps = [0, 0, 0, 0, 0]; this.had.add(who); g.k = this.env.kind(who); g.a = 0; g.c = 4; g.goo = [];
    for (const i of all) if (this.env.isBot(i)) this.env.place(i, i === who);
  }
  over(how, all) { const g = this.g; g.l = how; if (how !== 4) for (const i of all) if (i !== g.h && !isOut(g, i)) g.s[i] += 2; g.mode = 'rest'; g.w = 6; g.a = 0; g.goo = []; }
  lost(all) { this.over(4, all); }
  next(all) { // players who have not had a turn go first
    if (this.g.r >= MON_ROUNDS) { this.g.mode = 'free'; this.g.h = -1; this.g.out = 0; return; }
    const people = all.filter(i => !this.env.isBot(i) && !this.had.has(i)); this.round(all, any(people.length ? people : all.filter(i => i !== this.g.h)));
  }
  play(dt, all) {
    const g = this.g, e = this.env, left = all.filter(i => i !== g.h && !isOut(g, i)); g.f = Math.max(0, g.f - dt);
    g.a = Math.max(0, g.a - dt); g.c = Math.max(0, g.c - dt); if (g.goo.length) g.goo = g.goo.map(([x, y, z, t]) => [x, y, z, t - dt]).filter(q => q[3] > 0);
    if (e.isBot(g.h) && !g.c && left.length) { // a computer monster waits for a good moment
      const near = Math.min(...left.map(i => e.pos(i).distanceTo(e.pos(g.h)))), [lo, hi] = [[3, 9], [0, 5], [5, 14], [0, 6]][g.k]; if (near > lo && near < hi && rnd() < dt * 1.2) this.power(g.h);
    }
    e.lanterns().forEach((p, k) => { if (g.lamps[k] < 1) for (const i of left) { if (e.isBot(i) ? e.pos(i).distanceTo(p) < 1.75 : e.touch(i, p, .5)) g.lamps[k] = Math.min(1, g.lamps[k] + dt / (e.isBot(i) ? 10 : 3.5)); } });
    if (e.isBot(g.h)) for (const i of left) if (e.pos(g.h).distanceTo(e.pos(i)) < .95) this.catch(i);
    if (!left.some(i => !isOut(g, i))) this.over(2, all); else if (g.lamps.every(v => v >= 1)) this.over(1, all); else if (g.f <= 0) this.over(3, all);
  }
  power(from) {
    const g = this.g, e = this.env, K = KINDS[g.k]; if (g.mode !== 'round' || from !== g.h || g.c > 0) return; const at = e.pos(from);
    g.n++; g.c = K.cool; g.a = K.last;
    if (g.k === GOO) { const p = ground(at); g.goo = [...g.goo.slice(-2), [p.x, p.y, p.z, 12]]; }
    if (g.k === QUAKE) { e.lanterns().forEach((p, k) => { if (g.lamps[k] < 1 && p.distanceTo(at) < SHAKE) g.lamps[k] = 0; }); for (const i of e.list()) if (i !== from && e.isBot(i) && !isOut(g, i) && e.pos(i).distanceTo(at) < SHAKE) e.daze(i, 1.6); }
  }
  catch(i) { this.g.out |= 1 << i; this.g.s[this.g.h]++; }
  hit(from, i) { const g = this.g; if (g.mode === 'round' && g.h === from && i !== from && !isOut(g, i) && this.env.list().includes(i) && this.env.pos(from).distanceTo(this.env.pos(i)) < 3) this.catch(i); }
  goal(i) {
    const g = this.g, e = this.env; if (g.mode !== 'round' && g.mode !== 'count') return {}; if (isOut(g, i)) return null;
    if (i === g.h) { if (g.mode === 'count') return null; let b = 1e9, p = null; for (const k of e.list()) if (k !== i && !isOut(g, k)) { const d = e.pos(k).distanceTo(e.pos(i)); if (d < b) { b = d; p = e.pos(k); } } const leap = g.k === POUNCE && g.a > 0; return p ? { chase: p, rest: leap ? 0 : KINDS[g.k].rest, pace: leap ? 1.7 : 1 } : {}; }
    const mud = inGoo(g, e.pos(i)) ? { rest: 1, pace: .6 } : {}, wary = g.k === VANISH && g.a > 0 ? 3 : 6.5;
    if (e.pos(i).distanceTo(e.pos(g.h)) < wary) return { flee: e.pos(g.h), ...mud };
    const open = e.lanterns().filter((_, k) => g.lamps[k] < 1).sort((a, b) => a.distanceTo(e.pos(i)) - b.distanceTo(e.pos(i))); return open.length ? { seek: open[i % 2 % open.length], ...mud } : {};
  }
}
