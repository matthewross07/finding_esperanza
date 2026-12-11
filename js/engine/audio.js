// Zero-dependency Web Audio engine: 7-style procedural soundtrack, reactive biome ambience, and 24+ SFX.

const TAU = Math.PI * 2;
let AC = null;
let master = null;
// Separate levels for music and for everything else (effects and ambience), set from the pause menu.
let sfxBus = null, musBus = null;
const vol = { music: 1, sfx: 1 };
let audioRng = Math.random;

export const audio = { muted: false };

export function setAudioRng(fn) {
  audioRng = typeof fn === 'function' ? fn : Math.random;
}

export function initAudio() {
  if (!AC) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) {
        AC = new Ctor();
        master = AC.createGain();
        master.gain.value = audio.muted ? 0 : 0.55;
        master.connect(AC.destination);
        sfxBus = AC.createGain();
        sfxBus.gain.value = vol.sfx;
        sfxBus.connect(master);
      }
    } catch (_) {
      AC = null;
    }
  }
  if (AC && AC.state === 'suspended') {
    AC.resume().catch(() => {});
  }
}

export function setVolumes(v) {
  if (v.music != null) vol.music = v.music;
  if (v.sfx != null) vol.sfx = v.sfx;
  if (!AC) return;
  if (sfxBus) sfxBus.gain.setTargetAtTime(vol.sfx, AC.currentTime, 0.05);
  if (musBus) musBus.gain.setTargetAtTime(vol.music, AC.currentTime, 0.05);
}

export function setMuted(m) {
  audio.muted = !!m;
  if (master && AC) {
    master.gain.setTargetAtTime(audio.muted ? 0 : 0.55, AC.currentTime, 0.04);
  }
}

const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const N = m => mtof(m);
const pitchJitter = (amt = 0.04) => 1 + (audioRng() * 2 - 1) * amt;

