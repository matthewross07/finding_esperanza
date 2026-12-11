// Chapter 1 world: The Whispering Wood. Seeded layout, heightfield, foliage, POIs, spawns, and collision.
import { fbm2D, noise2D } from './engine/prng.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b, c, d) => Math.hypot(c - a, d - b);

export const WX0 = -2700;
export const WX1 = 8700;
export const WY0 = 0;
export const WY1 = 4200;
export const WATER_LEVEL = -0.35;

export const REG = [
  { id: 'thicket', name: 'The Shadowed Thicket', x0: -2700, x1: -300, g: ['#5a6080', '#4c516e'], tree: 'dark', leaf: '#c8b8f8', music: 'dark' },
  { id: 'meadow', name: 'Sunny Meadow', x0: -300, x1: 1600, g: ['#86cc7e', '#69b878'], tree: 'round', leaf: '#f2f7b0', music: 'acoustic' },
  { id: 'creek', name: 'Misty Creek', x0: 1600, x1: 3200, g: ['#66c2a2', '#4fab94'], tree: 'pine', leaf: '#c8f4e4', music: 'jazz' },
  { id: 'fern', name: 'Fern Hollow', x0: 3200, x1: 4700, g: ['#55aa74', '#429466'], tree: 'tall', leaf: '#d2f29a', music: 'acoustic2' },
  { id: 'autumn', name: 'Autumn Hills', x0: 4700, x1: 6200, g: ['#e8b064', '#d6904e'], tree: 'maple', leaf: '#ff9e58', music: 'french' },
  { id: 'path', name: 'The Castle Path', x0: 6200, x1: 7105, g: ['#a0c474', '#86b168'], tree: 'round2', leaf: '#f0e08a', music: 'french' },
  { id: 'court', name: 'Castle Courtyard', x0: 7105, x1: 8700, g: ['#8fd092', '#74bd84'], tree: 'topiary', leaf: '#fff0b0', music: 'jazz' },
];

export const regIdx = x => {
  for (let i = 0; i < REG.length; i++) if (x < REG[i].x1) return i;
  return REG.length - 1;
};

function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

const nearPoly = (x, y, P, d) => {
  for (let i = 0; i < P.length - 1; i++) {
    if (distSeg(x, y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]) < d) return true;
  }
  return false;
};

