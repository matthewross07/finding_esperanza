// Chapter 2 (the Snowy Mountains) and Chapter 3 (the City): seeded layouts with the same
// shape as Chapter 1's world, so the renderer, props and game loop can treat all three alike.
import { fbm2D, noise2D } from './engine/prng.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
const smooth = t => t * t * (3 - 2 * t);

const WX0 = -900, WX1 = 6600, WY0 = 0, WY1 = 4200;

const CFG = {
  2: {
    where: 'the Snowy Mountains',
    title: 'Chapter 2 · The Snowy Mountains',
    theme: 'where the wind gets loud',
    mood: 'amber_morning',
    REG: [
      { id: 'foot', name: 'Frosty Foothills', x0: WX0, x1: 1300, g: ['#d2dceb', '#bccadf'], tree: 'snowpine', leaf: '#ffffff', music: 'tender' },
      { id: 'pass', name: 'Whiteout Pass', x0: 1300, x1: 2900, g: ['#c6d2e4', '#b0bfd6'], tree: 'bare', leaf: '#ffffff', music: 'dark' },
      { id: 'ridge', name: 'The High Ridge', x0: 2900, x1: 4500, g: ['#d4deec', '#bfcce0'], tree: 'snowpine', leaf: '#ffffff', music: 'acoustic' },
      { id: 'summit', name: 'The Summit', x0: 4500, x1: WX1, g: ['#cad5e6', '#b3c1d8'], tree: 'bare', leaf: '#ffffff', music: 'dark' }
    ],
    style: { path: '#c9d6e4', edge: '#b4c4d6', cliff: '#9fb0c6', cliffDk: '#7f91aa', petals: 'snow' },
    smalls: { foot: ['mound', 'mound', 'crystal', 'rock', 'grassS'], pass: ['mound', 'rock', 'mound', 'crystal'], ridge: ['mound', 'crystal', 'mound', 'grassS', 'rock'], summit: ['mound', 'crystal', 'rock'] },
    ff: '#cfeaff'
  },
  3: {
    where: 'the City',
    title: 'Chapter 3 · The City',
    theme: 'where nobody looks up',
    mood: 'storybook_dusk',
    REG: [
      { id: 'neon', name: 'Neon Avenue', x0: WX0, x1: 1400, g: ['#7a7f8e', '#6e7382'], tree: 'citytree', leaf: '#ffd98a', music: 'french' },
      { id: 'cross', name: 'The Crosswalks', x0: 1400, x1: 3000, g: ['#747a8a', '#676d7e'], tree: 'citytree', leaf: '#a6d4ff', music: 'jazz' },
      { id: 'glass', name: 'Glass Canyon', x0: 3000, x1: 4600, g: ['#6e7586', '#626879'], tree: 'citytree', leaf: '#ffd98a', music: 'french' },
      { id: 'plaza', name: 'Tower Plaza', x0: 4600, x1: WX1, g: ['#8a8c98', '#7e808e'], tree: 'citytree', leaf: '#ffd98a', music: 'tender' }
    ],
    style: { path: '#4a4f5e', edge: '#c9c3b6', cliff: '#7d8290', cliffDk: '#626776', petals: 'paper', road: true },
    smalls: { neon: ['crack', 'litter', 'planter', 'cone'], cross: ['crack', 'litter', 'cone'], glass: ['crack', 'litter', 'planter'], plaza: ['planter', 'litter'] },
    ff: '#ffe2a8'
  }
};

function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

/**
 * Build the world for chapter 2 or 3.
 * @param {2|3} ch
 * @param {ReturnType<import('./engine/prng.js').createRunRNG>} runRNG
 */
