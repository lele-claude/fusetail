// Every sound is synthesised; nothing is loaded.
let ac, out, noise;
export function startSound() {
  if (ac) return ac.resume();
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const w = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); w.buffer = noise; w.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = .035; w.connect(f).connect(g).connect(out); w.start();
}
export function listen(p, fwd) {
  if (!ac) return; const l = ac.listener, s = (k, v) => l[k] && (l[k].value = v);
  s('positionX', p.x); s('positionY', p.y); s('positionZ', p.z); s('forwardX', fwd.x); s('forwardY', fwd.y); s('forwardZ', fwd.z);
}
function dest(at, vol, len) {
  const g = ac.createGain(), T = ac.currentTime; g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(.0005, T + len);
  if (!at) { g.connect(out); return g; }
  const p = ac.createPanner(); p.panningModel = 'HRTF'; p.refDistance = 2; p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z; g.connect(p).connect(out); return g;
}
function tone(at, f1, f2, len, vol, type = 'sine', delay = 0) { const o = ac.createOscillator(), T = ac.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f1, T); o.frequency.exponentialRampToValueAtTime(f2, T + len); o.connect(dest(at, vol, len + delay)); o.start(T); o.stop(T + len); }
function hiss(at, freq, len, vol) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq; s.connect(f).connect(dest(at, vol, len)); s.start(0, Math.random() * .5); s.stop(ac.currentTime + len); }
export const audio = () => ({ ac, out });
export const sfx = {
  slap: (p, v) => ac && (hiss(p, 700, .09, .25 + v * .5), tone(p, 130, 60, .09, .2 + v * .3)),
  hop: p => ac && tone(p, 260, 520, .12, .16, 'triangle'),
  land: p => ac && hiss(p, 500, .08, .35),
  tag: p => ac && [520, 780, 1170].forEach((f, i) => tone(p, f, f * 1.05, .16, .3, 'square', i * .06)),
  tick: hi => ac && tone(null, hi ? 1500 : 1000, hi ? 1400 : 950, .04, .12, 'square'),
  bell: p => ac && [660, 1320, 1985].forEach((f, i) => tone(p, f, f * .995, 1.4 - i * .3, .35 / (i + 1))),
  fizz: p => ac && (hiss(p, 2400, .9, .9), tone(p, 300, 40, .7, .6, 'sawtooth')),
  win: () => ac && [523, 659, 784, 1047].forEach((f, i) => tone(null, f, f, .3, .2, 'triangle', i * .12)),
};
