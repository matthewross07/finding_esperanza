// Chapters 2 and 3, the ending, Esper as a fighter, and the secret door.
// Each chapter is a world plus one trial that only one person in the family can face.
import { C, TAU, clamp, lerp, dist, ran, mulberry, ell, circ, rr, poly, star, txt, shade, tone, SFX, whoosh } from './core.js';
import { AT, PEOPLE, drawPerson, drawDog } from './art.js';
import { makeWorld } from './worlds.js';
import { T2 } from './story2.js';

let G, S, heroes;
const ST = { boss: null, extras: [], secretOn: false, friends: false, phone: null };
const pup = { x: 0, y: 0, f: 1, w: 0, moving: false, cd: 0, on: false };
export function init(g) { G = g; S = g.S; heroes = g.heroes; Object.assign(g.T.MEM, T2.MEM); }

/* ================= the four worlds ================= */
const chestsFor = m => [[450, -650 * m], [1150, 850 * m], [2000, -900 * m], [2750, 700 * m], [3400, -800 * m], [4150, 900 * m], [800, 1300 * m, 1], [2300, -1400 * m, 1], [3800, 1350 * m, 1]];
const CFG = {
  2: { id: 'c3', seed: 3, amp: 600, per: 1250, pstyle: 'snow', bg: '#b8c8d8', tint: 'rgba(170,205,255,.09)', arenaCol: 'rgba(120,160,210,.2)', pawCol: 'rgba(80,110,150,.45)', where: 'the Snowy Mountains', chests: chestsFor(-1),
    regs: [
      { id: 'foot', name: 'Frosty Foothills', x0: -500, x1: 1500, g: ['#e2ebf3', '#ccdae8'], trees: [['snowpine', 3], ['bare', 1]], leaf: '#ffffff', music: 'tender', kinds: ['mound', 'crystal', 'rock', 'mound'], rock: '#aebccc' },
      { id: 'pass', name: 'Whiteout Pass', x0: 1500, x1: 3100, g: ['#d0dce9', '#b6c8da'], trees: [['bare', 2], ['snowpine', 2]], leaf: '#ffffff', music: 'dark', kinds: ['mound', 'rock', 'crystal', 'mound'], rock: '#9eb0c4' },
      { id: 'ridge', name: 'The High Ridge', x0: 3100, x1: 4650, g: ['#e6eef6', '#d2dfeb'], trees: [['snowpine', 3]], leaf: '#ffffff', music: 'acoustic', kinds: ['mound', 'crystal', 'mound'], rock: '#aebccc' },
      { id: 'summit', name: 'The Summit', x0: 4650, x1: 5950, g: ['#d6e1ed', '#bfd0e2'], trees: [['bare', 1]], leaf: '#ffffff', music: 'dark', kinds: ['mound', 'crystal'], rock: '#aebccc' }],
    mems: [['c3dad', 'dad', 900, 430, 'badge'], ['c3mom', 'mom', 2500, -420, 'thermos'], ['c3kid', 'kid', 3900, 440, 'sled']], ponds: [[2050, 760, 170, '#bfe2f4', 'rgba(255,255,255,.5)'], [3550, -700, 150, '#b4d8ee', 'rgba(255,255,255,.5)']], signs: [[340, 110, 'Summit this way. Bring mittens.']],
    foes: { tier: 4, types: ['icebat', 'snowroller', 'snowman', 'yeti'], worry: ['buzz', 'buzz', 'weight'], elites: [[1100, -740, 'icebat', 'Frostwing'], [3400, 760, 'snowroller', 'Avalanche Al']] } },
  3: { id: 'c5', seed: 5, amp: 420, per: 1300, smalls: 2600, pstyle: 'road', bg: '#2a2e3a', tint: 'rgba(255,130,60,.08)', arenaCol: 'rgba(255,220,160,.12)', pawCol: 'rgba(255,240,220,.3)', where: 'the City', chests: chestsFor(-1),
    regs: [
      { id: 'neon', name: 'Neon Avenue', x0: -500, x1: 1500, g: ['#4c5060', '#424654'], trees: [['bldg', 3], ['lamp', 1], ['citytree', 1]], leaf: '#ffd98a', music: 'french', kinds: ['crack', 'crack', 'litter', 'crack', 'planter', 'crack', 'cone', 'crack'], ff: '#ffd98a', dens: 1.5 },
      { id: 'cross', name: 'The Crosswalks', x0: 1500, x1: 3100, g: ['#474c5a', '#3d424e'], trees: [['bldg', 3], ['lamp', 2]], leaf: '#a6d4ff', music: 'jazz', kinds: ['crack', 'crack', 'litter', 'planter', 'crack', 'crack'], ff: '#a6d4ff', dens: 1.5 },
      { id: 'glass', name: 'Glass Canyon', x0: 3100, x1: 4650, g: ['#414656', '#373c4a'], trees: [['bldg', 4], ['lamp', 1]], leaf: '#ffd98a', music: 'french', kinds: ['crack', 'crack', 'litter', 'crack', 'cone', 'crack'], ff: '#ffd98a', dens: 1.7 },
      { id: 'plaza', name: 'Tower Plaza', x0: 4650, x1: 5950, g: ['#5a5e6e', '#4e5262'], trees: [['lamp', 1]], leaf: '#ffd98a', music: 'tender', kinds: ['crack', 'planter'], ff: '#ffd98a' }],
    mems: [['c5dad', 'dad', 900, 430, 'drawing'], ['c5mom', 'mom', 2500, -420, 'phone'], ['c5kid', 'kid', 3900, 440]], ponds: [], signs: [[340, 130, 'Look up once in a while']],
    foes: { tier: 5, types: ['pigeon', 'scooter', 'popup', 'buzzer'], worry: ['buzz', 'buzz', 'buzz'], elites: [[1100, -740, 'pigeon', 'Chief Coo'], [3400, 760, 'scooter', 'Rush Hour']] } },
};
const worlds = {};
export const world = ch => worlds[ch] || (worlds[ch] = makeWorld(CFG[ch]));
// Each land has its own creatures. A creature's look is its type; how it behaves is its 'ai'.
const AI = { pixie: 'crow', mouse: 'beetle', puffcap: 'shoot', thornhog: 'acorn', icebat: 'crow', snowroller: 'beetle', snowman: 'shoot', yeti: 'acorn', vulture: 'crow', tumble: 'beetle', cactus: 'shoot', scorpion: 'acorn', pigeon: 'crow', scooter: 'beetle', popup: 'shoot', buzzer: 'acorn' };
const SHOT = { puffcap: '#b48cff', snowman: '#f4f8fd', cactus: '#8ac46a', popup: '#ff5a5a' };
const foe = (type, o) => ({ type, ai: AI[type], shotCol: SHOT[type], ...o });
export function spawn(ch) {
  const W = world(ch), f = CFG[ch].foes, R = mulberry(ch * 131 + 7), out = [], types = f.types;
  [[400, 1400, 9], [1600, 3000, 10], [3200, 4300, 10]].forEach(([a, b, n], ri) => { for (let i = 0; i < n; i++) { let x, y, ok = 0, tries = 0; while (!ok && tries++ < 40) { x = a + R() * (b - a); y = 450 + R() * 3300; ok = W.CAMPS.every(c => dist(x, y, c.x, c.y) > 300); } out.push(foe(types[(i + ri) % 4], { x, y, tier: f.tier + ri, worry: f.worry[i % 3] })); } });
  for (const [x, o, type, name] of f.elites) {
    const y = clamp(W.pathY(x) + o, 520, 3680); out.push(foe(type, { x, y, tier: f.tier, worry: f.worry[0], elite: name }));
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; out.push(foe(types[i], { x: x + Math.cos(a) * 170, y: y + Math.sin(a) * 170, tier: f.tier, worry: f.worry[i] })); }
  }
  return out;
}