function toneAt(f, t, dur, type, vol, slide) {
  if (!AC || !master) return;
  const o = AC.createOscillator();
  const g = AC.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f, t);
  if (slide) {
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(sfxBus || master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const tone = (f, dur, type, vol, d, slide) => {
  if (AC && !audio.muted) {
    toneAt(f, AC.currentTime + (d || 0), dur, type, vol, slide);
  }
};

let NOISE = null;
let PINK_NOISE = null;

function ensureNoiseBuffers() {
  if (!AC) return;
  if (!NOISE) {
    NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const b = NOISE.getChannelData(0);
    for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
  }
  if (!PINK_NOISE) {
    const len = AC.sampleRate * 3;
    PINK_NOISE = AC.createBuffer(1, len, AC.sampleRate);
    const out = PINK_NOISE.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }
  }
}

export function whoosh(dur, f0, f1, vol, q, d) {
  if (!AC || audio.muted || !master) return;
  ensureNoiseBuffers();
  const t = AC.currentTime + (d || 0);
  const src = AC.createBufferSource();
  const f = AC.createBiquadFilter();
  const g = AC.createGain();
  src.buffer = NOISE;
  src.loop = true;
  f.type = 'bandpass';
  f.Q.value = q || 1.2;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(sfxBus || master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

export const SFX = {
  hit: () => {
    const j = pitchJitter(0.04);
    tone(520 * j, 0.07, 'square', 0.035, 0, 0.5);
    whoosh(0.07, 2400 * j, 900, 0.06, 0.8);
  },
  swing: () => {
    const j = pitchJitter(0.04);
    whoosh(0.14, 1400 * j, 3400 * j, 0.09, 1.5);
    tone(300 * j, 0.1, 'triangle', 0.04, 0, 2);
  },
  staff: () => {
    const j = pitchJitter(0.03);
    whoosh(0.34, 420 * j, 2400 * j, 0.17, 1.3);
    tone(196 * j, 0.32, 'sine', 0.07, 0, 0.55);
  },
  staffHit: () => {
    const j = pitchJitter(0.03);
    whoosh(0.55, 800, 5600, 0.2, 2.4);
    [1175, 1568, 2093, 2637].forEach((f, i) => tone(f * j, 0.34, 'sine', 0.032, 0.03 + i * 0.045));
    tone(147 * j, 0.4, 'triangle', 0.09, 0, 0.5);
  },
  shot: () => {
    const j = pitchJitter(0.04);
    tone(880 * j, 0.14, 'sine', 0.06, 0, 1.6);
    tone(1320 * j, 0.1, 'sine', 0.035, 0.04);
  },
  hurt: () => tone(330, 0.25, 'sawtooth', 0.07, 0, 0.45),
  pop: () => {
    const j = pitchJitter(0.03);
    tone(660 * j, 0.1, 'sine', 0.08);
    tone(990 * j, 0.12, 'sine', 0.06, 0.06);
  },
  chest: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, i * 0.09)),
  gold: () => {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, i * 0.08));
    tone(2093, 0.9, 'sine', 0.05, 0.5);
  },
  level: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.2, 'square', 0.04, i * 0.07)),
  bark: () => {
    const j = pitchJitter(0.04);
    tone(500 * j, 0.09, 'sawtooth', 0.08, 0, 0.6);
    tone(540 * j, 0.09, 'sawtooth', 0.08, 0.16, 0.6);
  },
  whine: () => tone(900, 0.6, 'sine', 0.05, 0, 0.7),
  dash: () => tone(200, 0.16, 'sine', 0.07, 0, 3),
  roar: () => {
    tone(95, 0.9, 'sawtooth', 0.1, 0, 0.6);
    tone(70, 1.0, 'square', 0.05, 0, 0.7);
  },
  boom: () => tone(85, 0.45, 'sine', 0.22, 0, 0.4),
  fire: () => {
    tone(700, 0.2, 'sine', 0.05, 0, 0.5);
    tone(880, 0.3, 'triangle', 0.05, 0.1);
  },
  key: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, i * 0.12)),
  poof: () => tone(400, 0.3, 'sine', 0.08, 0, 2.5),
  gavel: () => {
    tone(120, 0.5, 'square', 0.14, 0, 0.5);
    tone(60, 0.7, 'sine', 0.25, 0.02, 0.6);
  },
  slurp: () => {
    tone(300, 0.4, 'sine', 0.08, 0, 0.4);
    tone(200, 0.6, 'triangle', 0.05, 0.2, 0.5);
  },
  carve: () => [1200, 1500, 1800, 2200].forEach((f, i) => tone(f, 0.18, 'sine', 0.04, i * 0.1)),
  knives: () => {
    for (let i = 0; i < 8; i++) tone(1800 + i * 90, 0.06, 'square', 0.025, i * 0.05, 0.5);
  },
  splash: () => tone(500, 0.3, 'sine', 0.07, 0, 0.3),
  heal: () => [523, 784, 1047].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, i * 0.06)),
};

/* ================= Soundtrack Engine (7 Styles + Dual-Bus Crossfading) ================= */
let MUS = null;
let GTR = null;
let DIST = null;

function createChannelBus(comp, rev) {
  const bus = AC.createGain();
  const pump = AC.createGain();
  const drums = AC.createGain();
  const send = AC.createGain();
  const out = AC.createGain();
  bus.gain.value = 0.6;
  drums.gain.value = 0.75;
  send.gain.value = 0.28;
  out.gain.value = 0.0001;
  bus.connect(pump);
  pump.connect(out);
  drums.connect(out);
  bus.connect(send);
  send.connect(rev);
  out.connect(comp);
  return { bus, pump, drums, send, out, style: null, step: 0, bar: 0, t: 0 };
}