const distToPoly = (x, y, P) => {
  let best = 1e9;
  for (let i = 0; i < P.length - 1; i++) {
    const d = distSeg(x, y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
};

/**
 * Create a deterministically seeded Chapter 1 world instance.
 * @param {ReturnType<import('./engine/prng.js').createRunRNG>} runRNG
 */
export function createWorld1(runRNG) {
  const Rterr = runRNG.stream('terrain');
  const Rpois = runRNG.stream('pois');
  const Rfol = runRNG.stream('foliage');
  const noiseSeed = runRNG.seed | 0;

  // Seeded path & creek meanders (keeping endpoints & castle approach clean)
  const ph1 = Rterr.range(-0.55, 0.55);
  const ph2 = Rterr.range(-0.9, 0.9);
  const amp1 = Rterr.range(540, 720);
  const amp2 = Rterr.range(130, 220);

  const pathY = x => {
    if (x >= 6400) return 2100;
    const b = 2100 + amp1 * Math.sin((x + 300) / 1250 + ph1) + amp2 * Math.sin(x / 420 + ph2);
    return x > 6000 ? lerp(b, 2100, (x - 6000) / 400) : b;
  };

  const cPh = Rterr.range(-0.8, 0.8);
  const cAmp = Rterr.range(105, 175);
  const creekX = y => 2600 + cAmp * Math.sin(y / 380 + cPh);

  const BRIDGE = { y: pathY(2600), x: 0 };
  BRIDGE.x = creekX(BRIDGE.y);

  // Place King Blorpus comfortably west of the bridge on the path
  const kingX = 2280 + Rterr.range(-60, 40);
  const KING = { x: kingX, y: pathY(kingX) };

  const HEDGE_X = 4350;
  const LOG_Y = pathY(HEDGE_X);

  // Cabin sits on a north clearing in Fern Hollow
  const cabinOx = Rterr.range(-90, 90);
  const cabinOy = Rterr.range(-60, 70);
  const CABIN = {
    x0: 3480 + cabinOx,
    y0: 1120 + cabinOy,
    x1: 3700 + cabinOx,
    y1: 1400 + cabinOy
  };
  const cabMx = (CABIN.x0 + CABIN.x1) / 2;
  const CABIN_PATH = [
    [cabMx + 10, pathY(cabMx + 10)],
    [cabMx - 30, 1900 + cabinOy * 0.4],
    [cabMx + 20, 1640 + cabinOy * 0.7],
    [cabMx, CABIN.y1 + 40]
  ];
  const FRIEND_SPOTS = {
    mark: [cabMx - 70, CABIN.y1 + 100],
    scott: [cabMx + 10, CABIN.y1 + 130],
    sean: [cabMx + 90, CABIN.y1 + 100],
    etan: [cabMx + 170, CABIN.y1 + 140]
  };

  const CASTLE = { x0: 7900, y0: 1820, x1: 8400, y1: 2380 };
  const WALL_X0 = 7090;
  const WALL_X1 = 7120;
  const GATE_Y = 2100;
  const ARENA = { x0: 6450, x1: 7070, y0: 1700, y1: 2500, cx: 6780, cy: 2100 };
  const PORTAL = { x: 7720, y: 2780 };
  const FOUNT = { x: 7480, y: 1520 };
  const DOOR = { x: -2450, y: pathY(-2450) };
  const COURT_PATH = [[7120, 2100], [7880, 2100]];

  // 7 Campfires along progression beats
  const CAMPS = [
    [150 + Rpois.range(-40, 40), 75],
    [1450 + Rpois.range(-60, 40), 75],
    [2950 + Rpois.range(-40, 60), 75],
    [3780 + cabinOx * 0.5, 90],
    [4620 + Rpois.range(-50, 50), 75],
    [6150 + Rpois.range(-60, 40), 80],
    [7350, 120]
  ].map(([x, o], i) => ({ x, y: i === 6 ? 2400 : pathY(x) + o, i }));

  const clampY = y => clamp(y, 460, 3740);
  const pickOffPath = (xMin, xMax, sidePref = 0, minOff = 520, maxOff = 1350) => {
    for (let tries = 0; tries < 25; tries++) {
      const x = Rpois.range(xMin, xMax);
      const side = sidePref || (Rpois.chance(0.5) ? 1 : -1);
      const y = clampY(pathY(x) + side * Rpois.range(minOff, maxOff));
      if (Math.abs(x - creekX(y)) < 220) continue;
      if (Math.abs(x - HEDGE_X) < 160) continue;
      if (Math.abs(y - pathY(x)) < 340) continue;
      if (x > CABIN.x0 - 260 && x < CABIN.x1 + 260 && y > CABIN.y0 - 240 && y < CABIN.y1 + 320) continue;
      return { x, y };
    }
    const x = (xMin + xMax) * 0.5;
    return { x, y: clampY(pathY(x) + (sidePref || 1) * minOff) };
  };

  // 5 Glades (one per major exploration zone)
  const GLADES = [
    pickOffPath(520, 1050, 1, 950, 1300),
    pickOffPath(1750, 2120, -1, 950, 1320),
    pickOffPath(3850, 4180, 1, 950, 1300),
    pickOffPath(5150, 5750, -1, 950, 1300),
    pickOffPath(-1850, -1200, 1, 900, 1250)
  ];

  // 14 Wooden chests (5 in glades + 9 scattered off-path across biomes)
  const CHESTS = [];
  GLADES.forEach((g, i) => CHESTS.push({ id: 'w' + i, x: g.x, y: g.y, gold: false }));
  const woodZones = [
    [350, 750, -1], [1050, 1450, 1], [1900, 2320, 1],
    [2850, 3150, -1], [3260, 3650, 1], [4850, 5250, 1],
    [5550, 5980, -1], [5950, 6280, 1], [-1200, -600, -1]
  ];
  woodZones.forEach(([x0, x1, sd], i) => {
    const pt = pickOffPath(x0, x1, sd, 560, 1250);
    CHESTS.push({ id: 'w' + (i + 5), x: pt.x, y: pt.y, gold: false });
  });

  // 10 Golden chests (3 in courtyard + 7 across regions)
  const goldCourtyard = [
    [7300 + Rpois.range(-50, 60), 1350 + Rpois.range(-80, 80)],
    [7350 + Rpois.range(-60, 60), 2950 + Rpois.range(-80, 80)],
    [8540, 2750 + Rpois.range(-120, 120)]
  ];
  goldCourtyard.forEach(([x, y], i) => CHESTS.push({ id: 'g' + i, x, y, gold: true }));
  const goldZones = [
    [480, 950, -1], [2780, 3120, 1], [3920, 4220, 1],
    [5000, 5500, 1], [6550, 6920, -1], [-2100, -1550, -1], [1680, 2000, 1]
  ];
  goldZones.forEach(([x0, x1, sd], i) => {
    const pt = pickOffPath(x0, x1, sd, 680, 1450);
    CHESTS.push({ id: 'g' + (i + 3), x: pt.x, y: pt.y, gold: true });
  });

  const GLIMPSES = [700, 3050, 4800, 5950].map(x => ({ x, y: pathY(x) }));

  // 6 Memories kept inside their canonical regions so Family Journal hints match
  const memSpecs = [
    ['kid1', 'kid', 450, 750, -1],
    ['dad1', 'dad', 1050, 1350, 1],
    ['mom1', 'mom', 2860, 3140, 1],
    ['kid2', 'kid', 3280, 3550, -1],
    ['dad2', 'dad', 4900, 5350, 1],
    ['mom2', 'mom', 5600, 6020, -1]
  ];
  const MEMS = memSpecs.map(([id, who, x0, x1, sd]) => {
    const x = Rpois.range(x0, x1);
    const y = clampY(pathY(x) + sd * Rpois.range(380, 490));
    return { id, who, x, y };
  });

  // 3 Brambleroot Arena Lanterns (seeded rotation around arena center)
  const lAng = Rpois.range(0, TAU);
  const LANTERNS = [0, 1, 2].map(i => {
    const a = lAng + (i * TAU) / 3;
    return {
      x: clamp(ARENA.cx + Math.cos(a) * 235, ARENA.x0 + 80, ARENA.x1 - 110),
      y: clamp(ARENA.cy + Math.sin(a) * 290, ARENA.y0 + 85, ARENA.y1 - 85),
      lit: false
    };
  });

  const SIGNS = [
    { x: -120, y: pathY(-120) - 110, t: '← Shadowed Thicket (spooky!)' },
    { x: cabMx + 50, y: pathY(cabMx + 50) - 120, t: 'Cabin ↑' },
    { x: 380, y: pathY(380) + 110, t: 'Paw prints this way →' },
    { x: 7200, y: 2280, t: 'Castle Courtyard' }
  ];

  // One thing in each part of the wood that nobody explains.
  const LANDMARKS = [
    { kind: 'head', ...pickOffPath(700, 1300, -1, 560, 820), r: 95 },
    { kind: 'arch', ...pickOffPath(1750, 2150, 1, 520, 760), r: 80 },
    { kind: 'stump', ...pickOffPath(3900, 4250, -1, 520, 800), r: 105 },
    { kind: 'stones', ...pickOffPath(5300, 5900, 1, 560, 820), r: 150 },
    { kind: 'dogstatue', ...pickOffPath(-1900, -1500, 1, 330, 430), r: 60 }
  ];
  // The clearing beyond the old door, where something heavy waits.
  const SECRET = { x0: DOOR.x + 170, x1: DOOR.x + 900, y0: DOOR.y - 340, y1: DOOR.y + 340, cx: DOOR.x + 520, cy: DOOR.y };

  // ---------- Seeded Terrain Heightfield ----------
  // Returns { height, pathDist, creekDist, ri } in Three.js height units (meters)
  function sampleHeight(wx, wy) {
    const pDist = Math.min(
      wx < 7105 ? Math.abs(wy - pathY(wx)) : 1e9,
      distToPoly(wx, wy, CABIN_PATH),
      wx >= 7100 ? distToPoly(wx, wy, COURT_PATH) : 1e9
    );
    const cDist = Math.abs(wx - creekX(wy));
    const ri = regIdx(wx);

    // Base rolling fBM hills
    const n1 = fbm2D(wx * 0.0014, wy * 0.0014, 4, noiseSeed);
    const ridge = 1 - Math.abs(fbm2D(wx * 0.0009 + 4.1, wy * 0.0009 - 2.3, 3, noiseSeed + 31));
    let h = n1 * 1.25 + Math.pow(ridge, 2.0) * 1.6 + 0.35;

    // Sculpted diorama mountain ridges framing north/south valley walls and beyond world edges
    const edgeY = Math.max(0, (480 - wy) / 480, (wy - (WY1 - 480)) / 480);
    const edgeX = Math.max(0, (WX0 + 460 - wx) / 460, (wx - (WX1 - 420)) / 420);
    const rim = clamp(edgeY * 1.2 + edgeX * 1.0, 0, 1.8);
    h += Math.pow(rim, 1.45) * 5.2;

    // Gentle flattening along main trails and playable clearings
    const pathFlat = clamp((pDist - 120) / 220, 0, 1);
    const sPath = pathFlat * pathFlat * (3 - 2 * pathFlat);
    const trailTarget = 0.25 + n1 * 0.25;
    h = lerp(trailTarget, h, sPath);

    // Flatten courtyard, arenas, cabin, king clearing, secret door
    if (wx > 7080) {
      const courtFlat = clamp((wx - 7080) / 240, 0, 1);
      h = lerp(h, 0.32, courtFlat * 0.92);
    }
    if (wx > ARENA.x0 - 100 && wx < ARENA.x1 + 80 && wy > ARENA.y0 - 100 && wy < ARENA.y1 + 100) {
      h = lerp(h, 0.28, 0.88);
    }
    const dKing = dist(wx, wy, KING.x, KING.y);
    if (dKing < 360) h = lerp(0.22, h, clamp((dKing - 190) / 170, 0, 1));
    const dCab = dist(wx, wy, cabMx, (CABIN.y0 + CABIN.y1) * 0.5);
    if (dCab < 340) h = lerp(0.45, h, clamp((dCab - 170) / 170, 0, 1));
    const dDoor = dist(wx, wy, DOOR.x, DOOR.y);
    if (dDoor < 320) h = lerp(0.3, h, clamp((dDoor - 150) / 170, 0, 1));
    if (wx > SECRET.x0 - 120 && wx < SECRET.x1 + 120 && wy > SECRET.y0 - 120 && wy < SECRET.y1 + 120) {
      const e = Math.min(wx - (SECRET.x0 - 120), SECRET.x1 + 120 - wx, wy - (SECRET.y0 - 120), SECRET.y1 + 120 - wy);
      h = lerp(h, 0.3, clamp(e / 120, 0, 1) * 0.9);
    }
    for (const l of LANDMARKS) {
      const d = dist(wx, wy, l.x, l.y);
      if (d < l.r + 160) h = lerp(0.35 + n1 * 0.2, h, clamp((d - l.r) / 160, 0, 1));
    }

    // Carve Misty Creek riverbed cleanly below WATER_LEVEL
    const creekNorm = cDist / 105;
    if (creekNorm < 1.85) {
      const t = clamp(creekNorm / 1.85, 0, 1);
      const st = t * t * (3 - 2 * t);
      const bed = -1.25;
      h = bed + (h - bed) * st;
    }

    return { height: h, pathDist: pDist, creekDist: cDist, ri };
  }

  // ---------- Tree, Foliage & Prop Generation ----------
  const trees = [];
  const smalls = [];
  const hedge = [];
  const ffl = [];
  const grid = new Map();
  const sgrid = new Map();
  const tgrid = new Map();
  const key = (x, y, s) => Math.floor(x / s) + ',' + Math.floor(y / s);

  function addObs(o) {
    const k = key(o.x, o.y, 200);
    let L = grid.get(k);
    if (!L) grid.set(k, (L = []));
    L.push(o);
  }

  function blocked(x, y) {
    if (Math.abs(y - pathY(x)) < 155 && x < 7100) return true;
    if (nearPoly(x, y, CABIN_PATH, 115)) return true;
    if (Math.abs(x - creekX(y)) < 130) return true;
    if (dist(x, y, KING.x, KING.y) < 430) return true;
    if (x > ARENA.x0 - 65 && x < 7140 && y > ARENA.y0 - 65 && y < ARENA.y1 + 65) return true;
    if (x > CABIN.x0 - 140 && x < CABIN.x1 + 260 && y > CABIN.y0 - 120 && y < CABIN.y1 + 300) return true;
    if (Math.abs(x - HEDGE_X) < 95) return true;
    if (dist(x, y, DOOR.x, DOOR.y) < 330) return true;
    if (x > SECRET.x0 - 60 && x < SECRET.x1 + 60 && y > SECRET.y0 - 60 && y < SECRET.y1 + 60) return true;
    for (const l of LANDMARKS) if (dist(x, y, l.x, l.y) < l.r + 70) return true;
    for (const c of CAMPS) if (dist(x, y, c.x, c.y) < 145) return true;
    for (const c of CHESTS) if (dist(x, y, c.x, c.y) < 115) return true;
    for (const g of GLADES) if (dist(x, y, g.x, g.y) < 220) return true;
    for (const g of MEMS) if (dist(x, y, g.x, g.y) < 115) return true;
    for (const s of SIGNS) if (dist(x, y, s.x, s.y) < 95) return true;
    return false;
  }

  function addTree(x, y, type, s) {
    const t = { x, y, type, v: Math.floor(Rfol.next() * 6), s, r: 15 * s, rot: Rfol.range(0, TAU) };
    trees.push(t);
    addObs(t);
    const k = key(x, y, 400);
    let L = tgrid.get(k);
    if (!L) tgrid.set(k, (L = []));
    L.push(t);
  }

  for (let gx = WX0 + 40; gx < 7080; gx += 105) {
    for (let gy = 40; gy < WY1; gy += 105) {
      const x = gx + Rfol.range(-38, 38);
      const y = gy + Rfol.range(-38, 38);
      const r0 = Rfol.next();
      if (blocked(x, y)) continue;
      const edge = y < 300 || y > WY1 - 300 || x < WX0 + 150;
      const dp = Math.abs(y - pathY(x));
      const n = noise2D(x / 700, y / 700, noiseSeed + 7);
      const p = edge ? 0.9 : dp < 320 ? 0.1 : n < 0.38 ? 0.04 : 0.08 + n * 0.4;
      if (r0 > p) continue;
      addTree(x, y, REG[regIdx(x)].tree, Rfol.range(0.85, 1.25));
    }
  }

  // Glade ring trees with entrance opening facing the trail
  GLADES.forEach(g => {
    const gapA = Math.atan2(pathY(g.x) - g.y, 0);
    for (let a = 0; a < TAU; a += 0.3) {
      const d = Math.abs(Math.atan2(Math.sin(a - gapA), Math.cos(a - gapA)));
      if (d < 0.34) continue;
      const x = g.x + Math.cos(a) * 270;
      const y = g.y + Math.sin(a) * 270;
      addTree(x, y, REG[regIdx(x)].tree, Rfol.range(0.95, 1.2));
    }
  });

  // Castle courtyard topiaries
  for (let x = 7160; x < WX1; x += 110) {
    for (const y of [Rfol.range(60, 220), Rfol.range(WY1 - 220, WY1 - 60)]) {
      addTree(x, y, 'topiary', Rfol.range(0.9, 1.1));
    }
  }
  for (let y = 300; y < 3900; y += 130) {
    if (Math.abs(y - 2100) > 700) addTree(Rfol.range(8550, 8660), y, 'topiary', 1);
  }
  for (const [x, y] of [[7300, 1850], [7300, 2350], [7600, 1850], [7600, 2350]]) {
    addTree(x, y, 'topiary', 1);
  }

  // Hedge barrier along HEDGE_X
  for (let y = 60; y < WY1; y += 70) {
    if (Math.abs(y - LOG_Y) < 110) continue;
    hedge.push({ x: HEDGE_X + Rfol.range(-10, 10), y, v: Math.floor(Rfol.next() * 3), r: 34 });
  }

  // Ground flora & rocks
  const KINDS = {
    thicket: ['grass', 'shroomP', 'rock', 'grass'],
    meadow: ['grass', 'flower', 'flower', 'bush', 'grass', 'flower'],
    creek: ['grass', 'flower', 'reed', 'reed', 'grass'],
    fern: ['fern', 'fern', 'grass', 'shroom', 'flower'],
    autumn: ['leaves', 'grass', 'flower', 'rock', 'leaves'],
    path: ['grass', 'flower', 'bush'],
    court: ['flower', 'flower', 'grass']
  };
  for (let i = 0; i < 6200; i++) {
    const x = Rfol.range(WX0, WX1);
    const y = Rfol.range(40, WY1 - 40);
    const ri = regIdx(x);
    const reg = REG[ri];
    const ks = KINDS[reg.id];
    const k = ks[Math.floor(Rfol.next() * ks.length)];
    if (Math.abs(x - creekX(y)) < 85 || (x > WALL_X0 - 15 && x < WALL_X1 + 15)) continue;
    if (x > CASTLE.x0 - 40 && x < CASTLE.x1 + 40 && y > CASTLE.y0 - 40 && y < CASTLE.y1 + 40) continue;
    if ((k === 'bush' || k === 'rock') && Math.abs(y - pathY(x)) < 90) continue;
    if (LANDMARKS.some(l => dist(x, y, l.x, l.y) < l.r)) continue;
    if (Math.abs(y - pathY(x)) < 56 && x < 7100) continue;
    const o = { x, y, k, ri, c: Rfol.next(), s: Rfol.range(0.75, 1.3), rot: Rfol.range(0, TAU) };
    const kk = key(x, y, 400);
    let L = sgrid.get(kk);
    if (!L) sgrid.set(kk, (L = []));
    L.push(o);
    smalls.push(o);
  }

  // Fireflies
  for (let i = 0; i < 280; i++) {
    const x = Rfol.range(WX0, WX1);
    const ri = regIdx(x);
    const id = REG[ri].id;
    if (id === 'autumn' || id === 'path') continue;
    ffl.push({
      x,
      y: Rfol.range(200, WY1 - 200),
      p: Rfol.range(0, TAU),
      c: id === 'thicket' ? '#c9a8ff' : id === 'fern' ? '#d8ff9a' : '#fff3a0'
    });
  }

  // Paw prints following seeded trail
  const paws = [];
  for (let x = -200, i = 0; x < 7080; x += 68, i++) {
    const y = pathY(x);
    const a = Math.atan2(pathY(x + 4) - y, 4);
    paws.push({ x, y: y + (i % 2 ? 11 : -11), a });
  }
  for (let x = 7140, i = 0; x < 7880; x += 68, i++) {
    paws.push({ x, y: 2100 + (i % 2 ? 11 : -11), a: 0, court: true });
  }

  for (const l of LANDMARKS) if (l.kind !== 'stones' && l.kind !== 'arch') addObs({ x: l.x, y: l.y, r: l.r * 0.8 });
  // The standing stones and the arch are walk-through: only their pillars block.
  for (const l of LANDMARKS) {
    if (l.kind === 'stones') for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; addObs({ x: l.x + Math.cos(a) * 120, y: l.y + Math.sin(a) * 120, r: 22 }); }
    if (l.kind === 'arch') for (const s of [-1, 1]) addObs({ x: l.x + s * 70, y: l.y, r: 24 });
  }

  // ---------- Collision ----------
  function collide(o, r, S) {
    const cx = Math.floor(o.x / 200);
    const cy = Math.floor(o.y / 200);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const L = grid.get((cx + i) + ',' + (cy + j));
        if (!L) continue;
        for (const t of L) {
          const dx = o.x - t.x;
          const dy = o.y - t.y;
          const d = Math.hypot(dx, dy);
          const m = r + t.r;
          if (d < m && d > 0.01) {
            o.x = t.x + (dx / d) * m;
            o.y = t.y + (dy / d) * m;
          }
        }
      }
    }

    const rects = [
      CASTLE,
      CABIN,
      { x0: WALL_X0, x1: WALL_X1, y0: 0, y1: GATE_Y - 70 },
      { x0: WALL_X0, x1: WALL_X1, y0: GATE_Y + 70, y1: WY1 },
      { x0: HEDGE_X - 30, x1: HEDGE_X + 30, y0: 0, y1: LOG_Y - 75 },
      { x0: HEDGE_X - 30, x1: HEDGE_X + 30, y0: LOG_Y + 75, y1: WY1 }
    ];
    if (!S.gateOpen) rects.push({ x0: WALL_X0, x1: WALL_X1, y0: GATE_Y - 70, y1: GATE_Y + 70 });
    if (!S.logGone) rects.push({ x0: HEDGE_X - 40, x1: HEDGE_X + 40, y0: LOG_Y - 80, y1: LOG_Y + 80 });
    if (!S.kingBeaten) rects.push({ x0: BRIDGE.x - 150, x1: BRIDGE.x - 110, y0: BRIDGE.y - 70, y1: BRIDGE.y + 70 });

    for (const b of rects) {
      const nx = clamp(o.x, b.x0, b.x1);
      const ny = clamp(o.y, b.y0, b.y1);
      const dx = o.x - nx;
      const dy = o.y - ny;
      const d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d > 0.01) {
        o.x = nx + (dx / d) * r;
        o.y = ny + (dy / d) * r;
      } else {
        const l = o.x - b.x0;
        const rt = b.x1 - o.x;
        const t = o.y - b.y0;
        const bt = b.y1 - o.y;
        const mn = Math.min(l, rt, t, bt);
        if (mn === l) o.x = b.x0 - r;
        else if (mn === rt) o.x = b.x1 + r;
        else if (mn === t) o.y = b.y0 - r;
        else o.y = b.y1 + r;
      }
    }

    // Creek: walkable only across the Royal Bridge
    {
      const cx2 = creekX(o.y);
      const d = o.x - cx2;
      const half = 66 + r;
      const off = o.y - BRIDGE.y;
      if (Math.abs(d) < half && Math.abs(off) > 58) {
        if (Math.abs(off) < 58 + 28) o.y = BRIDGE.y + Math.sign(off) * 58;
        else o.x = cx2 + Math.sign(d || 1) * half;
      }
    }

    // Secret door & Courtyard fountain
    if (dist(o.x, o.y, DOOR.x, DOOR.y) < 150 + r && o.x < DOOR.x + 60) {
      const a = Math.atan2(o.y - DOOR.y, o.x - DOOR.x);
      o.x = DOOR.x + Math.cos(a) * (150 + r);
      o.y = DOOR.y + Math.sin(a) * (150 + r);
    }
    if (dist(o.x, o.y, FOUNT.x, FOUNT.y) < 120 + r) {
      const a = Math.atan2(o.y - FOUNT.y, o.x - FOUNT.x);
      o.x = FOUNT.x + Math.cos(a) * (120 + r);
      o.y = FOUNT.y + Math.sin(a) * (120 + r);
    }

    o.x = clamp(o.x, WX0 + 60, WX1 - 60);
    o.y = clamp(o.y, 60, WY1 - 60);
  }

  return {
    WX0, WX1, WY0, WY1, WATER_LEVEL, REG, regIdx,
    pathY, creekX, sampleHeight,
    BRIDGE, KING, HEDGE_X, LOG_Y, CABIN, CASTLE, WALL_X0, WALL_X1, GATE_Y, ARENA, PORTAL, FOUNT, DOOR, SECRET,
    CABIN_PATH, COURT_PATH, FRIEND_SPOTS, CAMPS, GLADES, CHESTS, GLIMPSES, MEMS, LANTERNS, SIGNS, LANDMARKS,
    trees, smalls, hedge, ffl, paws, collide,
    CH: 1, TITLE: 'Chapter 1 · The Whispering Wood', THEME: 'where small worries hide', WHERE: 'the wood', MOOD: null,
    STYLE: { path: '#ecd2a2', edge: '#d9bd8c', cliff: '#b4a6cc', cliffDk: '#8f82b4', cobbleX: 7100, petals: 'leaf' },
    PROG: { x0: -300, x1: 8200 }, FIRES: [], ICE: [], iceAt: () => false, LANES: [], GUST: null, BLDGS: [], GOLD_SPOTS: []
  };
}

