// Chapter 1 world: The Whispering Wood. Layout, generation, ground drawing and collision.
import { C, TAU, clamp, lerp, dist, mulberry, hash2, vnoise, isoX, isoY, ell, circ, rr, poly, isoBox, shade } from './core.js';
import { AT } from './art.js';

export const WX0 = -2700, WX1 = 8700, WY0 = 0, WY1 = 4200;
export const REG = [
  { id: 'thicket', name: 'The Shadowed Thicket', x0: -2700, x1: -300, g: ['#5e6f72', '#50606a'], tree: 'dark', leaf: '#b9a8e0', music: 'dark' },
  { id: 'meadow', name: 'Sunny Meadow', x0: -300, x1: 1600, g: ['#8fb35e', '#7a9a50'], tree: 'round', leaf: '#c8e88a', music: 'acoustic' },
  { id: 'creek', name: 'Misty Creek', x0: 1600, x1: 3200, g: ['#78a47c', '#66906a'], tree: 'pine', leaf: '#a8e0c8', music: 'jazz' },
  { id: 'fern', name: 'Fern Hollow', x0: 3200, x1: 4700, g: ['#62915c', '#52804e'], tree: 'tall', leaf: '#b8e08a', music: 'acoustic2' },
  { id: 'autumn', name: 'Autumn Hills', x0: 4700, x1: 6200, g: ['#b8a064', '#a08a52'], tree: 'maple', leaf: '#f0a040', music: 'french' },
  { id: 'path', name: 'The Castle Path', x0: 6200, x1: 7105, g: ['#9cb070', '#889c60'], tree: 'round2', leaf: '#e0d080', music: 'french' },
  { id: 'court', name: 'Castle Courtyard', x0: 7105, x1: 8700, g: ['#9cc274', '#88ae64'], tree: 'topiary', leaf: '#ffe7a0', music: 'jazz' },
];
export const regIdx = x => { for (let i = 0; i < REG.length; i++) if (x < REG[i].x1) return i; return REG.length - 1; };
export function pathY(x) {
  if (x >= 6400) return 2100;
  const b = 2100 + 650 * Math.sin((x + 300) / 1250) + 180 * Math.sin(x / 420);
  return x > 6000 ? lerp(b, 2100, (x - 6000) / 400) : b;
}
export const creekX = y => 2600 + 140 * Math.sin(y / 380);
export const BRIDGE = { y: pathY(2600) }; BRIDGE.x = creekX(BRIDGE.y);
export const KING = { x: 2280, y: pathY(2280) };
export const HEDGE_X = 4350, LOG_Y = pathY(4350);
export const CABIN = { x0: 3480, y0: 1120, x1: 3700, y1: 1400 };
export const CASTLE = { x0: 7900, y0: 1820, x1: 8400, y1: 2380 };
export const WALL_X0 = 7090, WALL_X1 = 7120, GATE_Y = 2100;
export const ARENA = { x0: 6450, x1: 7070, y0: 1700, y1: 2500, cx: 6780, cy: 2100 };
export const PORTAL = { x: 7720, y: 2780 };
export const FOUNT = { x: 7480, y: 1520 };
export const DOOR = { x: -2450, y: pathY(-2450) };
export const CABIN_PATH = [[3600, pathY(3600)], [3560, 1900], [3610, 1640], [3590, 1440]];
export const COURT_PATH = [[7120, 2100], [7880, 2100]];
export const FRIEND_SPOTS = { mark: [3520, 1500], scott: [3600, 1530], sean: [3680, 1500], etan: [3760, 1540] };

export const CAMPS = [[150, 70], [1450, 70], [2950, 70], [3780, 90], [4620, 70], [6150, 80], [7350, 120]].map(([x, o], i) => ({ x, y: (i === 6 ? 2400 : pathY(x) + o), i }));
const clampY = y => clamp(y, 450, 3750);
export const GLADES = [[700, 1250], [1900, -1300], [3950, 1250], [5400, -1250], [-1600, 1100]].map(([x, o]) => ({ x, y: clampY(pathY(x) + o) }));
const WOOD = [[400, -700], [1200, 900], [2150, 700], [3000, -900], [3250, 1500], [4900, 800], [5800, -800], [6100, 1300], [-900, -600]];
export const CHESTS = [];
GLADES.forEach((g, i) => CHESTS.push({ id: 'w' + i, x: g.x, y: g.y, gold: false }));
WOOD.forEach(([x, o], i) => CHESTS.push({ id: 'w' + (i + 5), x, y: clampY(pathY(x) + o), gold: false }));
[[7300, 1350, 1], [7350, 2950, 1], [8560, 2750, 1], [600, -1500], [2900, 1400], [4050, 700], [5200, 1500], [6700, -1200], [-2000, -700], [1700, 1500]]
  .forEach(([x, o, abs], i) => CHESTS.push({ id: 'g' + i, x, y: abs ? o : clampY(pathY(x) + o), gold: true }));