function musInit() {
  if (MUS || !AC) return;
  ensureNoiseBuffers();
  const amps = [0, 1, 0.62, 0.4, 0.3, 0.2, 0.16, 0.1, 0.07, 0.05, 0.035, 0.02];
  const real = new Float32Array(amps.length);
  const imag = new Float32Array(amps.map((a, i) => a * (i % 2 ? 1 : 0.8)));
  GTR = AC.createPeriodicWave(real, imag);

  DIST = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = i / 512 - 1;
    DIST[i] = Math.tanh(x * 6) * 0.8;
  }

  const comp = AC.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 10;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.004;
  comp.release.value = 0.18;

  const rev = AC.createConvolver();
  const L = Math.floor(AC.sampleRate * 2.6);
  const ir = AC.createBuffer(2, L, AC.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < L; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2);
    }
  }
  rev.buffer = ir;

  const warmLP = AC.createBiquadFilter();
  warmLP.type = 'lowpass';
  warmLP.frequency.value = 9200;
  warmLP.Q.value = 0.45;

  const mg = AC.createGain();
  mg.gain.value = vol.music;
  musBus = mg;
  rev.connect(comp);
  comp.connect(warmLP);
  warmLP.connect(mg);
  mg.connect(master);

  MUS = {
    comp,
    rev,
    mg,
    decks: [createChannelBus(comp, rev), createChannelBus(comp, rev)],
    active: 0,
    pauseDucked: false
  };
}

function connectPan(node, dest, pan) {
  if (AC.createStereoPanner && pan) {
    const p = AC.createStereoPanner();
    p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
    node.connect(p);
    p.connect(dest);
  } else {
    node.connect(dest);
  }
}

function pluck(deck, f, t, vel, dur, bright, pan = 0) {
  const ht = t + (audioRng() - 0.5) * 0.008;
  const hv = vel * (0.92 + audioRng() * 0.16);
  const o = AC.createOscillator();
  o.setPeriodicWave(GTR);
  o.frequency.value = f;
  const lp = AC.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.6;
  lp.frequency.setValueAtTime(Math.min(12000, f * (bright || 8)), ht);
  lp.frequency.exponentialRampToValueAtTime(Math.max(180, f * 1.5), ht + dur * 0.45);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, ht);
  g.gain.linearRampToValueAtTime(hv, ht + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, ht + dur);
  o.connect(lp);
  lp.connect(g);
  connectPan(g, deck.bus, pan);
  o.start(ht);
  o.stop(ht + dur + 0.05);
  nz(deck, ht, 0.015, hv * 0.25, 'bandpass', Math.min(6000, f * 4), 2, deck.bus);
}

function rhodes(deck, f, t, vel, dur, pan = 0) {
  const ht = t + (audioRng() - 0.5) * 0.008;
  const hv = vel * (0.92 + audioRng() * 0.16);
  const c = AC.createOscillator();
  const m = AC.createOscillator();
  const mg = AC.createGain();
  const g = AC.createGain();
  c.frequency.value = f;
  m.frequency.value = f;
  mg.gain.setValueAtTime(f * 2, ht);
  mg.gain.exponentialRampToValueAtTime(f * 0.15, ht + 0.5);
  m.connect(mg);
  mg.connect(c.frequency);
  g.gain.setValueAtTime(0.0001, ht);
  g.gain.linearRampToValueAtTime(hv, ht + 0.008);
  g.gain.exponentialRampToValueAtTime(hv * 0.35, ht + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, ht + dur);
  c.connect(g);
  connectPan(g, deck.bus, pan);
  c.start(ht);
  m.start(ht);
  c.stop(ht + dur + 0.05);
  m.stop(ht + dur + 0.05);
}