/* ================= treasure ================= */
const HEART = ['Heart Container', 'Your family gets one more heart.', u => u.hearts++], POWER = ['Sparkle Power', 'Every attack hits harder.', u => u.power += .2], BRAVE = ['Brave Heart', 'One more heart, and stronger attacks.', u => { u.hearts++; u.power += .2; }];
const GHEART = ['Golden Heart', 'One more heart, filled with gold.', u => u.hearts++], STAR = ['Star Power', 'Your attacks are now much stronger.', u => u.power += .35];
const OUTFIT = { 2: ['Snow Parkas', 'New outfit! Thick, warm parkas. The whole family shrugs off more hits (+12% armor).', u => { u.outfits.push(6); u.def += .12; }], 3: ['City Jackets', 'New outfit! Sharp, tough jackets. The whole family shrugs off more hits (+12% armor).', u => { u.outfits.push(8); u.def += .12; }] };
const SPECIAL = { 2: ['Warm Mittens', 'Ouches come less often, and you shrug off more hits (+8% armor).', u => { u.inv += .25; u.def += .08; }], 3: ['A Family Photo', 'All four of you, squished into the frame. Attacks get much stronger.', u => u.power += .4] };
export const rewards = (ch, gold) => gold ? [GHEART, STAR, SPECIAL[ch]] : [HEART, POWER, OUTFIT[ch], HEART, POWER, BRAVE];
export function applyRewards(u, S) {
  for (let ch = 2; ch <= 3; ch++) { const w = rewards(ch, false), g = rewards(ch, true); for (let i = 0; i < Math.min(S.cx[ch] || 0, w.length); i++) w[i][2](u); for (let i = 0; i < Math.min(S.cg[ch] || 0, g.length); i++) g[i][2](u); if (S.sg[ch] && S.sg[ch].beaten) u.hearts++; }
  if (S.post.secret) { u.hearts += 3; u.power += .5; u.hats.push('crown'); }
}