export function createWorld23(ch, runRNG) {
  const C = CFG[ch];
  const city = ch === 3;
  const Rterr = runRNG.stream('terrain' + ch);
  const Rpois = runRNG.stream('pois' + ch);
  const Rfol = runRNG.stream('foliage' + ch);
  const noiseSeed = (runRNG.seed + ch * 7919) | 0;
  const REG = C.REG;
  const regIdx = x => { for (let i = 0; i < REG.length; i++) if (x < REG[i].x1) return i; return REG.length - 1; };

  const ARENA = city
    ? { x0: 5150, x1: 5950, y0: 1640, y1: 2560, cx: 5550, cy: 2100 }
    : { x0: 5150, x1: 5900, y0: 1700, y1: 2500, cx: 5525, cy: 2100 };
  const PORTAL = { x: ARENA.cx, y: ARENA.y0 - 150 };

  const ph1 = Rterr.range(-0.6, 0.6), ph2 = Rterr.range(-0.9, 0.9);
  const amp1 = city ? Rterr.range(260, 340) : Rterr.range(520, 660);
  const amp2 = city ? Rterr.range(40, 70) : Rterr.range(110, 180);
  const per = city ? 1500 : 1150;
  const flatFrom = ARENA.x0 - 650;
  const pathY = x => {
    if (x >= ARENA.x0 - 250) return 2100;
    const b = 2100 + amp1 * Math.sin((x + 500) / per + ph1) + amp2 * Math.sin(x / 430 + ph2);
    return x > flatFrom ? lerp(b, 2100, smooth((x - flatFrom) / 400)) : b;
  };
  const halfRoad = city ? 112 : 70;

  // Campfires: start, three along the way (with talks), one before the arena.
  const CAMPS = [[-260, 80], [1180, 90], [2620, -90], [3980, 90], [4850, 120]]
    .map(([x, o], i) => ({ x: x + (i && i < 4 ? Rpois.range(-60, 60) : 0), y: 0, i, o }))
    .map(c => ({ x: c.x, y: pathY(c.x) + c.o, i: c.i }));

  const clampY = y => clamp(y, 520, 3680);
  // Places off the road: pockets in the city (small parks reached by a side street), glades on the mountain.
  const pockets = [];
  const pickOff = (xMin, xMax, side, minOff, maxOff) => {
    for (let tries = 0; tries < 30; tries++) {
      const x = Rpois.range(xMin, xMax);
      const sd = side || (Rpois.chance(0.5) ? 1 : -1);
      const y = clampY(pathY(x) + sd * Rpois.range(minOff, maxOff));
      if (x > ARENA.x0 - 260 && x < ARENA.x1 + 260 && Math.abs(y - ARENA.cy) < 800) continue;
      if (CAMPS.some(c => dist(x, y, c.x, c.y) < 360)) continue;
      if (pockets.some(p => dist(x, y, p.x, p.y) < 380)) continue;
      return { x, y, sd };
    }
    const x = (xMin + xMax) / 2, sd = side || 1;
    return { x, y: clampY(pathY(x) + sd * minOff), sd };
  };
  const pocket = (xMin, xMax, side, minOff, maxOff) => { const p = pickOff(xMin, xMax, side, minOff, maxOff); pockets.push(p); return p; };

  // Six wooden and three golden chests. Golden ones sit deeper, where an elite keeps watch.
  const CHESTS = [];
  [[60, 700, -1], [800, 1250, 1], [1500, 2200, -1], [2350, 2850, 1], [3100, 3700, -1], [3800, 4400, 1]].forEach(([a, b, sd], i) => {
    const p = pocket(a, b, sd, city ? 520 : 480, city ? 760 : 1050);
    CHESTS.push({ id: `c${ch}w${i}`, x: p.x, y: p.y, gold: false });
  });
  const GOLD_SPOTS = [[950, 1500, 1], [2550, 3150, -1], [4000, 4600, -1]].map(([a, b, sd], i) => {
    const p = pocket(a, b, sd, city ? 800 : 1150, city ? 1050 : 1450);
    CHESTS.push({ id: `c${ch}g${i}`, x: p.x, y: p.y, gold: true });
    return p;
  });

  const memIds = ch === 2 ? ['c3dad', 'c3mom', 'c3kid'] : ['c5dad', 'c5mom', 'c5kid'];
  const MEMS = [[700, 1200, 1], [2150, 2700, -1], [3500, 4100, 1]].map(([a, b, sd], i) => {
    const p = pocket(a, b, sd, city ? 420 : 400, city ? 560 : 640);
    return { id: memIds[i], who: ['dad', 'mom', 'kid'][i], x: p.x, y: p.y };
  });

  const GLIMPSES = [520, 2300, 4150].map(x => ({ x, y: pathY(x) }));

  // Frozen ponds (slippery) on the mountain; the Squall's three warm fires at the summit.
  const ICE = city ? [] : [[1900, 1, 230], [3350, -1, 200], [600, -1, 170]].map(([x, sd, r]) => {
    const p = pickOff(x - 120, x + 120, sd, 480, 700);
    return { x: p.x, y: p.y, r };
  });
  const iceAt = (x, y) => { for (const p of ICE) if (dist(x, y, p.x, p.y) < p.r) return true; return false; };
  const FIRES = city ? [] : [
    { x: ARENA.x0 + 120, y: ARENA.cy - 250 },
    { x: ARENA.cx - 40, y: ARENA.cy + 270 },
    { x: ARENA.x1 - 150, y: ARENA.cy - 230 }
  ];

  // Crosswalks: lanes across the road where traffic rushes past (city only).
  const LANES = city ? [1650, 2100, 2550].map(x => ({ x: x + Rpois.range(-60, 60) })) : [];
  // Gusts sweep Whiteout Pass from the north (mountain only).
  const GUST = city ? null : { x0: 1350, x1: 2850 };

  const SIGNS = city
    ? [{ x: -120, y: pathY(-120) - 190, t: 'Look up once in a while' }, { x: 4700, y: pathY(4700) - 200, t: 'Tower Plaza →' }]
    : [{ x: -100, y: pathY(-100) - 120, t: 'Summit this way. Bring mittens.' }, { x: 1400, y: pathY(1400) - 120, t: 'Whiteout Pass: hold on to your hat' }];

  // One thing per land nobody explains.
  const LANDMARKS = city
    ? [
        { kind: 'billboard', x: 600, y: pathY(600) - 430, t: 'JUST LOOK', r: 60 },
        { kind: 'billboard', x: 3500, y: pathY(3500) - 450, t: '1 NEW MESSAGE', r: 60 },
        { kind: 'clock', x: 2250, y: pathY(2250) + 330, r: 50 },
        { kind: 'tower', x: ARENA.x1 + 330, y: ARENA.cy, r: 240 }
      ]
    : [
        { kind: 'mitten', x: 360, y: pathY(360) - 560, r: 120 },
        { kind: 'bell', x: 2150, y: pathY(2150) + 520, r: 90 },
        { kind: 'cairns', x: 3700, y: pathY(3700) - 420, r: 70 },
        { kind: 'peak', x: ARENA.x1 + 380, y: ARENA.cy - 120, r: 260 }
      ];

  // ---------- Heightfield ----------
  function sampleHeight(wx, wy) {
    const pDist = Math.abs(wy - pathY(wx));
    const ri = regIdx(wx);
    let h;
    if (city) {
      // Road below the kerb, pavement and lots above it.
      h = pDist < halfRoad ? 0.1 : 0.24;
      if (wx > ARENA.x0 - 260 && wy > ARENA.y0 - 140 && wy < ARENA.y1 + 140) h = 0.24;
      for (const l of LANES) if (Math.abs(wx - l.x) < 46 && pDist < halfRoad + 4) h = 0.17;
      h += noise2D(wx * 0.002, wy * 0.002, noiseSeed) * 0.04;
      const edgeY = Math.max(0, (420 - wy) / 420, (wy - (WY1 - 420)) / 420);
      h += Math.pow(clamp(edgeY, 0, 1.6), 1.4) * 1.2;
    } else {
      const climb = clamp((wx - WX0) / (WX1 - WX0), 0, 1) * 2.2;
      const n1 = fbm2D(wx * 0.0013, wy * 0.0013, 4, noiseSeed);
      const ridge = 1 - Math.abs(fbm2D(wx * 0.0008 + 2.7, wy * 0.0008 - 1.9, 3, noiseSeed + 17));
      h = n1 * 1.5 + Math.pow(ridge, 2) * 2.4 + 0.5;
      const edgeY = Math.max(0, (520 - wy) / 520, (wy - (WY1 - 520)) / 520);
      const edgeX = Math.max(0, (WX0 + 460 - wx) / 460, (wx - (WX1 - 420)) / 420);
      h += Math.pow(clamp(edgeY * 1.25 + edgeX, 0, 1.9), 1.4) * 6.4;
      const pf = smooth(clamp((pDist - 110) / 260, 0, 1));
      h = lerp(0.3 + n1 * 0.3, h, pf);
      const ax = wx > ARENA.x0 - 120 && wx < ARENA.x1 + 120 && wy > ARENA.y0 - 120 && wy < ARENA.y1 + 120;
      if (ax) h = lerp(h, 0.35, 0.9);
      for (const p of ICE) { const d = dist(wx, wy, p.x, p.y); if (d < p.r + 120) h = lerp(0.12, h, smooth(clamp((d - p.r) / 120, 0, 1))); }
      for (const g of pockets) { const d = dist(wx, wy, g.x, g.y); if (d < 300) h = lerp(0.45 + n1 * 0.2, h, smooth(clamp((d - 160) / 140, 0, 1))); }
      h += climb;
    }
    for (const c of CAMPS) { const d = dist(wx, wy, c.x, c.y); if (d < 220) h = lerp(sampleBase(c.x, c.y), h, smooth(clamp((d - 120) / 100, 0, 1))); }
    return { height: h, pathDist: pDist, creekDist: 1e9, ri, ice: !city && iceAt(wx, wy) };
  }
  // Height under a campfire, without the campfire's own flattening (avoids recursion).
  function sampleBase(wx, wy) {
    if (city) return 0.24;
    const climb = clamp((wx - WX0) / (WX1 - WX0), 0, 1) * 2.2;
    return 0.3 + fbm2D(wx * 0.0013, wy * 0.0013, 4, noiseSeed) * 0.3 + climb;
  }

  // ---------- Props ----------
  const trees = [], smalls = [], ffl = [], paws = [], BLDGS = [];
  const grid = new Map(), sgrid = new Map(), rgrid = new Map();
  const key = (x, y, s) => Math.floor(x / s) + ',' + Math.floor(y / s);
  const push = (m, k, o) => { let L = m.get(k); if (!L) m.set(k, (L = [])); L.push(o); };
  const addObs = o => push(grid, key(o.x, o.y, 200), o);
  const addTree = (x, y, type, s, r) => { const t = { x, y, type, v: Math.floor(Rfol.next() * 6), s, r: r ?? 15 * s, rot: Rfol.range(0, TAU) }; trees.push(t); addObs(t); return t; };
  const addRect = b => { for (let gx = Math.floor(b.x0 / 200); gx <= Math.floor(b.x1 / 200); gx++) for (let gy = Math.floor(b.y0 / 200); gy <= Math.floor(b.y1 / 200); gy++) push(rgrid, gx + ',' + gy, b); };

  for (const l of LANDMARKS) addObs({ x: l.x, y: l.y, r: l.r });
  for (const f of FIRES) addObs({ x: f.x, y: f.y, r: 26 });

  const keepOut = (x, y, pad = 0) => {
    if (Math.abs(y - pathY(x)) < (city ? halfRoad + 120 : 160) + pad) return true;
    if (x > ARENA.x0 - 120 - pad && x < ARENA.x1 + 120 + pad && y > ARENA.y0 - 120 - pad && y < ARENA.y1 + 120 + pad) return true;
    if (dist(x, y, PORTAL.x, PORTAL.y) < 220 + pad) return true;
    for (const c of CAMPS) if (dist(x, y, c.x, c.y) < 170 + pad) return true;
    for (const c of CHESTS) if (dist(x, y, c.x, c.y) < 130 + pad) return true;
    for (const p of pockets) if (dist(x, y, p.x, p.y) < (city ? 230 : 200) + pad) return true;
    for (const m of MEMS) if (dist(x, y, m.x, m.y) < 120 + pad) return true;
    for (const s of SIGNS) if (dist(x, y, s.x, s.y) < 90 + pad) return true;
    for (const p of ICE) if (dist(x, y, p.x, p.y) < p.r + 40 + pad) return true;
    for (const l of LANDMARKS) if (dist(x, y, l.x, l.y) < l.r + 60 + pad) return true;
    for (const f of FIRES) if (dist(x, y, f.x, f.y) < 120 + pad) return true;
    return false;
  };

  if (city) {
    // City blocks. The near (south) side stays low so it never hides the street; the far side climbs.
    const corridor = (x0, x1, y0, y1) => pockets.some(p => {
      const ry = pathY(p.x);
      const a = Math.min(ry, p.y), b = Math.max(ry, p.y);
      return x1 > p.x - 95 && x0 < p.x + 95 && y1 > a && y0 < b;
    });
    const rows = [[1, 300, 520, 0.22, 0.42], [1, 560, 900, 0.45, 0.9], [1, 940, 1500, 0.8, 1.5], [-1, 300, 560, 2.2, 4.2], [-1, 600, 1000, 3.0, 5.6], [-1, 1040, 1600, 3.5, 6.5]];
    for (const [sd, d0, d1, h0, h1] of rows) {
      let x = WX0 - 40;
      while (x < WX1 + 40) {
        const w = Rfol.range(220, 420);
        const gap = Rfol.chance(0.3) ? Rfol.range(110, 160) : Rfol.range(26, 48);
        const x0 = x, x1 = x + w;
        x = x1 + gap;
        const yRoad = Math.min(pathY(x0), pathY(x1)) , yRoad2 = Math.max(pathY(x0), pathY(x1));
        const ya = sd > 0 ? yRoad2 + d0 : yRoad - d1;
        const yb = sd > 0 ? yRoad2 + Math.min(d1, d0 + Rfol.range(200, d1 - d0)) : yRoad - d0;
        const b = { x0: x0 + 6, x1: x1 - 6, y0: Math.max(10, Math.min(ya, yb)), y1: Math.min(WY1 - 10, Math.max(ya, yb)) };
        if (b.y1 - b.y0 < 120) continue;
        if (x1 > ARENA.x0 - 300 && x0 < ARENA.x1 + 420 && b.y1 > ARENA.y0 - 320 && b.y0 < ARENA.y1 + 320) continue;
        if (corridor(b.x0, b.x1, b.y0, b.y1)) continue;
        let bad = false;
        for (let sx = b.x0; sx <= b.x1 && !bad; sx += 60) for (let sy = b.y0; sy <= b.y1 && !bad; sy += 60) if (keepOut(sx, sy, -40)) bad = true;
        if (bad) continue;
        const near = Math.abs(sd) && d0 < 400;
        b.h = Rfol.range(h0, h1) * (near && sd > 0 ? 0.85 : 1);
        b.v = Math.floor(Rfol.next() * 6);
        b.col = Rfol.pick(sd > 0 ? ['#c98f6a', '#d9b48a', '#b77c64', '#e0c7a4', '#a98a74'] : ['#6f7f9e', '#8a96b4', '#5e6c8c', '#9aa4bc', '#7a6f98']);
        b.roof = sd > 0 ? Rfol.pick(['#9a8c7c', '#8c9488', '#a08a7a']) : Rfol.pick(['#4a4e5e', '#5a4e4a', '#3e4658']);
        BLDGS.push(b);
        addRect(b);
      }
    }
    // Street lamps on both kerbs, trees in planters between them.
    for (let x = WX0 + 80; x < ARENA.x0 - 100; x += 230) {
      for (const sd of [-1, 1]) {
        const y = pathY(x) + sd * (halfRoad + 46);
        if (keepOut(x, y + sd * 80, -60) && !CAMPS.some(c => dist(x, y, c.x, c.y) < 140)) continue;
        if (LANES.some(l => Math.abs(l.x - x) < 70)) continue;
        if (CAMPS.some(c => dist(x, y, c.x, c.y) < 140)) continue;
        addTree(x, y, 'lamp', 1, 10);
        const tx = x + 115, ty = pathY(tx) + sd * (halfRoad + 52);
        if (!LANES.some(l => Math.abs(l.x - tx) < 80) && !CAMPS.some(c => dist(tx, ty, c.x, c.y) < 160) && Rfol.chance(0.6)) addTree(tx, ty, 'citytree', Rfol.range(0.85, 1.1), 18);
      }
    }
    // The plaza: a ring of lamps and planters.
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const x = ARENA.cx + Math.cos(a) * 520, y = ARENA.cy + Math.sin(a) * 560;
      if (Math.abs(a - Math.PI) < 0.4 || dist(x, y, PORTAL.x, PORTAL.y) < 200) continue;
      addTree(x, y, i % 2 ? 'lamp' : 'citytree', 1, i % 2 ? 10 : 18);
    }
    // Park trees in the pockets.
    for (const p of pockets) for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + 0.4;
      const x = p.x + Math.cos(a) * 200, y = p.y + Math.sin(a) * 200;
      if (Math.abs(y - pathY(x)) < 300 || (Math.abs(x - p.x) < 90 && Math.sign(y - p.y) === -p.sd)) continue;
      addTree(x, y, 'citytree', Rfol.range(0.9, 1.15), 18);
    }
  } else {
    for (let gx = WX0 + 40; gx < WX1 - 20; gx += 100) {
      for (let gy = 40; gy < WY1; gy += 100) {
        const x = gx + Rfol.range(-36, 36), y = gy + Rfol.range(-36, 36), r0 = Rfol.next();
        if (keepOut(x, y)) continue;
        const edge = y < 340 || y > WY1 - 340 || x < WX0 + 160;
        const dp = Math.abs(y - pathY(x));
        const n = noise2D(x / 640, y / 640, noiseSeed + 7);
        const p = edge ? 0.85 : dp < 330 ? 0.08 : n < 0.36 ? 0.03 : 0.07 + n * 0.36;
        if (r0 > p) continue;
        const reg = REG[regIdx(x)];
        const type = Rfol.chance(0.78) ? reg.tree : reg.tree === 'bare' ? 'snowpine' : 'bare';
        addTree(x, y, type, Rfol.range(0.85, 1.3));
      }
    }
    // A ring of pines around each glade, open toward the trail.
    for (const g of pockets) {
      const gapA = Math.atan2(pathY(g.x) - g.y, 0);
      for (let a = 0; a < TAU; a += 0.32) {
        const d = Math.abs(Math.atan2(Math.sin(a - gapA), Math.cos(a - gapA)));
        if (d < 0.42) continue;
        addTree(g.x + Math.cos(a) * 250, g.y + Math.sin(a) * 250, 'snowpine', Rfol.range(0.95, 1.2));
      }
    }
  }

  // Ground scatter.
  for (let i = 0; i < (city ? 1700 : 4200); i++) {
    const x = Rfol.range(WX0, WX1), y = Rfol.range(40, WY1 - 40);
    const ri = regIdx(x), ks = C.smalls[REG[ri].id];
    const k = ks[Math.floor(Rfol.next() * ks.length)];
    if (iceAt(x, y)) continue;
    const pd = Math.abs(y - pathY(x));
    if (city) {
      if (k === 'crack') { if (pd > halfRoad - 10) continue; }
      else if (pd < halfRoad + 20) continue;
      if (inRect(x, y, 10)) continue;
      if (x > ARENA.x0 - 100 && x < ARENA.x1 + 100 && y > ARENA.y0 && y < ARENA.y1 && k !== 'litter') continue;
    } else if (pd < 60 || ((k === 'mound' || k === 'rock') && pd < 120)) continue;
    const o = { x, y, k, ri, c: Rfol.next(), s: Rfol.range(0.75, 1.3), rot: Rfol.range(0, TAU) };
    push(sgrid, key(x, y, 400), o);
    smalls.push(o);
  }

  // Sparkles: ice glitter on the mountain, warm window light in the city.
  for (let i = 0; i < (city ? 160 : 220); i++) {
    const x = Rfol.range(WX0, WX1), y = Rfol.range(200, WY1 - 200);
    if (city && Math.abs(y - pathY(x)) > 400) continue;
    ffl.push({ x, y, p: Rfol.range(0, TAU), c: C.ff });
  }

  for (let x = WX0 + 300, i = 0; x < ARENA.x0 - 60; x += 68, i++) {
    const y = pathY(x);
    paws.push({ x, y: y + (i % 2 ? 11 : -11), a: Math.atan2(pathY(x + 4) - y, 4) });
  }

  function inRect(x, y, pad = 0) {
    const L = rgrid.get(Math.floor(x / 200) + ',' + Math.floor(y / 200));
    if (!L) return false;
    for (const b of L) if (x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad) return true;
    return false;
  }

  // ---------- Collision ----------
  function collide(o, r) {
    const cx = Math.floor(o.x / 200), cy = Math.floor(o.y / 200);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const L = grid.get((cx + i) + ',' + (cy + j));
      if (L) for (const t of L) {
        const dx = o.x - t.x, dy = o.y - t.y, d = Math.hypot(dx, dy), m = r + t.r;
        if (d < m && d > 0.01) { o.x = t.x + (dx / d) * m; o.y = t.y + (dy / d) * m; }
      }
      const R = rgrid.get((cx + i) + ',' + (cy + j));
      if (R) for (const b of R) {
        const nx = clamp(o.x, b.x0, b.x1), ny = clamp(o.y, b.y0, b.y1);
        const dx = o.x - nx, dy = o.y - ny, d = Math.hypot(dx, dy);
        if (d >= r) continue;
        if (d > 0.01) { o.x = nx + (dx / d) * r; o.y = ny + (dy / d) * r; }
        else {
          const l = o.x - b.x0, rt = b.x1 - o.x, t = o.y - b.y0, bt = b.y1 - o.y, mn = Math.min(l, rt, t, bt);
          if (mn === l) o.x = b.x0 - r; else if (mn === rt) o.x = b.x1 + r; else if (mn === t) o.y = b.y0 - r; else o.y = b.y1 + r;
        }
      }
    }
    o.x = clamp(o.x, WX0 + 60, WX1 - 60);
    o.y = clamp(o.y, 120, WY1 - 120);
  }

  const style = C.style;
  return {
    CH: ch, WX0, WX1, WY0, WY1, WATER_LEVEL: -9, REG, regIdx, pathY, creekX: null, sampleHeight,
    BRIDGE: null, KING: null, HEDGE_X: null, CABIN: null, CASTLE: null, FOUNT: null, DOOR: null,
    ARENA, PORTAL, CAMPS, CHESTS, GLIMPSES, MEMS, SIGNS, LANTERNS: [], GLADES: pockets, FRIEND_SPOTS: {},
    FIRES, ICE, iceAt, LANES, GUST, LANDMARKS, BLDGS, GOLD_SPOTS, halfRoad,
    PLAZA: city ? { cx: ARENA.cx, cy: ARENA.cy, rx: 520, ry: 560, skip: Math.PI } : null,
    trees, smalls, hedge: [], ffl, paws, collide,
    TITLE: C.title, THEME: C.theme, WHERE: C.where, MOOD: C.mood, STYLE: style,
    PROG: { x0: WX0 + 300, x1: ARENA.cx }
  };
}