export const GLIMPSES = [700, 3050, 4800, 5950].map(x => ({ x, y: pathY(x) }));
export const MEMS = [['kid1', 'kid', 520, -430], ['dad1', 'dad', 1150, 390], ['mom1', 'mom', 2980, 450], ['kid2', 'kid', 3330, -440], ['dad2', 'dad', 5000, 430], ['mom2', 'mom', 5760, -460]].map(([id, who, x, o]) => ({ id, who, x, y: clampY(pathY(x) + o) }));
export const LANTERNS = [[6570, 1830], [6600, 2400], [6990, 2430]].map(([x, y]) => ({ x, y, lit: false }));
export const SIGNS = [
  { x: -120, y: pathY(-120) - 110, t: '← Shadowed Thicket (spooky!)' }, { x: 3640, y: pathY(3640) - 120, t: 'Cabin ↑' },
  { x: 380, y: pathY(380) + 110, t: 'Paw prints this way →' }, { x: 7200, y: 2280, t: 'Castle Courtyard' },
];

// ---------- generation ----------
const R = mulberry(20261209), rnd = (a, b) => a + (b - a) * R();
export const trees = [], smalls = [], hedge = [], ffl = [];
const grid = new Map(), sgrid = new Map(), tgrid = new Map();
const key = (x, y, s) => Math.floor(x / s) + ',' + Math.floor(y / s);
function addObs(o) { const k = key(o.x, o.y, 200); let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(o); }
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return dist(px, py, ax + dx * t, ay + dy * t); }
const nearPoly = (x, y, P, d) => { for (let i = 0; i < P.length - 1; i++) if (distSeg(x, y, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]) < d) return true; return false; };
function blocked(x, y) {
  if (Math.abs(y - pathY(x)) < 150 && x < 7100) return true;
  if (nearPoly(x, y, CABIN_PATH, 110)) return true;
  if (Math.abs(x - creekX(y)) < 120) return true;
  if (dist(x, y, KING.x, KING.y) < 420) return true;
  if (x > ARENA.x0 - 60 && x < 7130 && y > ARENA.y0 - 60 && y < ARENA.y1 + 60) return true;
  if (x > CABIN.x0 - 140 && x < CABIN.x1 + 260 && y > CABIN.y0 - 120 && y < CABIN.y1 + 300) return true;
  if (Math.abs(x - HEDGE_X) < 90) return true;
  if (dist(x, y, DOOR.x, DOOR.y) < 330) return true;
  for (const c of CAMPS) if (dist(x, y, c.x, c.y) < 140) return true;
  for (const c of CHESTS) if (dist(x, y, c.x, c.y) < 110) return true;
  for (const g of GLADES) if (dist(x, y, g.x, g.y) < 215) return true;
  for (const g of MEMS) if (dist(x, y, g.x, g.y) < 110) return true;
  for (const s of SIGNS) if (dist(x, y, s.x, s.y) < 90) return true;
  return false;
}
function addTree(x, y, type, s) { const t = { x, y, type, v: Math.floor(R() * 6), s, r: 15 * s }; trees.push(t); addObs(t); const k = key(x, y, 400); let L = tgrid.get(k); if (!L) tgrid.set(k, L = []); L.push(t); }
for (let gx = WX0 + 40; gx < 7080; gx += 105) for (let gy = 40; gy < WY1; gy += 105) {
  const x = gx + rnd(-38, 38), y = gy + rnd(-38, 38), r0 = R(); if (blocked(x, y)) continue;
  const edge = y < 300 || y > WY1 - 300 || x < WX0 + 150, dp = Math.abs(y - pathY(x)), n = vnoise(x / 700, y / 700);
  const p = edge ? .9 : dp < 320 ? .1 : n < .38 ? .04 : .08 + n * .4; if (r0 > p) continue;
  addTree(x, y, REG[regIdx(x)].tree, rnd(.85, 1.2));
}
GLADES.forEach(g => { const gapA = Math.atan2(pathY(g.x) - g.y, 0); for (let a = 0; a < TAU; a += .3) { let d = Math.abs(Math.atan2(Math.sin(a - gapA), Math.cos(a - gapA))); if (d < .32) continue; const x = g.x + Math.cos(a) * 270, y = g.y + Math.sin(a) * 270; addTree(x, y, REG[regIdx(x)].tree, rnd(.95, 1.2)); } });
for (let x = 7160; x < WX1; x += 110) for (const y of [rnd(60, 220), rnd(WY1 - 220, WY1 - 60)]) addTree(x, y, 'topiary', rnd(.9, 1.1));
for (let y = 300; y < 3900; y += 130) if (Math.abs(y - 2100) > 700) addTree(rnd(8550, 8660), y, 'topiary', 1);
for (const [x, y] of [[7300, 1850], [7300, 2350], [7600, 1850], [7600, 2350]]) addTree(x, y, 'topiary', 1);
for (let y = 60; y < WY1; y += 70) { if (Math.abs(y - LOG_Y) < 110) continue; const h = { x: HEDGE_X + rnd(-10, 10), y, v: Math.floor(R() * 3), r: 34 }; hedge.push(h); }
const KINDS = { thicket: ['grass', 'shroomP', 'rock', 'grass'], meadow: ['grass', 'flower', 'flower', 'bush', 'grass', 'flower'], creek: ['grass', 'flower', 'reed', 'reed', 'grass'], fern: ['fern', 'fern', 'grass', 'shroom', 'flower'], autumn: ['leaves', 'grass', 'flower', 'rock', 'leaves'], path: ['grass', 'flower', 'bush'], court: ['flower', 'flower', 'grass'] };
for (let i = 0; i < 9000; i++) {
  const x = rnd(WX0, WX1), y = rnd(30, WY1 - 30), ri = regIdx(x), reg = REG[ri], ks = KINDS[reg.id], k = ks[Math.floor(R() * ks.length)];
  if (Math.abs(x - creekX(y)) < 70 || (x > WALL_X0 - 10 && x < WALL_X1 + 10)) continue;
  if (x > CASTLE.x0 - 40 && x < CASTLE.x1 + 40 && y > CASTLE.y0 - 40 && y < CASTLE.y1 + 40) continue;
  if ((k === 'bush' || k === 'rock') && Math.abs(y - pathY(x)) < 80) continue;
  const o = { x, y, k, ri, c: R(), s: rnd(.75, 1.3) }, kk = key(x, y, 400); let L = sgrid.get(kk); if (!L) sgrid.set(kk, L = []); L.push(o); smalls.push(o);
}
for (let i = 0; i < 260; i++) { const x = rnd(WX0, WX1), ri = regIdx(x), id = REG[ri].id; if (id === 'autumn' || id === 'path') continue; ffl.push({ x, y: rnd(200, WY1 - 200), p: R() * TAU, c: id === 'thicket' ? '#c9a8ff' : id === 'fern' ? '#d8ff9a' : '#fff3a0' }); }
export const paws = []; for (let x = -200, i = 0; x < 7080; x += 64, i++) { const y = pathY(x), a = Math.atan2(pathY(x + 4) - y, 4); paws.push({ x, y: y + (i % 2 ? 9 : -9), a }); }
for (let x = 7140, i = 0; x < 7880; x += 64, i++) paws.push({ x, y: 2100 + (i % 2 ? 9 : -9), a: 0, court: true });
export function bucketsInView(V, s, map, fn) { const x0 = Math.floor(V.wx0 / s), x1 = Math.floor(V.wx1 / s), y0 = Math.floor(V.wy0 / s), y1 = Math.floor(V.wy1 / s); for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const L = map.get(i + ',' + j); if (L) for (const o of L) fn(o); } }
export const treesInView = (V, fn) => bucketsInView(V, 400, tgrid, fn);
export const smallsInView = (V, fn) => bucketsInView(V, 400, sgrid, fn);