/* ================= journal ================= */
export function allMems(maxCh) { const out = G.W1.MEMS.map(m => ({ id: m.id, who: m.who, where: 'the wood' })); for (let ch = 2; ch <= maxCh; ch++) for (const [id, who] of CFG[ch].mems) out.push({ id, who, where: CFG[ch].where }); return out; }
export function trialPages() { const out = []; for (let ch = 2; ch <= Math.min(3, S.maxCh); ch++) out.push([T2.TRIAL[ch].title, T2.TRIAL[ch].reflect, !!(S.sg[ch] && S.sg[ch].beaten)]); if (S.maxCh >= 3) out.push([T2.TRIAL[6].title, T2.TRIAL[6].reflect, !!(S.sg[3] && S.sg[3].done)]); if (S.post.esper) out.push([T2.TRIAL[7].title, T2.TRIAL[7].reflect, !!S.post.secret]); return out; }
export const endCard = ch => T2.ENDCARD[ch];
export const campText = i => (T2.CAMP[S.ch] || {})[i];
export const music = () => null;
export function glimpse(i) { const g = T2.GLIMPSE[S.ch]; if (i === 1) G.later(.8, () => { if (S.mode === 'play' && !S.cut) G.say(g.talk); }); else G.toast(g.toasts[i]); }

/* ================= entering a chapter ================= */
export function enter(ch) {
  ST.extras = []; ST.boss = null; ST.secretOn = false; ST.friends = false; ST.phone = null; pup.on = false; S.pupOn = false; S.askMsg = null; S.askBtn = null;
  if (ch > 1 && !S.sg[ch].beaten) ST.boss = MAKE[ch]();
}
export function arrive(ch) {
  if (ch > 1 && !S.sg[ch].intro) { S.sg[ch].intro = true; S.cut = true; G.later(.9, () => G.say(T2.INTRO[ch], () => { S.cut = false; G.save(); })); }
}
export const boss = () => ST.boss;
export function extras() { return pup.on ? [...ST.extras, PUP_X] : ST.extras; }

/* ================= shared boss pieces ================= */
const L = () => G.lead();
function base(ch, name, lvl, units, r, fh) { const A = G.Wd.ARENA; return { kind: 'saga', ch, name, lvl, units, x: A.cx + 150, y: A.cy, home: { x: A.cx + 150, y: A.cy }, r, fh, max: 1000, hp: 1000, active: false, beaten: false, phase: 1, cd: 2.6, t: 0, flash: 0, stun: 0, pat: 0, ht: 12, arena: A }; }
function sizeUp(B) { const fresh = B.hp >= B.max; B.max = Math.round(B.units * G.dmgRaw('kid') * (S.diff === 'easy' ? .7 : 1)); if (fresh) B.hp = B.max; else B.hp = Math.min(B.hp, B.max); }
function trap(who, idx, kind, spots) { S.trial = who; S.trialFriend = null; S.leader = { mom: 0, dad: 1, kid: 2 }[who]; idx.forEach((i, k) => { const h = heroes[i]; h.trap = kind; h.x = spots[k][0]; h.y = spots[k][1]; h.moving = false; h.f = 1; h.down = 0; G.burstW(h.x, h.y, 30, '#fff6c8', 14, 160); }); }
function phase(B, lines) { const f = B.hp / B.max, ph = f < .33 ? 3 : f < .66 ? 2 : 1; if (ph !== B.phase) { B.phase = ph; SFX.roar(); S.shake = 14; if (lines && lines[ph - 2]) G.toast(lines[ph - 2]); B.cd = 1.2; } }
function ring(B, n, sp, col, off, life) { for (let i = 0; i < n; i++) { const a = (off || 0) + i * TAU / n; G.shot({ x: B.x + Math.cos(a) * 50, y: B.y + Math.sin(a) * 50, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: life || 3, r: 13, sp: 0, kind: 'c', col }); } }
function aim(B, sp, col, spread) { const l = L(), a = Math.atan2(l.y - B.y, l.x - B.x) + (spread || 0); G.shot({ x: B.x + Math.cos(a) * 60, y: B.y + Math.sin(a) * 60, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 3, r: 13, sp: 0, kind: 'c', col }); }
const slam = (x, y, r, max) => G.tele({ type: 'circle', x, y, r, t: 0, max });
const line = (x, y, a, len, w, max) => G.tele({ type: 'line', x, y, a, len, w, t: 0, max });
function minion(B, type, worry, tint, n, cap) { const alive = G.enemies.filter(e => e.minion && !e.dead).length; for (let i = 0; i < Math.min(n, cap - alive); i++) { const e = G.mkEnemy(foe(type, { x: B.x + ran(-110, 110), y: B.y + ran(-110, 110), tier: 1, minion: true, worry, tint })); e.max = e.hp = Math.round(G.dmgRaw('kid') * 3.2); G.addEnemy(e); G.burstW(e.x, e.y, 10, '#fff6c8', 8, 120); } }
function drift(B, dt, sp, keep) { const l = L(), dx = l.x - B.x, dy = l.y - B.y, d = Math.hypot(dx, dy) || 1, A = B.arena; if (d > keep) { B.x += dx / d * sp * dt; B.y += dy / d * sp * dt; } B.x = clamp(B.x, A.x0 + 80, A.x1 - 60); B.y = clamp(B.y, A.y0 + 60, A.y1 - 60); }
const contact = (B, k) => { const l = L(); if (dist(l.x, l.y, B.x, B.y) < B.r * (k || 1) + 10) G.hurt(B.x, B.y); };
function tag(sx, sy, t) { C.fillStyle = '#b83a32'; rr(sx - 36, sy, 72, 24, 12); txt(t, sx, sy + 12, 16, '#fff', 'center', 700); }
function begin(B, intro, again) { G.setBoss(B); B.active = true; sizeUp(B); SFX.roar(); S.shake = 10; const sg = S.sg[B.ch] || {}; if (S.up.horn && S.friendsMet) S.meter = 100; B.start(); G.say(sg.met ? again : intro); sg.met = true; }
function win(ch) {
  const sg = S.sg[ch]; sg.beaten = true; S.stones = Math.max(S.stones, ch); G.rebuildUp(); S.hp = G.maxHp(); ST.boss = null; ST.extras = []; G.save();
  G.say(T2.BOSS[ch].win, () => G.popup(G.STONE_SVG, `Heart Stone ${ch} of 3`, 'A Heart Stone!', 'Your family gets one more heart. Golden chests have appeared in this world, and a new page is in the Family Journal.', 'Onward!', () => G.toast('A light is opening, just past the arena...')));
}

