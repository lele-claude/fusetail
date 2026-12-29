import * as THREE from 'three';
import { buildPlace, Z, zoneAt, nearest, rnd, BELL, MASK, DEN, CHIMES, DRUM, BOOTH, MAPS, MAPPAD, KINDPAD, DRESS, SHOP, TAG, HUB, MON } from './world.js';
import { Player, BOOST, TOP_SPEED } from './player.js';
import { Critter, makeHand, makeArm, makeGlow, stretch, dress, skin } from './critter.js';
import { KINDS, POUNCE, GOO, VANISH, QUAKE, beastGeo } from './monsters.js';
import { inGoo, PUDDLE, SHAKE, TagGame, MonsterGame, blank, isOut, PEOPLE, TOTAL, TAG_ROUNDS, MON_ROUNDS } from './games.js';
import { PALETTE, NAME_MAX, goodName, goodColour, goodKind, load, save, loadPurse, savePurse } from './profile.js';
import { ITEMS, wearGeo, goodWear } from './cosmetics.js';
import { Net, cleanCode, LETTERS } from './net.js';
import { startSound, listen, sfx } from './sound.js';

const NAMES = ['Sunny', 'Pip', 'Bramble', 'Tuck', 'Nimbus', 'Fig', 'Moss', 'Dot', 'Waffle', 'Button', 'Clover', 'Pickle', 'Socks', 'Noodle', 'Turnip', 'Biscuit', 'Pebble', 'Marble', 'Crumb', 'Tater', 'Wisp'];
const COLS = [0xffc64a, 0x3fc4b4, 0xf2477c, 0x8f6af0, 0xf4f0ff, 0xff7a3d, 0x7cc25a, 0x4a90f0, 0xc98a5a, 0xe0a0c0, 0x5aa07a, 0xb0c040, 0x9a9ab0, 0xc98a5a, 0xe0a0c0, 0x5aa07a, 0xb0c040, 0x9a9ab0, 0xb08ad0, 0xd0b070, 0x80b8c0];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = i => document.getElementById(i), F = '"Trebuchet MS",system-ui,sans-serif';
const wait = ms => new Promise(r => setTimeout(r, ms));

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .05, 200), rig = new THREE.Group();
rig.add(camera); scene.add(rig); scene.fog = new THREE.Fog(0, 14, 95);
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 2), sunLight = new THREE.DirectionalLight(0xffffff, 2); scene.add(hemi, sunLight, sunLight.target);
const size = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', size);

