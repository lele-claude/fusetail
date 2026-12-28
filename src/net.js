// Private rooms: friends join with a code. Game data goes through whoever made the room;
// voices go straight between players. A PeerJS broker is only used to introduce them.
import { Peer } from 'peerjs';
import { startSound, audio } from './sound.js';

const PREFIX = 'fusetail-v2-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', SLOTS = 6;
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => LETTERS[b % LETTERS.length]).join('');
export const cleanCode = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

export class Net {
  /** on: { message(slot, data), roster(ids), joined(), left(reason) } */
  constructor(on) { this.on = on; this.reset(); }
  reset() { this.role = null; this.slot = 0; this.code = ''; this.ids = Array(SLOTS).fill(null); this.conns = Array(SLOTS).fill(null); this.voices = Array(SLOTS).fill(null); this.peer = null; this.mic = null; this.muted = false; this.heard = Array(SLOTS).fill(0); }
  get count() { return this.ids.filter(Boolean).length; }

  async openMic() {
    startSound(); const { ac } = audio(); this.gain = ac.createGain(); this.send = ac.createMediaStreamDestination(); this.gain.connect(this.send);
    try {
      this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      this.source = ac.createMediaStreamSource(this.mic); this.source.connect(this.gain);
    } catch { this.mic = null; } // no microphone: a silent line still lets this player listen
  }
  get micState() { return !this.mic ? 'none' : this.muted ? 'off' : 'on'; }
  setMuted(m) { this.muted = m; this.mic?.getTracks().forEach(t => t.enabled = !m); if (this.gain) this.gain.gain.value = m ? 0 : 1; }

  open(id) {
    const opt = (location.hash === '#debug' && window.FUSETAIL_BROKER) || {};
    return new Promise((ok, no) => {
      const p = id ? new Peer(id, opt) : new Peer(opt), timer = setTimeout(() => { p.destroy(); no(new Error('timeout')); }, 15000);
      p.once('open', () => { clearTimeout(timer); ok(p); }); p.once('error', e => { clearTimeout(timer); if (!p.open) p.destroy(); no(e); });
    });
  }
  watch() { // keep the introduction line open so later friends can still join
    const p = this.peer; p.on('error', () => {}); p.on('disconnected', () => setTimeout(() => { if (p === this.peer && !p.destroyed) p.reconnect(); }, 2000));
    p.on('call', call => { // only answer people the room maker has let in
      const t0 = Date.now(), wait = () => { if (p !== this.peer) return; const s = this.ids.indexOf(call.peer); if (s >= 0 && s !== this.slot) { call.answer(this.send.stream); this.hear(s, call); } else if (Date.now() - t0 < 5000) setTimeout(wait, 100); else call.close(); };
      wait();
    });
  }