/* ================= Chapter 2: The Squall (Dad has to breathe) ================= */
function mkSquall() {
  const B = base(2, 'The Squall', 60, 150, 76, 230), A = B.arena, sg = S.sg[2], T = T2.BOSS[2], ez = () => S.diff === 'easy';
  const fires = [[A.x0 + 110, A.cy - 230], [A.cx - 60, A.cy + 250], [A.x1 - 150, A.cy - 210]].map(([x, y]) => ({ x, y }));
  B.storm = 100; B.calm = !!sg.helped; B.pa = 0; B.sw = 9; B.br = 0;
  B.start = () => { B.storm = B.calm ? 20 : 100; if (!B.calm) trap('dad', [0, 2], 'ice', [[A.x0 + 40, A.cy - 110], [A.x0 + 40, A.cy + 110]]); };
  B.reset = () => { B.calm = !!sg.helped; B.storm = 100; };
  B.mod = (d, ff) => { if (ff) return d; const k = Math.min(1, B.storm / 100); if (k > .6 && Math.random() < .25) G.floatText(B.x, B.y, 250, 'The storm shrugs it off!', '#d4e6ff'); return d * (1 - k * .92); };
  B.upd = (dt, l) => {
    phase(B, ['The Squall howls!', 'The Squall is throwing everything it has!']);
    if (l.atk > B.pa + .01) { B.sw = 0; if (!B.calm) B.storm = Math.min(100, B.storm + (ez() ? 5 : 8)); } B.pa = l.atk; B.sw += dt;
    if (!B.calm) B.storm = Math.min(100, B.storm + (ez() ? 2 : 4) * dt); else B.storm = Math.max(0, Math.min(B.storm, 35) - 6 * dt);
    if (B.sw > .6 && fires.some(f => dist(l.x, l.y, f.x, f.y) < 88)) { B.storm = Math.max(0, B.storm - (B.calm ? 55 : 30) * dt); B.br += dt; if (B.br > 1.5) { B.br = 0; B.bn = !B.bn; G.floatText(l.x, l.y, 96, B.bn ? 'In... like smelling a burrito.' : 'Out... like it\'s too hot.', '#ffe4b8'); tone(B.bn ? 392 : 330, .9, 'sine', .05); } }
    if (!B.calm && B.hp < B.max * .5) { B.calm = true; sg.helped = true; G.endTrial(); G.save(); B.stun = 99; G.clearHaz(); G.say(T.mid, () => { B.stun = 0; }); return; }
    const k = B.storm / 100; drift(B, dt, 34, 200); contact(B, 1 + .4 * k);
    B.cd -= dt * (k > .6 ? 1.3 : 1); if (B.cd > 0) return;
    const a = ['gust', 'hail', 'flurry'][B.pat++ % 3], a0 = Math.atan2(l.y - B.y, l.x - B.x);
    if (a === 'gust') for (const o of [-.38, 0, .38]) line(B.x, B.y, a0 + o, 680, 60, 1.05);
    else if (a === 'hail') { slam(l.x, l.y, 100, 1); for (let i = 0; i < 1 + B.phase; i++) slam(clamp(l.x + ran(-240, 240), A.x0, A.x1), clamp(l.y + ran(-240, 240), A.y0, A.y1), 90, 1.1 + i * .12); }
    else { ring(B, 9 + B.phase * 2, 190 + B.phase * 30, '#cfe8ff', ran(0, TAU)); whoosh(.5, 300, 1400, .12); }
    B.cd = [0, 2.4, 2, 1.6][B.phase];
  };
  B.draw = (b, sx, sy) => {
    const t = AT.t, k = 1 + .45 * B.storm / 100, fl = B.flash > 0, dark = Math.round(lerp(190, 110, B.storm / 100));
    C.fillStyle = 'rgba(40,60,90,.25)'; ell(sx, sy, 80 * k, 26 * k); C.save(); C.translate(sx, sy - 120 + Math.sin(t * 1.6) * 6); C.scale(k, k);
    for (const [x, y, r] of [[-52, 4, 36], [52, 0, 38], [-24, 22, 34], [28, 24, 36], [0, -20, 50]]) { const g = C.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r); g.addColorStop(0, fl ? '#fff' : `rgb(${dark + 50},${dark + 56},${dark + 66})`); g.addColorStop(1, fl ? '#fff' : `rgb(${dark - 30},${dark - 20},${dark})`); C.fillStyle = g; circ(x, y, r); }
    C.fillStyle = '#eef6ff'; ell(-20, -8, 9, 11); ell(20, -8, 9, 11); C.fillStyle = '#3a5a8a'; circ(-18, -6, 4); circ(22, -6, 4);
    const an = .3 + .5 * B.storm / 100; C.strokeStyle = '#2a3648'; C.lineWidth = 5; C.lineCap = 'round'; C.beginPath(); C.moveTo(-34, -22 - an * 10); C.lineTo(-8, -18); C.moveTo(34, -22 - an * 10); C.lineTo(8, -18); C.stroke();
    C.fillStyle = '#2a3648'; ell(0, 16, 10 + an * 8, 6 + an * 8);
    C.fillStyle = '#f4f8fd'; for (let i = 0; i < 7; i++) poly([-42 + i * 14, 36, -34 + i * 14, 36, -38 + i * 14, 52 + (i % 2) * 10 + Math.sin(t * 3 + i) * 2]);
    C.restore();
    if (B.storm > 25) { C.strokeStyle = `rgba(255,255,255,${.25 + .35 * B.storm / 100})`; C.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = t * 2.4 + i * 1.26, r = (70 + i * 16) * k; C.beginPath(); C.ellipse(sx, sy - 90, r, r * .42, 0, a, a + 1.1); C.stroke(); } }
    tag(sx, sy - 130 - 86 * k, 'Lv 60');
    const bw = 120; C.fillStyle = 'rgba(20,30,50,.55)'; rr(sx - bw / 2, sy + 34, bw, 9, 4.5); C.fillStyle = '#9ac8ff'; rr(sx - bw / 2, sy + 34, Math.max(4, bw * B.storm / 100), 9, 4.5); txt('STORM', sx, sy + 52, 11, '#eaf4ff', 'center', 700, 3);
  };
  B.onDefeat = () => win(2);
  ST.extras = fires.map(f => ({ x: f.x, y: f.y, draw(sx, sy) { const fk = AT.t * 10 + f.x, near = dist(L().x, L().y, f.x, f.y) < 88; C.fillStyle = `rgba(255,170,60,${near ? .34 : .18})`; ell(sx, sy - 2, 88, 44); C.strokeStyle = 'rgba(255,210,140,.5)'; C.lineWidth = 2; C.beginPath(); C.ellipse(sx, sy - 2, 88, 44, 0, 0, TAU); C.stroke(); C.fillStyle = '#8f8f88'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ell(sx + Math.cos(a) * 16, sy + Math.sin(a) * 7, 5, 3.4); } C.fillStyle = '#ff8a2a'; poly([sx - 9, sy - 2, sx + 9, sy - 2, sx + Math.sin(fk) * 3, sy - 30 - Math.sin(fk * 1.3) * 4]); C.fillStyle = '#ffd76a'; poly([sx - 5, sy - 2, sx + 5, sy - 2, sx + Math.sin(fk * 1.7) * 2, sy - 18]); } }));
  return B;
}