/* ================= Creatures ================= */
// Each land has its own creatures. A creature's look is its type; how it fights is its 'ai'.
export const TYPE_AI = {
  icebat: 'crow', yeti: 'acorn', snowroller: 'beetle', snowman: 'lob',
  pigeon: 'crow', scooter: 'acorn', buzzer: 'beetle', popup: 'lob'
};
const PLAN = {
  2: {
    worry: { foot: ['weight'], pass: ['buzz', 'weight'], ridge: ['weight', 'buzz'], summit: ['buzz'] },
    packs: [
      ['foot', 250, 1100, [['yeti'], ['icebat', 'icebat'], ['snowman', 'yeti']], 2],
      ['pass', 1450, 2800, [['snowroller', 'icebat'], ['snowman', 'snowman', 'yeti'], ['yeti', 'snowroller']], 3],
      ['ridge', 3000, 4400, [['icebat', 'icebat', 'snowman'], ['snowroller', 'yeti', 'icebat'], ['snowman', 'snowroller']], 3],
      ['summit', 4550, 4950, [['yeti', 'icebat', 'snowman']], 4]
    ],
    elites: [['yeti', 'Avalanche Al', 0], ['icebat', 'Frostwing', 1], ['snowman', 'Sir Sleet', 2]]
  },
  3: {
    worry: { neon: ['buzz'], cross: ['buzz', 'weight'], glass: ['buzz'], plaza: ['buzz', 'weight'] },
    packs: [
      ['neon', 250, 1300, [['pigeon', 'pigeon'], ['popup', 'scooter'], ['buzzer']], 3],
      ['cross', 1500, 2900, [['scooter', 'pigeon'], ['popup', 'buzzer', 'pigeon']], 4],
      ['glass', 3050, 4500, [['buzzer', 'popup'], ['scooter', 'scooter', 'pigeon'], ['popup', 'popup', 'buzzer']], 4],
      ['plaza', 4650, 4950, [['pigeon', 'buzzer', 'scooter']], 5]
    ],
    elites: [['pigeon', 'Chief Coo', 0], ['scooter', 'Rush Hour', 1], ['popup', 'The Algorithm', 2]]
  }
};

