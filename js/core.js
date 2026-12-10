// Core helpers: math, iso projection, canvas, drawing primitives, audio.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
export const ran = (a, b) => a + (b - a) * Math.random();
export const $ = id => document.getElementById(id);
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hash2(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); }

// Isometric projection. World x runs "into" the screen (up-right), world y runs down-right.
export const KX = .7071, KY = .3536;
export const isoX = (x, y) => (x + y) * KX;
export const isoY = (x, y) => (y - x) * KY;
export const depth = (x, y) => y - x;
export const toWorld = (sx, sy) => { const a = sx / KX, b = sy / KY; return [(a - b) / 2, (a + b) / 2]; };
// screen direction (ix, iy) -> world direction
export const scrToWorldDir = (ix, iy) => [(ix - iy) * KX, (ix + iy) * KX];

// Canvas
export const cv = $('cv');
export const ctx = cv.getContext('2d');
export let C = ctx;
export function useCtx(c) { C = c; }
export const view = { W: 0, H: 0, DPR: 1, SC: 1 };
export function resize() {
  view.DPR = Math.min(2, window.devicePixelRatio || 1); view.W = innerWidth; view.H = innerHeight;
  cv.width = Math.round(view.W * view.DPR); cv.height = Math.round(view.H * view.DPR);
  cv.style.width = view.W + 'px'; cv.style.height = view.H + 'px';
  view.SC = clamp(Math.min(view.W / 1050, view.H / 680), .7, 1.3);
}

// Drawing primitives (draw into C)
export function ell(x, y, rx, ry) { C.beginPath(); C.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); C.fill(); }
export function circ(x, y, r) { C.beginPath(); C.arc(x, y, Math.max(.1, r), 0, TAU); C.fill(); }
export function rr(x, y, w, h, r) { C.beginPath(); if (C.roundRect) C.roundRect(x, y, w, h, r); else C.rect(x, y, w, h); C.fill(); }
export function poly(p) { C.beginPath(); C.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) C.lineTo(p[i], p[i + 1]); C.closePath(); C.fill(); }
export function heart(x, y, s) { C.beginPath(); C.moveTo(x, y + s * .3); C.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .32); C.bezierCurveTo(x - s * .5, y + s * .62, x, y + s * .78, x, y + s); C.bezierCurveTo(x, y + s * .78, x + s * .5, y + s * .62, x + s * .5, y + s * .32); C.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3); C.fill(); }
export function star(x, y, r) { C.beginPath(); C.moveTo(x, y - r); C.quadraticCurveTo(x, y, x + r, y); C.quadraticCurveTo(x, y, x, y + r); C.quadraticCurveTo(x, y, x - r, y); C.quadraticCurveTo(x, y, x, y - r); C.fill(); }
export function flame(x, y, w, h) { C.beginPath(); C.moveTo(x - w, y); C.quadraticCurveTo(x - w, y - h * .6, x, y - h); C.quadraticCurveTo(x + w, y - h * .6, x + w, y); C.closePath(); C.fill(); }
export function txt(s, x, y, size, col, align, weight, outline) {
  C.font = (weight || 600) + ' ' + size + 'px Fredoka, sans-serif'; C.textAlign = align || 'left'; C.textBaseline = 'middle';
  if (outline) { C.lineWidth = outline; C.lineJoin = 'round'; C.strokeStyle = 'rgba(23,48,40,.85)'; C.strokeText(s, x, y); }
  C.fillStyle = col; C.fillText(s, x, y);
}
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  if (amt > 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; } else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
// iso box from world rect (x0,y0)-(x1,y1), height h px. Visible faces: -x (left/front-left) and +y (front-right).
export function isoBox(x0, y0, x1, y1, h, top, fl, fr, z = 0) {
  const P = (x, y, hh) => [isoX(x, y), isoY(x, y) - hh];
  const a = P(x0, y0, z), b = P(x0, y1, z), c = P(x1, y1, z), at = P(x0, y0, z + h), bt = P(x0, y1, z + h), ct = P(x1, y1, z + h), dt = P(x1, y0, z + h);
  C.fillStyle = fl; poly([a[0], a[1], b[0], b[1], bt[0], bt[1], at[0], at[1]]);
  C.fillStyle = fr; poly([b[0], b[1], c[0], c[1], ct[0], ct[1], bt[0], bt[1]]);
  if (top) { C.fillStyle = top; poly([at[0], at[1], bt[0], bt[1], ct[0], ct[1], dt[0], dt[1]]); }
}