/* ================= Chapter 3: The Big Screen (Dad has to put it down) ================= */
function mkScreen() {
  const B = base(3, 'The Big Screen', '∞', 190, 80, 250), A = B.arena, sg = S.sg[3], T = T2.BOSS[3];
  B.x = B.home.x = A.x1 - 70; B.down = !!sg.helped; B.asked = false; B.count = 1; B.burst = 0; B.bt = 0;
  B.start = () => { B.down = !!sg.helped; B.asked = false; if (!B.down) trap('dad', [0, 2], 'mute', [[A.x0 + 40, A.cy - 110], [A.x0 + 40, A.cy + 110]]); else S.pupOn = true; };
  B.reset = () => { B.asked = false; S.askMsg = null; S.askBtn = null; };
  B.mod = (d, ff) => B.down ? d : Math.min(d, Math.max(0, B.hp - B.max * .3));
  const putDown = () => { S.askMsg = null; S.askBtn = null; B.stun = 99; G.clearHaz(); const d = heroes[1]; ST.phone = { x: d.x + 34, y: d.y + 16 }; ST.extras.push({ x: ST.phone.x, y: ST.phone.y, draw(sx, sy) { C.fillStyle = 'rgba(0,0,0,.25)'; ell(sx, sy, 10, 4); C.fillStyle = '#1a1c22'; C.save(); C.translate(sx, sy - 2); C.scale(1, .5); C.rotate(.6); rr(-6, -10, 12, 20, 2); C.restore(); } }); SFX.pop();
    G.say(T.down, () => { B.down = true; sg.helped = true; G.endTrial(); S.pupOn = true; B.stun = 0; B.cd = 1.5; G.save(); }); };
  B.upd = (dt, l) => {
    phase(B, ['The Big Screen flickers!', 'The Big Screen is glitching!']); B.count += dt * (B.down ? 0 : 40 * B.count ** .5);
    if (!B.down) {
      if (!B.asked && B.hp < B.max * (S.diff === 'easy' ? .75 : .6)) { B.asked = true; B.stun = 99; G.clearHaz(); G.say(T.ask(G.isTouch), () => { B.stun = 0; S.askPrompt = true; S.askMsg = G.isTouch ? 'Tap Put down to put the phone down' : 'Press F to put the phone down'; S.askBtn = 'Put down'; S.askFn = putDown; }); return; }
      if (B.asked) { B.hp = Math.min(B.max, B.hp + B.max * .07 * dt); if (!S.askPrompt && !S.askFn && B.stun <= 0) { S.askPrompt = true; S.askFn = putDown; S.askBtn = 'Put down'; } }
    }
    contact(B);
    if (B.burst > 0) { B.bt -= dt; if (B.bt <= 0) { B.bt = .22; B.burst--; aim(B, 300, '#ff5a5a', ran(-.12, .12)); tone(1500, .06, 'sine', .04); } }
    B.cd -= dt; if (B.cd > 0) return;
    const a = ['ping', 'banner', 'badge', 'ping'][B.pat++ % 4];
    if (a === 'ping') B.burst = 3 + B.phase;
    else if (a === 'banner') { for (const o of B.phase > 1 ? [-170, 0, 170] : [-110, 110]) line(A.x1, clamp(l.y + o, A.y0 + 30, A.y1 - 30), Math.PI, 660, 64, 1.1); }
    else { slam(l.x, l.y, 105, 1); slam(clamp(l.x - 190, A.x0, A.x1), l.y + ran(-120, 120), 95, 1.15); if (B.phase > 2) ring(B, 12, 220, '#a6d4ff', ran(0, TAU)); }
    B.cd = [0, 2.2, 1.8, 1.45][B.phase];
  };
  B.draw = (b, sx, sy) => {
    const t = AT.t, fl = B.flash > 0, lit = !B.beaten, n = Math.floor(B.count), txtN = !lit ? '0' : n > 99999 ? '99,999+' : n.toLocaleString('en-US');
    C.fillStyle = 'rgba(0,0,0,.35)'; ell(sx, sy, 120, 34); C.fillStyle = '#20242e'; rr(sx - 60, sy - 26, 120, 30, 6);
    if (lit) { const g = C.createRadialGradient(sx, sy - 150, 20, sx, sy - 150, 230); g.addColorStop(0, `rgba(160,210,255,${.3 + .08 * Math.sin(t * 5)})`); g.addColorStop(1, 'rgba(160,210,255,0)'); C.fillStyle = g; ell(sx, sy - 150, 230, 190); }
    C.fillStyle = '#12141c'; rr(sx - 104, sy - 268, 208, 246, 12); const sg2 = C.createLinearGradient(0, sy - 260, 0, sy - 30); sg2.addColorStop(0, fl ? '#fff' : lit ? '#d4ecff' : '#f0b070'); sg2.addColorStop(1, fl ? '#fff' : lit ? '#7fb4f0' : '#8a4a6a'); C.fillStyle = sg2; rr(sx - 94, sy - 258, 188, 226, 6);
    if (lit) { C.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 9; i++) C.fillRect(sx - 94, sy - 258 + ((i * 26 + t * 30) % 226), 188, 2); txt(txtN, sx, sy - 170, n > 9999 ? 40 : 54, '#16304e', 'center', 700); txt(n === 1 ? 'NEW MESSAGE' : 'NEW MESSAGES', sx, sy - 126, 17, '#16304e', 'center', 700); C.fillStyle = '#e8443a'; circ(sx + 78, sy - 244, 20 + Math.sin(t * 8) * 2); txt('!', sx + 78, sy - 244, 26, '#fff', 'center', 700); txt('just look', sx, sy - 70, 15, 'rgba(22,48,78,.6)', 'center', 600); }
    else { C.fillStyle = '#ffd98a'; circ(sx, sy - 120, 34); C.fillStyle = 'rgba(255,255,255,.2)'; C.fillRect(sx - 94, sy - 118, 188, 3); }
    if (B.down || !lit) { C.strokeStyle = 'rgba(10,14,24,.75)'; C.lineWidth = 2.5; C.beginPath(); C.moveTo(sx - 60, sy - 258); C.lineTo(sx - 30, sy - 190); C.lineTo(sx - 52, sy - 140); C.lineTo(sx - 10, sy - 80); C.moveTo(sx - 30, sy - 190); C.lineTo(sx + 30, sy - 170); C.lineTo(sx + 60, sy - 110); C.moveTo(sx + 30, sy - 170); C.lineTo(sx + 50, sy - 230); C.stroke(); }
    if (lit) tag(sx, sy - 300, 'Lv ∞');
  };
  B.onDefeat = finale;
  return B;
}
function finale() {
  const A = G.Wd.ARENA, B = ST.boss; S.cut = true; G.clearHaz();
  G.say(T2.BOSS[3].win, () => {
    const bx = A.x1 - 230, by = A.cy; heroes.forEach((h, i) => { h.x = bx + [0, -46, 42][i]; h.y = by + [-40, 14, 30][i]; h.f = i === 1 ? 1 : -1; h.moving = false; h.trap = null; h.down = 0; }); heroes[0].f = 1; S.pupOn = false; pup.on = false; Object.assign(G.dog, { x: bx + 4, y: by + 44, f: 1, mode: 'still', alpha: 1 }); G.snapCam(); S.flash = .8;
    G.say(T2.CLIMAX, () => {
      ST.friends = true; SFX.poof(); ['scott', 'etan', 'mark', 'sean'].forEach((id, i) => { const fx = bx - 150 - i * 44, fy = by - 70 + i * 46; G.burstW(fx, fy, 30, '#fff6c8', 14, 160); ST.extras.push({ x: fx, y: fy, draw(sx, sy) { drawPerson(PEOPLE[id], sx, sy, 1, AT.t * 3, 0, 0, {}); } }); });
      G.say(T2.FRIENDS, () => { G.heartsFx(heroes[1].x, heroes[1].y, 14); S.flash = 1; SFX.heal();
        G.later(.6, () => G.epilogue(T2.HOME, () => {
          const sg = S.sg[3]; sg.beaten = true; sg.done = true; S.stones = 3; S.post.esper = true; S.cut = false; if (B) B.hidden = true; ST.boss = null; ST.extras = []; G.dog.mode = 'hidden'; G.rebuildUp(); S.hp = G.maxHp(); G.placeParty(G.Wd.CAMPS[3]); G.snapCam(); G.save();
          G.showEnd('Finding Esperanza', T2.CREDITS[0], T2.CREDITS[1].replace(/\{kid\}/g, S.kid), null);
        }));
      });
    });
  });
}