function saws(deck, fs, t, vel, dur, o = {}) {
  const lp = AC.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(o.cut || 1800, t);
  lp.Q.value = o.q || 1;
  const g = AC.createGain();
  const att = o.att || 0.005;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + att);
  g.gain.setValueAtTime(vel, t + Math.max(att, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  lp.connect(g);
  g.connect(deck.bus);
  for (const f of fs) {
    for (const d of [-(o.det || 8), o.det || 8]) {
      const s = AC.createOscillator();
      s.type = 'sawtooth';
      s.frequency.value = f;
      s.detune.value = d;
      s.connect(lp);
      s.start(t);
      s.stop(t + dur + 0.05);
    }
  }
}

function bassNote(deck, f, t, vel, dur, kind, cut = 900) {
  const o = AC.createOscillator();
  o.type = kind === 'tri' ? 'triangle' : 'sawtooth';
  o.frequency.value = f;
  const lp = AC.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(cut, t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(70, cut * 0.3), t + dur);
  let n = lp;
  if (kind === 'dist') {
    const ws = AC.createWaveShaper();
    ws.curve = DIST;
    lp.connect(ws);
    n = ws;
  }
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp);
  n.connect(g);
  g.connect(deck.bus);
  o.start(t);
  o.stop(t + dur + 0.05);

  const sub = AC.createOscillator();
  const sg = AC.createGain();
  sub.frequency.value = f;
  sg.gain.setValueAtTime(0.0001, t);
  sg.gain.linearRampToValueAtTime(vel * 0.7, t + 0.006);
  sg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  sub.connect(sg);
  sg.connect(deck.bus);
  sub.start(t);
  sub.stop(t + dur + 0.05);
}