// Audio
let AC = null, master = null;
export const audio = { muted: false, nextT: 0, stp: 0 };
export function initAudio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = audio.muted ? 0 : .55; master.connect(AC.destination); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume();
}
export function setMuted(m) { audio.muted = m; if (master) master.gain.value = m ? 0 : .55; }
const mtof = m => 440 * 2 ** ((m - 69) / 12);
function toneAt(f, t, dur, type, vol, slide) {
  if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
}
export const tone = (f, dur, type, vol, d, slide) => { if (AC && !audio.muted) toneAt(f, AC.currentTime + (d || 0), dur, type, vol, slide); };
export const SFX = {
  hit: () => tone(520, .08, 'square', .045, 0, .5), swing: () => tone(260, .12, 'triangle', .07, 0, 2.2),
  shot: () => { tone(880, .14, 'sine', .06, 0, 1.6); tone(1320, .1, 'sine', .035, .04); },
  hurt: () => tone(330, .25, 'sawtooth', .07, 0, .45), pop: () => { tone(660, .1, 'sine', .08); tone(990, .12, 'sine', .06, .06); },
  chest: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .28, 'triangle', .1, i * .09)),
  gold: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .4, 'triangle', .11, i * .08)); tone(2093, .9, 'sine', .05, .5); },
  level: () => [392, 523, 659, 784].forEach((f, i) => tone(f, .2, 'square', .04, i * .07)),
  bark: () => { tone(500, .09, 'sawtooth', .08, 0, .6); tone(540, .09, 'sawtooth', .08, .16, .6); },
  whine: () => tone(900, .6, 'sine', .05, 0, .7), dash: () => tone(200, .16, 'sine', .07, 0, 3),
  roar: () => { tone(95, .9, 'sawtooth', .1, 0, .6); tone(70, 1, 'square', .05, 0, .7); }, boom: () => tone(85, .45, 'sine', .22, 0, .4),
  fire: () => { tone(700, .2, 'sine', .05, 0, .5); tone(880, .3, 'triangle', .05, .1); },
  key: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .5, 'triangle', .1, i * .12)),
  poof: () => tone(400, .3, 'sine', .08, 0, 2.5), gavel: () => { tone(120, .5, 'square', .14, 0, .5); tone(60, .7, 'sine', .25, .02, .6); },
  slurp: () => { tone(300, .4, 'sine', .08, 0, .4); tone(200, .6, 'triangle', .05, .2, .5); },
  carve: () => [1200, 1500, 1800, 2200].forEach((f, i) => tone(f, .18, 'sine', .04, i * .1)),
  knives: () => { for (let i = 0; i < 8; i++) tone(1800 + i * 90, .06, 'square', .025, i * .05, .5); },
  splash: () => tone(500, .3, 'sine', .07, 0, .3), heal: () => [523, 784, 1047].forEach((f, i) => tone(f, .3, 'sine', .06, i * .06)),
};
// Airy noise sweep, for swooshes.
export function whoosh(dur, f0, f1, vol, q, d) {
  if (!AC || audio.muted) return;
  if (!NOISE) { NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const b = NOISE.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + (d || 0), src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = NOISE; src.loop = true;
  f.type = 'bandpass'; f.Q.value = q || 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .35); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t, Math.random() * .5); src.stop(t + dur + .05);
}
SFX.swing = () => { whoosh(.14, 1400, 3400, .09, 1.5); tone(300, .1, 'triangle', .04, 0, 2); };
SFX.staff = () => { whoosh(.34, 420, 2400, .17, 1.3); tone(196, .32, 'sine', .07, 0, .55); };
SFX.staffHit = () => { whoosh(.55, 800, 5600, .2, 2.4); [1175, 1568, 2093, 2637].forEach((f, i) => tone(f, .34, 'sine', .032, .03 + i * .045)); tone(147, .4, 'triangle', .09, 0, .5); };
SFX.hit = () => { tone(520, .07, 'square', .035, 0, .5); whoosh(.07, 2400, 900, .06, .8); };
// ---------- Soundtrack engine: original music in a few styles, matched to what is happening ----------
let MUS = null, NOISE = null, GTR = null, DIST = null;
function musInit() {
  if (MUS || !AC) return;
  NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); { const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const amps = [0, 1, .62, .4, .3, .2, .16, .1, .07, .05, .035, .02], real = new Float32Array(amps.length), imag = new Float32Array(amps.map((a, i) => a * (i % 2 ? 1 : .8)));
  GTR = AC.createPeriodicWave(real, imag);
  DIST = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; DIST[i] = Math.tanh(x * 6) * .8; }
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = .004; comp.release.value = .18;
  const bus = AC.createGain(), pump = AC.createGain(), drums = AC.createGain(), send = AC.createGain(), rev = AC.createConvolver();
  bus.gain.value = .6; drums.gain.value = .75; send.gain.value = .25;
  const L = Math.floor(AC.sampleRate * 2.6), ir = AC.createBuffer(2, L, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); } rev.buffer = ir;
  const mg = AC.createGain(); mg.gain.value = 1;
  bus.connect(pump); pump.connect(comp); drums.connect(comp); bus.connect(send); send.connect(rev); rev.connect(comp); comp.connect(mg); mg.connect(master);
  MUS = { bus, pump, drums, send, comp, mg, style: null, fading: null, switchAt: 0, step: 0, bar: 0, t: 0 };
}
const N = m => mtof(m);
function pluck(f, t, vel, dur, bright) {
  const o = AC.createOscillator(); o.setPeriodicWave(GTR); o.frequency.value = f;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .6; lp.frequency.setValueAtTime(Math.min(12000, f * (bright || 8)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(180, f * 1.5), t + dur * .45);
  const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(lp); lp.connect(g); g.connect(MUS.bus); o.start(t); o.stop(t + dur + .05); nz(t, .015, vel * .25, 'bandpass', Math.min(6000, f * 4), 2, MUS.bus);
}
function rhodes(f, t, vel, dur) {
  const c = AC.createOscillator(), m = AC.createOscillator(), mg = AC.createGain(), g = AC.createGain(); c.frequency.value = f; m.frequency.value = f;
  mg.gain.setValueAtTime(f * 2, t); mg.gain.exponentialRampToValueAtTime(f * .15, t + .5); m.connect(mg); mg.connect(c.frequency);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + .008); g.gain.exponentialRampToValueAtTime(vel * .35, t + .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  c.connect(g); g.connect(MUS.bus); c.start(t); m.start(t); c.stop(t + dur + .05); m.stop(t + dur + .05);
}
function saws(fs, t, vel, dur, o = {}) {
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.cut || 1800, t); lp.Q.value = o.q || 1;
  const g = AC.createGain(), att = o.att || .005; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + att); g.gain.setValueAtTime(vel, t + Math.max(att, dur * .6)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  lp.connect(g); g.connect(MUS.bus);
  for (const f of fs) for (const d of [-(o.det || 8), o.det || 8]) { const s = AC.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = d; s.connect(lp); s.start(t); s.stop(t + dur + .05); }
}
function bassNote(f, t, vel, dur, kind, cut = 900) {
  const o = AC.createOscillator(); o.type = kind === 'tri' ? 'triangle' : 'sawtooth'; o.frequency.value = f;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(70, cut * .3), t + dur);
  let n = lp; if (kind === 'dist') { const ws = AC.createWaveShaper(); ws.curve = DIST; lp.connect(ws); n = ws; }
  const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(lp); n.connect(g); g.connect(MUS.bus); o.start(t); o.stop(t + dur + .05);
  const sub = AC.createOscillator(), sg = AC.createGain(); sub.frequency.value = f; sg.gain.setValueAtTime(.0001, t); sg.gain.linearRampToValueAtTime(vel * .7, t + .006); sg.gain.exponentialRampToValueAtTime(.0001, t + dur); sub.connect(sg); sg.connect(MUS.bus); sub.start(t); sub.stop(t + dur + .05);
}
function lead(f, t, vel, dur) { const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = f; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(600, t + dur); const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(lp); lp.connect(g); g.connect(MUS.bus); o.start(t); o.stop(t + dur + .05); }
function nz(t, dur, vel, type, freq, q, dest) { const s = AC.createBufferSource(); s.buffer = NOISE; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 1; const g = AC.createGain(); g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest || MUS.drums); s.start(t, Math.random() * .8, dur + .02); }
function kick(t, vel, pump, bpm) {
  const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + .12); g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0001, t + .38); o.connect(g); g.connect(MUS.drums); o.start(t); o.stop(t + .4);
  if (pump) { const p = MUS.pump.gain; p.cancelScheduledValues(t); p.setValueAtTime(1 - pump, t); p.linearRampToValueAtTime(1, t + 60 / bpm * .8); }
}
const hat = (t, v, open) => nz(t, open ? .22 : .045, v, 'highpass', open ? 7000 : 8800, 1);
const clap = (t, v) => { for (let i = 0; i < 3; i++) nz(t + i * .011, i === 2 ? .16 : .06, v * (i === 2 ? 1 : .6), 'bandpass', 1500, 1.3); };
const rim = (t, v) => nz(t, .04, v, 'bandpass', 2600, 4);
const slap = (t, v) => { nz(t, .07, v, 'bandpass', 1800, 1.1); nz(t, .03, v * .5, 'highpass', 5000, 1); };
const thump = (t, v) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(55, t + .08); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g); g.connect(MUS.drums); o.start(t); o.stop(t + .25); nz(t, .05, v * .25, 'lowpass', 400, 1); };
const crash = (t, v) => nz(t, 1.6, v, 'highpass', 5000, .5);
const MELO = [[[3, 5], [7, 4], [11, 5], [13, 3]], [[3, 4], [6, 5], [10, 4], [14, 5]], [[2, 5], [5, 4], [9, 5], [12, 4], [15, 5]], [[3, 5], [8, 4], [11, 5]]];
const STY = {
  // fingerstyle acoustic with body percussion
  acoustic: { bpm: 96, swing: .1, rev: .3, prog: [[38, 45, 50, 54, 57, 64], [35, 42, 50, 54, 57, 64], [43, 50, 54, 57, 61, 66], [45, 52, 57, 62, 64, 69]],
    play(s, bar, c, t) { const b = bar % 4; if (s === 0) { pluck(N(c[0]), t, .4, 2.8, 5); thump(t, .4); } if (s === 8) { pluck(N(b % 2 ? c[1] : c[0]), t, .34, 2.2, 5); thump(t, .34); } if (s === 4 || s === 12) slap(t, .2);
      if (s === 2 || s === 10) pluck(N(c[2]), t, .18, 1.6); if (s === 6 || s === 14) pluck(N(c[3]), t, .18, 1.6); for (const [st, ix] of MELO[b]) if (st === s) pluck(N(c[ix] + (bar % 8 > 3 && ix === 5 ? 2 : 0)), t, .22, 1.9, 9); if (b === 3 && s >= 14) pluck(N(c[5] + 12), t, .08, 2.6, 14); } },
  // gentler fingerpicking
  acoustic2: { bpm: 84, swing: .08, rev: .34, prog: [[40, 47, 52, 55, 59, 66], [36, 43, 48, 52, 55, 64], [43, 47, 50, 55, 59, 64], [42, 50, 54, 57, 62, 66]],
    play(s, bar, c, t) { if (s === 0) { pluck(N(c[0]), t, .36, 3, 5); thump(t, .22); } const arp = { 3: 2, 6: 3, 9: 4, 12: 5, 14: 4 }[s]; if (arp) pluck(N(c[arp]), t, .16, 2, 8); if (bar % 2 && s === 10) pluck(N(c[5] + 2), t, .14, 2, 10); } },
  // slow solo guitar for story moments
  tender: { bpm: 66, swing: 0, rev: .45, prog: [[36, 43, 48, 52, 55, 59], [33, 40, 48, 52, 55, 60], [41, 48, 52, 57, 60, 64], [43, 50, 55, 57, 60, 62]],
    play(s, bar, c, t) { if (s === 0) pluck(N(c[0]), t, .32, 3.5, 4); const arp = { 4: 2, 6: 3, 8: 4, 10: 5, 12: 3 }[s]; if (arp) pluck(N(c[arp]), t, .15, 2.6, 7); if (bar % 2 && s === 14) pluck(N(c[5] + 12), t, .07, 3, 12); } },
  // house jazz: electric piano, walking bass, soft four on the floor
  jazz: { bpm: 118, swing: .12, rev: .18, prog: [[38, 53, 57, 60, 64], [43, 53, 59, 64, 65], [36, 52, 55, 59, 62], [45, 55, 58, 61, 64]],
    play(s, bar, c, t, sd, nc) { if (s % 4 === 0) kick(t, .45, .25, 118); if (s === 4 || s === 12) rim(t, .14); nz(t, .05, s % 2 ? .035 : .02, 'highpass', 6000, 1); if (s % 4 === 2) hat(t, .045, true);
      const cl = { 2: .5, 7: .4, 10: .6, 15: .25 }[s]; if (cl) for (const m of c.slice(1)) rhodes(N(m), t, .055, cl * 1.6);
      if (s % 4 === 0) { const q = s / 4, r = c[0] - 12, notes = [r, r + 7, r + 12, nc[0] - 13]; bassNote(N(notes[q]), t, .3, sd * 3.6, 'tri', 700); }
      if (bar % 2 && (s === 13 || s === 14)) rhodes(N(c[c.length - 1] + 12 + (s === 14 ? 2 : 0)), t, .045, .7); } },
  // French house: filtered chord stabs, pumping bass
  french: { bpm: 122, swing: 0, rev: .12, prog: [[45, 57, 60, 64, 67], [38, 54, 57, 60, 64], [41, 57, 60, 64, 65], [40, 56, 59, 62, 64]],
    play(s, bar, c, t, sd) { if (s % 4 === 0) kick(t, .8, .6, 122); if (s === 4 || s === 12) clap(t, .2); if (s % 4 === 2) hat(t, .06, true); else hat(t, .025);
      const sw = .5 + .5 * Math.sin((bar * 16 + s) / 256 * TAU), cut = 420 + 3000 * sw * sw; if ([0, 3, 6, 8, 11, 14].includes(s)) saws(c.slice(1).map(N), t, .03, sd * 1.5, { cut, q: 7, det: 10 });
      if (s % 2 === 0) bassNote(N(c[0] - 12 + (s % 4 === 2 ? 12 : 0)), t, .26, sd * 1.6, 'saw', 650); } },
  // big distorted boss score
  boss: { bpm: 128, swing: 0, rev: .1, prog: [[38, 50, 53, 57, 62], [34, 46, 50, 53, 58], [41, 53, 57, 60, 65], [36, 48, 52, 55, 60]],
    play(s, bar, c, t, sd) { if (s % 4 === 0) kick(t, 1, .72, 128); if (s === 4 || s === 12) clap(t, .3); hat(t, s % 2 ? .045 : .025); if (s === 0 && bar % 4 === 0) crash(t, .09);
      if ([0, 2, 3, 6, 8, 10, 11, 14].includes(s)) bassNote(N(c[0] - 12), t, .16, sd * 1.4, 'dist', 1100);
      if (s === 0) saws(c.slice(1).map(N), t, .02, sd * 16, { cut: 1500, att: .25, det: 14 });
      const arp = c.slice(1); lead(N(arp[(s * 3) % arp.length] + 12), t, .035, sd * 1.2);
      if (bar % 8 === 7 && s >= 8) nz(t, sd, .015 + (s - 8) * .006, 'bandpass', 800 + (s - 8) * 500, 2, MUS.bus); } },
  // the spooky thicket
  dark: { bpm: 72, swing: 0, rev: .5, prog: [[40, 47, 52, 55, 59], [41, 48, 53, 57, 60], [40, 47, 52, 55, 59], [38, 45, 50, 53, 57]],
    play(s, bar, c, t, sd) { if (s === 0 || s === 3) thump(t, .24); if (s === 0) { pluck(N(c[0]), t, .32, 3.5, 3); saws([N(c[0] - 12)], t, .03, sd * 16, { cut: 320, att: 1, det: 6 }); } if (s === 6) pluck(N(c[4] + 12), t, .08, 3, 14); if (s === 10) pluck(N(c[3]), t, .14, 2.5, 4); } },
};
STY.calm = STY.acoustic;
export function music(kind, paused) {
  if (!AC || audio.muted || paused) return; musInit();
  const want = STY[kind] ? kind : 'acoustic', now = AC.currentTime, g = MUS.mg.gain;
  if (!MUS.style) { MUS.style = want; MUS.t = now + .1; MUS.step = 0; MUS.bar = 0; g.setValueAtTime(.0001, now); g.linearRampToValueAtTime(1, now + 2); }
  if (want !== MUS.style && MUS.fading !== want) {
    // fade the current piece out, then start the new one
    const fd = want === 'boss' ? .6 : MUS.style === 'boss' ? 1.6 : 3; g.cancelScheduledValues(now); g.setValueAtTime(Math.max(.0001, g.value), now); g.linearRampToValueAtTime(.0001, now + fd);
    MUS.fading = want; MUS.switchAt = now + fd;
  } else if (want === MUS.style && MUS.fading) { MUS.fading = null; g.cancelScheduledValues(now); g.setValueAtTime(Math.max(.0001, g.value), now); g.linearRampToValueAtTime(1, now + 1.5); }
  if (MUS.t < now - .25) MUS.t = now + .05;
  while (MUS.t < now + .2) {
    if (MUS.fading && MUS.t >= MUS.switchAt) {
      MUS.style = MUS.fading; MUS.fading = null; MUS.step = 0; MUS.bar = 0; MUS.pump.gain.cancelScheduledValues(MUS.t); MUS.pump.gain.setValueAtTime(1, MUS.t); MUS.send.gain.setTargetAtTime(STY[MUS.style].rev, MUS.t, .4);
      g.cancelScheduledValues(MUS.t); g.setValueAtTime(.0001, MUS.t); g.linearRampToValueAtTime(1, MUS.t + (MUS.style === 'boss' ? .5 : 3));
    }
    const st = STY[MUS.style], sd = 60 / st.bpm / 4, s = MUS.step, c = st.prog[MUS.bar % st.prog.length], nc = st.prog[(MUS.bar + 1) % st.prog.length];
    try { st.play(s, MUS.bar, c, MUS.t + (s % 2 ? st.swing * sd : 0), sd, nc); } catch (e) { }
    MUS.t += sd; MUS.step = (s + 1) % 16; if (MUS.step === 0) MUS.bar++;
  }
}