  async host() {
    await this.openMic();
    for (let i = 0; ; i++) { this.code = newCode(); try { this.peer = await this.open(PREFIX + this.code); break; } catch (e) { if (e.type !== 'unavailable-id' || i > 3) { this.leave(); throw e; } } }
    this.role = 'host'; this.slot = 0; this.ids[0] = this.peer.id; this.watch();
    this.peer.on('connection', c => c.on('open', () => {
      const s = this.ids.findIndex((v, i) => i && !v);
      if (s < 0) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
      this.ids[s] = c.peer; this.conns[s] = c; this.heard[s] = Date.now();
      const gone = () => { if (this.conns[s] === c) this.drop(s); };
      c.on('data', d => { if (this.conns[s] !== c || !d || typeof d !== 'object') return; this.heard[s] = Date.now(); this.on.message(s, d); });
      c.on('close', gone); c.on('error', gone);
      c.send({ t: 'welcome', slot: s, ids: this.ids }); this.tellRoster();
    }));
    this.beat(); this.on.joined();
  }
  async join(code) {
    await this.openMic(); this.code = code;
    try {
      this.peer = await this.open(); const c = this.peer.connect(PREFIX + code, { serialization: 'json', reliable: true });
      await new Promise((ok, no) => {
        const timer = setTimeout(() => no(new Error('timeout')), 15000), fail = e => { clearTimeout(timer); no(e); };
        this.peer.on('error', fail); c.on('error', fail); c.on('close', () => fail(new Error('closed')));
        c.on('data', d => {
          if (!d || typeof d !== 'object') return; this.heard[0] = Date.now();
          if (d.t === 'full') fail(new Error('full'));
          else if (d.t === 'welcome' && !this.role && Number.isInteger(d.slot) && d.slot > 0 && d.slot < SLOTS) { clearTimeout(timer); this.role = 'guest'; this.slot = d.slot; this.setRoster(d.ids); ok(); }
          else if (d.t === 'roster') { this.setRoster(d.ids); this.on.roster(this.ids); }
          else if (this.role) this.on.message(0, d);
        });
      });
      this.conns[0] = c; c.on('close', () => { if (this.conns[0] === c) { this.leave(); this.on.left('The room closed.'); } });
      this.watch(); this.ids.forEach((id, s) => { if (id && s !== this.slot) { const call = this.peer.call(id, this.send.stream); if (call) this.hear(s, call); } });
      this.beat(); this.on.joined();
    } catch (e) { this.leave(); throw e; }
  }
  setRoster(ids) { if (!Array.isArray(ids)) return; for (let s = 0; s < SLOTS; s++) { const id = typeof ids[s] === 'string' ? ids[s] : null; if (this.ids[s] !== id) this.hush(s); this.ids[s] = id; } }
  tellRoster() { this.cast({ t: 'roster', ids: this.ids }); this.on.roster(this.ids); }
  drop(s) { const c = this.conns[s]; this.conns[s] = null; this.ids[s] = null; this.hush(s); c?.close(); this.tellRoster(); }
  beat() {
    this.timer = setInterval(() => {
      this.cast({ t: 'beat' });
      this.conns.forEach((c, s) => { if (c && Date.now() - this.heard[s] > 90000) { if (this.role === 'host') this.drop(s); else { this.leave(); this.on.left('Lost the connection to the room.'); } } });
    }, 2000);
  }
  cast(d) { for (const c of this.conns) if (c?.open && !(c.dataChannel?.bufferedAmount > 60000)) c.send(d); }
  leave() {
    clearInterval(this.timer); const p = this.peer; this.peer = null; this.conns = this.conns.map(() => null);
    this.voices.forEach((_, s) => this.hush(s)); this.mic?.getTracks().forEach(t => t.stop()); this.source?.disconnect(); this.source = null; p?.destroy(); this.reset();
  }

  // ---- voices ----
  hear(s, call) {
    this.hush(s); const v = this.voices[s] = { call, level: 0 };
    call.on('stream', stream => {
      if (this.voices[s] !== v || v.src) return; const { ac, out } = audio();
      v.el = new Audio(); v.el.muted = true; v.el.srcObject = stream; v.el.play().catch(() => {}); // browsers only feed the audio graph once an element plays the stream
      v.src = ac.createMediaStreamSource(stream); v.an = ac.createAnalyser(); v.an.fftSize = 512; v.buf = new Float32Array(512);
      v.pan = ac.createPanner(); v.pan.panningModel = 'HRTF'; v.pan.refDistance = 3; v.pan.rolloffFactor = .7;
      v.gain = ac.createGain(); v.gain.gain.value = 1.6; v.src.connect(v.an); v.src.connect(v.gain).connect(v.pan).connect(out);
    });
    call.on('error', () => {}); call.on('close', () => { if (this.voices[s] === v) this.hush(s); });
  }
  hush(s) { const v = this.voices[s]; if (!v) return; this.voices[s] = null; v.src?.disconnect(); v.gain?.disconnect(); v.pan?.disconnect(); if (v.el) v.el.srcObject = null; v.call.close(); }
  /** Put a friend's voice where they are; returns true while they are talking. */
  place(s, p) {
    const v = this.voices[s]; if (!v?.pan) return false; v.pan.positionX.value = p.x; v.pan.positionY.value = p.y; v.pan.positionZ.value = p.z;
    v.an.getFloatTimeDomainData(v.buf); let e = 0; for (const x of v.buf) e += x * x; v.level = Math.max(Math.sqrt(e / 512), v.level * .9); return v.level > .02;
  }
}