/* ================= the secret door: The Weight of Everything ================= */
function mkWeight() {
  const D = G.Wd.DOOR, B = base(7, 'The Weight of Everything', 999, 420, 90, 240), A = { x0: D.x + 170, x1: D.x + 900, y0: D.y - 340, y1: D.y + 340, cx: D.x + 520, cy: D.y };
  B.arena = A; B.x = B.home.x = D.x + 560; B.y = B.home.y = D.y; B.hopT = 0;
  B.start = () => { S.pupOn = true; }; B.reset = () => { ST.secretOn = false; ST.boss = null; B.hp = B.max; };
  B.upd = (dt, l) => {
    phase(B, ['The Weight is wobbling!', 'The Weight is coming apart at the seams!']);
    if (B.hopT > 0) { B.hopT -= dt; if (B.hopT <= 0) { B.x = B.hx; B.y = B.hy; S.shake = 16; SFX.boom(); ring(B, 10 + B.phase * 2, 230, '#b48cff', ran(0, TAU), 2.4); if (dist(l.x, l.y, B.x, B.y) < 150) G.hurt(B.x, B.y); } return; }
    drift(B, dt, 46 + B.phase * 10, 190); contact(B);
    B.cd -= dt; if (B.cd > 0) return;
    const a = ['slam', 'ring', 'lines', 'minions', 'jump', 'ring'][B.pat++ % 6], a0 = Math.atan2(l.y - B.y, l.x - B.x);
    if (a === 'slam') { slam(l.x, l.y, 120, .95); for (let i = 0; i < 1 + B.phase; i++) slam(clamp(l.x + ran(-260, 260), A.x0, A.x1), clamp(l.y + ran(-260, 260), A.y0, A.y1), 100, 1.05 + i * .1); }
    else if (a === 'ring') { ring(B, 10 + B.phase * 2, 210 + B.phase * 25, '#a6d4ff', ran(0, TAU)); if (B.phase > 1) G.later(.5, () => { if (B.active) ring(B, 10 + B.phase * 2, 250, '#ffe4b8', ran(0, TAU)); }); }
    else if (a === 'lines') for (const o of B.phase > 2 ? [-1, -.5, 0, .5, 1] : [-.45, 0, .45]) line(B.x, B.y, a0 + o, 720, 50, 1);
    else if (a === 'minions') { const e0 = G.enemies.length; minion(B, ['acorn', 'crow', 'beetle'][B.pat % 3], ['buzz', 'weight', 'dread'][B.pat % 3], null, 2 + (B.phase > 1), 6); }
    else { B.hx = clamp(l.x, A.x0 + 80, A.x1 - 80); B.hy = clamp(l.y, A.y0 + 60, A.y1 - 60); B.hopT = .95; G.tele({ type: 'circle', x: B.hx, y: B.hy, r: 150, t: 0, max: .95, silent: true }); }
    B.cd = [0, 1.75, 1.4, 1.1][B.phase];
  };
  B.draw = (b, sx, sy) => {
    const t = AT.t, fl = B.flash > 0, w = Math.sin(t * 2.2) * 5, up = B.hopT > 0 ? Math.sin((1 - B.hopT / .95) * Math.PI) * 120 : 0, y = sy - up;
    C.fillStyle = 'rgba(10,6,20,.4)'; ell(sx, sy, 96, 30); C.save(); C.translate(sx, y);
    for (const [x, yy, r, c] of [[-40, -40, 48, '#3a2e52'], [40, -44, 50, '#33284a'], [0, -90 + w, 58, '#41345c'], [-20, -150 + w * 1.4, 42, '#3a2e52'], [24, -160 + w * 1.6, 36, '#463a62']]) { C.fillStyle = fl ? '#fff' : c; circ(x, yy, r); }
    for (let i = 0; i < 7; i++) { C.save(); C.translate(-60 + i * 20, -60 - (i % 3) * 40 + w * (1 + i % 2)); C.rotate(-.5 + i * .23); C.fillStyle = i % 3 ? '#f4ecd8' : '#1a1c22'; C.fillRect(-9, -12, 18, 24); C.fillStyle = i % 3 ? 'rgba(80,60,40,.5)' : '#a6d4ff'; if (i % 3) for (let k = 0; k < 4; k++) C.fillRect(-6, -8 + k * 5, 12, 1.2); else C.fillRect(-7, -10, 14, 18); C.restore(); }
    C.fillStyle = '#fff8e7'; ell(-18, -100 + w, 13, 10); ell(20, -100 + w, 13, 10); C.fillStyle = B.phase === 3 ? '#e8443a' : '#b48cff'; circ(-18, -98 + w, 5.5); circ(20, -98 + w, 5.5);
    C.strokeStyle = '#1a1226'; C.lineWidth = 5; C.lineCap = 'round'; C.beginPath(); C.moveTo(-34, -116 + w); C.lineTo(-6, -108 + w); C.moveTo(36, -116 + w); C.lineTo(8, -108 + w); C.stroke(); C.fillStyle = '#1a1226'; ell(1, -72 + w, 18, 9);
    C.restore(); tag(sx, y - 232, 'Lv 999');
  };
  B.onDefeat = () => { ST.boss = null; ST.secretOn = false; S.pupOn = false; S.post.secret = true; G.rebuildUp(); S.hp = G.maxHp(); G.save(); G.say(T2.SECRET.win, () => G.popup(G.CHEST_SVG(true), 'The true ending', "Esper's Golden Crown", 'Three more hearts, much stronger attacks, and a tiny crown for a very good girl. A last page is in the Family Journal.', 'Good girl!')); };
  return B;
}
export function secret() {
  if (ST.secretOn || S.cut) return; ST.secretOn = true; const again = !!S.post.doorOpened; S.post.doorOpened = true; S.cut = true; SFX.key(); S.shake = 12;
  const B = mkWeight(); ST.boss = B; G.say(again ? T2.SECRET.again : T2.SECRET.intro, () => { S.cut = false; G.setBoss(B); B.active = true; sizeUp(B); SFX.roar(); B.start(); });
}