// ---------- collision ----------
export function collide(o, r, S) {
  const cx = Math.floor(o.x / 200), cy = Math.floor(o.y / 200);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = grid.get((cx + i) + ',' + (cy + j)); if (!L) continue; for (const t of L) { const dx = o.x - t.x, dy = o.y - t.y, d = Math.hypot(dx, dy), m = r + t.r; if (d < m && d > .01) { o.x = t.x + dx / d * m; o.y = t.y + dy / d * m; } } }
  const rects = [CASTLE, CABIN, { x0: WALL_X0, x1: WALL_X1, y0: 0, y1: GATE_Y - 70 }, { x0: WALL_X0, x1: WALL_X1, y0: GATE_Y + 70, y1: WY1 }, { x0: HEDGE_X - 30, x1: HEDGE_X + 30, y0: 0, y1: LOG_Y - 75 }, { x0: HEDGE_X - 30, x1: HEDGE_X + 30, y0: LOG_Y + 75, y1: WY1 }];
  if (!S.gateOpen) rects.push({ x0: WALL_X0, x1: WALL_X1, y0: GATE_Y - 70, y1: GATE_Y + 70 });
  if (!S.logGone) rects.push({ x0: HEDGE_X - 40, x1: HEDGE_X + 40, y0: LOG_Y - 80, y1: LOG_Y + 80 });
  if (!S.kingBeaten) rects.push({ x0: BRIDGE.x - 150, x1: BRIDGE.x - 110, y0: BRIDGE.y - 70, y1: BRIDGE.y + 70 });
  for (const b of rects) {
    const nx = clamp(o.x, b.x0, b.x1), ny = clamp(o.y, b.y0, b.y1), dx = o.x - nx, dy = o.y - ny, d = Math.hypot(dx, dy); if (d >= r) continue;
    if (d > .01) { o.x = nx + dx / d * r; o.y = ny + dy / d * r; } else { const l = o.x - b.x0, rt = b.x1 - o.x, t = o.y - b.y0, bt = b.y1 - o.y, mn = Math.min(l, rt, t, bt); if (mn === l) o.x = b.x0 - r; else if (mn === rt) o.x = b.x1 + r; else if (mn === t) o.y = b.y0 - r; else o.y = b.y1 + r; }
  }
  // creek: walkable only on the bridge
  { const cx2 = creekX(o.y), d = o.x - cx2, half = 66 + r, off = o.y - BRIDGE.y; if (Math.abs(d) < half && Math.abs(off) > 58) { if (Math.abs(off) < 58 + 28) o.y = BRIDGE.y + Math.sign(off) * 58; else o.x = cx2 + Math.sign(d || 1) * half; } }
  // secret door
  if (dist(o.x, o.y, DOOR.x, DOOR.y) < 150 + r && o.x < DOOR.x + 60) { const a = Math.atan2(o.y - DOOR.y, o.x - DOOR.x); o.x = DOOR.x + Math.cos(a) * (150 + r); o.y = DOOR.y + Math.sin(a) * (150 + r); }
  if (dist(o.x, o.y, FOUNT.x, FOUNT.y) < 120 + r) { const a = Math.atan2(o.y - FOUNT.y, o.x - FOUNT.x); o.x = FOUNT.x + Math.cos(a) * (120 + r); o.y = FOUNT.y + Math.sin(a) * (120 + r); }
  o.x = clamp(o.x, WX0 + 60, WX1 - 60); o.y = clamp(o.y, 60, WY1 - 60);
}