async function boot() {
  for (const [k, what] of [[HUB, 'Raking the hub’s sand…'], [TAG, 'Growing the mushrooms…'], [MON, 'Waking the monster…'], [3, 'Freezing the lake…'], [4, 'Unpacking the attic…']]) { $('note').textContent = what; await wait(30); buildPlace(k, scene); }
  const player = new Player(rig), home = i => i < 8 ? HUB : i < 13 ? TAG : i < 18 ? MON : HUB;
  const crit = NAMES.map((_, i) => { const n = Z[home(i)].nodes, ok = [...n.keys()].filter(k => n[k].p.distanceTo(Z[home(i)].spawn) > 6 && n[k].out.length > 3); return new Critter(scene, COLS[i], n, ok[rnd() * ok.length | 0]); });

  // ---- names and colours ----
  const purse = loadPurse(), mine = load(); mine.w = mine.w.map(i => purse.own.includes(i) ? i : -1);
  const who = Array(PEOPLE).fill(null); // who[i]: { n: name, c: palette number } for friends
  const nm = i => (i === me ? mine.n : who[i]?.n) || NAMES[i], col = i => { const c = i === me ? mine.c : who[i]?.c ?? -1; return c >= 0 ? PALETTE[c] : COLS[i]; };

  // ---- who is where ----
  // Be the Monster is one zone however many maps it has; spot() is the map's real place in the world
  let me = 0, zone = HUB; const friends = Array(PEOPLE).fill(null), everyone = NAMES.map((_, i) => i), people = everyone.slice(0, PEOPLE);
  const inVR = () => renderer.xr.isPresenting, posOf = i => i === me ? player.head : crit[i].pos;
  const present = i => i === me ? inVR() : !!friends[i]?.vr, whereIs = i => i === me ? zone : Math.min(MON, zoneAt(crit[i].pos.x)), isBot = i => i >= PEOPLE;
  const folk = z => people.filter(i => present(i) && whereIs(i) === z);
  const list = z => { const h = folk(z), b = z === TAG ? 8 : 13; return [...h, ...everyone.slice(b, b + Math.min(5, Math.max(0, 6 - h.length)))]; };
  const name = i => i === me ? 'You' : nm(i);
  const touch = (i, p, r) => i === me ? player.hands.some(h => h.live && h.pos.distanceTo(p) < r) : !!friends[i]?.pose && [7, 14].some(o => { const a = friends[i].pose; return Math.hypot(a[o] - p.x, a[o + 1] - p.y, a[o + 2] - p.z) < r + .1; });
  const place = (i, den) => { const q = Z[spot(MON)], n = q.nodes, at = den ? den0() : q.spawn.clone().add(V((i % 5 - 2) * 2, 0, -3)); crit[i].put(nearest(n, at)); };
  const env = z => ({ list: () => list(z), isBot, pos: posOf, touch, place, kind: i => isBot(i) ? rnd() * KINDS.length | 0 : (i === me ? mine.m : who[i]?.m) || 0, daze: (i, s) => crit[i].wait = Math.max(crit[i].wait, s), lanterns: () => Z[spot(MON)].lanterns });
  const games = { [TAG]: new TagGame(env(TAG)), [MON]: new MonsterGame(env(MON)) }, T = games[TAG].g, M = games[MON].g;
  let map = 0; const spot = z => z === MON ? MON + map : z, shift = p => p.clone().setX(p.x + map * 200), den0 = () => shift(DEN), stage = new THREE.Group(); scene.add(stage); // stage: the props every monster map shares

  // ---- my arms ----
  const makeArms = () => [-1, 1].map(s => { const h = makeHand(col(me), s), a = makeArm(col(me)), g = makeGlow(); g.scale.setScalar(.45); g.visible = false; h.add(g); scene.add(h, a); h.visible = a.visible = false; return { s, h, a, g }; });
  let arms = makeArms(), myLook = 0;
  const shoulder = V(), fwd = V(), quat = new THREE.Quaternion(), yawOnly = new THREE.Euler();

  // ---- signs and doors ----
  const sign = (w, h, px) => { const c = document.createElement('canvas'); c.width = px; c.height = px * h / w | 0; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); return { m, tex, c, x: c.getContext('2d') }; };
  const face = (s, z, x, y, d, yaw, off = .075) => { s.m.position.set(Z[z].ox + x + Math.sin(yaw) * off, y, d + Math.cos(yaw) * off); s.m.rotation.y = yaw; (z === MON ? stage : Z[z].group).add(s.m); return s; };
  const notice = (s, title, lines, bg = '#ffe8c8', ink = '#3a1c4a') => { const { x, c, tex } = s; x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = ink; x.font = `900 76px ${F}`; x.fillText(title, 50, 100, 930); x.font = `700 42px ${F}`; lines.forEach((l, i) => x.fillText(l, 50, 185 + i * 76, 930)); tex.needsUpdate = true; };
  const wide = () => sign(2.4, 1.5, 1024);
  notice(face(wide(), HUB, -3.6, 1.3, 7.6, .6), 'Move with your arms', ['Push the ground down hard to jump, back to run.', 'Hang off an edge and pull to climb.', 'Press a stem from both sides to go up it.', 'Win a round: 100 coins for the cosmetic wall.', 'Stick: turn.  A or X: comfort tunnel.', 'Doorways: games. Pink booth: private rooms.']);
  notice(face(wide(), HUB, 3.6, 1.3, 7.6, -.6), 'Talking and staying safe', ['B or Y: turn your mic on or off.', 'Point at a player and pull the trigger', 'to mute them. Again to unmute.', 'Press the stick in to mute everyone.', 'Purple booth: your name and colour.', 'Never share real names, ages or places.'], '#2a1c4d', '#fff4e0');
  notice(face(wide(), TAG, -2.6, 1.3, 14.9, .5), 'Fuse Tag', ['Ring the bell to start.', 'One tail is a burning fuse.', 'Is it yours? Slap someone to pass it on.', 'Holding it when it burns out: no point.', 'Everyone else gets 1 point.', 'Most points after 5 rounds wins.']);
  notice(face(wide(), MON, -2.6, 1.3, 14.9, .5), 'Be the Monster', ['Touch the mask to be the monster,', 'or ring the bell to hide from one.', 'Monster: slap everyone. Trigger: your power.', 'Others: hold a hand to a lantern to light it.', 'Light all 5, or last 90 seconds: 2 points.', 'Left board: map. Right board: your monster.'], '#1c2c4c', '#d8fff0');
  const boards = { [TAG]: face(sign(2, 1.5, 860), TAG, 4, 1.3, 14.7, -.5), [MON]: face(sign(2, 1.5, 860), MON, 4, 1.3, 14.7, -.5) }, wrist = sign(.17, .085, 256);
  const veils = [];
  for (const z of Z) for (const d of z.doors) {
    const s = sign(3.9, .65, 768), group = z.group; s.x.fillStyle = '#fff4e0'; s.x.font = `900 84px ${F}`; s.x.textAlign = 'center'; s.x.fillText(d.label, 384, 92, 750); s.tex.needsUpdate = true;
    const yaw = d.yaw + (z.k === HUB ? 0 : Math.PI); s.m.position.set(d.x + Math.sin(yaw) * .3, 3.45, d.z + Math.cos(yaw) * .3); s.m.rotation.y = yaw; group.add(s.m);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.68, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(d.col).lerp(new THREE.Color(0xffffff), .35), transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false })); veil.position.set(d.x, 1.34, d.z); veil.rotation.y = d.yaw; z.group.add(veil); veils.push(veil);
  }

  // ---- bells, mask, lanterns, fire ----
  const bells = [BELL, null, V(400).add(BELL)].map((p, z) => { if (!p) return null; const b = new THREE.Mesh(new THREE.LatheGeometry([[0, .2], [.08, .19], [.12, .1], [.15, -.05], [.22, -.13]].map(q => new THREE.Vector2(...q)), 18), new THREE.MeshLambertMaterial({ color: 0xffc64a, side: THREE.DoubleSide })); b.position.copy(p); b.userData.swing = 0; (z === MON ? stage : Z[z].group).add(b); return b; });
  const mask = new THREE.Group(); { const fur = new THREE.MeshLambertMaterial({ color: 0x7a4aa0 }), eye = new THREE.MeshBasicMaterial({ color: 0xd8ff5a }), bone = new THREE.MeshLambertMaterial({ color: 0xe8d2a8 }), add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); mask.add(o); return o; };
    add(new THREE.SphereGeometry(.2, 16, 12), fur, 0, 0, 0).scale.set(1, 1.1, .5); for (const [x, y] of [[-.08, .06], [0, .12], [.08, .06]]) add(new THREE.SphereGeometry(.035, 10, 8), eye, x, y, .09); for (let i = -2; i <= 2; i++) add(new THREE.ConeGeometry(.02, .07, 6), bone, i * .045, -.09, .09).rotation.x = Math.PI; for (const s of [-1, 1]) add(new THREE.ConeGeometry(.035, .22, 8), bone, s * .13, .25, 0).rotation.z = -s * .4;
    mask.position.copy(MASK); stage.add(mask); }
  const lanterns = Z[MON].lanterns.map(p => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.2, 1), new THREE.MeshBasicMaterial({ color: 0x3a5c86 })), g = makeGlow(); m.position.copy(p); m.add(g); scene.add(m); return { m, g }; });
  const fire = makeGlow(); fire.position.set(189, .55, 5); Z[HUB].group.add(fire);

  // ---- sparks ----
  const N = 90, sp = new Float32Array(N * 3).fill(-99), sv = Array.from({ length: N }, () => V()), life = new Float32Array(N); let si = 0;
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: makeGlow().material.map, color: 0xffd070, size: .14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sparks.frustumCulled = false; scene.add(sparks);
  const burst = (p, n, s) => { while (n--) { const i = si++ % N; p.toArray(sp, i * 3); sv[i].set(Math.random() - .5, Math.random() * .8, Math.random() - .5).multiplyScalar(s); life[i] = .4 + Math.random() * .6; } };

  // ---- comfort tunnel ----
  const vg = new THREE.RingGeometry(.15, .9, 40, 3), vp = vg.attributes.position, va = new Float32Array(vp.count * 4);
  for (let i = 0; i < vp.count; i++) { va[i * 4] = .1; va[i * 4 + 1] = .05; va[i * 4 + 2] = .18; va[i * 4 + 3] = Math.hypot(vp.getX(i), vp.getY(i)) < .16 ? 0 : 1; }
  vg.setAttribute('color', new THREE.BufferAttribute(va, 4));
  const tunnel = new THREE.Mesh(vg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); tunnel.position.z = -.25; tunnel.renderOrder = 99; tunnel.visible = false; camera.add(tunnel);
  let comfort = true;

  // ---- moving between places ----
  function show(z) {
    zone = z; const q = Z[spot(z)]; Z.forEach(p => p.group.visible = p === q); stage.visible = z === MON; stage.position.x = map * 200; lanterns.forEach((l, k) => { l.m.visible = z === MON; l.m.position.copy(Z[spot(MON)].lanterns[k]); }); scene.fog.color.setHex(q.fog); scene.fog.near = q.fogNear ?? 14; scene.fog.far = q.fogFar ?? 95;
    hemi.color.setHex(q.amb).lerp(new THREE.Color(0xffffff), .3); hemi.groundColor.setHex(q.bounce); hemi.intensity = q.hemi; sunLight.color.setHex(q.sunCol); sunLight.intensity = q.dir; sunLight.position.copy(q.sun).add(sunLight.target.position); draw();
  }
  function go(z, at) { // always arrive facing into the place
    player.locked = false; if (inVR()) { player.rig.rotation.y -= yawOnly.y; yawOnly.y = 0; } player.home.copy(at || Z[spot(z)].spawn); if (!at) player.home.x += (Math.random() - .5) * 6; player.spawn(); show(z);
  }

  // ---- noticing changes: the same looks and sounds for hosts and guests ----
  const net = new Net({ message, roster, joined, left }), guest = () => net.role === 'guest';
  const sources = [null, null], buzz = (s, ms) => sources.forEach(q => { try { q?.gamepad?.hapticActuators?.[0]?.pulse(s, ms)?.catch?.(() => {}); } catch {} });
  const seen = { [TAG]: blank(), [MON]: blank() };
  const copy = g => ({ ...g, s: [...g.s], lamps: [...g.lamps] });
  const gone = () => M.k === VANISH && M.a > 0;
  function looks() {
    for (const i of everyone) { const z = whereIs(i); crit[i].setLit(z === TAG && T.h === i); crit[i].setLook(z !== MON ? 0 : M.h === i ? 1 : isOut(M, i) ? 2 : 0, M.k, gone()); }
    const k = zone !== MON ? 0 : M.h === me ? 1 : isOut(M, me) ? 2 : 0; const lk = k === 1 ? 10 + M.k * 2 + gone() : k; if (lk !== myLook) { myLook = lk; for (const a of arms) dress(a.h, a.a, k, M.k, gone()); }
    player.boost = BOOST * (k === 1 ? 1.1 : 1); player.top = TOP_SPEED * (k === 1 ? 1.12 : 1); for (const a of arms) a.g.visible = zone === TAG && T.h === me;
    if (zone !== MON || M.mode !== 'count' || M.h !== me) player.locked = false;
  }
  function useMap() { // the chosen map changed: move the creatures, the props and anyone who is here
    map = M.map; const n = Z[spot(MON)].nodes; for (let i = 13; i < 18; i++) { const c = crit[i], ok = [...n.keys()].filter(k => n[k].p.distanceTo(Z[spot(MON)].spawn) > 6); c.nodes = n; c.put(ok[rnd() * ok.length | 0]); c.netHop = -1; }
    if (zone === MON && inVR()) { sfx.door(); go(MON); tell(MAPS[map], 4); } else if (zone === MON) show(MON);
  }
  function power() { // someone's monster used its power: what it does to me, and how it looks and sounds
    const at = posOf(M.h), mineNow = M.h === me; if (mineNow) buzz(.8, 200);
    if (M.k === POUNCE) { sfx.growl(at); burst(at, 14, 5); if (mineNow) player.fling(fwd.clone().multiplyScalar(9.5).setY(Math.max(3.2, fwd.y * 9 + 2.5))); }
    else if (M.k === GOO) { sfx.splat(at); burst(at, 14, 3); }
    else if (M.k === VANISH) sfx.hush(at);
    else if (M.k === QUAKE) { sfx.quake(at); burst(at, 50, 8); if (!mineNow && !isOut(M, me) && at.distanceTo(player.head) < SHAKE) { buzz(1, 500); player.fling(player.head.clone().sub(at).setY(0).normalize().multiplyScalar(2.5).setY(5.5)); } }
  }
  const played = {}, PRIZE = 100;
  function notice2() {
    if (M.map !== map) useMap();
    for (const [z, g] of [[TAG, T], [MON, M]]) { // 100 coins for winning a round you were in from its start
      if (zone !== z || !inVR()) played[z] = 0; else if (g.mode === 'count') played[z] = g.r;
      else if (g.mode === 'rest' && played[z] === g.r) { played[z] = 0; if (z === TAG ? g.l !== me : g.l === 2 ? g.h === me : (g.l === 1 || g.l === 3) && g.h !== me && !isOut(g, me)) { purse.coins += PRIZE; savePurse(purse); sfx.coin(); tell('+100 coins', 4, `${purse.coins}`); } }
    }
    const a = seen[TAG], b = seen[MON]; let dirty = false;
    if (a.h !== T.h || a.mode !== T.mode) { dirty = true; if (zone === TAG && inVR()) {
      if (T.h >= 0 && T.h !== a.h) { sfx.tag(posOf(T.h)); burst(posOf(T.h), 18, 4); if (T.h === me || a.h === me) buzz(.9, 160); }
      if (a.mode !== T.mode) { if (T.mode === 'rest') { sfx.fizz(posOf(T.l)); burst(posOf(T.l), 60, 7); if (T.l === me) buzz(1, 500); } else if (T.mode === 'round') sfx.bell(posOf(T.h)); else if (T.mode === 'free' && a.mode === 'rest' && T.r) sfx.win(); } } }
    if (b.h !== M.h || b.mode !== M.mode || b.out !== M.out || b.r !== M.r || b.k !== M.k || b.a > 0 !== M.a > 0) { dirty = true; if (zone === MON && inVR()) {
      if (M.mode === 'count' && (b.mode !== 'count' || b.r !== M.r)) { if (M.h === me) { go(MON, den0()); player.locked = true; buzz(1, 400); } else go(MON); sfx.bell(null); }
      if (M.mode === 'round' && b.mode === 'count') sfx.growl(posOf(M.h));
      if (M.mode === 'rest' && b.mode !== 'rest') { if (M.l === 2) sfx.growl(null); else sfx.win(); }
      for (const i of list(MON)) if (isOut(M, i) && !isOut(b, i)) { sfx.fizz(posOf(i)); burst(posOf(i), 40, 5); if (i === me || M.h === me) buzz(1, 350); } } }
    M.lamps.forEach((v, k) => { if (v >= 1 && b.lamps[k] < 1 && zone === MON && inVR()) { sfx.lamp(lanterns[k].m.position); burst(lanterns[k].m.position, 25, 4); } });
    if (M.n > b.n && M.h >= 0 && zone === MON && inVR()) power();
    seen[TAG] = copy(T); seen[MON] = copy(M); if (dirty) looks();
  }

  // ---- words ----
  let say = '', sayT = 0, sayB = ''; const tell = (s, t = 5, b = '') => { say = s; sayT = t; sayB = b; };
  function status() {
    if (sayT > 0) return [say, sayB || zone === HUB ? sayB || 'The hub' : ''];
    if (zone === HUB) { const n = folk(HUB).length; return [net.isPublic ? `Public hub ${net.code.slice(4)}` : net.role ? `Room ${net.code}` : 'Playing alone', n === 1 ? 'Just you' : `${n} here`]; }
    const g = zone === TAG ? T : M, w = Math.ceil(g.w), pts = `${g.s[me]} pts`;
    if (g.mode === 'free') { if (!g.r) return zone === TAG ? ['Ring the bell', 'to start'] : ['Mask or bell', 'to start']; const l = list(zone), m = Math.max(...l.map(i => g.s[i])), t = l.filter(i => g.s[i] === m); return [t.length > 1 ? 'Shared win' : t[0] === me ? 'You win!' : `${nm(t[0])} wins`, pts]; }
    if (zone === TAG) { if (g.mode === 'rest') return [g.l === me ? 'You fizzled' : `${g.l < 0 ? 'Nobody' : nm(g.l)} fizzled`, pts]; return [g.h === me ? (g.mode === 'count' ? 'You are lit!' : 'Slap someone!') : `${nm(g.h)} is lit`, g.mode === 'count' ? w + '…' : Math.ceil(g.f) + 's']; }
    if (g.mode === 'count') return [g.h === me ? `You: ${KINDS[g.k].name}` : `Hide: ${KINDS[g.k].name}`, w + '…'];
    if (g.mode === 'rest') return [['', 'All lanterns lit', 'Everyone caught', 'Morning came', 'Monster left'][g.l] ?? '', pts];
    return [g.h === me ? (g.c > 0 ? `${KINDS[g.k].power} in ${Math.ceil(g.c)}` : `Trigger: ${KINDS[g.k].power}`) : isOut(g, me) ? 'Caught! A ghost' : `${g.lamps.filter(v => v >= 1).length} of 5 lit`, Math.ceil(g.f) + 's'];
  }
  let shownW = ''; const shownB = {};
  function draw() {
    const [a, b] = status(), mic = net.role ? net.micState : '', on = (zone === TAG && T.h === me) || (zone === MON && M.h === me), key = [a, b, mic, on, net.allQuiet].join();
    if (key !== shownW) { shownW = key; const { x, c, tex } = wrist; x.fillStyle = on ? '#ff6b4a' : '#2a1c4d'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = on ? '#2a0f16' : '#fff4e0'; x.textAlign = 'center'; x.font = `800 30px ${F}`; x.fillText(a, 128, mic ? 32 : 42, 240); x.font = `900 ${mic ? 46 : 58}px ${F}`; x.fillText(b, 128, mic ? 78 : 104, 240); if (mic) { x.font = `700 24px ${F}`; x.fillText({ on: 'Mic on', off: 'Mic off', none: 'No mic' }[mic] + (net.allQuiet ? ', all muted' : ''), 128, 112, 240); } tex.needsUpdate = true; }
    for (const z of [TAG, MON]) {
      if (z !== zone) continue; const g = z === TAG ? T : M, l = list(z), k = [g.mode === 'free', g.r, g.h, g.out, me, l, l.map(i => [g.s[i], nm(i), col(i)]), a].join(); if (k === shownB[z]) continue; shownB[z] = k;
      const { x, c, tex } = boards[z]; x.fillStyle = z === TAG ? '#3a1c4a' : '#1c2c4c'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'left'; x.fillStyle = '#ffe8c8'; x.font = `900 56px ${F}`; x.fillText(g.mode === 'free' ? (g.r ? `${a}  Play again?` : 'Free play') : `Round ${g.r} of ${z === TAG ? TAG_ROUNDS : MON_ROUNDS}`, 44, 80, 770);
      const row = Math.min(82, 560 / l.length); l.sort((p, q) => g.s[q] - g.s[p]).forEach((i, r) => { const y = 160 + r * row; x.fillStyle = '#' + col(i).toString(16).padStart(6, '0'); x.beginPath(); x.arc(70, y - 14, 21, 0, 7); x.fill(); x.fillStyle = i === g.h ? '#ff8a5a' : '#fff4e0'; x.font = `700 44px ${F}`; x.fillText(name(i) + (i !== me && !isBot(i) ? ' (player)' : '') + (i === g.h ? (z === TAG ? ' lit' : ' monster') : z === MON && isOut(g, i) ? ' caught' : ''), 120, y, 580); x.textAlign = 'right'; x.fillText(g.s[i], 800, y); x.textAlign = 'left'; }); tex.needsUpdate = true;
    }
  }

  // ---- other people ----
  const poseOut = () => { const r = v => Math.round(v * 1000) / 1000, a = [player.head.x, player.head.y, player.head.z, quat.x, quat.y, quat.z, quat.w]; for (const s of [0, 1]) { const h = arms[s].h, live = player.hands[s].live, p = live ? h.position : player.head; a.push(p.x, p.y - (live ? 0 : .6), p.z, h.quaternion.x, h.quaternion.y, h.quaternion.z, h.quaternion.w); } return a.map(r); };
  const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(v => Number.isFinite(v) && Math.abs(v) < 1e6), int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const inside = (x, y, z) => Math.hypot(x - Z[zoneAt(x)].ox, z) < 40 && Math.abs(y) < 60;
  function hear(i, pose) { const f = friends[i]; if (!f) return; const ok = nums(pose, 21) && inside(pose[0], pose[1], pose[2]); const moved = ok && (!f.vr || zoneAt(pose[0]) !== zoneAt(f.pose[0])); f.vr = ok; if (ok) { f.pose = pose; if (moved) { f.snap = true; crit[i].pos.set(pose[0], pose[1] - .28, pose[2]); looks(); } } f.last = performance.now(); }
  const goodGame = (g, z) => g && ['free', 'count', 'round', 'rest'].includes(g.mode) && nums(g.s, TOTAL) && nums(g.lamps, 5) && nums([g.f, g.w], 2) && int(g.h, -1, TOTAL - 1) && int(g.r, 0, 9) && int(g.out, 0, 2 ** TOTAL) && int(g.l, -1, TOTAL - 1) && int(g.map, 0, MAPS.length - 1) && int(g.k, 0, KINDS.length - 1) && nums([g.a, g.c], 2) && int(g.n, 0, 1e6) && Array.isArray(g.goo) && g.goo.length < 4 && g.goo.every(q => nums(q, 4));
  function begin(from, z, mon) { if ((z !== TAG && z !== MON) || !present(from) || whereIs(from) !== z || games[z].g.mode !== 'free') return; z === TAG ? games[TAG].start() : games[MON].start(mon ? from : -1); }
  const pickMap = (from, m) => { if (int(m, 0, MAPS.length - 1) && present(from) && whereIs(from) === MON && M.mode === 'free') M.map = m; };
  // profiles: guests tell the host theirs, the host tells everyone
  let whoDirty = false, whoWait = 0; const read = p => p && typeof p === 'object' ? { n: goodName(p.n), c: goodColour(p.c), w: goodWear(p.w), m: goodKind(p.m) } : null;
  function dressAll() { for (const i of people) if (i !== me) { crit[i].recolour(col(i)); crit[i].wear(who[i]?.w); } draw(); }
  function rearm() { for (const a of arms) { scene.remove(a.h, a.a); a.h.geometry.dispose(); a.a.geometry.dispose(); } arms = makeArms(); arms[0].h.add(wrist.m); myLook = 0; looks(); }
  function myself(n, c, w = mine.w) { const dyed = c !== mine.c; mine.n = n; mine.c = c; mine.w = w; save(mine); if (dyed) rearm(); if (guest()) net.cast({ t: 'me', ...mine }); else whoDirty = true; pageMe(); draw(); }
  const noteAt = {};
  function chime(i) { if (!int(i, 0, 7)) return; if (zone === HUB && inVR()) { sfx.chime(CHIMES[i], i); burst(CHIMES[i], 3, 2); } }
  function message(from, d) { // everything here came over the network, so check it
    if (net.role === 'host') {
      if (d.t === 'pose') hear(from, d.p);
      else if (d.t === 'me') { who[from] = read(d); whoDirty = true; dressAll(); }
      else if (d.t === 'power') { if (present(from) && whereIs(from) === MON) games[MON].power(from); }
      else if (d.t === 'map') pickMap(from, d.m);
      else if (d.t === 'start') begin(from, d.z, !!d.mon);
      else if (d.t === 'hit' && int(d.i, 0, TOTAL - 1) && present(from)) games[whereIs(from)]?.hit(from, d.i);
      else if (d.t === 'note' && int(d.i, 0, 7) && !(performance.now() - noteAt[from] < 80)) { noteAt[from] = performance.now(); chime(d.i); net.cast({ t: 'note', i: d.i, by: from }); }
    } else if (d.t === 'note') { if (d.by !== me) chime(d.i); }
    else if (d.t === 'who' && Array.isArray(d.w)) { people.forEach(i => who[i] = read(d.w[i])); dressAll(); }
    else if (d.t === 'state' && Array.isArray(d.p) && Array.isArray(d.b) && goodGame(d.g?.[0]) && goodGame(d.g?.[1])) {
      people.forEach(i => { if (i !== me && friends[i]) hear(i, d.p[i]); });
      d.b.forEach((e, k) => { if (k < TOTAL - PEOPLE && nums(e, 9) && inside(e[1], e[2], e[3]) && inside(e[4], e[5], e[6])) crit[PEOPLE + k].unpack(e); });
      [T, M].forEach((g, k) => { for (const f in g) g[f] = d.g[k][f]; });
    }
  }
  let sendWait = 0;
  function sync(dt) {
    if (net.role === 'host' && (whoWait -= dt) <= 0 && whoDirty) { whoDirty = false; whoWait = .5; net.cast({ t: 'who', w: people.map(i => i === me ? mine : who[i]) }); }
    if (!net.role || (sendWait -= dt) > 0) return; sendWait = .06; const pose = inVR() ? poseOut() : 0;
    if (guest()) net.cast({ t: 'pose', p: pose });
    else { const r = g => ({ ...g, a: +g.a.toFixed(2), c: +g.c.toFixed(2), goo: g.goo.map(q => q.map(v => +v.toFixed(2))), f: +g.f.toFixed(2), w: +g.w.toFixed(2), lamps: g.lamps.map(v => +v.toFixed(3)) }); net.cast({ t: 'state', g: [r(T), r(M)], p: people.map(i => i === me ? pose : friends[i]?.vr ? friends[i].pose : 0), b: everyone.slice(PEOPLE).map(i => folk(home(i)).length ? crit[i].pack() : 0) }); }
  }
  function roster(ids) { for (const i of people) { const on = !!ids[i] && i !== me; if (on && !friends[i]) friends[i] = { vr: false, pose: null, last: 0 }; else if (!on) { friends[i] = null; if (!guest()) who[i] = null; } } whoDirty = true; dressAll(); roomText(); }
  function takePlace(i) { // our colour follows our place in the room; games start afresh
    const moved = i !== me; me = i; if (moved) rearm();
    crit.forEach(c => { c.netHop = -1; }); games[TAG].reset(); games[MON].reset(); player.locked = false; seen[TAG] = blank(); seen[MON] = blank();
    if (!guest()) everyone.slice(PEOPLE).forEach(k => crit[k].free()); friends.fill(null); looks();
  }
  function joined() { takePlace(net.slot); roster(net.ids); if (guest()) net.cast({ t: 'me', ...mine }); }
  let leaving = false;
  function left(why, pub, hub) { takePlace(0); roster([]); $('talk').textContent = why; if (!pub) { net.closeMic(); wants = 'alone'; if (inVR()) { padSay = 'The private room closed. You are on your own now.'; tell('Room closed', 6); } } if (pub && inVR() && !leaving) { tell('Finding a new hub'); setTimeout(() => publicHub(hub), 300 + Math.random() * 1500); } }
  let searching = false;
  async function publicHub(from = 1) {
    if (searching || busy || net.role) return; searching = true; tell('Finding the hub', 60);
    try { await net.findHub(from || 1); tell(net.muted && net.mic ? 'B or Y to talk' : 'You are in', 6); } catch (e) { if (e.message !== 'stopped') tell('Offline: alone', 8); }
    searching = false; if (!inVR() && wants !== 'private') { net.leave(); takePlace(0); roster([]); }
  }

  // ---- the booth: private rooms without leaving VR ----
  const pad = face(sign(1.9, 1.7, 1024), HUB, BOOTH.x - 200, .95, BOOTH.z, BOOTH.yaw), keys = [];
  [...LETTERS].forEach((k, i) => keys.push({ k, u: -.77 + i % 8 * .22, y: .92 - (i / 8 | 0) * .19, w: .2 })); keys.push({ k: 'del', label: '←', u: .77, y: .35, w: .2 });
  [['make', 'Make room'], ['join', 'Join code'], ['public', 'Public hub']].forEach(([k, label], i) => keys.push({ k, label, u: -.6 + i * .6, y: 1.15, w: .56 }));
  let typed = '', padSay = '', busy = false, shownPad = '', wants = 'alone'; // wants: alone, public or private
  function drawPad(lastKey) {
    const priv = net.role && !net.isPublic, big = priv ? net.code : typed.padEnd(6, '·'), small = busy ? 'Connecting…' : padSay || (priv ? `Your private room. Tell friends this code. ${net.count} of 8 here.` : 'Make a private room, or type a friend’s code.'), key = [big, small, lastKey].join(); if (key === shownPad) return; shownPad = key;
    const { x, c, tex } = pad, S = 1024 / 1.9, X = u => (u + .95) * S, Y = y => (1.8 - y) * S; x.fillStyle = '#ffe8c8'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.fillStyle = '#3a1c4a'; x.font = `900 120px ${F}`; x.fillText(big.split('').join(' '), 512, 130, 960); x.font = `700 36px ${F}`; x.fillText(small, 512, 212, 980);
    for (const q of keys) { const act = q.w > .3; x.fillStyle = q.k === lastKey ? '#ffc64a' : act ? '#f2477c' : '#3a1c4a'; x.beginPath(); x.roundRect(X(q.u) - q.w * S / 2, Y(q.y) - .08 * S, q.w * S, .16 * S, 18); x.fill(); x.fillStyle = q.k === lastKey || act ? '#2a0f16' : '#fff4e0'; x.font = `800 ${act ? 46 : 60}px ${F}`; x.fillText(q.label || q.k, X(q.u), Y(q.y) + (act ? 16 : 21)); }
    tex.needsUpdate = true;
  }
  async function change(act, want) { // leave wherever we are, then go somewhere else
    if (busy) return; busy = true; padSay = ''; wants = want; net.search = null; while (searching) await wait(50);
    if (net.role) net.leave(); takePlace(0); roster([]); net.setMuted(true); // arriving anywhere from the booth starts with the mic off
    try { await act(); typed = ''; tell(net.mic ? 'B or Y to talk' : 'You are in', 6); }
    catch (e) { wants = 'alone'; padSay = e.type === 'peer-unavailable' ? 'No room has that code. Check it and try again.' : e.message === 'full' ? 'That room is full.' : 'Could not connect. Try again.'; tell('Not connected', 5); }
    busy = false; if (!inVR() && !(net.role && !net.isPublic)) { net.leave(); net.closeMic(); takePlace(0); roster([]); }
  }
  function press(k) {
    if (busy) return; sfx.tick(true); buzz(.4, 30); padSay = '';
    if (k === 'make') change(() => net.host(), 'private');
    else if (k === 'join') { if (typed.length < 6) padSay = 'Codes have 6 letters or numbers.'; else if (typed === net.code) padSay = 'You are already in that room.'; else { const c = typed; change(() => net.join(c), 'private'); } }
    else if (k === 'public') { if (net.isPublic) padSay = 'You are already in the public hub.'; else change(() => net.findHub(), 'public'); }
    else if (k === 'del') typed = typed.slice(0, -1); else if (typed.length < 6 && !(net.role && !net.isPublic)) typed += k;
  }

  // the dressing booth: name and colour, with a double of you beside it
  const vanity = face(sign(1.96, 1.7, 1056), HUB, DRESS.x - 200, .95, DRESS.z, DRESS.yaw), dkeys = PALETTE.map((_, i) => ({ k: 'c' + i, u: -.88 + i * .16, y: 1.22, w: .15 }));
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].forEach((k, i) => dkeys.push({ k, u: -.86 + i % 10 * .191, y: 1.02 - (i / 10 | 0) * .19, w: .175 })); dkeys.push({ k: 'del', label: '←', u: .286, y: .45, w: .175 }, { k: 'save', label: 'Save name', u: .67, y: .45, w: .54 });
  let nick = null, nickSay = '', shownV = ''; const double = new Critter(Z[HUB].group, col(me), Z[HUB].nodes, 0); double.pos.set(206, .5, 8.9); double.t = 1; double.yaw = 1.6;
  function drawVanity(last) {
    const key = [nick, mine.n, mine.c, mine.w, nickSay, last, me].join(); if (key === shownV) return; shownV = key; double.wear(mine.w); double.recolour(col(me)); double.setTag(nm(me));
    const { x, c, tex } = vanity, S = 1056 / 1.96, X = u => (u + .98) * S, Y = y => (1.8 - y) * S; x.fillStyle = '#ffe8c8'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.fillStyle = '#3a1c4a'; x.font = `900 104px ${F}`; x.fillText(nick === null ? nm(me) : nick + '_', 528, 120, 1000); x.font = `700 36px ${F}`; x.fillText(nickSay || 'Touch a colour. Type a nickname, not your real name.', 528, 196, 1010);
    for (const q of dkeys) { const p = q.k[0] === 'c' ? +q.k.slice(1) : -1, on = q.k === last; x.fillStyle = p >= 0 ? '#' + PALETTE[p].toString(16).padStart(6, '0') : on ? '#ffc64a' : q.w > .3 ? '#8a5be0' : '#3a1c4a'; x.beginPath(); x.roundRect(X(q.u) - q.w * S / 2, Y(q.y) - .08 * S, q.w * S, .16 * S, 18); x.fill(); if (p >= 0) { if (p === mine.c) { x.lineWidth = 10; x.strokeStyle = '#2a0f16'; x.stroke(); } } else { x.fillStyle = on ? '#2a0f16' : '#fff4e0'; x.font = `800 ${q.w > .3 ? 46 : 54}px ${F}`; x.fillText(q.label || q.k, X(q.u), Y(q.y) + 18); } }
    tex.needsUpdate = true;
  }
  function pressVanity(k) {
    sfx.tick(true); buzz(.4, 30); nickSay = '';
    if (k[0] === 'c') myself(mine.n, +k.slice(1));
    else if (k === 'del') nick = (nick ?? nm(me)).slice(0, -1);
    else if (k === 'save') { if (nick === null) return; const n = goodName(nick); if (n || !nick) { nick = null; nickSay = 'Saved!'; myself(n, mine.c); } else nickSay = 'Please choose a different name.'; }
    else { nick ??= ''; if (nick.length < NAME_MAX) nick += k; }
  }

  // the cosmetic wall: touch to try on, touch again to buy, touch what you own to wear it or take it off
  const wall = face(sign(4, 1.96, 1600), HUB, 0, 1.02, -5, 0), skeys = ITEMS.map((_, i) => ({ k: 's' + i, u: -1.47 + i % 4 * .98, y: 1.2 - (i / 4 | 0) * .4, w: .94, r: .18 })), shown3 = [];
  ITEMS.forEach((_, i) => { const g = wearGeo(i), m = new THREE.Mesh(g, skin), q = skeys[i]; g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()), d = g.boundingBox.getSize(V()), k = Math.min(.27 / d.y, .29 / d.x), p = new THREE.Group(); m.position.copy(c).negate(); p.add(m); p.scale.setScalar(k); p.position.set(SHOP.x + q.u - .28, q.y, SHOP.z + .2); Z[HUB].group.add(p); shown3.push(p); });
  const model = new Critter(Z[HUB].group, col(me), Z[HUB].nodes, 0); model.pos.set(202.9, .5, -4.4); model.t = 1; model.yaw = Math.PI;
  let trying = -1, shopSay = '', shownS = '';
  const withItem = (i, on) => { const w = [...mine.w]; w[ITEMS[i].slot] = on ? i : -1; return w; };
  function drawShop(last) {
    const key = [purse.coins, purse.own, mine.w, trying, shopSay, last, col(me)].join(); if (key === shownS) return; shownS = key; model.recolour(col(me)); model.wear(trying >= 0 ? withItem(trying, true) : mine.w);
    const { x, c, tex } = wall, S = 400, X = u => (u + 2) * S, Y = y => (2 - y) * S; x.fillStyle = '#2a1c4d'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'left'; x.fillStyle = '#fff4e0'; x.font = `900 92px ${F}`; x.fillText('Cosmetic wall', 40, 104); x.font = `700 40px ${F}`; x.fillText(shopSay || 'Win a round to earn 100 coins. Touch something to try it on.', 40, 190, 1120);
    x.fillStyle = '#ffc64a'; x.beginPath(); x.arc(1260, 76, 44, 0, 7); x.fill(); x.fillStyle = '#b87a10'; x.beginPath(); x.arc(1260, 76, 30, 0, 7); x.fill(); x.fillStyle = '#ffc64a'; x.font = `900 92px ${F}`; x.fillText(purse.coins, 1324, 108, 250);
    ITEMS.forEach((it, i) => { const q = skeys[i], own = purse.own.includes(i), on = mine.w[it.slot] === i, l = X(q.u) - q.w * S / 2, t = Y(q.y) - 72; x.fillStyle = on ? '#3fc4b4' : own ? '#6a58b0' : '#46357c'; x.beginPath(); x.roundRect(l, t, q.w * S, 144, 22); x.fill(); if (i === trying) { x.lineWidth = 9; x.strokeStyle = '#ffc64a'; x.stroke(); }
      x.fillStyle = on ? '#0c2430' : '#fff4e0'; x.font = `800 34px ${F}`; x.fillText(it.name, l + 172, t + 62, 196); x.fillStyle = on ? '#0c2430' : own ? '#fff4e0' : purse.coins >= it.cost ? '#ffc64a' : '#b9aedb'; x.font = `800 36px ${F}`; x.fillText(on ? 'Wearing' : own ? 'Owned' : i === trying && purse.coins >= it.cost ? `Buy: ${it.cost}` : it.cost, l + 172, t + 108, 196); }); tex.needsUpdate = true;
  }
  function pressShop(k) {
    const i = +k.slice(1), it = ITEMS[i]; buzz(.4, 30); shopSay = '';
    if (purse.own.includes(i)) { sfx.tick(true); trying = -1; const on = mine.w[it.slot] !== i; myself(mine.n, mine.c, withItem(i, on)); shopSay = on ? `You are wearing the ${it.name.toLowerCase()}.` : `You took off the ${it.name.toLowerCase()}.`; }
    else if (trying !== i) { sfx.tick(true); trying = i; shopSay = purse.coins >= it.cost ? `Touch it again to buy it for ${it.cost} coins.` : `You need ${it.cost - purse.coins} more coins for this.`; }
    else if (purse.coins < it.cost) shopSay = `You need ${it.cost - purse.coins} more coins for this.`;
    else { purse.coins -= it.cost; purse.own.push(i); savePurse(purse); trying = -1; myself(mine.n, mine.c, withItem(i, true)); sfx.coin(); burst(model.pos, 30, 4); shopSay = `The ${it.name.toLowerCase()} is yours!`; }
  }

  // the map board in Be the Monster
  const chart = face(sign(1.8, 1.7, 972), MON, MAPPAD.x - 400, .95, MAPPAD.z, MAPPAD.yaw), mkeys = MAPS.map((label, i) => ({ k: 'm' + i, label, u: 0, y: 1.18 - i * .36, w: 1.6, r: .16 })), TINT = ['#37406a', '#5f8fd0', '#b0703f']; let shownM = '';
  function drawChart(last) {
    const key = [M.map, M.mode === 'free', last].join(); if (key === shownM) return; shownM = key; const { x, c, tex } = chart, S = 540; x.fillStyle = '#1c2c4c'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.fillStyle = '#d8fff0'; x.font = `900 92px ${F}`; x.fillText('Choose a map', 486, 112); x.font = `700 38px ${F}`; x.fillText(M.mode === 'free' ? 'Everyone here moves there together.' : 'You can change it after this game.', 486, 190, 920);
    mkeys.forEach((q, i) => { const y = (1.8 - q.y) * S; x.fillStyle = TINT[i]; x.beginPath(); x.roundRect(54, y - .16 * S, 864, .32 * S, 30); x.fill(); if (i === M.map) { x.lineWidth = 12; x.strokeStyle = '#ffc64a'; x.stroke(); } x.fillStyle = '#fff'; x.font = `800 72px ${F}`; x.fillText(q.label, 486, y + 26); }); tex.needsUpdate = true;
  }
  function pressChart(k) { sfx.tick(true); buzz(.4, 30); const m = +k[1]; if (M.mode !== 'free') tell('Finish this game', 3); else if (guest()) net.cast({ t: 'map', m }); else pickMap(me, m); }

  // the monster board
  const den = face(sign(1.9, 1.7, 1026), MON, KINDPAD.x - 400, .95, KINDPAD.z, KINDPAD.yaw), kkeys = KINDS.map((_, i) => ({ k: 'k' + i, u: 0, y: 1.22 - i * .32, w: 1.78, r: .145 })), figures = [];
  KINDS.forEach((K, i) => { const g = beastGeo(i); g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()), d = g.boundingBox.getSize(V()), m = new THREE.Mesh(g, skin), p = new THREE.Group(), s = Math.sin(KINDPAD.yaw), o = Math.cos(KINDPAD.yaw); m.position.copy(c).negate(); p.add(m); p.scale.setScalar(.27 / Math.max(d.x, d.y)); p.position.set(KINDPAD.x - .7 * o + .22 * s, kkeys[i].y, KINDPAD.z + .7 * s + .22 * o); stage.add(p); figures.push(p); });
  let shownK = '';
  function drawKinds(last) {
    const key = [mine.m, last].join(); if (key === shownK) return; shownK = key; const { x, c, tex } = den, S = 540; x.fillStyle = '#2a1840'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.fillStyle = '#f0e4ff'; x.font = `900 88px ${F}`; x.fillText('Your monster', 513, 104); x.font = `700 36px ${F}`; x.fillText('Used whenever it is your turn. Trigger: power.', 513, 176, 960); x.textAlign = 'left';
    KINDS.forEach((K, i) => { const y = (1.8 - kkeys[i].y) * S, on = i === mine.m; x.fillStyle = on ? '#6a4aa8' : '#432a66'; x.beginPath(); x.roundRect(32, y - 77, 962, 154, 26); x.fill(); if (on) { x.lineWidth = 11; x.strokeStyle = '#ffc64a'; x.stroke(); } x.fillStyle = '#fff'; x.font = `800 52px ${F}`; x.fillText(`${K.name}: ${K.power}`, 236, y - 8, 730); x.fillStyle = '#d8c8f8'; x.font = `700 36px ${F}`; x.fillText(K.about, 236, y + 46, 730); }); tex.needsUpdate = true;
  }
  function pressKind(k) { sfx.growl(null); buzz(.4, 30); mine.m = +k[1]; myself(mine.n, mine.c); }

  const goop = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(PUDDLE, 24, 8).scale(1, .05, 1), new THREE.MeshLambertMaterial({ color: 0x9ae03a, emissive: 0x2a4a08, transparent: true, opacity: .85 })); scene.add(m); return m; });

  const PADS = [{ z: MON, at: KINDPAD, keys: kkeys, press: pressKind, draw: drawKinds, last: '' }, { z: HUB, at: BOOTH, keys, press, draw: drawPad, last: '' }, { z: HUB, at: DRESS, keys: dkeys, press: pressVanity, draw: drawVanity, last: '' }, { z: HUB, at: SHOP, keys: skeys, press: pressShop, draw: drawShop, last: '' }, { z: MON, at: MAPPAD, keys: mkeys, press: pressChart, draw: drawChart, last: '' }];
  function usePad({ at, keys, press }, lastKey) { // one press each time a hand arrives at a key
    let now = ''; const c = Math.cos(at.yaw), s = Math.sin(at.yaw), ax = at.x + (zone === MON ? map * 200 : 0);
    for (const h of player.hands) if (h.live) { const a = h.pos.x - ax, b = h.pos.z - at.z, out = a * s + b * c, u = a * c - b * s; if (out > 0 && out < .21) for (const q of keys) if (Math.abs(u - q.u) < q.w / 2 && Math.abs(h.pos.y - q.y) < (q.r || .085)) now = q.k; }
    if (now && now !== lastKey) press(now); return now;
  }

  // ---- page around the game ----
  let vrOK = false;
  function pageMe() { $('dots').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-checked', i === mine.c)); if (document.activeElement !== $('nick')) $('nick').value = mine.n; }
  $('dots').innerHTML = PALETTE.map((c, i) => `<button type="button" role="radio" aria-label="${['Yellow', 'Orange', 'Red', 'Pink', 'Lilac', 'Purple', 'Blue', 'Teal', 'Green', 'Lime', 'White', 'Grey'][i]}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('');
  $('dots').querySelectorAll('button').forEach((b, i) => b.onclick = () => myself(mine.n, i));
  $('you').onsubmit = e => e.preventDefault();
  $('nick').onchange = () => { const v = $('nick').value, n = goodName(v); if (n || !v.trim()) { myself(n, mine.c); $('nickmsg').textContent = n ? `You are ${n}.` : 'Pick a nickname, not your real name.'; } else $('nickmsg').textContent = 'Please choose a different name. Letters and numbers only.'; }; pageMe();
  const roomText = () => { const r = !!net.role && !net.isPublic; $('room').hidden = r || !vrOK; $('solo').hidden = r || !vrOK; $('inroom').hidden = !r; if (!r) return; $('mute').textContent = net.muted ? 'Turn mic on' : 'Turn mic off'; $('mute').hidden = !net.mic; $('talk').textContent = `Private room ${net.code}: ${net.count} of 8 players here. ${net.mic ? net.muted ? 'Your mic is off.' : 'Your mic is on.' : 'No microphone, so you can only listen.'}`; };
  const toggleMute = () => { if (net.mic) { net.setMuted(!net.muted); roomText(); draw(); } };
  const enterRoom = async act => {
    const all = $('room').querySelectorAll('button,input'); all.forEach(b => b.disabled = true); $('talk').textContent = 'Connecting. Allow the microphone if asked.';
    try { await act(); net.setMuted(false); roomText(); } catch (e) { net.closeMic(); $('talk').textContent = e.type === 'peer-unavailable' ? 'No room has that code. Check it with your friend.' : e.message === 'full' ? 'That room is full.' : 'Could not connect. Check the internet connection and try again.'; }
    all.forEach(b => b.disabled = false);
  };
  $('make').onclick = () => enterRoom(() => net.host());
  $('room').onsubmit = e => { e.preventDefault(); const c = cleanCode($('code').value); if (c.length < 6) $('talk').textContent = 'Room codes have 6 letters or numbers.'; else enterRoom(() => net.join(c)); };
  $('mute').onclick = toggleMute; $('leave').onclick = () => { net.leave(); net.closeMic(); left('You left the room. Your mic is off.'); };
  addEventListener('pagehide', () => net.leave());

  // ---- controllers ----
  const grips = [0, 1].map(i => {
    const g = renderer.xr.getControllerGrip(i), ray = renderer.xr.getController(i); rig.add(g, ray); g.userData.side = -1; g.userData.ray = ray;
    g.addEventListener('connected', e => { const s = e.data.handedness === 'left' ? 0 : e.data.handedness === 'right' ? 1 : i; g.userData.side = s; sources[s] = e.data; });
    g.addEventListener('disconnected', () => { const s = g.userData.side; g.userData.side = -1; if (s >= 0) { sources[s] = null; player.hands[s].live = false; arms[s].h.visible = arms[s].a.visible = false; } });
    return g;
  });
  const armed = [true, true], down = [{}, {}], palm = V(), aim = V(), to = V();
  arms[0].h.add(wrist.m); wrist.m.position.set(0, .1, -.06); wrist.m.rotation.set(-Math.PI / 2 + .35, 0, 0);
  const near = (p, r) => player.hands.some(h => h.live && h.pos.distanceTo(p) < r);
  let chimeWait = 0;
  player.onTouch = (i, h) => {
    const v = Math.min(1, h.push.length() * 12); sfx.slap(h.pos, v); try { sources[i]?.gamepad?.hapticActuators?.[0]?.pulse(.2 + v * .5, 30)?.catch?.(() => {}); } catch {}
    if (zone === HUB && chimeWait <= 0) CHIMES.forEach((c, k) => { if (Math.hypot(h.pos.x - c.x, h.pos.z - c.z) < .36 && h.pos.y < c.y * 2 + .2) { chimeWait = .08; chime(k); if (net.role) net.cast({ t: 'note', i: k, by: me }); } });
  };
  function pointMute(ray) {
    aim.set(0, 0, -1).applyQuaternion(ray.quaternion).applyQuaternion(rig.quaternion); let best = .16, target = -1; const from = player.world(ray.position, V());
    for (const i of people) if (friends[i]?.vr && whereIs(i) === zone) { to.subVectors(crit[i].pos, from); if (to.length() < 20) { const a = to.angleTo(aim); if (a < best) { best = a; target = i; } } }
    if (target >= 0) { net.toggleQuiet(target); tell(`${nm(target)} ${net.isQuiet(target) ? 'muted' : 'unmuted'}`, 3); }
  }

  let ringWait = 0, doorWait = 0, hitWait = 0, heart = 0;
  function play(dt, frame) {
    const pose = frame.getViewerPose(renderer.xr.getReferenceSpace()); if (!pose) return;
    const p = pose.transform.position, o = pose.transform.orientation; player.headLocal.set(p.x, p.y, p.z);
    for (const g of grips) {
      const s = g.userData.side; if (s < 0) continue; const h = player.hands[s], live = g.visible;
      if (live) h.local.copy(g.position).add(palm.set(0, 0, -.05).applyQuaternion(g.quaternion));
      if (live && !h.live) { player.aim(h); h.pos.copy(h.target); h.on = false; } h.live = live; arms[s].h.visible = arms[s].a.visible = live;
      const gp = sources[s]?.gamepad; if (!gp) continue;
      const ax = gp.axes[2] ?? gp.axes[0] ?? 0; if (Math.abs(ax) < .4) armed[s] = true; else if (armed[s] && Math.abs(ax) > .7) { armed[s] = false; player.turn(-Math.sign(ax) * Math.PI / 6); }
      const click = (k, f) => { const b = !!gp.buttons[k]?.pressed; if (b && !down[s][k]) f(); down[s][k] = b; };
      click(0, () => { if (zone === MON && M.h === me && M.mode === 'round') { if (M.c <= 0) guest() ? net.cast({ t: 'power' }) : games[MON].power(me); } else pointMute(g.userData.ray); }); click(3, () => { if (net.role) { net.allQuiet = !net.allQuiet; tell(net.allQuiet ? 'Everyone muted' : 'Everyone unmuted', 3); } }); click(4, () => comfort = !comfort); click(5, toggleMute);
    }
    quat.set(o.x, o.y, o.z, o.w); yawOnly.setFromQuaternion(quat, 'YXZ'); yawOnly.y += rig.rotation.y;
    if (!player.placed) go(HUB);
    player.drag = zone === MON && M.mode === 'round' && M.h !== me && !isOut(M, me) && inGoo(M, player.head) ? .35 : 1;
    player.update(dt); rig.updateMatrix(); quat.set(o.x, o.y, o.z, o.w).premultiply(rig.quaternion); fwd.set(0, 0, -1).applyQuaternion(quat); yawOnly.setFromQuaternion(quat, 'YXZ');
    for (const g of grips) { const s = g.userData.side; if (s < 0) continue; const A = arms[s], h = player.hands[s]; A.h.position.copy(h.pos); A.h.quaternion.copy(rig.quaternion).multiply(g.quaternion); shoulder.set(A.s * .19, -.24, .06).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yawOnly.y).add(player.head); stretch(A.a, shoulder, h.pos); }
    listen(player.head, fwd);
    const speed = player.held ? 0 : player.vel.length(), m = tunnel.material; m.opacity += ((comfort ? THREE.MathUtils.clamp((speed - 2) / 4, 0, .9) : 0) - m.opacity) * Math.min(1, dt * 8); tunnel.visible = m.opacity > .02;

    ringWait -= dt; doorWait -= dt; chimeWait -= dt; hitWait -= dt; sayT -= dt;
    const start = mon => { ringWait = 1.5; if (guest()) net.cast({ t: 'start', z: zone, mon }); else begin(me, zone, mon); };
    const ring = zone === HUB ? null : V((zone === MON ? 400 + map * 200 : 0)).add(BELL);
    if (ringWait <= 0 && ring && near(ring, .28)) { bells[zone].userData.swing = 1; sfx.bell(ring); start(false); }
    else if (ringWait <= 0 && zone === MON && M.mode === 'free' && near(shift(MASK), .3)) { sfx.growl(shift(MASK)); start(true); }
    if (doorWait <= 0) for (const d of Z[spot(zone)].doors) { const a = player.head.x - d.x, b = player.head.z - d.z, c = Math.cos(d.yaw), s = Math.sin(d.yaw); if (Math.abs(a * c - b * s) < 1.05 && Math.abs(a * s + b * c) < .35 && player.head.y < 2.7) { doorWait = 1; sfx.door(); go(d.to); looks(); break; } }
    if (zone === HUB && player.vel.y < .5 && Math.hypot(player.head.x - DRUM.x, player.head.z - DRUM.z) < 2 && player.head.y < DRUM.y + .62) { player.letGo(); player.vel.y = 8.5; sfx.boing(DRUM); buzz(.6, 80); }
    for (const p of PADS) if (p.z === zone) { p.last = usePad(p, p.last); p.draw(p.last); }
    const G = games[zone];
    if (G && G.g.mode === 'round') {
      if (G.g.h === me && hitWait <= 0) for (const i of list(zone)) if (i !== me && !(zone === MON && isOut(M, i)) && near(posOf(i), zone === MON ? .62 : .52)) { hitWait = .25; guest() ? net.cast({ t: 'hit', i }) : G.hit(me, i); break; }
      if (zone === MON && M.h !== me && M.h >= 0 && !isOut(M, me)) { const d = posOf(M.h).distanceTo(player.head); heart -= dt; if (d < 13 && heart <= 0 && !gone()) { heart = .45 + d * .07; sfx.heart(.6 * (1 - d / 14)); } }
    }
  }

  const rate = { n: 0, t: 0 }; let last = 0, tickF = 0; const heat = V();
  function tick(time, frame) {
    const gap = (time - last) / 1000, dt = Math.min(.1, Math.max(.001, gap)); last = time; if (inVR() && gap > 0 && gap < .5) { rate.n++; rate.t += gap; }
    const vr = inVR(), s = renderer.xr.getSession(); if (vr && s.visibilityState === 'hidden') return;
    if (vr && frame) play(dt, frame);
    else { if (zone !== HUB) show(HUB); const a = Math.sin(time * .00008) * .4 + .2; rig.position.set(0, 0, 0); rig.rotation.y = 0; camera.position.set(200 + Math.sin(a) * 14, 3.4, Math.cos(a) * 14); camera.lookAt(200, 3, -3); }
    const now = performance.now(); friends.forEach(f => { if (f?.vr && now - f.last > 5000) f.vr = false; });
    if (guest()) { for (const g of [T, M]) if (g.mode === 'round') g.f = Math.max(0, g.f - dt); else g.w -= dt; } else { games[TAG].step(dt); games[MON].step(dt); }
    notice2(); draw();
    if (vr && zone === TAG && T.mode === 'round') { const e = T.f < 5 ? .25 : T.f < 12 ? .5 : 1, k = Math.floor(T.f / e); if (k !== tickF) { tickF = k; sfx.tick(T.f < 5); } }

    crit.forEach((b, i) => {
      if (i === me) { b.root.visible = false; return; }
      if (!isBot(i)) { const f = friends[i], here = !!f?.vr && whereIs(i) === zone; b.root.visible = here; if (!f) return; if (f.vr) { b.follow(dt, f.pose, f.snap); f.snap = false; b.setTag(M.h === i && gone() ? '' : nm(i) + (net.isQuiet(i) ? ' (muted)' : '')); } b.bubble.visible = net.place(i, f.vr && vr ? b.pos : player.head, !(f.vr && vr) || here); return; }
      const z = home(i), G = games[z], on = !G || list(z).includes(i) || !folk(z).length; b.root.visible = z === zone && on && !(z === MON && isOut(M, i)); if (z !== zone && (guest() || !folk(z).length)) return;
      const goal = G ? G.goal(i) : {}, was = b.t; b.update(dt, goal || {}, guest() || !goal, c => vr && z === zone && sfx.land(c.pos)); if (vr && z === zone && was === 1 && b.t < 1) sfx.hop(b.pos);
    });
    if (zone === TAG && T.h >= 0 && Math.random() < dt * 40) { T.h !== me ? crit[T.h].bulb.getWorldPosition(heat) : heat.copy(player.hands[Math.random() * 2 | 0].pos); burst(heat, 1, 1.5); }
    if (zone === HUB) { fire.scale.setScalar(1.5 + Math.sin(time * .013) * .2 + Math.sin(time * .031) * .12); if (Math.random() < dt * 8) burst(fire.position, 1, 2); }
    if (zone === HUB) { for (const c of [double, model]) c.update(dt, {}, true, () => {}); shown3.forEach((p, i) => p.rotation.y = Math.PI + Math.sin(time * .0012 + i) * .45); if (!vr) { drawShop(''); drawVanity(''); drawPad(''); } }
    lanterns.forEach(({ m, g }, k) => { const v = M.lamps[k]; m.material.color.setHex(v >= 1 ? 0xfff2b0 : 0x5a86c8).lerp(heatC, v >= 1 ? 0 : v); m.rotation.y = time * .001; g.visible = v > 0; g.scale.setScalar(.3 + v * 2.6); });
    goop.forEach((m, i) => { const q = zone === MON && M.goo[i]; m.visible = !!q; if (q) { m.position.set(q[0], q[1] + .02, q[2]); m.scale.setScalar(Math.min(1, q[3] * 1.5)); } }); if (zone === MON) figures.forEach((p, i) => p.rotation.y = KINDPAD.yaw + Math.PI + Math.sin(time * .0012 + i) * .5);
    mask.visible = M.mode === 'free'; mask.position.y = MASK.y + Math.sin(time * .002) * .04; veils.forEach((v, i) => v.material.opacity = .55 + .15 * Math.sin(time * .002 + i));
    for (let i = 0; i < N; i++) if (life[i] > 0) { life[i] -= dt; sv[i].y -= 4 * dt; sp[i * 3] += sv[i].x * dt; sp[i * 3 + 1] = life[i] > 0 ? sp[i * 3 + 1] + sv[i].y * dt : -99; sp[i * 3 + 2] += sv[i].z * dt; } sg.attributes.position.needsUpdate = true;
    sync(dt); for (const b of bells) if (b) { b.userData.swing *= Math.exp(-2 * dt); b.rotation.z = Math.sin(time * .02) * b.userData.swing * .5; }
    renderer.render(scene, camera);
  }
  const heatC = new THREE.Color(0xffb050);
  show(HUB); size(); renderer.setAnimationLoop(tick);

  // ---- entering VR (the only way to play) ----
  const note = $('note'), xr = navigator.xr;
  const check = async () => {
    try { vrOK = !!await xr?.isSessionSupported('immersive-vr'); } catch { vrOK = false; }
    $('enter').hidden = $('you').hidden = !vrOK; roomText();
    note.textContent = vrOK ? 'Enter VR takes you to the public hub, where you may meet strangers. Your mic starts off. Players connect directly, so others could find out your IP address. You need both controllers and clear space.' : !isSecureContext ? 'VR only starts from a secure https:// address.' : 'This game is VR only. Open this page in your headset’s browser to play.';
  };
  xr?.addEventListener?.('devicechange', check); check();
  const quality = () => { let q = NaN; try { q = parseFloat(localStorage.getItem('fusetail-sharp')); } catch {} return q >= .6 && q <= 1 ? q : /Quest 2/.test(navigator.userAgent) ? .85 : 1; };
  async function enter(alone) {
    startSound(); const btns = [$('enter'), $('solo')]; btns.forEach(b => b.disabled = true); const pub = !alone && !net.role; wants = pub ? 'public' : net.role ? 'private' : 'alone';
    if (pub) { await net.openMic(); net.setMuted(true); }
    try {
      const s = await xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); let napping = 0; leaving = false;
      s.addEventListener('visibilitychange', () => { clearTimeout(napping); if (wants !== 'public') return; if (s.visibilityState === 'hidden') napping = setTimeout(() => { if (net.role === 'host' && net.isPublic) { net.leave(); takePlace(0); roster([]); } }, 8000); else if (!net.role) publicHub(); }); // a host who takes the headset off hands the hub on
      s.addEventListener('end', () => { leaving = true; clearTimeout(napping); arms.forEach(a => { a.h.visible = a.a.visible = false; }); tunnel.visible = false; player.locked = false; net.search = null; if (!net.role || net.isPublic) { net.leave(); net.closeMic(); takePlace(0); roster([]); } camera.fov = 60; setTimeout(size, 50); });
      player.placed = false; rate.n = rate.t = 0; const sharp = quality(); renderer.xr.setFramebufferScaleFactor(sharp); await renderer.xr.setSession(s); renderer.xr.setFoveation(1);
      s.addEventListener('end', () => { // if it ran slowly, draw fewer pixels next time; the page says so
        if (rate.t < 20) return; const fps = Math.round(rate.n / rate.t), next = fps < 62 ? Math.max(.6, sharp - .15) : sharp; try { localStorage.setItem('fusetail-sharp', next); } catch {}
        note.textContent = `That ran at ${fps} frames a second.${next < sharp ? ' Next time the picture will be a little softer so it runs faster.' : ''} Press Enter VR to play again.`;
      }); if (pub) publicHub();
    } catch (e) { if (pub) net.closeMic(); note.textContent = e.name === 'SecurityError' || e.name === 'NotAllowedError' ? 'Ready. Press Enter VR once more.' : `VR did not start: ${e.message}`; }
    btns.forEach(b => b.disabled = false);
  }
  $('enter').onclick = () => enter(false); $('solo').onclick = () => enter(true);
  if (location.hash === '#debug') window.fusetail = { keys, BOOTH, T, M, games, player, crit, friends, net, renderer, go, begin, list, folk, me: () => me, zone: () => zone, Z, LANTERNS: Z[MON].lanterns, MASK, nm, col, mine, dkeys, mkeys, skeys, kkeys, KINDPAD, SHOP, purse, DRESS, MAPPAD, map: () => map, arms: () => arms };
}
size(); setTimeout(boot, 30);