const MAKE = { 2: mkSquall, 3: mkScreen };

/* ================= per-frame chapter logic ================= */
export function triggers() {
  const ch = S.ch, sg = S.sg[ch], l = L(), W = G.Wd, A = W.ARENA, B = ST.boss, dog = G.dog;
  if (!sg.beaten && B && !B.active && !S.cut && l.x > A.x0 + 40 && l.y > A.y0 - 120 && l.y < A.y1 + 120) { begin(B, T2.BOSS[ch].intro, T2.BOSS[ch].again); return; }
  if (sg.beaten && !sg.done && ch < 3 && S.mode === 'play') {
    S.portalOpening = true; if (dog.mode === 'hidden') Object.assign(dog, { x: W.PORTAL.x - 70, y: W.PORTAL.y - 30, f: -1, mode: 'still', alpha: 1 });
    if (dog.mode === 'still' && !S.cut && dist(l.x, l.y, W.PORTAL.x, W.PORTAL.y) < 300) { S.cut = true; SFX.bark(); G.say(T2.BOSS[ch].end, () => { dog.mode = 'jump'; dog.t = 0; S.cut = true; }); }
  }
}

/* ================= Esper, fighting beside the family ================= */
const PUP_X = { get x() { return pup.x; }, get y() { return pup.y; }, draw(sx, sy) { const hats = S.up.hats || []; drawDog(sx, sy, pup.f, pup.w, pup.moving, 1, pup.hop || 0, hats[hats.length - 1] || null); } };
export function tick(dt) {
  const want = (S.post.esper || S.pupOn) && (G.dog.mode === 'hidden' || G.dog.mode === 'gone') && !S.cut, l = L();
  if (want && !pup.on) { pup.on = true; pup.x = l.x - 40; pup.y = l.y + 30; pup.cd = 1; } else if (!want) { pup.on = false; return; }
  pup.cd -= dt; pup.w += dt * 12; pup.hop = 0; if (dist(pup.x, pup.y, l.x, l.y) > 900) { pup.x = l.x - 40; pup.y = l.y + 30; }
  let tx = l.x - l.dir[0] * 40 - l.dir[1] * 60, ty = l.y - l.dir[1] * 40 + l.dir[0] * 60, sp = 330, tg = null;
  if (pup.cd <= 0) { tg = G.nearestTarget(l.x, l.y, 340); if (tg) { tx = tg.x; ty = tg.y; sp = 460; } }
  const dx = tx - pup.x, dy = ty - pup.y, d = Math.hypot(dx, dy) || 1, reach = tg ? (tg.r || 18) + 30 : 26;
  if (tg && d < reach) { const dmg = G.dmgFor('kid') * .8; if (tg === G.B) G.hitBoss(dmg); else G.hitEnemy(tg, dmg, dx / d, dy / d, 150); pup.cd = .85; pup.hop = 10; if (Math.random() < .3) SFX.bark(); G.heartsFx(pup.x, pup.y, 1); }
  pup.moving = d > reach; if (pup.moving) { const s = Math.min(d, sp * dt); pup.x += dx / d * s; pup.y += dy / d * s; pup.f = (dx + dy) >= 0 ? 1 : -1; }
}