// ---------- ground / water / paths ----------
const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const GR = REG.map(r => [hexRGB(r.g[0]), hexRGB(r.g[1])]);
function groundCol(x, y) {
  const i = regIdx(x), r = REG[i]; let a = GR[i][0], b = GR[i][1];
  const n = clamp(vnoise(x / 520, y / 520) * .7 + vnoise(x / 140, y / 140) * .45, 0, 1), h = hash2(Math.floor(x / 100), Math.floor(y / 100)) * .12 - .06;
  let c = [lerp(a[0], b[0], n), lerp(a[1], b[1], n), lerp(a[2], b[2], n)];
  const edgeL = x - r.x0, edgeR = r.x1 - x;
  if (i > 0 && edgeL < 260) { const t = .5 - edgeL / 520, p = GR[i - 1][0]; c = [lerp(c[0], p[0], t), lerp(c[1], p[1], t), lerp(c[2], p[2], t)]; }
  if (i < REG.length - 1 && edgeR < 260) { const t = .5 - edgeR / 520, p = GR[i + 1][0]; c = [lerp(c[0], p[0], t), lerp(c[1], p[1], t), lerp(c[2], p[2], t)]; }
  const k = 1 + h; return `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`;
}
export function drawGround(V) {
  const T = 100, i0 = Math.max(Math.floor(V.wx0 / T), Math.floor(WX0 / T)), i1 = Math.min(Math.floor(V.wx1 / T), Math.floor(WX1 / T) - 1), j0 = Math.max(Math.floor(V.wy0 / T), 0), j1 = Math.min(Math.floor(V.wy1 / T), WY1 / T - 1);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const x = i * T, y = j * T, sx = isoX(x, y), sy = isoY(x, y);
    if (sx + 150 < V.sx0 || sx - 10 > V.sx1 || sy + 80 < V.sy0 || sy - 80 > V.sy1) continue;
    C.fillStyle = groundCol(x + 50, y + 50);
    C.beginPath(); C.moveTo(sx - .8, sy); C.lineTo(isoX(x + T, y) + .2, isoY(x + T, y) - .8); C.lineTo(isoX(x + T, y + T) + .8, isoY(x + T, y + T)); C.lineTo(isoX(x, y + T), isoY(x, y + T) + .8); C.closePath(); C.fill();
  }
}
function strokePoly(P, widths, cols) { C.lineCap = 'round'; C.lineJoin = 'round'; C.beginPath(); P.forEach(([x, y], i) => i ? C.lineTo(isoX(x, y), isoY(x, y)) : C.moveTo(isoX(x, y), isoY(x, y))); widths.forEach((w, i) => { C.lineWidth = w; C.strokeStyle = cols[i]; C.stroke(); }); }
export function drawPathsWater(V, S) {
  // creek
  if (V.wx1 > 2300 && V.wx0 < 2900) {
    const P = []; for (let y = Math.max(0, V.wy0 - 200); y <= Math.min(WY1, V.wy1 + 200); y += 40) P.push([creekX(y), y]);
    if (P.length > 1) { strokePoly(P, [110, 86, 56], ['#3f8fb8', '#5cb2da', '#7ccbe8']); C.setLineDash([16, 34]); C.lineDashOffset = -AT.t * 40; strokePoly(P, [4], ['rgba(255,255,255,.55)']); C.setLineDash([]); }
  }
  // main path
  const P = []; for (let x = Math.max(WX0 + 100, V.wx0 - 200); x <= Math.min(7110, V.wx1 + 200); x += 40) P.push([x, pathY(x)]);
  if (P.length > 1) { strokePoly(P, [104, 88, 60, 18], ['rgba(70,50,25,.28)', '#b9a074', '#c8b084', 'rgba(110,85,50,.25)']); C.setLineDash([3, 19]); strokePoly(P, [70], ['rgba(80,60,35,.35)']); C.setLineDash([2, 31]); strokePoly(P, [40], ['rgba(230,215,180,.4)']); C.setLineDash([]); }
  if (V.wx1 > 3300 && V.wx0 < 3900) strokePoly(CABIN_PATH, [80, 66, 30], ['rgba(70,50,25,.28)', '#b9a074', '#c8b084']);
  if (V.wx1 > 7100) { strokePoly(COURT_PATH, [96, 84], ['#c9c0aa', '#ddd5c2']); strokePoly([[7600, 2100], [7680, 2500], [PORTAL.x, PORTAL.y - 60]], [70, 60], ['#c9c0aa', '#ddd5c2']); strokePoly([[7400, 2100], [FOUNT.x, FOUNT.y + 130]], [70, 60], ['#c9c0aa', '#ddd5c2']); }
  // bridge
  if (V.wx1 > 2300 && V.wx0 < 2900) {
    const bx = BRIDGE.x, by = BRIDGE.y; isoBox(bx - 120, by - 62, bx + 120, by + 62, 10, '#c08a56', '#9a6a3e', '#7a5030');
    C.strokeStyle = 'rgba(90,60,30,.45)'; C.lineWidth = 2; for (let x = bx - 110; x < bx + 120; x += 22) { C.beginPath(); C.moveTo(isoX(x, by - 62), isoY(x, by - 62) - 10); C.lineTo(isoX(x, by + 62), isoY(x, by + 62) - 10); C.stroke(); }
    isoBox(bx - 120, by - 66, bx + 120, by - 56, 26, '#a8743e', '#8a5a32', '#6b4428', 10); isoBox(bx - 120, by + 56, bx + 120, by + 66, 26, '#a8743e', '#8a5a32', '#6b4428', 10);
  }
  // arena markings
  if (V.wx1 > 6300 && V.wx0 < 7100) { C.fillStyle = 'rgba(140,110,60,.16)'; ell(isoX(ARENA.cx, ARENA.cy), isoY(ARENA.cx, ARENA.cy), 360, 180); }
  if (Math.abs(V.wx0 - KING.x) < 2500) { C.fillStyle = 'rgba(80,140,90,.16)'; ell(isoX(KING.x, KING.y), isoY(KING.x, KING.y), 330, 165); }
  // paw prints
  C.fillStyle = 'rgba(110,70,40,.34)';
  for (const p of paws) { if (p.x < V.wx0 - 50 || p.x > V.wx1 + 50 || (p.court && !S.gateOpen)) continue; const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y); C.save(); C.translate(sx, sy); C.scale(1, .55); C.rotate(-Math.PI / 4 + p.a); ell(0, 0, 5, 4.4); circ(6, -4.5, 2); circ(7.8, -1.4, 2); circ(7.8, 1.8, 2); circ(6, 4.8, 2); C.restore(); }
}
const FL = ['#e89ab0', '#f0d468', '#f4f0e8', '#b8a0dc', '#e8a060', '#9cc4e8'];
export function drawSmall(o) {
  const x = isoX(o.x, o.y), y = isoY(o.x, o.y), s = o.s, r = REG[o.ri];
  switch (o.k) {
    case 'grass': C.fillStyle = shade(r.g[0], -.32); poly([x - 6 * s, y, x - 3 * s, y - 10 * s, x, y, x + 2 * s, y - 13 * s, x + 5 * s, y, x + 7 * s, y - 8 * s, x + 9 * s, y]); break;
    case 'flower': C.strokeStyle = shade(r.g[0], -.35); C.lineWidth = 1; C.beginPath(); C.moveTo(x, y); C.lineTo(x + .5, y - 6 * s); C.stroke(); C.fillStyle = FL[(o.c * FL.length) | 0]; for (let i = 0; i < 5; i++) { const a = i * 1.2566; circ(x + Math.cos(a) * 1.9 * s, y - 7 * s + Math.sin(a) * 1.3 * s, 1.4 * s); } C.fillStyle = '#e8c448'; circ(x, y - 7 * s, 1 * s); break;
    case 'bush': C.fillStyle = 'rgba(15,35,20,.18)'; ell(x, y + 2, 20 * s, 7 * s); C.fillStyle = shade(r.g[0], -.35); circ(x - 9 * s, y - 8 * s, 10 * s); circ(x + 9 * s, y - 8 * s, 10 * s); circ(x, y - 14 * s, 12 * s); C.fillStyle = 'rgba(255,255,230,.18)'; circ(x - 3 * s, y - 18 * s, 6 * s); break;
    case 'rock': C.fillStyle = 'rgba(15,35,20,.15)'; ell(x + 2, y + 1, 13 * s, 5 * s); C.fillStyle = '#9aa29e'; ell(x, y - 4 * s, 12 * s, 7 * s); C.fillStyle = '#c6cbc6'; ell(x - 3 * s, y - 7 * s, 5 * s, 3 * s); break;
    case 'shroom': case 'shroomP': { const c = o.k === 'shroomP' ? '#b48cff' : o.c < .5 ? '#e0574a' : '#f0a04a'; C.fillStyle = '#f3ead8'; rr(x - 2 * s, y - 8 * s, 4 * s, 8 * s, 2); C.fillStyle = c; C.beginPath(); C.ellipse(x, y - 8 * s, 8 * s, 6 * s, 0, Math.PI, TAU); C.fill(); C.fillStyle = '#fff'; circ(x - 2 * s, y - 11 * s, 1.3 * s); break; }
    case 'fern': C.fillStyle = shade(r.g[0], -.3); for (let i = 0; i < 5; i++) { C.save(); C.translate(x, y); C.rotate(-1 + i * .5); ell(0, -10 * s, 3 * s, 11 * s); C.restore(); } break;
    case 'reed': C.strokeStyle = '#5a8a4a'; C.lineWidth = 2; for (let i = 0; i < 3; i++) { C.beginPath(); C.moveTo(x + i * 3, y); C.lineTo(x + i * 3 - 2, y - 18 * s); C.stroke(); } C.fillStyle = '#7a5a3a'; ell(x + 1, y - 18 * s, 2, 5); break;
    default: C.fillStyle = o.c < .5 ? '#e07a2e' : '#f2b13a'; ell(x, y, 5 * s, 2.5 * s); ell(x + 6 * s, y + 3 * s, 4 * s, 2 * s); C.fillStyle = '#c9542a'; ell(x - 5 * s, y + 2 * s, 4 * s, 2 * s);
  }
}