/* ================= Seeded creature packs for Chapter 1 ================= */
// Fewer creatures, placed as small groups with something to teach: the first meadow pack is a
// single boar (learn to roll), then toads (learn the ring), crows over the creek, beetles in the ferns.
const REG_WORRY = {
  meadow: ['dread'],
  creek: ['weight'],
  fern: ['buzz'],
  autumn: ['buzz', 'weight', 'dread'],
  path: ['buzz', 'weight'],
  thicket: ['dread']
};
const TIER = { meadow: 0, creek: 1, fern: 2, autumn: 3, path: 3, thicket: 4 };
const PACKS = [
  ['meadow', 450, 1500, [['acorn'], ['slime', 'slime'], ['acorn', 'slime']]],
  ['creek', 1650, 3150, [['crow', 'slime'], ['crow', 'crow'], ['beetle', 'slime', 'crow']]],
  ['fern', 3300, 4650, [['beetle', 'acorn'], ['beetle', 'crow', 'acorn']]],
  ['autumn', 4750, 6150, [['acorn', 'crow', 'slime'], ['beetle', 'beetle'], ['crow', 'acorn', 'slime']]],
  ['path', 6200, 6380, [['acorn', 'beetle']]],
  ['thicket', -2250, -600, [['slime', 'crow', 'beetle'], ['crow', 'beetle']]]
];
const ELITE_DEF = [
  ['meadow', 1300, 1, 'acorn', 'Old Tusk'],
  ['creek', 2950, -1, 'crow', 'Captain Caw'],
  ['fern', 3850, 1, 'beetle', 'Ironhorn'],
  ['autumn', 5300, -1, 'slime', 'Mosslump'],
  ['autumn', 5800, 1, 'crow', 'The Murder'],
  ['thicket', -1250, -1, 'acorn', 'Shadowtusk']
];