function lead(deck, f, t, vel, dur) {
  const o = AC.createOscillator();
  o.type = 'square';
  o.frequency.value = f;
  const lp = AC.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(3200, t);
  lp.frequency.exponentialRampToValueAtTime(600, t + dur);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp);
  lp.connect(g);
  g.connect(deck.bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function nz(deck, t, dur, vel, type, freq, q, dest) {
  const s = AC.createBufferSource();
  s.buffer = NOISE;
  const f = AC.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q || 1;
  const g = AC.createGain();
  g.gain.setValueAtTime(Math.max(0.0002, vel), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(dest || deck.drums);
  s.start(t, Math.random() * 0.8, dur + 0.02);
}

function kick(deck, t, vel, pump, bpm) {
  const o = AC.createOscillator();
  const g = AC.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
  g.gain.setValueAtTime(vel, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  o.connect(g);
  g.connect(deck.drums);
  o.start(t);
  o.stop(t + 0.4);
  if (pump) {
    const p = deck.pump.gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(1 - pump, t);
    p.linearRampToValueAtTime(1, t + (60 / bpm) * 0.8);
  }
}

const hat = (deck, t, v, open) => nz(deck, t, open ? 0.22 : 0.045, v, 'highpass', open ? 7000 : 8800, 1);
const clap = (deck, t, v) => {
  for (let i = 0; i < 3; i++) nz(deck, t + i * 0.011, i === 2 ? 0.16 : 0.06, v * (i === 2 ? 1 : 0.6), 'bandpass', 1500, 1.3);
};
const rim = (deck, t, v) => nz(deck, t, 0.04, v, 'bandpass', 2600, 4);
const slap = (deck, t, v) => {
  nz(deck, t, 0.07, v, 'bandpass', 1800, 1.1);
  nz(deck, t, 0.03, v * 0.5, 'highpass', 5000, 1);
};
const thump = (deck, t, v) => {
  const o = AC.createOscillator();
  const g = AC.createGain();
  o.frequency.setValueAtTime(115, t);
  o.frequency.exponentialRampToValueAtTime(55, t + 0.08);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g);
  g.connect(deck.drums);
  o.start(t);
  o.stop(t + 0.25);
  nz(deck, t, 0.05, v * 0.25, 'lowpass', 400, 1);
};
const crash = (deck, t, v) => nz(deck, t, 1.6, v, 'highpass', 5000, 0.5);

const MELO = [
  [[3, 5], [7, 4], [11, 5], [13, 3]],
  [[3, 4], [6, 5], [10, 4], [14, 5]],
  [[2, 5], [5, 4], [9, 5], [12, 4], [15, 5]],
  [[3, 5], [8, 4], [11, 5]]
];

const STY = {
  // fingerstyle acoustic with body percussion
  acoustic: {
    bpm: 96, swing: 0.1, rev: 0.3,
    prog: [[38, 45, 50, 54, 57, 64], [35, 42, 50, 54, 57, 64], [43, 50, 54, 57, 61, 66], [45, 52, 57, 62, 64, 69]],
    play(deck, s, bar, c, t) {
      const b = bar % 4;
      if (s === 0) { pluck(deck, N(c[0]), t, 0.4, 2.8, 5, -0.1); thump(deck, t, 0.4); }
      if (s === 8) { pluck(deck, N(b % 2 ? c[1] : c[0]), t, 0.34, 2.2, 5, 0.1); thump(deck, t, 0.34); }
      if (s === 4 || s === 12) slap(deck, t, 0.2);
      if (s === 2 || s === 10) pluck(deck, N(c[2]), t, 0.18, 1.6, 8, -0.22);
      if (s === 6 || s === 14) pluck(deck, N(c[3]), t, 0.18, 1.6, 8, 0.22);
      for (const [st, ix] of MELO[b]) {
        if (st === s) pluck(deck, N(c[ix] + (bar % 8 > 3 && ix === 5 ? 2 : 0)), t, 0.22, 1.9, 9, (ix - 4) * 0.2);
      }
      if (b === 3 && s >= 14) pluck(deck, N(c[5] + 12), t, 0.08, 2.6, 14, 0.3);
      if (bar % 4 === 3 && s === 15 && audioRng() < 0.55) pluck(deck, N(c[4] + 12), t, 0.07, 2.4, 12, -0.3);
    }
  },
  // gentler fingerpicking
  acoustic2: {
    bpm: 84, swing: 0.08, rev: 0.34,
    prog: [[40, 47, 52, 55, 59, 66], [36, 43, 48, 52, 55, 64], [43, 47, 50, 55, 59, 64], [42, 50, 54, 57, 62, 66]],
    play(deck, s, bar, c, t) {
      if (s === 0) { pluck(deck, N(c[0]), t, 0.36, 3, 5); thump(deck, t, 0.22); }
      const arp = { 3: 2, 6: 3, 9: 4, 12: 5, 14: 4 }[s];
      if (arp) pluck(deck, N(c[arp]), t, 0.16, 2, 8);
      if (bar % 2 && s === 10) pluck(deck, N(c[5] + 2), t, 0.14, 2, 10);
      if (bar % 4 === 3 && s === 15 && audioRng() < 0.5) pluck(deck, N(c[5] + 12), t, 0.08, 2.5, 11);
    }
  },
  // slow solo guitar for story moments
  tender: {
    bpm: 66, swing: 0, rev: 0.45,
    prog: [[36, 43, 48, 52, 55, 59], [33, 40, 48, 52, 55, 60], [41, 48, 52, 57, 60, 64], [43, 50, 55, 57, 60, 62]],
    play(deck, s, bar, c, t) {
      if (s === 0) pluck(deck, N(c[0]), t, 0.32, 3.5, 4);
      const arp = { 4: 2, 6: 3, 8: 4, 10: 5, 12: 3 }[s];
      if (arp) pluck(deck, N(c[arp]), t, 0.15, 2.6, 7);
      if (bar % 2 && s === 14) pluck(deck, N(c[5] + 12), t, 0.07, 3, 12);
    }
  },
  // house jazz: electric piano, walking bass, soft four on the floor
  jazz: {
    bpm: 118, swing: 0.12, rev: 0.18,
    prog: [[38, 53, 57, 60, 64], [43, 53, 59, 64, 65], [36, 52, 55, 59, 62], [45, 55, 58, 61, 64]],
    play(deck, s, bar, c, t, sd, nc) {
      if (s % 4 === 0) kick(deck, t, 0.45, 0.25, 118);
      if (s === 4 || s === 12) rim(deck, t, 0.14);
      nz(deck, t, 0.05, s % 2 ? 0.035 : 0.02, 'highpass', 6000, 1);
      if (s % 4 === 2) hat(deck, t, 0.045, true);
      const cl = { 2: 0.5, 7: 0.4, 10: 0.6, 15: 0.25 }[s];
      if (cl) for (const m of c.slice(1)) rhodes(deck, N(m), t, 0.055, cl * 1.6);
      if (s % 4 === 0) {
        const q = s / 4;
        const r = c[0] - 12;
        const notes = [r, r + 7, r + 12, nc[0] - 13];
        bassNote(deck, N(notes[q]), t, 0.3, sd * 3.6, 'tri', 700);
      }
      if (bar % 2 && (s === 13 || s === 14)) {
        rhodes(deck, N(c[c.length - 1] + 12 + (s === 14 ? 2 : 0)), t, 0.045, 0.7);
      }
    }
  },
  // French house: filtered chord stabs, pumping bass
  french: {
    bpm: 122, swing: 0, rev: 0.12,
    prog: [[45, 57, 60, 64, 67], [38, 54, 57, 60, 64], [41, 57, 60, 64, 65], [40, 56, 59, 62, 64]],
    play(deck, s, bar, c, t, sd) {
      if (s % 4 === 0) kick(deck, t, 0.8, 0.6, 122);
      if (s === 4 || s === 12) clap(deck, t, 0.2);
      if (s % 4 === 2) hat(deck, t, 0.06, true);
      else hat(deck, t, 0.025);
      const sw = 0.5 + 0.5 * Math.sin(((bar * 16 + s) / 256) * TAU);
      const cut = 420 + 3000 * sw * sw;
      if ([0, 3, 6, 8, 11, 14].includes(s)) saws(deck, c.slice(1).map(N), t, 0.03, sd * 1.5, { cut, q: 7, det: 10 });
      if (s % 2 === 0) bassNote(deck, N(c[0] - 12 + (s % 4 === 2 ? 12 : 0)), t, 0.26, sd * 1.6, 'saw', 650);
    }
  },
  // big distorted boss score
  boss: {
    bpm: 128, swing: 0, rev: 0.1,
    prog: [[38, 50, 53, 57, 62], [34, 46, 50, 53, 58], [41, 53, 57, 60, 65], [36, 48, 52, 55, 60]],
    play(deck, s, bar, c, t, sd) {
      if (s % 4 === 0) kick(deck, t, 1, 0.72, 128);
      if (s === 4 || s === 12) clap(deck, t, 0.3);
      hat(deck, t, s % 2 ? 0.045 : 0.025);
      if (s === 0 && bar % 4 === 0) crash(deck, t, 0.09);
      if ([0, 2, 3, 6, 8, 10, 11, 14].includes(s)) bassNote(deck, N(c[0] - 12), t, 0.16, sd * 1.4, 'dist', 1100);
      if (s === 0) saws(deck, c.slice(1).map(N), t, 0.02, sd * 16, { cut: 1500, att: 0.25, det: 14 });
      const arp = c.slice(1);
      lead(deck, N(arp[(s * 3) % arp.length] + 12), t, 0.035, sd * 1.2);
      if (bar % 8 === 7 && s >= 8) nz(deck, t, sd, 0.015 + (s - 8) * 0.006, 'bandpass', 800 + (s - 8) * 500, 2, deck.bus);
    }
  },
  // the spooky thicket
  dark: {
    bpm: 72, swing: 0, rev: 0.5,
    prog: [[40, 47, 52, 55, 59], [41, 48, 53, 57, 60], [40, 47, 52, 55, 59], [38, 45, 50, 53, 57]],
    play(deck, s, bar, c, t, sd) {
      if (s === 0 || s === 3) thump(deck, t, 0.24);
      if (s === 0) {
        pluck(deck, N(c[0]), t, 0.32, 3.5, 3);
        saws(deck, [N(c[0] - 12)], t, 0.03, sd * 16, { cut: 320, att: 1, det: 6 });
      }
      if (s === 6) pluck(deck, N(c[4] + 12), t, 0.08, 3, 14);
      if (s === 10) pluck(deck, N(c[3]), t, 0.14, 2.5, 4);
    }
  },
};
STY.calm = STY.acoustic;

function stepDeck(deck, now) {
  if (!deck.style) return;
  if (deck.t < now - 0.25) deck.t = now + 0.05;
  while (deck.t < now + 0.2) {
    const st = STY[deck.style];
    const sd = 60 / st.bpm / 4;
    const s = deck.step;
    const c = st.prog[deck.bar % st.prog.length];
    const nc = st.prog[(deck.bar + 1) % st.prog.length];
    try {
      st.play(deck, s, deck.bar, c, deck.t + (s % 2 ? st.swing * sd : 0), sd, nc);
    } catch (_) {}
    deck.t += sd;
    deck.step = (s + 1) % 16;
    if (deck.step === 0) deck.bar++;
  }
}

export function music(kind, paused) {
  if (!AC || audio.muted) return;
  musInit();
  const now = AC.currentTime;
  if (paused) {
    if (!MUS.pauseDucked) {
      MUS.pauseDucked = true;
      MUS.mg.gain.setTargetAtTime(0.18, now, 0.15);
    }
    return;
  }
  if (MUS.pauseDucked) {
    MUS.pauseDucked = false;
    MUS.mg.gain.setTargetAtTime(1, now, 0.2);
  }

  const want = STY[kind] ? kind : 'acoustic';
  const cur = MUS.decks[MUS.active];
  const alt = MUS.decks[1 - MUS.active];

  if (!cur.style) {
    cur.style = want;
    cur.t = now + 0.08;
    cur.step = 0;
    cur.bar = 0;
    cur.send.gain.setValueAtTime(STY[want].rev, now);
    cur.out.gain.setValueAtTime(0.0001, now);
    cur.out.gain.linearRampToValueAtTime(1, now + 1.8);
  } else if (cur.style !== want) {
    const fd = want === 'boss' ? 0.55 : cur.style === 'boss' ? 1.4 : 2.6;
    cur.out.gain.cancelScheduledValues(now);
    cur.out.gain.setValueAtTime(Math.max(0.0001, cur.out.gain.value), now);
    cur.out.gain.linearRampToValueAtTime(0.0001, now + fd);

    alt.style = want;
    alt.t = now + 0.08;
    alt.step = 0;
    alt.bar = 0;
    alt.pump.gain.setValueAtTime(1, now);
    alt.send.gain.setTargetAtTime(STY[want].rev, now, 0.3);
    alt.out.gain.cancelScheduledValues(now);
    alt.out.gain.setValueAtTime(0.0001, now);
    alt.out.gain.linearRampToValueAtTime(1, now + fd);
    MUS.active = 1 - MUS.active;
  }

  for (const deck of MUS.decks) {
    if (deck.style && deck.out.gain.value > 0.001) stepDeck(deck, now);
  }
}

/* ================= Reactive Biome Ambient Soundscape Layer ================= */
let AMB = null;
const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

function ambInit() {
  if (AMB || !AC) return;
  ensureNoiseBuffers();

  const ambGain = AC.createGain();
  ambGain.gain.value = 0.0001;
  ambGain.connect(sfxBus || master);

  // 1. Forest/alpine/wind pink noise bed modulated by slow breeze LFO
  const windSrc = AC.createBufferSource();
  windSrc.buffer = PINK_NOISE;
  windSrc.loop = true;
  const windFilter = AC.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 420;
  windFilter.Q.value = 0.85;
  const lfo = AC.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = AC.createGain();
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain);
  lfoGain.connect(windFilter.frequency);
  const windGain = AC.createGain();
  windGain.gain.value = 0.16;
  windSrc.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(ambGain);
  windSrc.start();
  lfo.start();

  // 2. Dual-band babbling creek / water murmur bed
  const waterSrc = AC.createBufferSource();
  waterSrc.buffer = PINK_NOISE;
  waterSrc.loop = true;
  const waterFilter = AC.createBiquadFilter();
  waterFilter.type = 'bandpass';
  waterFilter.frequency.value = 920;
  waterFilter.Q.value = 0.65;
  const waterFilter2 = AC.createBiquadFilter();
  waterFilter2.type = 'bandpass';
  waterFilter2.frequency.value = 1680;
  waterFilter2.Q.value = 1.1;
  const waterGain = AC.createGain();
  waterGain.gain.value = 0.0001;
  waterSrc.connect(waterFilter);
  waterSrc.connect(waterFilter2);
  waterFilter.connect(waterGain);
  waterFilter2.connect(waterGain);
  waterGain.connect(ambGain);
  waterSrc.start(0, 1.1);

  AMB = {
    ambGain,
    windFilter,
    windGain,
    waterGain,
    nextChimeAt: 0,
    nextCrackleAt: 0
  };
}

/**
 * Update the continuous ambient soundscape layer based on world context.
 * @param {{ biome?: string, creekProx?: number, campProx?: number, stormLevel?: number, timeOfDay?: string, paused?: boolean, active?: boolean }} state
 */
export function updateAmbience(state = {}) {
  if (!AC || audio.muted) return;
  ambInit();
  const now = AC.currentTime;
  const active = state.active !== false && !state.paused;

  if (!active) {
    AMB.ambGain.gain.setTargetAtTime(0.0001, now, 0.2);
    return;
  }
  const bossDuck = state.bossActive ? 0.48 : 1;
  AMB.ambGain.gain.setTargetAtTime(0.45 * bossDuck, now, 0.35);

  const biome = state.biome || 'meadow';
  const creekProx = Math.max(0, Math.min(1, state.creekProx || 0));
  const campProx = Math.max(0, Math.min(1, state.campProx || 0));
  const storm = Math.max(0, Math.min(1, state.stormLevel || 0));

  let targetFreq = 420;
  let targetWind = 0.16;
  if (biome === 'thicket' || biome === 'dark') {
    targetFreq = 240;
    targetWind = 0.24;
  } else if (biome === 'creek') {
    targetFreq = 500;
    targetWind = 0.14;
  } else if (biome === 'autumn' || biome === 'path') {
    targetFreq = 480;
    targetWind = 0.19;
  } else if (biome === 'city') {
    targetFreq = 180;
    targetWind = 0.18;
  } else if (biome === 'snow') {
    targetFreq = 320 + storm * 620;
    targetWind = 0.18 + storm * 0.35;
  }

  AMB.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.4);
  AMB.windGain.gain.setTargetAtTime(targetWind, now, 0.4);
  AMB.waterGain.gain.setTargetAtTime(0.0001 + creekProx * 0.36, now, 0.25);

  // Sparse soft pentatonic chimes in peaceful outdoor biomes
  if (now >= AMB.nextChimeAt) {
    AMB.nextChimeAt = now + 3.2 + audioRng() * 3.8;
    if (biome !== 'thicket' && biome !== 'city' && storm < 0.4) {
      const note = CHIME_NOTES[Math.floor(audioRng() * CHIME_NOTES.length)];
      const o = AC.createOscillator();
      const g = AC.createGain();
      o.type = 'sine';
      o.frequency.value = note * (biome === 'autumn' ? 0.75 : 1);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.022, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      o.connect(g);
      g.connect(AMB.ambGain);
      o.start(now);
      o.stop(now + 2.7);
    }
  }

  // Subtle campfire / lantern crackle when standing near a lit fire
  if (campProx > 0.2 && now >= AMB.nextCrackleAt) {
    AMB.nextCrackleAt = now + 0.08 + audioRng() * 0.22;
    const s = AC.createBufferSource();
    s.buffer = NOISE;
    const hp = AC.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600 + audioRng() * 2400;
    const g = AC.createGain();
    const vol = campProx * (0.015 + audioRng() * 0.025);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    s.connect(hp);
    hp.connect(g);
    g.connect(AMB.ambGain);
    s.start(now, audioRng() * 0.8, 0.03);
  }
}