/** Seeded creature packs and guarded golden chests for chapter 2 or 3. */
export function buildSpawn23(ch, W, runRNG) {
  const R = runRNG.stream('spawns' + ch);
  const P = PLAN[ch];
  const out = [];
  const okAt = (x, y) =>
    W.CAMPS.every(c => dist(x, y, c.x, c.y) > 380) &&
    !(x > W.ARENA.x0 - 200 && x < W.ARENA.x1 + 200 && Math.abs(y - W.ARENA.cy) < 600) &&
    !(W.BLDGS.some(b => x > b.x0 - 40 && x < b.x1 + 40 && y > b.y0 - 40 && y < b.y1 + 40));
  for (const [rid, a, b, packs, tier] of P.packs) {
    const ws = P.worry[rid];
    const span = (b - a) / packs.length;
    packs.forEach((members, pi) => {
      let x = a + span * (pi + 0.5), y = W.pathY(x);
      for (let tries = 0; tries < 40; tries++) {
        x = a + span * (pi + R.range(0.2, 0.8));
        y = W.pathY(x) + (R.chance(0.5) ? 1 : -1) * R.range(ch === 3 ? 40 : 160, ch === 3 ? 200 : 520);
        if (okAt(x, y)) break;
      }
      members.forEach((type, k) => {
        const ang = (k / members.length) * TAU + R.range(-0.4, 0.4);
        out.push({ x: x + Math.cos(ang) * 95, y: y + Math.sin(ang) * 95, type, ai: TYPE_AI[type], tier, worry: R.pick(ws), pack: rid + pi });
      });
    });
  }
  // An elite stands guard at each golden chest, with two friends.
  P.elites.forEach(([type, name, gi]) => {
    const g = W.GOLD_SPOTS[gi];
    const d = Math.hypot(W.pathY(g.x) - g.y, 0) || 1;
    const x = g.x, y = g.y + ((W.pathY(g.x) - g.y) / d) * 210;
    const rid = W.REG[W.regIdx(x)].id, tier = 3 + gi + (ch === 3 ? 1 : 0);
    out.push({ x, y, type, ai: TYPE_AI[type], tier, worry: R.pick(P.worry[rid]), elite: name });
    const types = Object.keys(TYPE_AI).filter(t => (ch === 2) === ['icebat', 'yeti', 'snowroller', 'snowman'].includes(t));
    for (let i = 0; i < 2; i++) {
      const a = (i / 2) * TAU + R.range(-0.5, 0.5) + 0.8;
      const t2 = R.pick(types);
      out.push({ x: x + Math.cos(a) * 170, y: y + Math.sin(a) * 170, type: t2, ai: TYPE_AI[t2], tier, worry: R.pick(P.worry[rid]) });
    }
  });
  return out;
}