/**
 * Generate seeded creature packs and elites for Chapter 1.
 */
export function buildSpawn1(W, runRNG) {
  const R = runRNG.stream('spawns');
  const out = [];
  const ok = (x, y) =>
    W.CAMPS.every(c => dist(x, y, c.x, c.y) > 360) &&
    dist(x, y, W.KING.x, W.KING.y) > 560 &&
    Math.abs(x - W.HEDGE_X) > 160 &&
    Math.abs(x - W.creekX(y)) > 170 &&
    !(x > W.SECRET.x0 - 100 && x < W.SECRET.x1 + 100 && y > W.SECRET.y0 - 100 && y < W.SECRET.y1 + 100) &&
    W.LANDMARKS.every(l => dist(x, y, l.x, l.y) > l.r + 90);
  for (const [id, a, b, packs] of PACKS) {
    const ws = REG_WORRY[id];
    const span = (b - a) / packs.length;
    packs.forEach((members, pi) => {
      let x = a + span * (pi + 0.5), y = W.pathY(x);
      for (let tries = 0; tries < 50; tries++) {
        x = a + span * (pi + R.range(0.2, 0.8));
        // The very first creature waits right on the trail, where nobody can miss the lesson.
        const off = id === 'meadow' && pi === 0 ? R.range(120, 220) : R.range(220, 640);
        y = clamp(W.pathY(x) + (R.chance(0.5) ? 1 : -1) * off, 520, 3680);
        if (ok(x, y)) break;
      }
      members.forEach((type, k) => {
        const ang = (k / members.length) * TAU + R.range(-0.4, 0.4);
        const rr = members.length > 1 ? 100 : 0;
        out.push({ x: x + Math.cos(ang) * rr, y: y + Math.sin(ang) * rr, type, tier: TIER[id], dark: id === 'thicket', worry: R.pick(ws), pack: id + pi });
      });
    });
  }
  for (const [id, xBase, side, type, name] of ELITE_DEF) {
    let x = xBase, y = W.pathY(x);
    for (let tries = 0; tries < 30; tries++) {
      x = xBase + R.range(-120, 120);
      y = clamp(W.pathY(x) + side * R.range(620, 940), 560, 3640);
      if (ok(x, y)) break;
    }
    const ws = REG_WORRY[id];
    out.push({ x, y, type, tier: TIER[id], dark: id === 'thicket', worry: R.pick(ws), elite: name });
    const pool = PACKS.find(p => p[0] === id)[3].flat();
    for (let i = 0; i < 2; i++) {
      const a = (i / 2) * TAU + R.range(-0.4, 0.4) + 0.6;
      out.push({ x: x + Math.cos(a) * 165, y: y + Math.sin(a) * 165, type: R.pick(pool), tier: TIER[id], dark: id === 'thicket', worry: R.pick(ws) });
    }
  }
  return out;
}
