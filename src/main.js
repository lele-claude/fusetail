import * as THREE from 'three';
import { buildWorld, buildNodes, nodes, rnd, BELL, SPAWN } from './world.js';
import { Player } from './player.js';
import { Critter, makeHand, makeArm, makeGlow, stretch } from './critter.js';
import { startSound, listen, sfx } from './sound.js';

const FUSE = 40, ROUNDS = 5, NAMES = ['You', 'Pip', 'Bramble', 'Tuck', 'Nimbus', 'Fig'], COLS = [0xffc64a, 0x3fc4b4, 0xf2477c, 0x8f6af0, 0xf4f0ff, 0xff7a3d];
const V = () => new THREE.Vector3(), $ = i => document.getElementById(i);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .05, 200), rig = new THREE.Group();
rig.add(camera); scene.add(rig);
const size = () => { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', size);

function boot() {
  buildWorld(scene); buildNodes();
  const player = new Player(rig), start = [...nodes.keys()].filter(i => nodes[i].p.distanceTo(SPAWN) > 7 && nodes[i].out.length > 3);
  const bots = NAMES.slice(1).map((n, i) => new Critter(scene, n, COLS[i + 1], start[rnd() * start.length | 0]));

  // ---- player's own arms ----
  const arms = [-1, 1].map(s => { const h = makeHand(COLS[0], s), a = makeArm(COLS[0]), g = makeGlow(); g.scale.setScalar(.45); g.visible = false; h.add(g); scene.add(h, a); h.visible = a.visible = false; return { s, h, a, g }; });
  const shoulder = V(), fwd = V(), quat = new THREE.Quaternion(), yawOnly = new THREE.Euler();

  // ---- signs ----
  const sign = (w, h, px) => { const c = document.createElement('canvas'); c.width = px; c.height = px * h / w | 0; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); return { m, tex, c, x: c.getContext('2d') }; };
  const face = (s, x, y, z, yaw) => { s.m.position.set(x + Math.sin(yaw) * .075, y, z + Math.cos(yaw) * .075); s.m.rotation.y = yaw; scene.add(s.m); };
  const F = '"Trebuchet MS",system-ui,sans-serif';
  const how = sign(2.4, 1.5, 1024), board = sign(2, 1.5, 860), wrist = sign(.17, .085, 256);
  face(how, -2.6, 1.3, 14.9, .5); face(board, 4, 1.3, 14.7, -.5);
  { const { x, c, tex } = how; x.fillStyle = '#ffe8c8'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#3a1c4a'; x.font = `900 78px ${F}`; x.fillText('Move with your arms', 50, 100); x.font = `700 42px ${F}`;
    ['Push the ground down and back to leap.', 'Hang off an edge and pull to climb.', 'Press a stem from both sides to go up it.', 'Tail on fire? Slap someone, quick!', 'Stick: turn.  A or X: comfort tunnel.', 'Ring the bell to start a match.'].forEach((s, i) => x.fillText(s, 50, 185 + i * 76)); tex.needsUpdate = true; }

  const bell = new THREE.Group(); { const m = new THREE.MeshLambertMaterial({ color: 0xffc64a, side: THREE.DoubleSide }); const b = new THREE.Mesh(new THREE.LatheGeometry([[0, .2], [.08, .19], [.12, .1], [.15, -.05], [.22, -.13]].map(p => new THREE.Vector2(...p)), 18), m); bell.add(b); bell.position.copy(BELL); scene.add(bell); }
  let bellSwing = 0, bellWait = 0;

  // ---- sparks ----
  const N = 90, sp = new Float32Array(N * 3).fill(-99), sv = Array.from({ length: N }, V), life = new Float32Array(N); let si = 0;
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: makeGlow().material.map, color: 0xffd070, size: .14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sparks.frustumCulled = false; scene.add(sparks);
  const burst = (p, n, s) => { while (n--) { const i = si++ % N; p.toArray(sp, i * 3); sv[i].set(Math.random() - .5, Math.random() * .8, Math.random() - .5).multiplyScalar(s); life[i] = .4 + Math.random() * .6; } };

  // ---- comfort tunnel ----
  const vg = new THREE.RingGeometry(.15, .9, 40, 3), vp = vg.attributes.position, va = new Float32Array(vp.count * 4);
  for (let i = 0; i < vp.count; i++) { va[i * 4] = .1; va[i * 4 + 1] = .05; va[i * 4 + 2] = .18; va[i * 4 + 3] = Math.hypot(vp.getX(i), vp.getY(i)) < .16 ? 0 : 1; }
  vg.setAttribute('color', new THREE.BufferAttribute(va, 4));
  const tunnel = new THREE.Mesh(vg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); tunnel.position.z = -.25; tunnel.renderOrder = 99; tunnel.visible = false; camera.add(tunnel);
  let comfort = true;

  // ---- match rules: 0 is the player, 1–5 the others ----
  const G = { mode: 'free', holder: -1, fuse: 0, round: 0, score: [0, 0, 0, 0, 0, 0], safe: -1, safeT: 0, t: 0, msg: 'Ring the bell', loser: -1 };
  const posOf = i => i ? bots[i - 1].pos : player.head;
  const sources = [null, null];
  const buzz = (i, s, ms) => { try { sources[i]?.gamepad?.hapticActuators?.[0]?.pulse(s, ms)?.catch?.(() => {}); } catch {} };
  function give(i, from) {
    G.holder = i; G.safe = from; G.safeT = 2; bots.forEach((b, k) => b.setLit(k + 1 === i)); arms.forEach(a => a.g.visible = i === 0);
    if (i >= 0) { sfx.tag(posOf(i)); burst(posOf(i), 18, 4); } if (!i || !from) { buzz(0, .9, 160); buzz(1, .9, 160); } draw();
  }
  function round() { G.round++; G.mode = 'count'; G.t = 3; G.fuse = FUSE; give(G.round === 1 ? 1 + (rnd() * 5 | 0) : rnd() * 6 | 0, -1); }
  function startMatch() { G.score.fill(0); G.round = 0; round(); }
  function fizzle() {
    G.loser = G.holder; const p = posOf(G.holder); sfx.fizz(p); burst(p, 60, 7); if (!G.holder) { buzz(0, 1, 500); buzz(1, 1, 500); }
    G.score.forEach((_, i) => { if (i !== G.holder) G.score[i]++; }); give(-1, -1); G.mode = 'rest'; G.t = 5; draw();
  }
  function rules(dt) {
    G.safeT -= dt;
    if (G.mode === 'count' && (G.t -= dt) <= 0) { G.mode = 'round'; sfx.bell(posOf(G.holder)); }
    else if (G.mode === 'round') {
      const b = G.fuse; G.fuse -= dt; const every = G.fuse < 5 ? .25 : G.fuse < 12 ? .5 : 1;
      if (Math.floor(b / every) !== Math.floor(G.fuse / every)) sfx.tick(G.fuse < 5);
      if (G.fuse <= 0) return fizzle();
      const from = G.holder;
      for (let i = 0; i < 6; i++) {
        if (i === from || (i === G.safe && G.safeT > 0)) continue;
        let hit;
        if (from === 0) hit = player.hands.some(h => h.live && h.pos.distanceTo(posOf(i)) < .52);
        else hit = posOf(from).distanceTo(posOf(i)) < (i ? .95 : .85);
        if (hit && (from === 0 || G.safeT < 1.2)) { give(i, from); break; }
      }
    } else if (G.mode === 'rest' && (G.t -= dt) <= 0) { if (G.round < ROUNDS) round(); else { G.mode = 'free'; sfx.win(); draw(); } }
  }
  const status = () => {
    const h = G.holder; if (G.mode === 'count') return [h ? `${NAMES[h]} is lit` : 'You are lit!', Math.ceil(G.t) + '…'];
    if (G.mode === 'round') return [h ? `${NAMES[h]} is lit` : 'Slap someone!', Math.ceil(G.fuse) + 's'];
    if (G.mode === 'rest') return [G.loser ? `${NAMES[G.loser]} fizzled` : 'You fizzled', `${G.score[0]} pts`];
    if (G.round) { const m = Math.max(...G.score), w = G.score.map((s, i) => s === m ? NAMES[i] : 0).filter(Boolean); return [w.length > 1 ? 'Shared win' : w[0] === 'You' ? 'You win!' : `${w[0]} wins`, `${G.score[0]} pts`]; }
    return ['Ring the bell', 'to start'];
  };
  let shown = '';
  function draw() {
    const [a, b] = status(), key = a + b + G.score + G.round; if (key === shown) return; shown = key;
    { const { x, c, tex } = wrist; x.fillStyle = G.holder === 0 ? '#ff6b4a' : '#2a1c4d'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = G.holder === 0 ? '#2a0f16' : '#fff4e0'; x.textAlign = 'center'; x.font = `800 30px ${F}`; x.fillText(a, 128, 42, 240); x.font = `900 58px ${F}`; x.fillText(b, 128, 104, 240); tex.needsUpdate = true; }
    const { x, c, tex } = board; x.fillStyle = '#3a1c4a'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'left'; x.fillStyle = '#ffe8c8'; x.font = `900 60px ${F}`; x.fillText(G.round ? (G.mode === 'free' ? `${a}  Ring to replay` : `Round ${G.round} of ${ROUNDS}`) : 'Free play', 44, 84, 770);
    NAMES.map((n, i) => [n, G.score[i], i]).sort((p, q) => q[1] - p[1]).forEach(([n, s, i], r) => { const y = 170 + r * 82; x.fillStyle = '#' + COLS[i].toString(16).padStart(6, '0'); x.beginPath(); x.arc(70, y - 16, 24, 0, 7); x.fill(); x.fillStyle = i === G.holder ? '#ff8a5a' : '#fff4e0'; x.font = `700 50px ${F}`; x.fillText(n + (i === G.holder ? ' (lit)' : ''), 120, y); x.textAlign = 'right'; x.fillText(s, 800, y); x.textAlign = 'left'; });
    tex.needsUpdate = true;
  }
  draw();

  // ---- controllers ----
  const grips = [0, 1].map(i => {
    const g = renderer.xr.getControllerGrip(i); rig.add(g); g.userData.side = -1;
    g.addEventListener('connected', e => { const s = e.data.handedness === 'left' ? 0 : e.data.handedness === 'right' ? 1 : i; g.userData.side = s; sources[s] = e.data; });
    g.addEventListener('disconnected', () => { const s = g.userData.side; g.userData.side = -1; if (s >= 0) { sources[s] = null; player.hands[s].live = false; arms[s].h.visible = arms[s].a.visible = false; } });
    return g;
  });
  const armed = [true, true], pressed = [false, false], palm = V();
  arms[0].h.add(wrist.m); wrist.m.position.set(0, .1, -.06); wrist.m.rotation.set(-Math.PI / 2 + .35, 0, 0);
  player.onTouch = (i, h) => { const v = Math.min(1, h.push.length() * 12); sfx.slap(h.pos, v); buzz(i, .2 + v * .5, 30); };

  function play(dt, frame) {
    const pose = frame.getViewerPose(renderer.xr.getReferenceSpace()); if (!pose) return;
    const p = pose.transform.position, o = pose.transform.orientation; player.headLocal.set(p.x, p.y, p.z);
    for (const g of grips) {
      const s = g.userData.side; if (s < 0) continue; const h = player.hands[s], live = g.visible;
      if (live) h.local.copy(g.position).add(palm.set(0, 0, -.05).applyQuaternion(g.quaternion));
      if (live && !h.live) { player.aim(h); h.pos.copy(h.target); h.on = false; } h.live = live; arms[s].h.visible = arms[s].a.visible = live;
      const gp = sources[s]?.gamepad; if (!gp) continue;
      const ax = gp.axes[2] ?? gp.axes[0] ?? 0; if (Math.abs(ax) < .4) armed[s] = true; else if (armed[s] && Math.abs(ax) > .7) { armed[s] = false; player.turn(-Math.sign(ax) * Math.PI / 6); }
      const btn = !!gp.buttons[4]?.pressed; if (btn && !pressed[s]) comfort = !comfort; pressed[s] = btn;
    }
    if (!player.placed) player.spawn();
    player.update(dt);
    quat.set(o.x, o.y, o.z, o.w).premultiply(rig.quaternion); fwd.set(0, 0, -1).applyQuaternion(quat); yawOnly.setFromQuaternion(quat, 'YXZ');
    for (const g of grips) { const s = g.userData.side; if (s < 0) continue; const A = arms[s], h = player.hands[s]; A.h.position.copy(h.pos); A.h.quaternion.copy(rig.quaternion).multiply(g.quaternion); shoulder.set(A.s * .19, -.24, .06).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yawOnly.y).add(player.head); stretch(A.a, shoulder, h.pos); }
    listen(player.head, fwd);
    const speed = player.held ? 0 : player.vel.length(), m = tunnel.material; m.opacity += ((comfort ? THREE.MathUtils.clamp((speed - 2) / 4, 0, .9) : 0) - m.opacity) * Math.min(1, dt * 8); tunnel.visible = m.opacity > .02;
    bellWait -= dt; if (bellWait <= 0) for (const h of player.hands) if (h.live && h.pos.distanceTo(BELL) < .28) { bellWait = 1.5; bellSwing = 1; sfx.bell(BELL); if (G.mode === 'free') startMatch(); }
    rules(dt); draw();
  }

  let last = 0; const heat = V();
  function tick(time, frame) {
    const dt = Math.min(.034, Math.max(.001, (time - last) / 1000)); last = time;
    const vr = renderer.xr.isPresenting, s = renderer.xr.getSession();
    if (vr && s.visibilityState === 'hidden') return;
    if (vr && frame) play(dt, frame);
    else { const a = Math.sin(time * .00008) * .5 + .25; rig.position.set(0, 0, 0); rig.rotation.y = 0; camera.position.set(Math.sin(a) * 19, 4.2, Math.cos(a) * 19); camera.lookAt(0, 3.6, 0); }
    const holder = G.holder, live = G.mode === 'round' || G.mode === 'count';
    let prey = null; if (holder > 0) { let b = 1e9; for (let i = 0; i < 6; i++) if (i !== holder && !(i === G.safe && G.safeT > 0)) { const d = posOf(i).distanceTo(posOf(holder)) * (i ? 1 : .85); if (d < b) { b = d; prey = posOf(i); } } }
    bots.forEach((b, i) => { const was = b.t; b.update(dt, !live ? {} : i + 1 === holder ? { chase: prey } : { flee: posOf(holder) }, G.mode === 'count' && i + 1 === holder, c => vr && sfx.land(c.pos)); if (vr && was === 1 && b.t < 1) sfx.hop(b.pos); });
    if (live && holder >= 0 && Math.random() < dt * 40) { holder ? bots[holder - 1].bulb.getWorldPosition(heat) : heat.copy(player.hands[Math.random() * 2 | 0].pos); burst(heat, 1, 1.5); }
    for (let i = 0; i < N; i++) if (life[i] > 0) { life[i] -= dt; sv[i].y -= 4 * dt; sp[i * 3] += sv[i].x * dt; sp[i * 3 + 1] = life[i] > 0 ? sp[i * 3 + 1] + sv[i].y * dt : -99; sp[i * 3 + 2] += sv[i].z * dt; } sg.attributes.position.needsUpdate = true;
    bellSwing *= Math.exp(-2 * dt); bell.rotation.z = Math.sin(time * .02) * bellSwing * .5;
    renderer.render(scene, camera);
  }
  size(); renderer.setAnimationLoop(tick);

  // ---- entering VR (the only way to play) ----
  const btn = $('enter'), note = $('note'), xr = navigator.xr;
  const check = async () => {
    let ok = false; try { ok = await xr?.isSessionSupported('immersive-vr'); } catch {}
    btn.hidden = !ok; note.textContent = ok ? 'You need both controllers and clear space at arm’s length.' : !isSecureContext ? 'VR only starts from a secure https:// address.' : 'This game is VR only. Open this page in your headset’s browser to play.';
  };
  xr?.addEventListener?.('devicechange', check); check();
  btn.onclick = async () => {
    startSound(); btn.disabled = true;
    try {
      const s = await xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] });
      s.addEventListener('end', () => { arms.forEach(a => { a.h.visible = a.a.visible = false; }); tunnel.visible = false; if (G.holder >= 0) give(-1, -1); G.mode = 'free'; G.round = 0; camera.fov = 60; setTimeout(size, 50); draw(); });
      player.placed = false; await renderer.xr.setSession(s); renderer.xr.setFoveation(1);
    } catch (e) { note.textContent = `VR did not start: ${e.message}`; }
    btn.disabled = false;
  };
  if (location.hash === '#debug') window.fusetail = { G, player, bots, nodes, renderer, startMatch, give };
}
size(); setTimeout(boot, 30);
