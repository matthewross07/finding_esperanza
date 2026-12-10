// Worlds for Chapters 2 to 5. One generator, four looks: each world is a long valley with a winding trail,
// four campfires, hidden glades, an arena near the far end and a portal beyond it.
import { C, TAU, clamp, lerp, dist, mulberry, hash2, vnoise, isoX, isoY, ell, circ, rr, poly, shade } from './core.js';
import { AT } from './art.js';

const FAR = 1e7, TREE_R = { bldg: 60, mesa: 38, shroom: 20, lamp: 7, cactus: 12, palm: 12 };
const PATHS = {
  dirt: [[104, 88, 60, 18], ['rgba(70,50,25,.28)', '#b9a074', '#c8b084', 'rgba(110,85,50,.25)']],
  glow: [[104, 88, 60, 18], ['rgba(30,20,60,.34)', '#7f74a8', '#9c90c4', 'rgba(60,40,100,.25)']],
  snow: [[110, 92, 62, 18], ['rgba(90,120,150,.28)', '#cfdeec', '#eaf2fa', 'rgba(120,150,180,.3)']],
  sand: [[104, 88, 60, 18], ['rgba(120,70,20,.26)', '#d2a868', '#e4c486', 'rgba(140,90,40,.25)']],
  road: [[168, 150, 108, 100], ['rgba(10,12,20,.35)', '#8d929c', '#30343c', '#3a3f48']],
};
const FL = ['#e89ab0', '#f0d468', '#f4f0e8', '#b8a0dc', '#e8a060', '#9cc4e8'];
const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };

export function makeWorld(cfg) {
  const WX0 = -500, WX1 = 5950, WY1 = 4200, REG = cfg.regs, flat = 4500;
  const regIdx = x => { for (let i = 0; i < REG.length; i++) if (x < REG[i].x1) return i; return REG.length - 1; };
  const pathY = x => { if (x >= flat + 300) return 2100; const b = 2100 + cfg.amp * Math.sin((x + 300) / cfg.per) + 150 * Math.sin(x / 390 + cfg.seed); return x > flat ? lerp(b, 2100, (x - flat) / 300) : b; };
  const clampY = y => clamp(y, 450, 3750);
  const CAMPS = [120, 1450, 3050, 4470].map((x, i) => ({ x, y: pathY(x) + 85, i }));
  const ARENA = { x0: 4800, x1: 5430, y0: 1770, y1: 2430, cx: 5115, cy: 2100 }, PORTAL = { x: 5700, y: 2100 };
  const CHESTS = cfg.chests.map(([x, o, gold], i) => ({ id: cfg.id + (gold ? 'g' : 'w') + i, x, y: clampY(pathY(x) + o), gold: !!gold }));
  const GLIMPSES = [600, 2100, 3700].map(x => ({ x, y: pathY(x) }));
  const MEMS = cfg.mems.map(([id, who, x, o, ic]) => ({ id, who, x, y: clampY(pathY(x) + o), ic }));
  const SIGNS = (cfg.signs || []).map(([x, o, t]) => ({ x, y: pathY(x) + o, t }));
  const PONDS = (cfg.ponds || []).map(([x, o, r, col, rim]) => ({ x, y: clampY(pathY(x) + o), r, col, rim }));

  // ---------- generation ----------
  const R = mulberry(cfg.seed * 7919 + 11), rnd = (a, b) => a + (b - a) * R();
  const grid = new Map(), sgrid = new Map(), tgrid = new Map(), ffl = [];
  const key = (x, y, s) => Math.floor(x / s) + ',' + Math.floor(y / s), put = (m, k, o) => { let L = m.get(k); if (!L) m.set(k, L = []); L.push(o); };
  const blocked = (x, y, pad) => {
    if (Math.abs(y - pathY(x)) < 150 + pad) return true;
    if (x > ARENA.x0 - 110 - pad && y > ARENA.y0 - 110 - pad && y < ARENA.y1 + 110 + pad) return true;
    for (const c of CAMPS) if (dist(x, y, c.x, c.y) < 140 + pad) return true;
    for (const c of CHESTS) if (dist(x, y, c.x, c.y) < 125 + pad) return true;
    for (const c of MEMS) if (dist(x, y, c.x, c.y) < 115 + pad) return true;
    for (const c of SIGNS) if (dist(x, y, c.x, c.y) < 90 + pad) return true;
    for (const c of PONDS) if (dist(x, y, c.x, c.y) < c.r + 30 + pad) return true;
    return false;
  };
  const crowded = (x, y, r) => { const cx = Math.floor(x / 200), cy = Math.floor(y / 200); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = grid.get((cx + i) + ',' + (cy + j)); if (L) for (const t of L) if (dist(x, y, t.x, t.y) < (r + t.r) * 1.25) return true; } return false; };
  const pick = list => { let t = 0; for (const e of list) t += e[1]; let q = R() * t; for (const e of list) { q -= e[1]; if (q <= 0) return e[0]; } return list[0][0]; };
  for (let gx = WX0 + 40; gx < WX1; gx += 105) for (let gy = 40; gy < WY1; gy += 105) {
    const x = gx + rnd(-38, 38), y = gy + rnd(-38, 38), r0 = R(), reg = REG[regIdx(x)], type = pick(reg.trees), r = TREE_R[type] || 15, big = r > 25;
    if (blocked(x, y, big ? r : 0)) continue;
    const edge = y < 300 || y > WY1 - 300 || x < WX0 + 160 || x > WX1 - 160, dp = Math.abs(y - pathY(x)), n = vnoise(x / 700 + cfg.seed, y / 700);
    const p = (edge ? .9 : dp < 330 ? .1 : n < .38 ? .04 : .08 + n * .4) * (reg.dens || 1); if (r0 > p) continue;
    const s = big ? rnd(.95, 1.1) : rnd(.85, 1.2); if (crowded(x, y, r * s)) continue;
    const t = { x, y, type, v: Math.floor(R() * 6), s, r: r * s }; put(grid, key(x, y, 200), t); put(tgrid, key(x, y, 400), t);
  }
  for (let i = 0; i < (cfg.smalls || 6500); i++) {
    const x = rnd(WX0, WX1), y = rnd(30, WY1 - 30), ri = regIdx(x), ks = REG[ri].kinds, k = ks[Math.floor(R() * ks.length)];
    if (cfg.pstyle === 'road' && Math.abs(y - pathY(x)) < 95) continue;
    if ((k === 'bush' || k === 'rock' || k === 'mound' || k === 'cactusS') && Math.abs(y - pathY(x)) < 80) continue;
    put(sgrid, key(x, y, 400), { x, y, k, ri, c: R(), s: rnd(.75, 1.3) });
  }
  for (let i = 0; i < 200; i++) { const x = rnd(WX0, WX1), c = REG[regIdx(x)].ff; if (c) ffl.push({ x, y: rnd(200, WY1 - 200), p: R() * TAU, c }); }
  const paws = []; for (let x = -200, i = 0; x < PORTAL.x - 80; x += 64, i++) { if (x > ARENA.x0 - 40 && x < ARENA.x1 + 40) continue; const y = pathY(x), a = Math.atan2(pathY(x + 4) - y, 4); paws.push({ x, y: y + (i % 2 ? 9 : -9), a }); }

  const inView = (V, s, map, fn) => { const x0 = Math.floor(V.wx0 / s), x1 = Math.floor(V.wx1 / s), y0 = Math.floor(V.wy0 / s), y1 = Math.floor(V.wy1 / s); for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const L = map.get(i + ',' + j); if (L) for (const o of L) fn(o); } };

  // ---------- collision ----------
  function collide(o, r, S) {
    const cx = Math.floor(o.x / 200), cy = Math.floor(o.y / 200);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = grid.get((cx + i) + ',' + (cy + j)); if (!L) continue; for (const t of L) { const dx = o.x - t.x, dy = o.y - t.y, d = Math.hypot(dx, dy), m = r + t.r; if (d < m && d > .01) { o.x = t.x + dx / d * m; o.y = t.y + dy / d * m; } } }
    if (S && S.sg && !(S.sg[S.ch] || {}).beaten && o.x > ARENA.x1 + 12) o.x = ARENA.x1 + 12;
    o.x = clamp(o.x, WX0 + 60, WX1 - 60); o.y = clamp(o.y, 60, WY1 - 60);
  }

  // ---------- ground, trail, ponds ----------
  const GR = REG.map(r => [hexRGB(r.g[0]), hexRGB(r.g[1])]);
  function groundCol(x, y) {
    const i = regIdx(x), r = REG[i]; const a = GR[i][0], b = GR[i][1];
    const n = clamp(vnoise(x / 520, y / 520) * .7 + vnoise(x / 140, y / 140) * .45, 0, 1), h = hash2(Math.floor(x / 100), Math.floor(y / 100)) * .1 - .05;
    let c = [lerp(a[0], b[0], n), lerp(a[1], b[1], n), lerp(a[2], b[2], n)];
    const eL = x - r.x0, eR = r.x1 - x;
    if (i > 0 && eL < 260) { const t = .5 - eL / 520, p = GR[i - 1][0]; c = [lerp(c[0], p[0], t), lerp(c[1], p[1], t), lerp(c[2], p[2], t)]; }
    if (i < REG.length - 1 && eR < 260) { const t = .5 - eR / 520, p = GR[i + 1][0]; c = [lerp(c[0], p[0], t), lerp(c[1], p[1], t), lerp(c[2], p[2], t)]; }
    const k = 1 + h; return `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`;
  }
  function drawGround(V) {
    const T = 100, i0 = Math.max(Math.floor(V.wx0 / T), Math.floor(WX0 / T)), i1 = Math.min(Math.floor(V.wx1 / T), Math.floor(WX1 / T) - 1), j0 = Math.max(Math.floor(V.wy0 / T), 0), j1 = Math.min(Math.floor(V.wy1 / T), WY1 / T - 1);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = i * T, y = j * T, sx = isoX(x, y), sy = isoY(x, y); if (sx + 150 < V.sx0 || sx - 10 > V.sx1 || sy + 80 < V.sy0 || sy - 80 > V.sy1) continue;
      C.fillStyle = groundCol(x + 50, y + 50); C.beginPath(); C.moveTo(sx - .8, sy); C.lineTo(isoX(x + T, y) + .2, isoY(x + T, y) - .8); C.lineTo(isoX(x + T, y + T) + .8, isoY(x + T, y + T)); C.lineTo(isoX(x, y + T), isoY(x, y + T) + .8); C.closePath(); C.fill();
    }
  }
  const strokePoly = (P, widths, cols) => { C.lineCap = 'round'; C.lineJoin = 'round'; C.beginPath(); P.forEach(([x, y], i) => i ? C.lineTo(isoX(x, y), isoY(x, y)) : C.moveTo(isoX(x, y), isoY(x, y))); widths.forEach((w, i) => { C.lineWidth = w; C.strokeStyle = cols[i]; C.stroke(); }); };
  function drawPathsWater(V, S) {
    for (const p of PONDS) { if (p.x < V.wx0 - 400 || p.x > V.wx1 + 400) continue; const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y); C.fillStyle = p.rim || 'rgba(0,0,0,.12)'; ell(sx, sy, p.r * 1.12, p.r * .56); C.fillStyle = p.col; ell(sx, sy, p.r, p.r * .5); C.fillStyle = 'rgba(255,255,255,.22)'; ell(sx - p.r * .25, sy - p.r * .12 + Math.sin(AT.t + p.x) * 2, p.r * .5, p.r * .12); }
    const P = []; for (let x = Math.max(WX0 + 60, V.wx0 - 200); x <= Math.min(PORTAL.x - 40, V.wx1 + 200); x += 40) P.push([x, pathY(x)]);
    if (P.length > 1) {
      const [w, c] = PATHS[cfg.pstyle]; strokePoly(P, w, c);
      if (cfg.pstyle === 'road') { C.setLineDash([26, 30]); strokePoly(P, [4], ['#e8c84a']); C.setLineDash([]); }
      else { C.setLineDash([3, 19]); strokePoly(P, [70], [cfg.pstyle === 'snow' ? 'rgba(120,150,190,.3)' : 'rgba(80,60,35,.3)']); C.setLineDash([2, 31]); strokePoly(P, [40], ['rgba(255,250,235,.35)']); C.setLineDash([]); }
    }
    if (V.wx1 > ARENA.x0 - 300) { C.fillStyle = cfg.arenaCol || 'rgba(140,110,60,.18)'; ell(isoX(ARENA.cx, ARENA.cy), isoY(ARENA.cx, ARENA.cy), 370, 185); C.strokeStyle = 'rgba(255,255,255,.12)'; C.lineWidth = 3; C.beginPath(); C.ellipse(isoX(ARENA.cx, ARENA.cy), isoY(ARENA.cx, ARENA.cy), 350, 175, 0, 0, TAU); C.stroke(); }
    C.fillStyle = cfg.pawCol || 'rgba(110,70,40,.34)';
    for (const p of paws) { if (p.x < V.wx0 - 50 || p.x > V.wx1 + 50) continue; const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y); C.save(); C.translate(sx, sy); C.scale(1, .55); C.rotate(-Math.PI / 4 + p.a); ell(0, 0, 5, 4.4); circ(6, -4.5, 2); circ(7.8, -1.4, 2); circ(7.8, 1.8, 2); circ(6, 4.8, 2); C.restore(); }
  }
  function drawSmall(o) {
    const x = isoX(o.x, o.y), y = isoY(o.x, o.y), s = o.s, r = REG[o.ri];
    switch (o.k) {
      case 'grass': C.fillStyle = shade(r.g[0], -.32); poly([x - 6 * s, y, x - 3 * s, y - 10 * s, x, y, x + 2 * s, y - 13 * s, x + 5 * s, y, x + 7 * s, y - 8 * s, x + 9 * s, y]); break;
      case 'flower': C.strokeStyle = shade(r.g[0], -.35); C.lineWidth = 1; C.beginPath(); C.moveTo(x, y); C.lineTo(x + .5, y - 6 * s); C.stroke(); C.fillStyle = FL[(o.c * FL.length) | 0]; for (let i = 0; i < 5; i++) { const a = i * 1.2566; circ(x + Math.cos(a) * 1.9 * s, y - 7 * s + Math.sin(a) * 1.3 * s, 1.4 * s); } C.fillStyle = '#e8c448'; circ(x, y - 7 * s, s); break;
      case 'bush': C.fillStyle = 'rgba(15,35,20,.18)'; ell(x, y + 2, 20 * s, 7 * s); C.fillStyle = shade(r.g[0], -.35); circ(x - 9 * s, y - 8 * s, 10 * s); circ(x + 9 * s, y - 8 * s, 10 * s); circ(x, y - 14 * s, 12 * s); C.fillStyle = 'rgba(255,255,230,.18)'; circ(x - 3 * s, y - 18 * s, 6 * s); break;
      case 'rock': C.fillStyle = 'rgba(15,35,20,.15)'; ell(x + 2, y + 1, 13 * s, 5 * s); C.fillStyle = r.rock || '#9aa29e'; ell(x, y - 4 * s, 12 * s, 7 * s); C.fillStyle = 'rgba(255,255,255,.3)'; ell(x - 3 * s, y - 7 * s, 5 * s, 3 * s); break;
      case 'glow': { const c = ['#b48cff', '#6ae0d0', '#ff9ad8'][(o.c * 3) | 0], p = .6 + .4 * Math.sin(AT.t * 2 + o.x); C.fillStyle = c; C.globalAlpha = .22 * p; circ(x, y - 8 * s, 13 * s); C.globalAlpha = 1; C.fillStyle = '#f3ead8'; rr(x - 2 * s, y - 8 * s, 4 * s, 8 * s, 2); C.fillStyle = c; C.beginPath(); C.ellipse(x, y - 8 * s, 8 * s, 6 * s, 0, Math.PI, TAU); C.fill(); C.fillStyle = '#fff'; circ(x - 2 * s, y - 11 * s, 1.3 * s); break; }
      case 'fern': C.fillStyle = shade(r.g[0], -.3); for (let i = 0; i < 5; i++) { C.save(); C.translate(x, y); C.rotate(-1 + i * .5); ell(0, -10 * s, 3 * s, 11 * s); C.restore(); } break;
      case 'mound': C.fillStyle = 'rgba(90,120,160,.18)'; ell(x + 3, y + 2, 18 * s, 6 * s); C.fillStyle = '#f4f8fd'; C.beginPath(); C.ellipse(x, y, 16 * s, 9 * s, 0, Math.PI, TAU); C.fill(); C.fillStyle = 'rgba(170,200,230,.5)'; ell(x + 5 * s, y - 2 * s, 7 * s, 2 * s); break;
      case 'crystal': C.fillStyle = 'rgba(190,230,255,.85)'; poly([x - 4 * s, y, x - 1 * s, y - 15 * s, x + 3 * s, y]); C.fillStyle = 'rgba(150,200,240,.85)'; poly([x + 1 * s, y, x + 5 * s, y - 10 * s, x + 8 * s, y]); break;
      case 'ripple': C.strokeStyle = shade(r.g[0], -.14); C.lineWidth = 1.6; C.beginPath(); C.moveTo(x - 16 * s, y); C.quadraticCurveTo(x - 8 * s, y - 4 * s, x, y); C.quadraticCurveTo(x + 8 * s, y + 4 * s, x + 16 * s, y); C.stroke(); break;
      case 'cactusS': C.fillStyle = 'rgba(60,40,10,.16)'; ell(x + 2, y + 1, 8 * s, 3 * s); C.fillStyle = '#5f8f4c'; rr(x - 3 * s, y - 14 * s, 6 * s, 14 * s, 3 * s); rr(x + 2 * s, y - 9 * s, 6 * s, 3 * s, 1.5 * s); rr(x + 5.5 * s, y - 13 * s, 3 * s, 7 * s, 1.5 * s); C.fillStyle = '#e86a8a'; circ(x, y - 14.5 * s, 1.6 * s); break;
      case 'bone': C.strokeStyle = '#efe6d2'; C.lineWidth = 2.4 * s; C.lineCap = 'round'; C.beginPath(); C.moveTo(x - 6 * s, y - 1); C.lineTo(x + 6 * s, y - 3); C.stroke(); C.fillStyle = '#efe6d2'; circ(x - 7 * s, y - 2, 2 * s); circ(x + 7 * s, y - 2, 2 * s); break;
      case 'crack': C.strokeStyle = 'rgba(0,0,0,.2)'; C.lineWidth = 1; C.beginPath(); C.moveTo(x - 8 * s, y); C.lineTo(x - 2 * s, y - 2 * s); C.lineTo(x + 3 * s, y + 1); C.lineTo(x + 9 * s, y - 1); C.stroke(); break;
      case 'cone': C.fillStyle = 'rgba(0,0,0,.2)'; ell(x, y + 1, 6 * s, 2.4 * s); C.fillStyle = '#e8742a'; poly([x - 4 * s, y, x, y - 12 * s, x + 4 * s, y]); C.fillStyle = '#fff'; C.fillRect(x - 2.4 * s, y - 6 * s, 4.8 * s, 2 * s); break;
      case 'litter': C.fillStyle = ['#e8e4d8', '#9cc4e8', '#e8c060'][(o.c * 3) | 0]; C.save(); C.translate(x, y); C.rotate(o.c * 6); C.fillRect(-3 * s, -2 * s, 6 * s, 4 * s); C.restore(); break;
      case 'planter': C.fillStyle = 'rgba(0,0,0,.2)'; ell(x, y + 2, 12 * s, 4 * s); C.fillStyle = '#7a7f88'; rr(x - 9 * s, y - 7 * s, 18 * s, 8 * s, 2); C.fillStyle = '#5f9a56'; circ(x - 4 * s, y - 10 * s, 5 * s); circ(x + 4 * s, y - 11 * s, 6 * s); C.fillStyle = FL[(o.c * FL.length) | 0]; circ(x, y - 13 * s, 2 * s); break;
      default: C.fillStyle = o.c < .5 ? '#e07a2e' : '#f2b13a'; ell(x, y, 5 * s, 2.5 * s); ell(x + 6 * s, y + 3 * s, 4 * s, 2 * s);
    }
  }
  return {
    WX0, WX1, WY1, REG, regIdx, pathY, CAMPS, ARENA, PORTAL, CHESTS, GLIMPSES, MEMS, SIGNS, LANTERNS: [], hedge: [], ffl, tint: cfg.tint, bg: cfg.bg,
    collide, drawGround, drawPathsWater, drawSmall, treesInView: (V, fn) => inView(V, 400, tgrid, fn), smallsInView: (V, fn) => inView(V, 400, sgrid, fn),
    // Chapter 1 landmarks that do not exist here
    BRIDGE: { x: FAR, y: 0 }, KING: { x: FAR, y: FAR }, HEDGE_X: FAR, LOG_Y: 0, CABIN: { x0: FAR, x1: FAR, y0: 0, y1: 0 }, CASTLE: { x0: FAR, x1: FAR, y0: 0, y1: 0 }, WALL_X0: FAR, WALL_X1: FAR, GATE_Y: 0, FOUNT: { x: FAR, y: FAR }, DOOR: { x: FAR, y: FAR }, FRIEND_SPOTS: {},
  };
}
