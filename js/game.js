// Finding Esperanza: Chapter 1, The Whispering Wood. Game state, combat, story, HUD and loop.
import { $, TAU, clamp, lerp, dist, ran, isoX, isoY, depth, toWorld, scrToWorldDir, C, ctx, view, resize, ell, circ, rr, poly, heart, star, txt, isoBox, initAudio, setMuted, audio, tone, SFX, music } from './core.js';
import { AT, PEOPLE, OUTFITS, drawPerson, drawDog, drawEnemy, drawKingSlime, drawBramble, treeSprite, drawChest, drawCamp, drawSign, drawCastle, drawCabin, drawWallSeg, drawGateTower, drawSecretDoor, drawPortal, drawLog, drawBramble2, drawFountain, drawMemory, drawLantern, drawTrap } from './art.js';
import * as W1 from './world.js';
import { T } from './story.js';
import * as Saga from './saga.js';
let Wd = W1; // the world of the chapter being played

addEventListener('resize', resize); resize();

/* ================= state ================= */
const S = {};
const heroes = ['mom', 'dad', 'kid'].map(id => ({ id, p: PEOPLE[id], x: 0, y: 0, f: 1, w: 0, moving: false, atk: 0, cd: 0, kbt: 0, kx: 0, ky: 0, dir: [KX2, KX2] }));
var KX2 = .7071;
heroes.forEach(h => h.dir = [KX2, KX2]);
const BASE = { mom: { cd: .38, base: 6, ranged: true }, dad: { cd: .5, base: 11 }, kid: { cd: .22, base: 5 } };
const lead = () => heroes[S.leader];
const PRON = { mom: ['her', 'her', 'she'], dad: ['him', 'his', 'he'], kid: ['him', 'his', 'he'] };
let chests = [], enemies = [], shots = [], eShots = [], tele = [], parts = [], slashes = [], ghosts = [], pickups = [], timers = [], toasts = [], summon = null, B = null;
let glim = [];
const GLIMPSE_AHEAD = 560;
const dog = { x: 0, y: 0, f: -1, w: 0, moving: false, mode: 'hidden', t: 0, a: 0, alpha: 1 };
const cam = { x: 0, y: 0 }; let V = { sx0: 0, sy0: 0, sx1: 1, sy1: 1, wx0: 0, wy0: 0, wx1: 1, wy1: 1 };

const WOOD_R = [
  ['Heart Container', 'Your family gets one more heart.', u => u.hearts++],
  ['Sparkle Power', 'Every attack hits harder.', u => u.power += .2],
  ["Mom's Double Sparkle", 'Mom now throws two sparkles at once!', u => u.shots = 2],
  ['Leaf Cloaks', 'New outfit! Leafy cloaks that turn aside thorns and tusks. The whole family shrugs off more hits (+8% armor).', u => { u.outfits.push(1); u.inv += .1; u.def += .08; }],
  ["Dad's Whirling Staff", "Dad's staff sweep now goes all the way around!", u => u.spin = true],
  ['Heart Container', 'Your family gets one more heart.', u => u.hearts++],
  ["{kid}'s Sword Wave", "{kid}'s sword now sends out a magic wave!", u => u.wave = true],
  ['Speedy Boots', 'Everyone walks faster and dashes farther.', u => { u.speed = 1.12; u.dash = 3.3; }],
  ['Friendship Bracelet', 'The friend meter fills 30% faster.', u => u.bracelet = true],
  ['Big Sparkles', 'Attacks get bigger and stronger.', u => { u.size = 1.35; u.power += .15; }],
  ["Mom's Triple Sparkle", 'Three sparkles at once!', u => u.shots = 3],
  ['Heart Container', 'Your family gets one more heart.', u => u.hearts++],
  ['Brave Heart', 'One more heart, and stronger attacks.', u => { u.hearts++; u.power += .25; }],
  ['Ranger Gear', 'New outfit! Sturdy ranger gear: stronger attacks, and you shrug off more hits (+10% armor).', u => { u.outfits.push(2); u.power += .15; u.def += .1; }],
];
const GOLD_R = [
  ['Golden Armor', 'New outfit! Shining golden armor. Hits bounce right off it (+15% armor).', u => { u.outfits.push(3); u.inv += .4; u.def += .15; }],
  ['Rainbow Attacks', 'Every attack sparkles in rainbow colors and hits much harder.', u => u.rainbow = true],
  ['Golden Heart', 'One more heart, filled with gold.', u => u.hearts++],
  ['Star Power', 'Your attacks are now super strong.', u => u.power += .4],
  ['Super Dash', 'Dashing now leaves a trail of stars!', u => { u.dash = 4; u.stars = true; }],
  ['Friend Horn', 'Your friend meter starts full at every boss fight.', u => u.horn = true],
  ['Golden Heart', 'One more heart, filled with gold.', u => u.hearts++],
  ['Party Hat for Esper', 'A tiny party hat. Esper will love it... when you catch her.', u => u.hats.push('party')],
  ['Royal Robes', 'New outfit! Royal robes: stronger attacks, and a little more armor (+8%).', u => { u.outfits.push(4); u.power += .2; u.def += .08; }],
  ['Crown for Esper', 'A tiny golden crown, for a very good girl.', u => u.hats.push('crown')],
];
const FRIENDS = [
  { id: 'scott', line: 'OBJECTION! ...Sustained!', fx: 'gavel' },
  { id: 'etan', line: 'A bisque of doom. Ladled with love.', fx: 'acid' },
  { id: 'mark', line: 'Hold still. This is poetry.', fx: 'carve' },
  { id: 'sean', line: "You didn't see me. That's the point.", fx: 'knives' },
];
function rebuildUp() {
  const u = { hearts: 5, power: 1, shots: 1, spin: false, wave: false, speed: 1, dash: 2.8, size: 1, rainbow: false, stars: false, bracelet: false, horn: false, inv: 1.1, def: 0, outfits: [0], hats: [] };
  for (let i = 0; i < S.nW; i++) WOOD_R[i][2](u); for (let i = 0; i < S.nG; i++) GOLD_R[i][2](u); if (S.kingBeaten) u.hearts++; Saga.applyRewards(u, S);
  if (easy()) { u.hearts += 2; u.inv *= 1.5; u.def += .3; } u.def = Math.min(easy() ? .8 : .6, u.def);   // armor: the chance a hit just bounces off
  S.up = u;
}
const maxHp = () => S.up.hearts + Math.floor((S.lvl - 1) / 3);
const xpNeed = l => 30 + l * 25;
const dmgRaw = id => BASE[id].base * S.up.power * (1 + .1 * (S.lvl - 1)) * (S.up.rainbow ? 1.4 : 1);
const easy = () => S.diff === 'easy';
const dmgFor = id => dmgRaw(id) * (easy() ? 1.8 : 1);   // easy mode: hit much harder
const rainbow = () => `hsl(${(S.t * 360) % 360},90%,65%)`;

/* ================= save ================= */
const SKEY = 'finding-esperanza-v2';
const FLAGS = ['momHelped', 'friendsMet', 'logGone', 'kingBeaten', 'hasKey', 'gateOpen', 'rescued', 'chapterDone', 'doorSeen', 'kingMet', 'brambleMet'];
function save() { try { const o = { v: 2, rev: 3, kid: S.kid, diff: S.diff, lvl: S.lvl, xp: S.xp, nW: S.nW, nG: S.nG, cp: S.cp, leader: S.leader, meter: S.meter, nextFriend: S.nextFriend, outfit: S.outfit, stones: S.stones, glimpse: S.glimpse, mems: S.mems, seen: S.seen, camps: S.campSeen, open: S.open, ch: S.ch, maxCh: S.maxCh, cps: { ...S.cps, [S.ch]: S.cp }, sg: S.sg, cx: S.cx, cg: S.cg, post: S.post }; FLAGS.forEach(f => o[f] = !!S[f]); localStorage.setItem(SKEY, JSON.stringify(o)); } catch (e) { } }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (!s || s.v !== 2) return null; if (s.rev !== 3) migrate(s); return s; } catch (e) { return null; } }
// Saves from the five-chapter build: the Mountains were chapter 3 and the City was chapter 5.
function migrate(s) {
  const o = s.sg || {}, cx = s.cx || {}, cg = s.cg || {}, cps = s.cps || {}, m = s.maxCh || 1, ch = s.ch || 1;
  s.sg = { 1: o[1] || {}, 2: o[3] || {}, 3: o[5] || {} }; s.cx = { 2: cx[3] || 0, 3: cx[5] || 0 }; s.cg = { 2: cg[3] || 0, 3: cg[5] || 0 };
  s.cps = { 1: cps[1] ?? (ch === 1 ? s.cp || 0 : 6), 2: cps[3] || 0, 3: cps[5] || 0 };
  s.maxCh = m >= 5 ? 3 : m >= 2 ? 2 : 1; s.ch = ch >= 5 ? 3 : ch >= 2 ? 2 : 1; s.stones = (s.hasKey ? 1 : 0) + (s.sg[2].beaten ? 1 : 0) + (s.sg[3].beaten ? 1 : 0);
  s.glimpse = (s.glimpse || []).filter(g => typeof g === 'number'); s.camps = (s.camps || []).filter(g => typeof g === 'number'); s.rev = 3;
}

const CHN = { 1: 'Chapter 1 · The Whispering Wood', 2: 'Chapter 2 · The Snowy Mountains', 3: 'Chapter 3 · The City' }, LAST = 3;
const THEME = { 1: 'where small worries hide', 2: 'what we carry home', 3: 'six o\'clock, and the door' };
const chDone = () => S.ch === 1 ? S.chapterDone : !!S.sg[S.ch]?.done;
const goldOk = () => S.ch === 1 ? S.hasKey : !!S.sg[S.ch]?.beaten;
const gKey = i => S.ch === 1 ? i : S.ch + ':' + i;
function loadWorld() {
  Wd = S.ch === 1 ? W1 : Saga.world(S.ch); S.sg[S.ch] = S.sg[S.ch] || {};
  chests = Wd.CHESTS.map(c => ({ ...c, open: S.open.includes(c.id) }));
  glim = Wd.GLIMPSES.map((g, i) => ({ ...g, x0: g.x, state: S.glimpse.includes(gKey(i)) ? 'gone' : 'wait', t: 0 }));
  SPAWN = S.ch === 1 ? buildSpawn1() : Saga.spawn(S.ch); spawnEnemies();
  shots = []; eShots = []; tele = []; parts = []; slashes = []; ghosts = []; pickups = []; summon = null; B = null; S.trial = null; S.askPrompt = false; S.askFn = null; S.cut = false;
  for (const b of [KB, BB]) if (b) { b.active = false; Object.assign(b, b.home); }
  heroes.forEach(h => { h.trap = null; h.phone = 0; }); Wd.LANTERNS.forEach(l => l.lit = false);
  Object.assign(dog, { mode: 'hidden', alpha: 1 }); S.portal = chDone() ? 1 : 0; S.portalOpening = false; S.musReg = null; S.zone = -1;
  Saga.enter(S.ch);
}
function goChapter(n) {
  S.cps[S.ch] = S.cp; S.ch = n; S.cp = S.cps[n] || 0; loadWorld(); S.hp = maxHp(); placeParty(Wd.CAMPS[S.cp] || Wd.CAMPS[0]); snapCam(); S.flash = 1; S.mode = 'play'; SFX.poof(); save(); Saga.arrive(n); if (!S.post.travelTip && S.maxCh > 1) { S.post.travelTip = true; later(4, () => toast('Tip: the map button, or the glowing waystone by the first campfire, takes you back to any land.')); }
}
function showEnd(kick, h, p, next) { S.mode = 'end'; atkHeld = false; $('endKick').textContent = kick; $('endH').textContent = h; $('endP').textContent = p; $('endStats').textContent = `Level ${S.lvl} · Heart Stones ${S.stones}/3 · Memories ${S.mems.length}`; $('bNext').hidden = !next; $('bNext').textContent = next || ''; $('endNext').hidden = !!next || S.ch === LAST; $('end').classList.add('show'); }
function epilogue(lines, cb) { proScene('kitchen'); S.pro.epi = true; say(lines, () => { S.pro = null; cb(); }); }
function initRun(sv, kid, diff) {
  Object.assign(S, { mode: 'title', t: S.t || 0, kid: sv?.kid || kid || 'Soren', diff: sv?.diff || diff || 'normal', lvl: sv?.lvl || 1, xp: sv?.xp || 0, nW: sv?.nW || 0, nG: sv?.nG || 0, cp: sv?.cps?.[sv?.ch || 1] ?? sv?.cp ?? 0, leader: sv?.leader ?? 2, meter: sv?.meter || 0, nextFriend: sv?.nextFriend || 0, outfit: sv?.outfit || 0, stones: sv?.stones || 0, glimpse: sv?.glimpse || [], mems: sv?.mems || [], pro: null, flash: 0, runT: 0, cue: {}, themeSeen: {}, hitstop: 0, trialFriend: null, ch: sv?.ch || 1, maxCh: sv?.maxCh || 1, cps: sv?.cps || {}, sg: sv?.sg || {}, cx: sv?.cx || {}, cg: sv?.cg || {}, open: sv?.open || [], post: sv?.post || {}, hopT: 0, pupOn: false, askFn: null, askMsg: null, askBtn: null, seen: sv?.seen || {}, campSeen: sv?.camps || [], musReg: null, trial: null, askPrompt: false, helpAsked: false, phoneT: 25, phoneN: 0, shake: 0, cut: false, zone: -1, ztitle: null, portal: 0, msgCd: 0 });
  FLAGS.forEach(f => S[f] = !!sv?.[f]);
  PEOPLE.kid.name = S.kid; rebuildUp(); if (!S.up.outfits.includes(S.outfit)) S.outfit = 0;
  loadWorld(); timers = []; toasts = []; S.hp = maxHp(); S.inv = 0; S.dashT = 0; S.dashCd = 0;
  placeParty(Wd.CAMPS[S.cp] || Wd.CAMPS[0]); snapCam();
}
const compMax = () => 3 + Math.floor((S.up ? S.up.hearts : 5) / 3);
function placeParty(c) { heroes.forEach((h, i) => { h.x = c.x + 50 - i * 30; h.y = c.y - 20 + i * 24; h.kbt = 0; h.hp = compMax(); h.down = 0; h.inv = 0; h.revT = 0; h.svx = 0; h.svy = 0; h.mv = 0; }); }

/* ================= enemies ================= */
const WORRY = {
  buzz: { col: '140,190,255', tcol: '#d4e6ff', words: ['Bzzt...', 'Ping!', 'Just one more...', 'Later... later...'] },
  weight: { col: '255,196,110', tcol: '#ffe4b8', words: ['So much to do...', 'Do not forget...', 'Hurry, hurry...', 'And then... and then...'] },
  dread: { col: '110,80,160', tcol: '#e6d8ff', words: ['What was that?', 'Too dark...', 'Stay close...', 'Is anyone there?'] },
};
const REG_WORRY = { meadow: ['dread'], creek: ['weight'], fern: ['buzz'], autumn: ['buzz', 'weight', 'dread'], path: ['buzz', 'weight'], thicket: ['dread'] };
const ESTAT = { acorn: [34, 85], slime: [47, 65], crow: [26, 125], beetle: [74, 55], shoot: [30, 62] };
const ETYPES = { meadow: ['acorn', 'slime'], creek: ['slime', 'crow', 'beetle'], fern: ['acorn', 'beetle', 'crow'], autumn: ['acorn', 'crow', 'slime', 'beetle'], thicket: ['slime', 'crow', 'beetle'], path: ['acorn', 'beetle'] };
const TIER = { meadow: 0, creek: 1, fern: 2, autumn: 3, path: 3, thicket: 4 };
let SPAWN = [];
function buildSpawn1() {
  const SPAWN = [];
  {
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plan = [['meadow', 400, 1500, 10], ['creek', 1600, 1980, 4], ['creek', 2800, 3180, 8], ['fern', 3250, 4300, 8], ['fern', 4420, 4680, 4], ['autumn', 4720, 6150, 14], ['path', 6200, 6380, 3], ['thicket', -2300, -500, 8]];
  for (const [id, a, b, n] of plan) for (let i = 0; i < n; i++) { let x, y, ok = 0; while (!ok) { x = a + r() * (b - a); y = 450 + r() * 3300; ok = Wd.CAMPS.every(c => dist(x, y, c.x, c.y) > 300) && dist(x, y, Wd.KING.x, Wd.KING.y) > 500 && Math.abs(x - Wd.HEDGE_X) > 120; } const ts = ETYPES[id]; SPAWN.push({ x, y, type: ts[i % ts.length], tier: TIER[id], dark: id === 'thicket', worry: REG_WORRY[id][i % REG_WORRY[id].length] }); }
}
const ELITE_DEF = [['meadow', 950, 700, 'acorn', 'Old Tusk'], ['meadow', 1350, -850, 'slime', 'Grumbletoad'], ['creek', 2950, -1000, 'crow', 'Captain Caw'], ['creek', 3100, 950, 'beetle', 'Ironhorn'], ['fern', 3850, 950, 'acorn', 'Bristleback'], ['fern', 4560, -900, 'slime', 'Mosslump'], ['autumn', 5050, -750, 'beetle', 'Rustshell'], ['autumn', 5750, 850, 'crow', 'The Murder'], ['thicket', -1200, -800, 'acorn', 'Shadowtusk'], ['thicket', -2000, 650, 'beetle', 'Gloomhorn']];
for (const [id, x, o, type, name] of ELITE_DEF) {
  const y = clamp(Wd.pathY(x) + o, 520, 3680), ts = ETYPES[id];
  SPAWN.push({ x, y, type, tier: TIER[id], dark: id === 'thicket', worry: REG_WORRY[id][0], elite: name });
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; SPAWN.push({ x: x + Math.cos(a) * 170, y: y + Math.sin(a) * 170, type: ts[i % ts.length], tier: TIER[id], dark: id === 'thicket', worry: REG_WORRY[id][i % REG_WORRY[id].length] }); }
}
  return SPAWN;
}
function mkEnemy(s) { const zm = 1 + s.tier * .55, b = ESTAT[s.ai || s.type]; return { type: s.type, ai: s.ai || s.type, shotCol: s.shotCol, x: s.x, y: s.y, hx: s.x, hy: s.y, z: s.tier, tier: s.tier, dark: s.dark, max: Math.round(b[0] * zm), hp: Math.round(b[0] * zm), spd: b[1] * (1 + s.tier * .06) * (easy() ? .85 : 1), t: Math.random() * 5, wt: 0, wx: s.x, wy: s.y, face: 1, flash: 0, kbt: 0, kx: 0, ky: 0, dead: false, resp: 0, hop: 0, wind: 0, cd: 2, chg: 0, cdx: 0, cdy: 0, minion: s.minion, worry: s.worry, tint: s.tint, ...(s.elite ? { elite: true, name: s.elite, sc: 1.75, r: 30, st: 'idle', spd: ESTAT[s.ai || s.type][1] * .85, max: Math.round(ESTAT[s.ai || s.type][0] * (1 + s.tier * .55) * (easy() ? 2.6 : 4)), hp: Math.round(ESTAT[s.ai || s.type][0] * (1 + s.tier * .55) * (easy() ? 2.6 : 4)), cd: 1.5 } : {}) }; }
function spawnEnemies() { enemies = SPAWN.map(mkEnemy); }

/* ================= particles & ui bits ================= */
function part(o) { if (parts.length > 800) parts.splice(0, 150); parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: .6, max: .6, s: 4, col: '#fff', k: 's' }, o)); }
const SX = (x, y) => isoX(x, y), SY = (x, y) => isoY(x, y);
function burst(sx, sy, col, n, sp, k) { sp = sp || 160; for (let i = 0; i < n; i++) { const a = ran(0, TAU), v = ran(.3, 1) * sp, l = ran(.35, .85); part({ x: sx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 40, g: 220, life: l, max: l, s: ran(2, 4.5), col, k: k || 's' }); } }
function burstW(x, y, h, col, n, sp, k) { burst(SX(x, y), SY(x, y) - h, col, n, sp, k); }
function floatText(x, y, h, t, col) { part({ x: SX(x, y), y: SY(x, y) - h, vy: -60, life: .85, max: .85, k: 't', text: String(t), col: col || '#fff' }); }
function heartsFx(x, y, n) { for (let i = 0; i < n; i++) part({ x: SX(x, y) + ran(-20, 20), y: SY(x, y) - 40, vy: -70, vx: ran(-30, 30), life: 1, max: 1, s: 5, col: '#ff6b8a', k: 'h' }); }
function toast(t) { toasts.push({ t, life: 3 }); if (toasts.length > 3) toasts.shift(); }
const WHO = { Mom: '#d9562a', Dad: '#2f78b0', Esperanza: '#b0765c', Brambleroot: '#5b7a2a', 'King Blorpus': '#3f8f3a', Tip: '#2f6b45', Mark: '#3fa37a', Scott: '#6a8a5a', Sean: '#5a5a7a', Etan: '#8a2a3a', 'Madam Tock': '#8a5a2a', 'The Squall': '#4a6a9a', 'Big Sandy': '#a8702a', 'The Big Screen': '#3a6ab0', 'The Weight': '#5a3a8a' };
function say(lines, cb) { S.dq = lines.slice(); S.dcb = cb || null; S.mode = 'dialog'; atkHeld = false; nextLine(); }
function nextLine() {
  if (!S.dq.length) { $('dlg').hidden = true; S.mode = 'play'; const cb = S.dcb; S.dcb = null; if (cb) cb(); return; }
  let [who, t, cueName] = S.dq.shift(); if (cueName) S.cue[cueName] = S.t; if (who === 'KID') who = S.kid; t = t.replace(/\{kid\}/g, S.kid);
  $('dWho').textContent = who; $('dWho').style.display = who ? 'block' : 'none'; $('dWho').style.color = WHO[who] || '#c98a12'; $('dTxt').textContent = t; $('dTxt').style.fontStyle = who ? 'normal' : 'italic'; $('dlg').hidden = false; S.dlgReady = performance.now() + 280;
}
const CHEST_SVG = g => `<svg viewBox="0 0 92 80"><ellipse cx="46" cy="74" rx="38" ry="5" fill="rgba(0,0,0,.15)"/><path d="M8 34h76v34a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="${g ? '#f2b632' : '#a8643a'}"/><path d="M6 34L12 10h68l6 24z" fill="${g ? '#c98a12' : '#7a4526'}"/><rect x="20" y="34" width="8" height="40" fill="${g ? '#fff1a8' : '#e0b060'}"/><rect x="64" y="34" width="8" height="40" fill="${g ? '#fff1a8' : '#e0b060'}"/><rect x="10" y="28" width="72" height="8" rx="3" fill="${g ? '#fff6c8' : '#ffe9a8'}"/><circle cx="46" cy="16" r="5" fill="#fff"/><circle cx="30" cy="12" r="3" fill="#fff"/></svg>`;
const KEY_SVG = '<svg viewBox="0 0 92 80"><circle cx="28" cy="40" r="18" fill="none" stroke="#f2b632" stroke-width="9"/><rect x="42" y="35" width="40" height="10" rx="4" fill="#f2b632"/><rect x="66" y="43" width="7" height="14" rx="2" fill="#f2b632"/><rect x="76" y="43" width="6" height="10" rx="2" fill="#f2b632"/></svg>';
const STONE_SVG = '<svg viewBox="0 0 92 80"><circle cx="46" cy="42" r="30" fill="rgba(255,80,110,.2)"/><path d="M46 66C20 48 22 22 36 20c6-1 10 4 10 8 0-4 4-9 10-8 14 2 16 28-10 46z" fill="#ff4a6a"/><circle cx="38" cy="32" r="4" fill="#fff" opacity=".7"/></svg>';
function popup(icon, kick, title, desc, btn, cb) { S.mode = 'popup'; atkHeld = false; $('pIcon').innerHTML = icon; $('pKick').textContent = kick; $('pTitle').textContent = title; $('pDesc').textContent = desc; $('pOk').textContent = btn; $('pop').classList.add('show'); S.popCb = cb || null; S.popReady = performance.now() + 450; }
function closePop() { if (performance.now() < S.popReady) return; $('pop').classList.remove('show'); S.mode = 'play'; const cb = S.popCb; S.popCb = null; if (cb) cb(); }
function later(t, f) { timers.push({ t, f }); }

/* ================= combat ================= */
function nearestTarget(x, y, r) {
  let best = null, bd = r;
  for (const e of enemies) { if (e.dead) continue; const d = dist(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
  if (B && B.active && !B.beaten) { const d = dist(x, y, B.x, B.y) - B.r; if (d < bd) best = B; }
  return best;
}
function addMeter(v) { if (!S.friendsMet) return; S.meter = Math.min(100, S.meter + v * (S.up.bracelet ? 1.3 : 1)); }
function hitEnemy(e, d, ax, ay, kb) {
  if (e.elite) { kb *= .25; if (e.ai === 'beetle' && e.fdx != null && (-ax * e.fdx - ay * e.fdy) > .35 && d < 900) { d *= .3; if (Math.random() < .5) floatText(e.x, e.y, 90, 'Clank! Hit it from the side!', '#d8dde0'); } }
  e.hp -= d; e.flash = .12; e.kbt = .14; e.kx = ax * kb; e.ky = ay * kb; floatText(e.x, e.y, 52, Math.round(d)); burstW(e.x, e.y, 18, '#fff6c8', 4, 120); SFX.hit(); addMeter(d * .2);
  if (e.hp <= 0) { worryLift(e); ghosts.push({ e: { ...e, hp: e.max, flash: .12 }, t: .3 }); e.dead = true; e.resp = e.minion ? 1e9 : 45; burstW(e.x, e.y, 18, '#fff6c8', 14, 200); burstW(e.x, e.y, 18, Wd.REG[1 + Math.min(4, e.tier)]?.leaf || '#ffd76a', 8, 140, 'st'); gainXP(e.minion ? 4 : e.elite ? 60 + e.tier * 25 : 8 + e.tier * 6); if (e.elite) { e.resp = 1e9; for (let i = 0; i < 3; i++) pickups.push({ x: e.x + ran(-50, 50), y: e.y + ran(-50, 50), t: 0 }); toast(e.name + ' is calm again. The worry lifted.'); S.shake = 10; } else if (Math.random() < (easy() ? .45 : .22)) pickups.push({ x: e.x, y: e.y, t: 0 }); SFX.pop(); }
}
function hitBoss(d, fromFriend) {
  if (!B || B.beaten) return; if (B.mod) d = B.mod(d, fromFriend); if (B === BB && S.trial === 'kid' && !fromFriend) d *= [.2, .5, .8, 1][lanternsLit()]; B.hp -= d; B.flash = .1; floatText(B.x + ran(-40, 40), B.y, B.fh || (B.kind === 'king' ? 150 : 200), Math.round(d), fromFriend ? '#9affc8' : '#ffe27a'); burstW(B.x, B.y, ran(50, 140), '#fff6c8', 4, 140); SFX.hit();
  if (!fromFriend) addMeter(d / (B.max * .45) * 100);
  if (B.hp <= 0) { B.hp = 0; bossDefeated(); }
}
function gainXP(n) { S.xp += n * (easy() ? 1.5 : 1); while (S.xp >= xpNeed(S.lvl)) { S.xp -= xpNeed(S.lvl); S.lvl++; S.hp = Math.min(maxHp(), S.hp + 2); SFX.level(); toast('Level up! Now level ' + S.lvl); const L = lead(); burstW(L.x, L.y, 30, '#ffd24a', 20, 220, 'st'); } }
function heroAttack(h, mult, isLead) {
  const bs = BASE[h.id]; h.cd = bs.cd * (isLead ? 1 : 1.6); h.atkD = h.atk = ({ mom: .24, dad: .34, kid: .17 })[h.id];
  const tgt = nearestTarget(h.x, h.y, bs.ranged ? 470 : 170); let ax = h.dir[0], ay = h.dir[1];
  if (tgt) { const d = dist(h.x, h.y, tgt.x, tgt.y) || 1; ax = (tgt.x - h.x) / d; ay = (tgt.y - h.y) / d; h.f = (ax + ay) >= 0 ? 1 : -1; }
  else if (!isLead) return;
  const dmg = dmgFor(h.id) * mult, a0 = Math.atan2(ay, ax);
  if (bs.ranged) { shots.push({ x: h.x + Math.cos(a0) * 16, y: h.y + Math.sin(a0) * 16, vx: Math.cos(a0) * 620, vy: Math.sin(a0) * 620, life: .8, dmg, r: 12 * S.up.size, hit: new Set(), pierce: false, kind: 'spark', small: !isLead }); for (let i = 1; i < S.up.shots; i++) { const side = i % 2 ? 1 : -1, a = a0 + side * 1.6; shots.push({ x: h.x, y: h.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, life: 1.8, dmg: dmg * .85, r: 11 * S.up.size, hit: new Set(), pierce: false, kind: 'homing', side, age: 0, tg: tgt, small: !isLead }); } if (isLead) SFX.shot(); return; }
  const dad = h.id === 'dad', rad = (dad ? 95 : 72) * (S.up.size > 1 ? 1.12 : 1), full = dad && S.up.spin, arc = dad ? 1.3 : 1.05;
  slashes.push({ x: h.x, y: h.y, a: a0, arc: full ? Math.PI : arc, r: rad, life: dad ? .34 : .2, max: dad ? .34 : .2, col: dad ? '#a8d4ff' : '#ffe9a8', small: !isLead, glow: dad });
  let hits = 0; const fx = [];
  for (const e of enemies) { if (e.dead) continue; const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1; if (d > rad + 18) continue; let df = Math.atan2(dy, dx) - a0; df = Math.atan2(Math.sin(df), Math.cos(df)); if (full || Math.abs(df) <= arc || d < 34) { hitEnemy(e, dmg, dx / d, dy / d, dad ? 360 : 230); hits++; fx.push([e.x, e.y, 20]); } }
  if (B && B.active && !B.beaten) { const d = dist(h.x, h.y, B.x, B.y); if (d < rad + B.r) { hitBoss(dmg); hits++; fx.push([lerp(h.x, B.x, .7), lerp(h.y, B.y, .7), 60]); } }
  if (!dad && S.up.wave) shots.push({ x: h.x, y: h.y, vx: ax * 460, vy: ay * 460, life: .45, dmg: dmg * .7, r: 22, hit: new Set(), pierce: true, kind: 'wave', a: a0 });
  if (dad && hits) for (const [ex, ey, eh] of fx) { const sx = SX(ex, ey), sy = SY(ex, ey); part({ x: sx, y: sy - eh, life: .4, max: .4, s: 34, col: '#d8efff', k: 'fl' }); part({ x: sx, y: sy, life: .5, max: .5, s: isLead ? 60 : 40, col: '#bfe0ff', k: 'r' }); for (let i = 0; i < 7; i++) { const a = ran(0, TAU), v = ran(60, 200); part({ x: sx, y: sy - eh, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 50, g: -40, life: ran(.4, .8), max: .8, s: ran(2.5, 4.5), col: i % 2 ? '#ffffff' : '#bfe0ff', k: 'st' }); } }
  if (isLead) { if (hits) { S.hitstop = dad ? .075 : .045; S.shake = Math.max(S.shake, dad ? 5 : 2.5); } if (dad) { hits ? SFX.staffHit() : SFX.staff(); } else SFX.swing(); }
  else if (dad && hits && Math.random() < .5) SFX.staff();
}
function pickTarget(e, r) { let best = null, bd = 1e9; heroes.forEach((h, i) => { if (h.down > 0 || h.trap) return; const d = dist(e.x, e.y, h.x, h.y) * (i === S.leader ? .8 : 1); if (d < bd) { bd = d; best = h; } }); return bd < r ? best : null; }
function blocked(h) { floatText(h.x, h.y, 84, 'Blocked!', '#bfe0ff'); part({ x: SX(h.x, h.y), y: SY(h.x, h.y) - 34, life: .3, max: .3, s: 30, col: '#d8efff', k: 'r' }); tone(880, .08, 'triangle', .05, 0, 1.4); }
function hurtHero(h, sx, sy) {
  if (h === lead()) return hurt(sx, sy);
  if (h.inv > 0 || h.down > 0 || h.trap || S.cut || S.mode !== 'play') return;
  if (Math.random() < S.up.def) { blocked(h); h.inv = .6; return; }
  h.hp--; h.inv = 1; const d = dist(sx, sy, h.x, h.y) || 1; h.kx = (h.x - sx) / d * 380; h.ky = (h.y - sy) / d * 380; h.kbt = .15; burstW(h.x, h.y, 26, '#ff6b6b', 8); tone(300, .2, 'sawtooth', .04, 0, .5);
  if (h.hp <= 0) { h.hp = 0; h.down = easy() ? 5 : 12; h.revT = 0; toast(`${h.p.name} needs a minute. Stand next to ${PRON[h.id][0]} to help ${PRON[h.id][0]} up.`); }
}
function revive(h, auto) { h.down = 0; h.revT = 0; h.hp = auto ? 1 : Math.ceil(compMax() / 2); h.inv = 1.2; heartsFx(h.x, h.y, 5); SFX.heal(); toast(auto ? `${h.p.name} is back on ${PRON[h.id][1]} feet.` : 'A hug! ' + h.p.name + ' is back up.'); }
function hurt(sx, sy) {
  const L = lead(); if (S.inv > 0 || S.dashT > 0 || S.mode !== 'play' || S.cut) return;
  if (Math.random() < S.up.def) { blocked(L); S.inv = Math.max(S.inv, .6); return; }
  S.hp--; S.inv = S.up.inv; const d = dist(sx, sy, L.x, L.y) || 1; L.kx = (L.x - sx) / d * 420; L.ky = (L.y - sy) / d * 420; L.kbt = .16; S.shake = 8; SFX.hurt(); burstW(L.x, L.y, 26, '#ff6b6b', 10); addMeter(6);
  if (S.hp <= 0) faint();
}
function faint() {
  S.mode = 'faint'; atkHeld = false; const inBoss = B && B.active;
  $('fade').textContent = inBoss ? (S.diff === 'easy' ? 'The boss keeps its scratches. Rest up and try again!' : 'Rest up, team. The boss healed too. You can do it!') : 'Whew! The family rests by the campfire...'; $('fade').classList.add('on');
  setTimeout(() => {
    placeParty(Wd.CAMPS[S.cp]); S.hp = maxHp(); S.inv = 1.5;
    if (B && B.active) { endTrial(); S.askPrompt = false; if (S.diff !== 'easy') Wd.LANTERNS.forEach(l => l.lit = false); B.active = false; B.wind = 0; B.pend = null; B.hop = 0; Object.assign(B, B.home); if (S.diff !== 'easy') B.hp = B.max; S.askFn = null; if (B.reset) B.reset(); tele = []; eShots = []; enemies = enemies.filter(e => !e.minion); }
    snapCam(); $('fade').classList.remove('on'); S.mode = 'play'; toast('Hearts refilled. You can do it!');
  }, 2300);
}
function dash() { if (S.dashCd > 0 || S.cut) return; const L = lead(); S.dashT = .2; S.dashCd = .55; S.inv = Math.max(S.inv, .28); SFX.dash(); burstW(L.x, L.y, 6, '#ffffff', 8, 90); }
function switchLeader() { if (S.cut) return; if (S.trial) { toast(({ kid: 'This trial is ' + S.kid + "'s to face.", mom: 'Mom has to face this one... for now.', dad: 'Dad has to face this one... for now.' })[S.trial]); return; } { const n1 = (S.leader + 1) % 3, n2 = (S.leader + 2) % 3; if (heroes[n1].down > 0 && heroes[n2].down > 0) { toast('Help Mom and Dad up first!'.replace('Mom and Dad', heroes.filter((h, i) => i !== S.leader).map(h => h.p.name).join(' and '))); return; } if (heroes[n1].down > 0) S.leader = n1; } S.leader = (S.leader + 1) % 3; const L = lead(); burstW(L.x, L.y, 30, L.p.col, 14, 150); toast(L.p.name + ' leads! ' + ({ mom: 'Sparkle Shot', dad: 'Staff Sweep', kid: 'Brave Blade' })[L.id]); SFX.pop(); }

/* ================= friends ================= */
const SUMMON = {
  scott: { D: 10, hit: 5.2, bg: '20,16,48', card: ['SCOTT', 'Public Defender · Summon: Gavel of Justice'], lines: [[1.4, 3, 'Your Honor... I OBJECT.'], [3.1, 4.9, '...to every rotten thing this bully has ever done.'], [6.4, 8.8, 'Case closed. Pro bono.']], big: 'ORDER IN THE COURT!!' },
  etan: { D: 8.5, hit: 5.6, bg: '52,26,10', card: ['ETAN', 'Chef · Poet · Landlord · Summon: Bisque of Doom'], lines: [[6.2, 8, 'Bon appétit.']], poem: ['Oh, broth.', 'Oh, bubbling green.', 'You are the saddest soup', 'this forest has ever seen.'] },
  mark: { D: 8.5, hit: 5.8, bg: '10,18,44', card: ['MARK', 'Doctor · Poet · Summon: Surgical Sonnet'], lines: [[1.2, 2.2, 'Hold still.'], [6.3, 8.2, 'Clean incision. Lovely meter.']], poem: ['This will not hurt a bit,', 'or maybe just a smidge.', 'A little rhyme, a little cut,', 'then off you go. Goodbye!'] },
  sean: { D: 8, hit: 5.4, bg: '4,4,8', card: ['SEAN', 'Inclusion Expert · Assassin · Summon: Everyone Is Invited'], lines: [[1.4, 2.8, '...you never saw me.'], [6, 7.8, 'Everyone is welcome here. Except you.']] },
};
function callFriend() {
  if (!S.friendsMet || S.meter < 100 || summon || S.cut) return;
  const f = FRIENDS[S.nextFriend % 4]; S.nextFriend++; S.meter = 0; if (S.trial === 'kid') S.trialFriend = PEOPLE[f.id].name; startSummon(f, null);
}
function startSummon(f, special) {
  const L = lead(); let tx = L.x + 200 * L.dir[0], ty = L.y + 200 * L.dir[1], tgt = null;
  if (special === 'log') { tx = Wd.HEDGE_X; ty = Wd.LOG_Y; }
  else if (B && B.active && !B.beaten) { tgt = B; tx = B.x; ty = B.y; }
  else { const e = nearestTarget(L.x, L.y, 700); if (e) { tgt = e; tx = e.x; ty = e.y; } }
  summon = { f, def: SUMMON[f.id], t: 0, tx, ty, tgt, applied: false, special, cues: new Set(), seen: !!S.seen[f.id] };
  S.mode = 'summon'; atkHeld = false; for (const k in K) K[k] = false; SFX.poof(); save();
}
function cue(s, at, key, fn) { if (s.t >= at && !s.cues.has(key)) { s.cues.add(key); fn(); } }
function applySummon(s) {
  const L = lead(); S.shake = s.f.id === 'scott' ? 34 : 18;
  if (s.special === 'log') { S.logGone = true; burstW(Wd.HEDGE_X, Wd.LOG_Y, 20, '#a8743e', 50, 360); return; }
  if (B && B.active && !B.beaten) hitBoss(B.max * .25, true);
  for (const e of enemies) if (!e.dead && dist(e.x, e.y, s.tx, s.ty) < 650) hitEnemy(e, 999, 0, 0, 0);
  S.hp = Math.min(maxHp(), S.hp + 3); heartsFx(L.x, L.y, 10);
}
function skipSummon() { const s = summon; if (!s || !s.seen) return; if (s.t < s.def.hit) s.t = s.def.hit - .05; else s.t = Math.max(s.t, s.def.D - .7); }
function updSummon(dt) {
  const s = summon; if (!s) return; s.t += dt; const id = s.f.id;
  if (id === 'scott') { cue(s, 1.1, 'a', SFX.gold); cue(s, 2.6, 'b', () => tone(55, 2.6, 'sawtooth', .08, 0, .7)); cue(s, 3.6, 'c', () => tone(70, 1.4, 'sine', .14, 0, .6)); cue(s, 6.2, 'd', SFX.level); }
  if (id === 'etan') { for (let i = 0; i < 4; i++) cue(s, 1.6 + i * .8, 'p' + i, () => tone(520 + i * 60, .5, 'sine', .05)); cue(s, 4.8, 'l', SFX.slurp); cue(s, 6.3, 'e', SFX.heal); }
  if (id === 'mark') { for (let i = 0; i < 4; i++) cue(s, 2.3 + i * .75, 'p' + i, SFX.carve); cue(s, 6.3, 'e', SFX.heal); }
  if (id === 'sean') { for (let i = 0; i < 6; i++) cue(s, 2.9 + i * .38, 'k' + i, SFX.knives); cue(s, 6.2, 'e', SFX.heal); }
  if (!s.applied && s.t >= s.def.hit) { s.applied = true; ({ scott: SFX.gavel, etan: SFX.splash, mark: SFX.carve, sean: SFX.boom })[id](); if (id === 'scott') { SFX.boom(); tone(40, 1.5, 'sine', .3, 0, .5); } applySummon(s); }
  if (s.t >= s.def.D) { S.seen[id] = true; save(); const sp = s.special; summon = null; S.mode = 'play'; if (sp === 'log') afterLog(); }
}
function afterLog() { save(); say(T.AFTER_LOG, () => { S.cut = false; }); }
const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - (1 - x) * (1 - x) * (1 - x);
function bubble(x, y, text, size) { ctx.font = `600 ${size}px Fredoka, sans-serif`; const w = Math.min(view.W - 30, ctx.measureText(text).width + 34); ctx.fillStyle = 'rgba(255,248,231,.97)'; rr(x - w / 2, y - size * 1.1, w, size * 2.2, size); poly([x - 10, y + size * 1.05, x + 10, y + size * 1.05, x - 18, y + size * 2]); txt(text, x, y, size, '#2b2a26', 'center', 600); }
function drawSummonCine() {
  const s = summon, d = s.def, { W, H, SC } = view, t = s.t, id = s.f.id, k = Math.min(W, H) / 210;
  const a = Math.min(clamp(t / .8, 0, 1), clamp((d.D - t) / .8, 0, 1));
  const tx = (SX(s.tx, s.ty) - cam.x) * SC + W / 2, ty = (SY(s.tx, s.ty) - cam.y) * SC + H / 2 - 50 * SC;
  ctx.fillStyle = `rgba(${d.bg},${(id === 'sean' ? .9 : .66) * a})`; ctx.fillRect(0, 0, W, H);
  const fx = W * (W < 640 ? .26 : .22), fy = H * .86;
  // backdrops
  if (id === 'scott') {
    if (t > 3.4 && t < 5.2 && Math.sin(t * 37) > .85) { ctx.fillStyle = 'rgba(220,220,255,.25)'; ctx.fillRect(0, 0, W, H); }
    const rise = ease((t - 1) / 1.6) * a; ctx.fillStyle = `rgba(236,228,210,${.9 * a})`;
    for (const off of [-1.5, -.75, .75, 1.5]) { const cx = tx + off * H * .28, h = H * .62 * rise; ctx.fillRect(cx - 18, H - h, 36, h); ctx.fillRect(cx - 26, H - h - 10, 52, 12); ctx.fillStyle = `rgba(200,190,170,${.9 * a})`; ctx.fillRect(cx + 6, H - h, 6, h); ctx.fillStyle = `rgba(236,228,210,${.9 * a})`; }
  } else if (id === 'etan') {
    ctx.fillStyle = `rgba(255,170,80,${.12 * a})`; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) { const sx = fx + 70 * k / 3 + Math.sin(t + i) * 30, sy = fy - 80 - ((t * 60 + i * 40) % 260); ctx.fillStyle = `rgba(240,240,240,${.18 * a})`; circ(sx, sy, 14 + i); }
  } else if (id === 'mark') {
    for (let i = 0; i < 70; i++) { const hx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, hy = Math.abs(Math.sin(i * 78.233) * 12345.678) % 1, sx = hx * W, sy = hy * H * .8; ctx.fillStyle = `rgba(255,255,230,${(.3 + .5 * Math.abs(Math.sin(t * 2 + i))) * a})`; circ(sx, sy, 1.3 + (i % 3) * .5); }
  }
  // the friend, large
  if (id !== 'sean' || t > 5.3) {
    const enter = ease((t - .5) / 1) , px = id === 'sean' ? tx + 90 * SC : fx, py = id === 'sean' ? ty + 60 * SC : fy + (1 - enter) * 120;
    const atk = id === 'scott' ? (t > 4.6 && t < 5.2 ? .2 - (t - 4.6) * .33 : 0) : (id === 'mark' && t > 2.2 && t < 5 ? (Math.sin(t * 6) > 0 ? .1 : 0) : (id === 'etan' && t > 4.8 && t < 5.6 ? .15 : 0));
    drawPerson(PEOPLE[id], px, py, id === 'sean' ? -1 : 1, t * 2, false, atk, { scale: id === 'sean' ? 2.6 * SC : k / 1.2, alpha: a });
  } else if (t > 1 && t < 5.3) { for (let i = 0; i < 2; i++) { const ex = W * (.2 + .6 * ((Math.floor(t * 1.3) * 0.37 + i * .07) % 1)), ey = H * (.3 + .4 * ((Math.floor(t * 1.3) * 0.61) % 1)); ctx.fillStyle = `rgba(255,255,255,${.9 * a})`; ell(ex, ey, 6, 2); ell(ex + 22, ey, 6, 2); } }
  // effects
  if (id === 'scott' && t > 2.4) {
    const fall = t < 4.6 ? 0 : ease((t - 4.6) / .6), lift = t > 6 ? ease((t - 6) / 1.2) : 0, gs = H * .0032;
    const gx = tx, gy = ty - H * .62 * (1 - fall) - H * .5 * lift + Math.sin(t * 2) * 6 * (1 - fall);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(gx, gy); ctx.rotate(-.55 * (1 - fall) + Math.sin(t * 1.6) * .05); ctx.scale(gs, gs);
    ctx.fillStyle = '#6b4022'; rr(-12, -40, 24, 230, 10); ctx.fillStyle = '#7a4a26'; rr(-110, -120, 220, 100, 22); ctx.fillStyle = '#9a6032'; rr(-110, -120, 220, 26, 14); ctx.fillStyle = '#d9a83a'; rr(-110, -88, 22, 36, 6); rr(88, -88, 22, 36, 6);
    ctx.restore();
    if (t > 5.2 && t < 5.8) { ctx.fillStyle = `rgba(255,255,255,${1 - (t - 5.2) / .6})`; ctx.fillRect(0, 0, W, H); }
    if (t > 5.2 && t < 7.4) { const r = (t - 5.2) * H * .7; ctx.strokeStyle = `rgba(255,226,122,${Math.max(0, 1 - (t - 5.2) / 2.2) * a})`; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(tx, ty + 40 * SC, r, r * .4, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(tx, ty + 40 * SC, r * .6, r * .24, 0, 0, TAU); ctx.stroke(); }
    if (t > 5.2 && t < 8) { const p = ease((t - 5.2) / .4); ctx.save(); ctx.translate(W / 2, H * .3); ctx.scale(p, p); txt(s.special === 'log' ? 'ORDER IN THE FOREST!!' : d.big, 0, 0, Math.min(64, W / 11), '#fff1a8', 'center', 700, 10); ctx.restore(); }
  }
  if (id === 'etan') {
    const cx = fx + 70 * k / 2.4, cy = fy - 10; ctx.globalAlpha = a; ctx.fillStyle = '#1e1c1c'; ell(cx, cy - 26 * k / 3, 40 * k / 3, 30 * k / 3); ctx.fillStyle = '#7ee05a'; ell(cx, cy - 46 * k / 3, 34 * k / 3, 9 * k / 3); for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(200,255,170,.8)'; circ(cx - 20 * k / 3 + i * 13 * k / 3, cy - 48 * k / 3 - Math.abs(Math.sin(t * 5 + i)) * 10, 4 + (i % 2) * 2); } ctx.globalAlpha = 1;
    d.poem.forEach((ln, i) => { const st = 1.6 + i * .8; if (t > st && t < 5.4) { ctx.globalAlpha = clamp((t - st) / .4, 0, 1) * a; txt(ln, W * .62, H * .22 + i * 38, Math.min(30, W / 22), '#ffe4b8', 'center', 500, 6); ctx.globalAlpha = 1; } });
    if (t > 4.8 && t < 6.2) { const p = ease((t - 4.8) / .8); ctx.strokeStyle = `rgba(130,255,90,${.85 * a})`; ctx.lineWidth = 26 * SC; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy - 60 * k / 3); ctx.quadraticCurveTo((cx + tx) / 2, H * .05, cx + (tx - cx) * p, (cy - 60 * k / 3) + (ty - cy + 60 * k / 3) * p); ctx.stroke(); }
    if (t > 5.6 && t < 8) { ctx.fillStyle = `rgba(140,255,90,${.4 * a})`; ell(tx, ty + 50 * SC, 170 * SC, 60 * SC); for (let i = 0; i < 8; i++) { ctx.fillStyle = `rgba(210,255,180,${.8 * a})`; circ(tx - 120 * SC + i * 34 * SC, ty + 46 * SC - Math.abs(Math.sin(t * 6 + i)) * 20, 6); } }
  }
  if (id === 'mark') {
    d.poem.forEach((ln, i) => { const st = 2.3 + i * .75; if (t > st && t < 5.8) { const n = Math.floor(clamp((t - st) / .6, 0, 1) * ln.length), fly = t > 5.2 ? ease((t - 5.2) / .6) : 0, lx = lerp(W * .6, tx, fly), ly = lerp(H * .2 + i * 40, ty, fly); ctx.globalAlpha = a * (1 - fly * .6); ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 14; txt(ln.slice(0, n), lx, ly, Math.min(30, W / 22), '#ffe9a0', 'center', 500, 0); ctx.shadowBlur = 0; ctx.globalAlpha = 1; } });
    if (t > 5.8 && t < 7) { const p = 1 - (t - 5.8) / 1.2; ctx.strokeStyle = `rgba(255,230,120,${p * a})`; ctx.lineWidth = 10; ctx.lineCap = 'round'; const r = 130 * SC; ctx.beginPath(); ctx.moveTo(tx - r, ty - r); ctx.lineTo(tx + r, ty + r); ctx.moveTo(tx + r, ty - r); ctx.lineTo(tx - r, ty + r); ctx.stroke(); }
  }
  if (id === 'sean' && t > 2.8 && t < 5.6) {
    ctx.strokeStyle = `rgba(235,240,245,${.9 * a})`; ctx.lineWidth = 3; for (let i = 0; i < 26; i++) { const ang = i * 2.4 + Math.floor(t * 8), p = ((t * 2.2 + i * .13) % 1), r = Math.max(W, H) * (1 - p), x = tx + Math.cos(ang) * r, y = ty + Math.sin(ang) * r * .6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * 40, y + Math.sin(ang) * 24); ctx.stroke(); }
    if (Math.sin(t * 30) > .6) { ctx.strokeStyle = `rgba(255,255,255,${.7 * a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, H * ((t * 3) % 1)); ctx.lineTo(W, H * ((t * 3 + .3) % 1)); ctx.stroke(); }
    if (t > 5.3 && t < 5.6) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(0, 0, W, H); }
  }
  // name card
  if (t > .4 && t < 3.2) { const ca = Math.min(clamp((t - .4) / .4, 0, 1), clamp((3.2 - t) / .4, 0, 1)) * a, cx = W / 2, cy = Math.max(H * .14, H * .1 + 48) + (W < 640 ? 40 : 0); ctx.globalAlpha = ca; ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(cx - Math.min(W - 30, 460) / 2, cy - 40, Math.min(W - 30, 460), 84, 18); txt(d.card[0], cx, cy - 8, Math.min(46, W / 10), '#fff8e7', 'center', 700, 0); txt(d.card[1], cx, cy + 28, Math.min(16, W / 28), '#f2d38a', 'center', 500, 0); ctx.globalAlpha = 1; }
  // lines
  for (const [st, en, text] of d.lines) if (t > st && t < en) { let line = text; if (s.special === 'log') line = st < 2 ? 'Your Honor... this LOG is in CONTEMPT.' : st < 4 ? '...of trail.' : 'Case closed.'; const bx = id === 'sean' && t > 5.3 ? tx + 90 * SC : fx + 20, by = id === 'sean' && t > 5.3 ? ty - 175 * SC : fy - 64 * k / 1.2 - 40; bubble(clamp(bx, 160, W - 160), Math.max(90, by), line, Math.min(20, W / 26)); }
  // results
  if (t > d.hit + .6 && t < d.D - .4 && s.special !== 'log') { const ra = clamp((t - d.hit - .6) / .4, 0, 1) * a; ctx.globalAlpha = ra; if (B && (B.active || B.beaten) && s.tgt === B) txt('-25%', id === 'sean' ? tx - 170 * SC : tx, id === 'sean' ? ty + 30 * SC : ty - 120 * SC, Math.min(54, W / 12), '#ffe27a', 'center', 700, 8); txt('+3 hearts', W / 2, H * .72, Math.min(30, W / 18), '#ff9aaa', 'center', 700, 6); ctx.globalAlpha = 1; }
  // letterbox
  const bh = H * .1 * a; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
  if (s.seen && t < d.D - 1) txt(isTouch ? 'Tap to skip' : 'Space to skip', W - 16, H - bh / 2, 13, 'rgba(255,255,255,.7)', 'right', 500, 0);
}

/* ================= bosses ================= */
function makeBoss(kind) {
  if (kind === 'king') return { kind, name: 'King Blorpus the Thirtieth', lvl: 30, x: W1.KING.x + 40, y: W1.KING.y, home: { x: W1.KING.x + 40, y: W1.KING.y }, r: 70, max: 900, hp: 900, active: false, beaten: false, phase: 1, cd: 2, wind: 0, pend: null, flash: 0, t: 0, ht: 14, hop: 0, stun: 0, pat: 0 };
  return { kind, name: 'Brambleroot, Guardian of the Gate', lvl: 99, x: W1.ARENA.cx + 120, y: W1.ARENA.cy, home: { x: W1.ARENA.cx + 120, y: W1.ARENA.cy }, r: 85, max: 1700, hp: 1700, active: false, beaten: false, phase: 1, cd: 2, wind: 0, pend: null, flash: 0, t: 0, ht: 13, stun: 0, pat: 0 };
}
/* ================= the family's struggles ================= */
function drawWorry(e, sx, sy) {
  const w = WORRY[e.worry]; if (!w) return; const t = S.t + e.hx * .01;
  if (e.worry === 'dread') { C.fillStyle = `rgba(${w.col},.26)`; ell(sx - 16, sy - 36, 20, 42 + Math.sin(t * 2) * 4); C.fillStyle = 'rgba(240,225,255,.65)'; circ(sx - 22, sy - 60, 1.7); circ(sx - 12, sy - 60, 1.7); return; }
  C.fillStyle = `rgba(${w.col},.16)`; ell(sx, sy - 12, 32, 14); const n = e.worry === 'buzz' ? 2 : 3;
  for (let i = 0; i < n; i++) { const a = t * 2 + i * TAU / n, ox = Math.cos(a) * 22, oy = Math.sin(a) * 9 - 42;
    if (e.worry === 'buzz') { C.fillStyle = 'rgba(26,28,36,.9)'; rr(sx + ox - 3, sy + oy - 5, 6, 10, 1.5); C.fillStyle = 'rgba(166,212,255,.95)'; rr(sx + ox - 2.2, sy + oy - 4.2, 4.4, 7.4, 1); C.fillStyle = '#e04040'; circ(sx + ox + 3, sy + oy - 5, 1.7); }
    else { C.save(); C.translate(sx + ox, sy + oy); C.rotate(Math.sin(a) * .4); C.fillStyle = '#f4ecd8'; C.fillRect(-4, -5, 8, 10); C.fillStyle = 'rgba(90,70,50,.6)'; for (let k = 0; k < 3; k++) C.fillRect(-3, -3 + k * 3, 6, .8); C.restore(); } }
}
function worryLift(e) { const w = WORRY[e.worry]; if (!w || Math.random() > .3) return; part({ x: SX(e.x, e.y), y: SY(e.x, e.y) - 74, vy: -26, life: 1.7, max: 1.7, k: 't', text: w.words[Math.floor(Math.random() * w.words.length)], col: w.tcol }); }
function collectMemory(m) {
  S.mems.push(m.id); save(); SFX.heal(); burstW(m.x, m.y, 20, '#fff6c8', 16, 160, 'st');
  say(T.MEM[m.id].lines, () => toast('Memory found. Read it in the Family Journal.'));
}
function openJournal() {
  const L = $('jList'); L.textContent = '';
  const add = (title, body, found) => { const li = document.createElement('li'); const h = document.createElement('strong'); h.textContent = found ? title : '???'; const p = document.createElement('span'); p.textContent = found ? body : body; li.append(h, p); if (!found) li.className = 'locked'; L.append(li); };
  const who = { kid: S.kid, dad: 'Dad', mom: 'Mom' };
  Saga.allMems(S.maxCh).forEach(m => { const f = S.mems.includes(m.id); add(T.MEM[m.id].title.replace(/\{kid\}/g, S.kid), f ? T.MEM[m.id].reflect.replace(/\{kid\}/g, S.kid) : `A memory of ${who[m.who]} is hidden somewhere in ${m.where}.`, f); });
  add(T.TRIAL.mom.title, S.kingBeaten ? T.TRIAL.mom.reflect : 'Revealed after a trial.', S.kingBeaten);
  add(T.TRIAL.kid.title, S.hasKey ? T.TRIAL.kid.reflect.replace(/\{kid\}/g, S.kid) : 'Revealed after a trial.', S.hasKey);
  for (const [t, r, f] of Saga.trialPages()) add(t, f ? r.replace(/\{kid\}/g, S.kid) : 'Revealed after a trial.', f);
  $('pause').classList.remove('show'); $('journal').classList.add('show');
}
function startTrial(kind) {
  S.trial = kind; S.trialFriend = null; const trap = kind === 'mom' ? [1, 2] : [0, 1]; S.leader = kind === 'mom' ? 0 : 2;
  const spots = kind === 'mom' ? [[Wd.KING.x - 230, Wd.KING.y - 270], [Wd.KING.x - 230, Wd.KING.y + 270]] : [[Wd.ARENA.x0 + 40, Wd.ARENA.cy - 270], [Wd.ARENA.x0 + 40, Wd.ARENA.cy + 270]];
  trap.forEach((i, k) => { const h = heroes[i]; h.trap = kind === 'mom' ? 'jelly' : 'roots'; h.x = spots[k][0]; h.y = spots[k][1]; h.moving = false; h.f = 1; burstW(h.x, h.y, 30, kind === 'mom' ? '#a8e07a' : '#7a5a3a', 14, 160); });
}
function endTrial() { S.trial = null; heroes.forEach(h => { if (h.trap) burstW(h.x, h.y, 30, h.trap === 'jelly' ? '#a8e07a' : '#7a5a3a', 18, 200); h.trap = null; }); }
function askHelp() {
  if (S.askFn) { const f = S.askFn; S.askFn = null; S.askPrompt = false; f(); return; }
  S.askPrompt = false; S.helpAsked = true; S.momHelped = true; endTrial(); SFX.heal(); if (B) B.stun = 99; save();
  say(T.KING_HELP, () => { if (B) B.stun = 0; });
}
const lanternsLit = () => Wd.LANTERNS.filter(l => l.lit).length;
const fearScale = () => S.trial === 'kid' || (B === BB && !BB.beaten && BB.active) ? 1 + .42 * (1 - lanternsLit() / 3) : 1;
let KB = null, BB = null;
function bossDefeated() {
  B.beaten = true; B.active = false; tele = []; eShots = []; S.shake = 22; SFX.roar(); burstW(B.x, B.y, 100, '#ffd24a', 40, 320, 'st'); burstW(B.x, B.y, 100, '#ffffff', 30, 260);
  enemies = enemies.filter(e => !e.minion); const friend = S.trialFriend; endTrial();
  if (B.onDefeat) { later(1.3, B.onDefeat); return; }
  if (B.kind === 'king') {
    S.kingBeaten = true; rebuildUp(); S.hp = maxHp();
    later(1.2, () => say(T.KING_WIN, () => { save(); popup(CHEST_SVG(false), 'Trial complete!', "King's Jelly", 'Wobbly and delicious. Your family gets one more heart. A new page appeared in the Family Journal.', 'Squishy!'); }));
  } else {
    later(1.4, () => say(T.BR_WIN(friend), () => {
      SFX.key(); popup(KEY_SVG, 'Trial complete!', 'You got the Golden Key!', 'It opens the castle gate. Golden chests have appeared all over the forest, too!', 'Next!', () => {
        popup(STONE_SVG, 'Heart Stone 1 of 3', 'A Heart Stone!', 'It glows warm in your hands. Somewhere, an old door is waiting for three of these.', 'Open the gate!', () => { S.hasKey = true; S.gateOpen = true; S.stones = Math.max(S.stones, 1); save(); toast('The castle gate is open! A new page appeared in the Family Journal.'); });
      });
    }));
  }
}
function bossTriggers() {
  const L = lead();
  if (!S.kingBeaten && !KB.active && dist(L.x, L.y, Wd.KING.x, Wd.KING.y) < 430) {
    B = KB; B.active = true; B.cd = 2.4; B.choreT = 3; SFX.roar(); S.shake = 10;
    if (!S.momHelped) startTrial('mom');
    if (!S.kingMet) { S.kingMet = true; say(T.KING_INTRO); }
    else say(T.KING_AGAIN(S.momHelped));
  }
  if (S.logGone && !S.hasKey && !BB.active && !BB.beaten && L.x > Wd.ARENA.x0 + 40 && L.y > Wd.ARENA.y0 - 150 && L.y < Wd.ARENA.y1 + 150) {
    B = BB; B.active = true; B.cd = 2.6; if (S.up.horn && S.friendsMet) S.meter = 100; SFX.roar(); S.shake = 10; startTrial('kid');
    if (!S.brambleMet) { S.brambleMet = true; say(T.BR_INTRO(S.kid)); }
    else say(T.BR_AGAIN);
  }
}
function updBoss(dt) {
  if (!B || !B.active || B.beaten) return; const L = lead();
  B.t += dt; B.flash = Math.max(0, B.flash - dt); B.stun = Math.max(0, (B.stun || 0) - dt);
  if (B.upd) { B.ht = (B.ht || 12) - dt; if (B.ht <= 0) { B.ht = 12; if (S.hp < maxHp()) pickups.push({ x: B.home.x + ran(-240, 240), y: B.home.y + ran(-240, 240), t: 0 }); } if (B.stun <= 0) B.upd(dt, L); return; }
  const hpf = B.hp / B.max, ph = B.kind === 'king' ? (hpf < .5 ? 2 : 1) : (hpf < .33 ? 3 : hpf < .66 ? 2 : 1);
  if (ph !== B.phase) { B.phase = ph; SFX.roar(); S.shake = 14; toast(B.kind === 'king' ? 'King Blorpus is wobbling with rage!' : ph === 2 ? 'Brambleroot is getting grumpy!' : 'Brambleroot is giving it everything!'); B.cd = 1.2; }
  B.ht -= dt; if (B.ht <= 0) { B.ht = 13; if (S.hp < maxHp()) pickups.push({ x: B.home.x + ran(-260, 260), y: B.home.y + ran(-260, 260), t: 0 }); }
  if (B.stun > 0) return;
  if (B.kind === 'king') {
    if (S.trial === 'mom') { B.choreT -= dt; if (B.choreT <= 0) { B.choreT = (S.askPrompt ? 1.6 : 3.2) * (easy() ? 1.5 : 1); if (enemies.filter(e => e.minion && !e.dead).length < (easy() ? 3 : 5)) { const e = mkEnemy({ x: B.x + ran(-120, 120), y: B.y + ran(-120, 120), type: 'slime', tier: 1, minion: true, worry: 'weight' }); e.max = e.hp = 24; enemies.push(e); burstW(e.x, e.y, 10, '#ffe4b8', 8, 120); } }
      if (!S.askPrompt && B.hp < B.max * (easy() ? .8 : .65)) { S.askPrompt = true; B.stun = 99; say(T.KING_ASK(isTouch), () => { if (B) B.stun = 0; }); } }
    if (B.hop > 0) { B.hop += dt / B.hopT; const k = Math.min(1, B.hop); B.x = lerp(B.hx0, B.hx1, k); B.y = lerp(B.hy0, B.hy1, k); if (B.hop >= 1) { B.hop = 0; S.shake = 14; SFX.boom(); part({ x: SX(B.x, B.y), y: SY(B.x, B.y), life: .5, max: .5, s: 140, col: '#9ae06a', k: 'r' }); if (dist(L.x, L.y, B.x, B.y) < 140) hurt(B.x, B.y); const n = 6 + B.phase * 2; for (let i = 0; i < n; i++) { const a = i / n * TAU; eShots.push({ x: B.x, y: B.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, life: 2.2, r: 14, sp: 0, kind: 'goo' }); } } return; }
    const dx = L.x - B.x, dy = L.y - B.y, d = Math.hypot(dx, dy) || 1; if (d > 120) { B.x += dx / d * 50 * dt; B.y += dy / d * 50 * dt; }
    if (d < B.r + 10) hurt(B.x, B.y);
    B.cd -= dt;
    if (B.cd <= 0) {
      const seq = B.phase === 1 ? ['jump', 'jump', 'spawn'] : ['jump', 'spawn', 'jump', 'jump']; const a = seq[B.pat++ % seq.length];
      if (a === 'jump') { const tx = clamp(L.x, Wd.KING.x - 380, Wd.BRIDGE.x - 180), ty = clamp(L.y, Wd.KING.y - 380, Wd.KING.y + 380); B.hx0 = B.x; B.hy0 = B.y; B.hx1 = tx; B.hy1 = ty; B.hopT = B.phase === 2 ? .85 : 1.05; B.hop = .001; tele.push({ type: 'circle', x: tx, y: ty, r: 140, t: 0, max: B.hopT, silent: true }); B.cd = B.phase === 2 ? 1.5 : 2.1; }
      else { const alive = enemies.filter(e => e.minion && !e.dead).length; for (let i = 0; i < Math.min(2, 6 - alive); i++) { const e = mkEnemy({ x: B.x + ran(-90, 90), y: B.y + ran(-90, 90), type: 'slime', tier: 1, minion: true, worry: 'weight' }); e.max = e.hp = 28; enemies.push(e); burstW(e.x, e.y, 10, '#9ae06a', 10, 140); } B.cd = 1.6; }
    }
    return;
  }
  // Brambleroot
  const dx = L.x - B.x, dy = L.y - B.y, d = Math.hypot(dx, dy) || 1;
  if (B.wind <= 0 && d > 170) { const sp = 30 + B.phase * 12; B.x += dx / d * sp * dt; B.y += dy / d * sp * dt; }
  B.x = clamp(B.x, Wd.ARENA.x0 + 90, Wd.ARENA.x1 - 60); B.y = clamp(B.y, Wd.ARENA.y0 + 60, Wd.ARENA.y1 - 60);
  if (d < B.r * fearScale() + 12) hurt(B.x, B.y);
  if (B.wind > 0) { B.wind -= dt; if (B.wind <= 0 && B.pend === 'acorns') { B.pend = null; const n = 8 + B.phase * 2, off = ran(0, TAU), sp = 190 + B.phase * 35; for (let i = 0; i < n; i++) { const a = off + i * TAU / n; eShots.push({ x: B.x + Math.cos(a) * 60, y: B.y + Math.sin(a) * 60, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 3.4, r: 14, sp: ran(0, TAU), kind: 'acorn' }); } SFX.swing(); } }
  B.cd -= dt;
  if (B.cd <= 0 && B.wind <= 0) {
    const seq = B.phase === 1 ? ['slam', 'acorns'] : B.phase === 2 ? ['slam', 'acorns', 'roots'] : ['roots', 'slam2', 'acorns', 'slam2'], a = seq[B.pat++ % seq.length];
    if (a === 'slam' || a === 'slam2') { for (let i = 0; i < (a === 'slam2' ? 2 : 1); i++) tele.push({ type: 'circle', x: L.x + (i ? ran(-150, 150) : 0), y: L.y + (i ? ran(-150, 150) : 0), r: 125, t: 0, max: 1.1 - B.phase * .08 }); B.wind = .5; B.pend = null; }
    else if (a === 'acorns') { B.wind = .75; B.pend = 'acorns'; }
    else { const a0 = Math.atan2(L.y - B.y, L.x - B.x); for (const o of [-.4, 0, .4]) tele.push({ type: 'line', x: B.x, y: B.y, a: a0 + o, len: 650, w: 46, t: 0, max: 1.05 }); B.wind = .6; B.pend = null; }
    B.cd = [0, 2.3, 1.95, 1.55][B.phase];
  }
}

/* ================= story triggers ================= */
function storyTriggers(dt) {
  const L = lead(); S.msgCd = Math.max(0, S.msgCd - dt);
  // glimpses: Esper is always far ahead, seen for a moment in the distance
  glim.forEach((g, i) => {
    if (g.state === 'wait' && L.x > g.x0) {
      g.state = 'run'; g.t = 0; g.x = L.x + GLIMPSE_AHEAD; g.y = Wd.pathY(g.x); SFX.bark(); S.glimpse.push(gKey(i)); save();
      if (S.ch !== 1) Saga.glimpse(i);
      else if (i === 1) later(.8, () => { if (S.mode === 'play') say(T.GLIMPSE1); });
      else toast(T.GLIMPSE_TOASTS[i]);
    }
    if (g.state === 'run') { g.t += dt; g.x += 380 * dt; g.y = Wd.pathY(g.x); if (g.t > 1.9) g.state = 'gone'; }
  });
  // memories
  for (const m of Wd.MEMS) if (!S.mems.includes(m.id) && dist(L.x, L.y, m.x, m.y) < 55 && !S.cut) { collectMemory(m); return; }
  if (S.ch !== 1) { Saga.triggers(dt); return; }
  // lanterns (Soren's trial)
  if (S.trial === 'kid') for (const l of Wd.LANTERNS) if (!l.lit && dist(L.x, L.y, l.x, l.y) < 75) { l.lit = true; S.shake = 6; SFX.fire(); burstW(l.x, l.y, 50, '#ffd27a', 24, 200, 'st'); const n = lanternsLit(); toast(T.LANTERN[n - 1]); later(1.2, () => toast(n < 3 ? 'Brambleroot shrinks back from the light!' : 'All three lanterns! The shadow is gone. Brambleroot is just an old tree now!')); }
  // cabin friends
  if (!S.friendsMet && dist(L.x, L.y, 3600, 1560) < 300) {
    S.friendsMet = true; S.cut = true;
    say(T.CABIN, () => { S.cut = false; S.meter = 100; save(); });
  }
  // the log
  if (!S.logGone && dist(L.x, L.y, Wd.HEDGE_X - 60, Wd.LOG_Y) < 320) {
    if (!S.friendsMet) { if (S.msgCd <= 0) { toast('A giant log blocks the trail. Maybe the folks at the cabin can help!'); S.msgCd = 6; } }
    else if (!summon && !S.cut) {
      S.cut = true; startSummon(FRIENDS[0], 'log');
    }
  }
  bossTriggers();
  // castle door rescue
  if (S.gateOpen && !S.rescued && !S.cut && dist(L.x, L.y, Wd.CASTLE.x0 - 40, Wd.GATE_Y) < 260) rescueScene();
  // portal (after chapter)
  // secret door
  if (dist(L.x, L.y, Wd.DOOR.x, Wd.DOOR.y) < 360 && !S.cut) {
    if (!S.doorSeen) { S.doorSeen = true; save(); say(T.DOOR(S.stones)); }
    else if (S.stones >= 3 && !S.post.secret) Saga.secret();
    else if (S.msgCd <= 0) { toast(S.post.secret ? 'The old door stands open. It is quiet inside now.' : `The door needs three Heart Stones (${S.stones}/3).`); S.msgCd = 6; }
  }
}
function rescueScene() {
  S.cut = true; S.doorOpen = true; SFX.key(); S.shake = 6;
  Object.assign(dog, { x: Wd.CASTLE.x0 - 10, y: Wd.GATE_Y, mode: 'run', t: 0, alpha: 1 });
  later(.6, () => SFX.bark());
}
function updDog(dt) {
  if (dog.mode === 'hidden' || dog.mode === 'gone') return; dog.w += dt * 10; dog.moving = false; dog.hop = 0; const L = lead();
  const go = (tx, ty, sp) => { const dx = tx - dog.x, dy = ty - dog.y, d = Math.hypot(dx, dy); if (d < 8) return true; const s = Math.min(d, sp * dt); dog.x += dx / d * s; dog.y += dy / d * s; dog.moving = true; dog.f = (dx + dy) >= 0 ? 1 : -1; return false; };
  if (dog.mode === 'run') { if (go(L.x + 40, L.y + 10, 360) || dist(dog.x, dog.y, L.x, L.y) < 70) { dog.mode = 'zoom'; dog.t = 0; dog.a = 0; SFX.bark(); } }
  else if (dog.mode === 'zoom') {
    dog.t += dt; dog.a += dt * 6; dog.x = L.x + Math.cos(dog.a) * 110; dog.y = L.y + Math.sin(dog.a) * 110; dog.moving = true; dog.f = (-Math.sin(dog.a) + Math.cos(dog.a)) >= 0 ? 1 : -1; if (Math.random() < dt * 8) heartsFx(dog.x, dog.y, 1);
    if (dog.t > 2.6) {
      dog.mode = 'still'; const D = heroes[1]; dog.x = D.x + 50; dog.y = D.y + 20; dog.f = -1;
      say(T.RESCUE, () => {
        S.cut = true; SFX.whine(); S.portalOpening = true;
        later(1.8, () => { dog.mode = 'toPortal'; SFX.bark(); });
      });
    }
  }
  else if (dog.mode === 'toPortal') { if (go(Wd.PORTAL.x - 60, Wd.PORTAL.y - 30, 300)) { dog.mode = 'look'; dog.f = -1; dog.t = 0; SFX.bark(); say(T.PORTAL, () => { dog.mode = 'jump'; dog.t = 0; S.cut = true; }); } }
  else if (dog.mode === 'jump') { dog.t += dt; go(Wd.PORTAL.x, Wd.PORTAL.y, 260); dog.alpha = Math.max(0, 1 - dog.t / .8); dog.hop = Math.sin(Math.min(1, dog.t / .8) * Math.PI) * 30; if (dog.t > .9) { dog.mode = 'gone'; burst(SX(Wd.PORTAL.x, Wd.PORTAL.y), SY(Wd.PORTAL.x, Wd.PORTAL.y) - 80, '#c9a8ff', 30, 220, 'st'); SFX.poof(); later(1.2, chapterEnd); } }
}
function chapterEnd() { if (S.ch === 1) { S.rescued = true; S.chapterDone = true; S.cp = 6; } else S.sg[S.ch].done = true; S.cut = false; S.maxCh = Math.max(S.maxCh, Math.min(LAST, S.ch + 1)); save(); const e = Saga.endCard(S.ch); showEnd(`Chapter ${S.ch} complete`, e[0], e[1].replace(/\{kid\}/g, S.kid), S.ch < LAST ? 'On to Chapter ' + (S.ch + 1) : null); }

/* ================= chests, pickups, camps ================= */
function openChest(c) {
  c.open = true; S.open.push(c.id); const L = lead();
  if (S.ch !== 1) { const k = c.gold ? 'cg' : 'cx', list = Saga.rewards(S.ch, c.gold), n = S[k][S.ch] = (S[k][S.ch] || 0) + 1, r = list[Math.min(n, list.length) - 1]; rebuildUp(); autoOutfit(); S.hp = Math.min(maxHp(), S.hp + 1); (c.gold ? SFX.gold : SFX.chest)(); burstW(c.x, c.y, 30, c.gold ? '#ffd24a' : '#ffe27a', 22, 220, 'st'); save(); popup(CHEST_SVG(c.gold), (c.gold ? 'Golden chest ' : 'Treasure chest ') + n + ' of ' + list.length, 'You found ' + r[0] + '!', r[1], 'Awesome!'); return; }
  if (c.gold) { const r = GOLD_R[S.nG++]; rebuildUp(); autoOutfit(); S.hp = Math.min(maxHp(), S.hp + 1); SFX.gold(); S.shake = 6; burstW(c.x, c.y, 30, '#ffd24a', 30, 260, 'st'); save(); popup(CHEST_SVG(true), 'Golden chest ' + S.nG + ' of 10', r[0], r[1], 'Amazing!', () => { if (S.nG === 10) toast('Every golden chest found! True treasure hunters!'); }); }
  else { const r = WOOD_R[S.nW++]; rebuildUp(); autoOutfit(); S.hp = Math.min(maxHp(), S.hp + 1); SFX.chest(); burstW(c.x, c.y, 30, '#ffe27a', 18, 200, 'st'); save(); popup(CHEST_SVG(false), 'Treasure chest ' + S.nW + ' of 14', 'You found ' + r[0].replace('{kid}', S.kid) + '!', r[1].replace(/\{kid\}/g, S.kid), 'Awesome!'); }
}
function autoOutfit() { const o = S.up.outfits; if (o.length && o[o.length - 1] > S.outfit) S.outfit = o[o.length - 1]; }

/* ================= companions ================= */
function updCompanion(h, dt, slot) {
  const L = lead(); h.cd = Math.max(0, h.cd - dt); h.atk = Math.max(0, h.atk - dt); h.inv = Math.max(0, (h.inv || 0) - dt);
  if (h.down > 0) { h.moving = false; h.down -= dt; if (h.down <= 0) { revive(h, true); return; } if (dist(h.x, h.y, L.x, L.y) < 80) { h.revT += dt; if (h.revT > 1) revive(h, false); } else h.revT = Math.max(0, h.revT - dt); return; }
  if (h.trap) { h.moving = false; h.f = 1; return; }
  if (h.phone > 0) { h.phone -= dt; h.moving = false; return; }
  if (h.kbt > 0) { h.kbt -= dt; h.x += h.kx * dt; h.y += h.ky * dt; Wd.collide(h, 13, S); return; }
  const dL = dist(h.x, h.y, L.x, L.y);
  if (dL > 1100) { h.x = L.x - L.dir[0] * 60 + ran(-20, 20); h.y = L.y - L.dir[1] * 60 + ran(-20, 20); return; }
  let tgt = null; const bs = BASE[h.id];
  if (!S.cut && dL < 520) { if (B && B.active && !B.beaten && dist(L.x, L.y, B.x, B.y) < 800) tgt = B; else { let bd = bs.ranged ? 400 : 260; for (const e of enemies) { if (e.dead) continue; const d = dist(h.x, h.y, e.x, e.y); if (d < bd && (dist(L.x, L.y, e.x, e.y) < 340 || d < 120)) { bd = d; tgt = e; } } } }
  let tx, ty, sp = 230 * S.up.speed;
  if (tgt) { const d = dist(h.x, h.y, tgt.x, tgt.y), want = bs.ranged ? 280 : (tgt.r || 18) + 46; if (d > want) { tx = tgt.x; ty = tgt.y; } else { tx = h.x; ty = h.y; if (h.cd <= 0) heroAttack(h, .4, false); h.f = ((tgt.x - h.x) + (tgt.y - h.y)) >= 0 ? 1 : -1; } }
  else { const px = -L.dir[1], py = L.dir[0], side = slot ? 1 : -1; tx = L.x - L.dir[0] * 70 + px * 55 * side; ty = L.y - L.dir[1] * 70 + py * 55 * side; if (dist(h.x, h.y, tx, ty) < 30) { tx = h.x; ty = h.y; } }
  if (dL > 420) sp *= 1.6;
  const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy); h.moving = d > 4;
  if (h.moving) { const s = Math.min(d, sp * dt); h.x += dx / d * s; h.y += dy / d * s; if (!tgt) h.f = (dx + dy) >= 0 ? 1 : -1; h.dir = [dx / d, dy / d]; h.w += dt * 11; }
  Wd.collide(h, 13, S);
}

/* ================= input ================= */
const K = {}; let atkHeld = false; const joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
const isAtk = c => c === 'Space' || c === 'KeyJ' || c === 'KeyK' || c === 'Enter';
addEventListener('keydown', e => {
  const c = e.code; if (document.activeElement === $('kidName')) { if (c === 'Enter') $('bNew').click(); return; }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
  if (S.mode === 'dialog') { if (!e.repeat && isAtk(c) && performance.now() > S.dlgReady) nextLine(); return; }
  if (S.mode === 'popup') { if (!e.repeat && isAtk(c)) closePop(); return; }
  if (S.mode === 'summon') { if (!e.repeat && isAtk(c)) skipSummon(); return; }
  if (S.mode === 'end') { if (!e.repeat && isAtk(c)) ($('bNext').hidden ? $('bKeep') : $('bNext')).click(); return; }
  if (S.mode === 'pause') { if (c === 'Escape' || c === 'KeyP') resume(); return; }
  if (S.mode !== 'play') return;
  K[c] = true; if (e.repeat) { if (isAtk(c)) atkHeld = true; return; }
  if (isAtk(c)) atkHeld = true;
  if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyL') dash();
  if (c === 'Tab' || c === 'KeyQ') switchLeader();
  if (c === 'KeyF' || c === 'KeyE') { if (S.askPrompt) askHelp(); else callFriend(); }
  if (c === 'Escape' || c === 'KeyP') pause();
});
addEventListener('keyup', e => { K[e.code] = false; if (isAtk(e.code)) atkHeld = false; });
addEventListener('blur', () => { for (const k in K) K[k] = false; atkHeld = false; pause(); });
function pause() { if (S.mode !== 'play') return; S.mode = 'pause'; diffLabel(); $('bOutfit').textContent = 'Outfit: ' + OUTFITS[S.outfit].name; $('bOutfit').hidden = S.up.outfits.length < 2; $('pause').classList.add('show'); }
function resume() { $('pause').classList.remove('show'); $('journal').classList.remove('show'); S.mode = 'play'; }
$('dlg').addEventListener('click', () => { if (performance.now() > S.dlgReady) nextLine(); });
$('pOk').addEventListener('click', closePop);
$('cv').addEventListener('pointerdown', () => { if (S.mode === 'dialog') { if (performance.now() > S.dlgReady) nextLine(); } else if (S.mode === 'summon') skipSummon(); });
let diffSel = 'easy';
document.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => { diffSel = b.dataset.diff; document.querySelectorAll('[data-diff]').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
$('bNew').addEventListener('click', () => startGame(null));
$('bCont').addEventListener('click', () => startGame(loadSave()));
$('bRes').addEventListener('click', resume);
$('bJournal').addEventListener('click', openJournal);
$('bJClose').addEventListener('click', () => { $('journal').classList.remove('show'); $('pause').classList.add('show'); });
$('bSnd').addEventListener('click', () => { setMuted(!audio.muted); syncSnd(); });
const bDiff = document.createElement('button'); bDiff.className = 'big alt'; $('bSnd').before(bDiff);
const diffLabel = () => { bDiff.textContent = 'Difficulty: ' + (easy() ? 'Easy' : 'Normal'); };
bDiff.addEventListener('click', () => { S.diff = easy() ? 'normal' : 'easy'; rebuildUp(); S.hp = Math.min(maxHp(), S.hp + (easy() ? 2 : 0)); spawnEnemies(); diffLabel(); save(); });
$('bOutfit').addEventListener('click', () => { const o = S.up.outfits, i = o.indexOf(S.outfit); S.outfit = o[(i + 1) % o.length]; $('bOutfit').textContent = 'Outfit: ' + OUTFITS[S.outfit].name; save(); });
$('bQuit').addEventListener('click', () => { $('pause').classList.remove('show'); $('touch').hidden = true; S.mode = 'title'; $('bCont').hidden = !loadSave(); $('title').classList.add('show'); });
$('bNext').addEventListener('click', () => { $('end').classList.remove('show'); goChapter(S.ch + 1); });
$('bKeep').addEventListener('click', () => { $('end').classList.remove('show'); S.mode = 'play'; toast('Golden chests and secrets are still out there!'); });
$('bPause').addEventListener('click', () => { if (S.mode === 'pause') resume(); else pause(); });
$('bMute').addEventListener('click', () => { initAudio(); setMuted(!audio.muted); syncSnd(); });
function syncSnd() { $('sndWave').setAttribute('display', audio.muted ? 'none' : 'inline'); $('sndX').setAttribute('display', audio.muted ? 'inline' : 'none'); $('bSnd').textContent = 'Sound: ' + (audio.muted ? 'off' : 'on'); }
{
  const z = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
  z.addEventListener('pointerdown', e => { if (S.mode === 'summon') { skipSummon(); return; } if (S.mode === 'dialog') { if (performance.now() > S.dlgReady) nextLine(); return; } joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; try { z.setPointerCapture(e.pointerId); } catch (_) { } base.style.display = 'block'; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; knob.style.transform = ''; });
  z.addEventListener('pointermove', e => { if (e.pointerId !== joy.id) return; let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), m = 48; if (d > m) { dx *= m / d; dy *= m / d; } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
  const end = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; base.style.display = 'none'; };
  z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
  const ta = $('tAtk'); ta.addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'dialog') { if (performance.now() > S.dlgReady) nextLine(); return; } atkHeld = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => ta.addEventListener(n, () => atkHeld = false));
  $('tDash').addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'play') dash(); });
  $('tSwitch').addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'play') switchLeader(); });
  $('tFriend').addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'play') { if (S.askPrompt) askHelp(); else callFriend(); } });
}
const isTouch = matchMedia('(pointer:coarse)').matches;
addEventListener('touchstart', () => { if (S.mode !== 'title' && !S.pro) $('touch').hidden = false; }, { passive: true });
if (isTouch) $('keyHint').textContent = 'Drag on the left side to walk. Buttons on the right attack, dash, switch heroes and call friends.';

/* ================= prologue: Saturday at home ================= */
const skipBtn = document.createElement('button'); skipBtn.textContent = 'Skip intro'; skipBtn.hidden = true;
skipBtn.style.cssText = 'position:fixed;left:14px;top:14px;z-index:30;border:0;border-radius:999px;padding:8px 16px;font:600 14px Fredoka,sans-serif;background:rgba(255,248,231,.85);color:#4a4234;cursor:pointer';
document.body.append(skipBtn); skipBtn.addEventListener('click', () => { if (S.pro) endPrologue(); });
function proScene(scene) { S.pro = { scene, t: 0 }; S.cue = {}; }
function startPrologue() {
  proScene('kitchen'); skipBtn.hidden = false; if (isTouch) $('touch').hidden = true;
  say(T.PRO_KITCHEN, () => { proScene('yard'); say(T.PRO_YARD, () => { proScene('warp'); S.mode = 'prologue'; SFX.poof(); tone(220, 2.4, 'sine', .08, 0, 4); tone(330, 2.4, 'triangle', .04, .2, 3); }); });
}
function endPrologue() {
  S.pro = null; skipBtn.hidden = true; S.dq = []; S.dcb = null; $('dlg').hidden = true; S.mode = 'play'; S.cut = true; S.flash = 1; if (isTouch) $('touch').hidden = false; placeParty(Wd.CAMPS[0]); snapCam(); SFX.heal();
  later(.9, () => say(T.PRO_WAKE(isTouch), () => { S.cut = false; S.zone = -1; }));
}
// Scenes are drawn on a 320 x 200 stage, fitted to the screen.
function drawPrologue(dt) {
  const { W, H } = view, P = S.pro, t = P.t, cue = n => S.cue[n] != null ? S.t - S.cue[n] : -1; ctx.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  const u = Math.min(W / (W < H ? 262 : 320), (H - 96) / 200), ox = (W - 320 * u) / 2, oy = (H - 96 - 200 * u) * .45, stage = () => ctx.setTransform(view.DPR * u, 0, 0, view.DPR * u, ox * view.DPR, oy * view.DPR);
  const who = (id, x, y, f, o = {}) => drawPerson(PEOPLE[id], x, y, f, o.w || 0, o.mv || 0, 0, { scale: 1 / 1.15, plain: true, item: o.item || 'none', phone: o.phone });
  const grad = (y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  if (P.scene === 'kitchen') {
    const fl = oy + 128 * u; ctx.fillStyle = grad(0, fl, '#f1e2c6', '#e4cfaa'); ctx.fillRect(0, 0, W, fl); ctx.fillStyle = grad(fl, H, '#b98a58', '#9a6e42'); ctx.fillRect(0, fl, W, H - fl);
    stage();
    ctx.fillStyle = 'rgba(70,44,22,.16)'; for (let i = 0; i < 9; i++) ctx.fillRect(-400, 128 + i * i * 1.6 + i * 5, 1200, .8); ctx.fillStyle = '#c9a877'; ctx.fillRect(-400, 124, 1200, 4);
    // window, with the morning coming in
    ctx.fillStyle = '#fff7e0'; rr(118, 16, 84, 74, 3); ctx.fillStyle = grad(20, 86, '#bfe2f6', '#e4f3f4'); rr(122, 20, 76, 66, 2); ctx.fillStyle = '#8fbf6a'; ctx.beginPath(); ctx.ellipse(160, 90, 46, 16, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#6fa456'; circ(186, 70, 9); ctx.fillStyle = '#fff7e0'; ctx.fillRect(158.5, 20, 3, 66); ctx.fillRect(122, 51, 76, 3); rr(114, 86, 92, 5, 2);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,226,160,.13)'; poly([122, 20, 198, 20, 262, 200, 96, 200]); ctx.globalCompositeOperation = 'source-over';
    // back door
    const dT = cue('door'), open = dT >= 0; ctx.fillStyle = '#6e4a2e'; rr(12, 30, 40, 98, 2);
    if (open) { ctx.fillStyle = grad(34, 126, '#cfe8f4', '#a8d48a'); rr(15, 33, 34, 95, 1); ctx.fillStyle = '#7d5636'; poly([49, 33, 62, 40, 62, 134, 49, 128]); } else { ctx.fillStyle = '#845a38'; rr(15, 33, 34, 93, 1); ctx.fillStyle = '#6e4a2e'; rr(19, 38, 26, 36, 1); rr(19, 80, 26, 40, 1); ctx.fillStyle = '#d8b25a'; circ(45, 82, 1.8); }
    // the laundry mountain
    ctx.fillStyle = '#8a6240'; ctx.fillRect(60, 122, 3, 34); ctx.fillRect(104, 122, 3, 34); ctx.fillStyle = '#a57a50'; rr(56, 117, 56, 6, 2);
    [['#7fa8c8', 0], ['#e8dcc8', 1], ['#c86a5a', 2], ['#9ab87a', 3]].forEach(([c, i]) => { ctx.fillStyle = c; rr(62, 112 - i * 4.4, 20, 4.4, 1.5); }); [['#d8a8b8', 0], ['#6a7a9a', 1]].forEach(([c, i]) => { ctx.fillStyle = c; rr(86, 112 - i * 4.4, 18, 4.4, 1.5); });
    ctx.fillStyle = '#c9a66a'; poly([26, 148, 60, 148, 56, 170, 30, 170]); ctx.strokeStyle = 'rgba(110,80,40,.5)'; ctx.lineWidth = .8; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(30 + i * 6.4, 149); ctx.lineTo(32 + i * 5.6, 169); ctx.stroke(); }
    for (const [x, y, r, c] of [[34, 144, 8, '#e8dcc8'], [46, 140, 10, '#7fa8c8'], [54, 146, 7, '#c86a5a'], [40, 134, 8, '#e0c060'], [48, 129, 6, '#9ab87a'], [43, 124, 4.5, '#d8a8b8']]) { ctx.fillStyle = c; ell(x, y, r, r * .72); }
    who('mom', 122, 160, -1, { item: 'hanger' });
    // table and burritos
    ctx.fillStyle = '#7a5230'; ctx.fillRect(150, 146, 3.4, 30); ctx.fillRect(208, 146, 3.4, 30); ctx.fillStyle = '#93663e'; rr(144, 140, 74, 6, 2);
    ctx.fillStyle = '#f4f1e8'; ell(181, 139.5, 17, 3.6); for (const [x, y, r] of [[172, 135.6, -.12], [188, 135, .1], [180, 129.6, .02]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(1.35, 1.35); ctx.fillStyle = '#d9dee2'; rr(-9, -2.6, 13, 5.2, 2.4); ctx.fillStyle = '#e9c88a'; rr(2, -2.6, 7, 5.2, 2.4); ctx.fillStyle = '#c8823a'; ell(8.4, 0, 1, 1.9); ctx.restore(); }
    // couch, with Dad in it
    ctx.fillStyle = '#4f7385'; rr(232, 104, 80, 50, 8); who('dad', 268, 160, -1, { phone: !P.epi });
    ctx.fillStyle = '#638a9c'; rr(228, 142, 88, 26, 7); ctx.fillStyle = '#44677a'; rr(224, 124, 14, 46, 6); rr(306, 124, 14, 46, 6); ctx.fillStyle = '#f4f1e8'; ell(296, 141, 7, 1.8); ctx.fillStyle = '#d9dee2'; rr(291, 137, 9, 3.6, 1.8);
    who('kid', 172, 182, 1, { item: 'toysword' });
    if (!open) { const sT = cue('shake'); drawDog(206 + (sT >= 0 && sT < 1.1 ? Math.sin(sT * 46) * 1.4 : 0), 183, -1, t * 8, false, 1, sT >= 0 && sT < 1.1 ? Math.abs(Math.sin(sT * 9)) * 3 : 0, null, .8); }
    else if (dT < .9) { const k = dT / .9; drawDog(lerp(206, 44, k), lerp(183, 136, k), -1, S.t * 14, true, 1 - k * k, Math.sin(k * Math.PI) * 6, null, .8 - k * .25); }
  } else if (P.scene === 'yard') {
    const hz = oy + 98 * u; ctx.fillStyle = grad(0, hz, '#8fc4e6', '#dbeef4'); ctx.fillRect(0, 0, W, hz); ctx.fillStyle = grad(hz, H, '#86b562', '#5f9448'); ctx.fillRect(0, hz, W, H - hz);
    stage();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, r] of [[70, 26, 12], [84, 22, 15], [100, 27, 11], [236, 16, 10], [250, 13, 13]]) ell(x + Math.sin(t * .1) * 4, y, r * 1.5, r * .6);
    ctx.fillStyle = '#c9a877'; for (let i = -12; i < 34; i++) rr(i * 15, 62, 13, 40, 1.5); ctx.fillStyle = 'rgba(90,60,30,.25)'; ctx.fillRect(-200, 72, 800, 2); ctx.fillRect(-200, 92, 800, 2);
    ctx.fillStyle = 'rgba(40,80,30,.16)'; for (let i = 0; i < 46; i++) ell((i * 97) % 520 - 100, 106 + ((i * 53) % 110), 8, 1.6);
    // the old Wd.hedge and its glowing gap
    const gx = 262, gy = 88, pulse = .5 + .5 * Math.sin(t * 3), jT = cue('jump');
    for (const [x, y, r, c] of [[196, 80, 22, '#3a6830'], [222, 70, 26, '#2f5c2a'], [250, 62, 22, '#356430'], [282, 64, 26, '#2f5c2a'], [310, 72, 24, '#3a6830'], [338, 78, 24, '#356430'], [364, 80, 24, '#2f5c2a'], [208, 92, 16, '#447a3a'], [300, 94, 18, '#447a3a'], [330, 96, 18, '#3a6830']]) { ctx.fillStyle = c; circ(x, y, r); }
    ctx.fillStyle = '#1c3a1c'; ell(gx, gy + 6, 11, 16);
    ctx.globalCompositeOperation = 'lighter'; { const r = 34 + pulse * 6 + (jT >= 0 ? Math.max(0, 1 - jT) * 40 : 0), g = ctx.createRadialGradient(gx, gy + 4, 2, gx, gy + 4, r); g.addColorStop(0, 'rgba(255,250,214,.95)'); g.addColorStop(.4, `rgba(190,170,255,${.4 + .2 * pulse})`); g.addColorStop(1, 'rgba(190,170,255,0)'); ctx.fillStyle = g; ell(gx, gy + 4, r * .7, r); for (let i = 0; i < 7; i++) { const a = t * 1.4 + i * .9, rr2 = 10 + (i * 5 + t * 14) % 26; ctx.fillStyle = 'rgba(255,244,200,.8)'; star(gx + Math.cos(a) * rr2 * .6, gy + 4 + Math.sin(a) * rr2, 1.6); } } ctx.globalCompositeOperation = 'source-over';
    // the house, a tree
    ctx.fillStyle = '#e6d6b6'; ctx.fillRect(-400, 4, 448, 118); ctx.fillStyle = '#d2c09c'; for (let i = 0; i < 9; i++) ctx.fillRect(-400, 14 + i * 12, 448, .8); ctx.fillStyle = '#6e4a2e'; rr(10, 52, 30, 70, 2); ctx.fillStyle = grad(56, 120, '#f3e4c8', '#b98a58'); rr(13, 55, 24, 67, 1); ctx.fillStyle = '#b9b2a2'; rr(4, 120, 44, 5, 1.5);
    ctx.fillStyle = '#5f4128'; ctx.fillRect(108, 54, 6, 62); for (const [x, y, r, c] of [[111, 40, 22, '#4f8640'], [94, 50, 15, '#5a9448'], [128, 50, 16, '#467a3a'], [111, 26, 14, '#5a9448']]) { ctx.fillStyle = c; circ(x, y, r); }
    if (jT < 0) drawDog(gx - 22, gy + 30, 1, t * 8, false, 1, 0, null, .66);
    else if (jT < .5) { const k = jT / .5; drawDog(lerp(gx - 22, gx, k), lerp(gy + 30, gy + 14, k), 1, S.t * 16, true, 1 - k, Math.sin(k * Math.PI) * 16, null, .66 * (1 - k * .5)); }
    const pr = Math.min(1, t / 5.5), e = 1 - (1 - pr) ** 2, mvg = pr < 1 ? 1 : 0;
    who('mom', lerp(60, 168, e), 150, 1, { item: 'hanger', mv: mvg, w: t * 10 }); who('dad', lerp(30, 138, e), 166, 1, { item: cue('broom') >= 0 ? 'broom' : 'none', mv: mvg, w: t * 10 + 1 }); who('kid', lerp(84, 196, e), 174, 1, { item: 'toysword', mv: mvg, w: t * 11 });
  } else {
    ctx.fillStyle = '#0c0a1e'; ctx.fillRect(0, 0, W, H); const k = Math.min(W, H) / 250;
    for (let i = 16; i >= 0; i--) { const r = ((i * 56 + t * 300) % 900), a = t * 2 + i; ctx.strokeStyle = `hsla(${(i * 25 + t * 120) % 360},80%,68%,${.55 * (1 - r / 900)})`; ctx.lineWidth = 3 + 6 * (r / 900); ctx.beginPath(); ctx.ellipse(W / 2, H / 2, r * .8 + 10, r * .5 + 6, a * .2, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 40; i++) { const a = i * 2.4 + t * (1 + (i % 3) * .4), r = ((i * 37 + t * 220) % 700); ctx.fillStyle = `rgba(255,244,210,${.8 * (1 - r / 700)})`; star(W / 2 + Math.cos(a) * r * .8, H / 2 + Math.sin(a) * r * .5, 2 + (i % 3)); }
    [['mom', -1], ['dad', 0], ['kid', 1]].forEach(([id, i]) => { ctx.save(); ctx.translate(W / 2 + Math.cos(t * 2 + i * 2.1) * 90 * k / 1.6, H / 2 + Math.sin(t * 2 + i * 2.1) * 50 * k / 1.6 + 30); ctx.rotate(t * 2 + i); drawPerson(PEOPLE[id], 0, 20 * k, 1, 0, 0, 0, { scale: k / 2, plain: true, item: 'none' }); ctx.restore(); });
    if (t > 2) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, (t - 2) / .5)})`; ctx.fillRect(0, 0, W, H); }
    if (t > 2.6) { endPrologue(); return; }
  }
  ctx.setTransform(view.DPR, 0, 0, view.DPR, 0, 0);
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,0,.34)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (t < .6 && P.scene !== 'warp') { ctx.fillStyle = `rgba(16,12,8,${1 - t / .6})`; ctx.fillRect(0, 0, W, H); }
}
function startGame(sv) {
  initAudio(); syncSnd();
  const kid = ($('kidName').value || '').replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 12) || 'Soren';
  $('title').classList.remove('show'); initRun(sv, kid, diffSel); KB = makeBoss('king'); BB = makeBoss('bramble'); if (S.kingBeaten) KB.beaten = true; if (S.hasKey) BB.beaten = true;
  S.mode = 'play'; if (isTouch) $('touch').hidden = false;
  if (!sv) { save(); startPrologue(); }
  else toast('Welcome back! Follow the paw prints.');
}

/* ================= update ================= */
function update(dt) {
  for (const t of timers) t.t -= dt; const due = timers.filter(t => t.t <= 0); timers = timers.filter(t => t.t > 0); for (const t of due) t.f();
  if (S.portalOpening) S.portal = Math.min(1, S.portal + dt * .8);
  updDog(dt);
  if (S.mode !== 'play') return;
  const L = lead();
  let ix = 0, iy = 0; if (!S.cut) { if (K.ArrowLeft || K.KeyA) ix--; if (K.ArrowRight || K.KeyD) ix++; if (K.ArrowUp || K.KeyW) iy--; if (K.ArrowDown || K.KeyS) iy++; ix += joy.x; iy += joy.y; }
  const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
  const mm = Math.min(1, m); let [wx, wy] = scrToWorldDir(ix, iy); const wl = Math.hypot(wx, wy); if (wl > 0) { wx /= wl; wy /= wl; }
  const vfix = 1 + .55 * Math.abs(m ? iy / Math.max(m, 1e-3) : 0);
  const spd = (L.id === 'kid' ? 270 : 250) * S.up.speed * vfix;
  if (mm > .15) { L.dir = [wx, wy]; if (Math.abs(ix) > .1) L.f = ix < 0 ? -1 : 1; }
  let vx = wx * spd * mm, vy = wy * spd * mm;
  if (S.dashT > 0) { S.dashT -= dt; vx = L.dir[0] * 250 * S.up.speed * S.up.dash * 1.3; vy = L.dir[1] * 250 * S.up.speed * S.up.dash * 1.3; if (Math.random() < dt * 40) part({ x: SX(L.x, L.y) + ran(-8, 8), y: SY(L.x, L.y) - ran(4, 30), life: .4, max: .4, s: S.up.stars ? 5 : 3, col: S.up.stars ? '#ffe27a' : '#ffffff', k: S.up.stars ? 'st' : 's' }); }
  if (S.dashT > 0 && Math.random() < dt * 26) part({ x: SX(L.x, L.y), y: SY(L.x, L.y), life: .2, max: .2, k: 'gh', id: S.leader, f: L.f, w: L.w });
  if (L.kbt > 0) { L.kbt -= dt; vx = L.kx; vy = L.ky; }
  if (S.dashT > 0 || L.kbt > 0) { L.svx = vx; L.svy = vy; } else { const k = 1 - Math.exp(-dt * (mm > .15 ? 20 : 14)); L.svx += (vx - L.svx) * k; L.svy += (vy - L.svy) * k; vx = L.svx; vy = L.svy; }
  L.x += vx * dt; L.y += vy * dt; Wd.collide(L, 14, S);
  if (B && B.active && !B.beaten) { if (B.kind === 'king') { L.x = clamp(L.x, Wd.KING.x - 470, Wd.BRIDGE.x - 170); } else { const A = B.arena || Wd.ARENA; L.x = clamp(L.x, A.x0, A.x1); L.y = clamp(L.y, A.y0, A.y1); } }
  L.moving = Math.hypot(vx, vy) > 45; if (L.moving) L.w += dt * (S.dashT > 0 ? 20 : 11);
  S.inv = Math.max(0, S.inv - dt); S.dashCd = Math.max(0, S.dashCd - dt); L.cd = Math.max(0, L.cd - dt); L.atk = Math.max(0, L.atk - dt);
  if (atkHeld && L.cd <= 0 && !S.cut) heroAttack(L, 1, true);
  let slot = 0; heroes.forEach((h, i) => { if (i !== S.leader) updCompanion(h, dt, slot++); });
  { const D = heroes[1]; if (S.leader !== 1 && !S.cut && !S.trial && !(B && B.active) && !D.phone) { S.phoneT -= dt; if (S.phoneT <= 0) { if (enemies.some(e => !e.dead && dist(e.x, e.y, D.x, D.y) < 450)) S.phoneT = 4; else { D.phone = 2; S.phoneT = ran(70, 110); S.phoneN++; tone(1500, .07, 'sine', .03); later(.18, () => tone(1500, .07, 'sine', .03)); if (S.phoneN === 1 || S.phoneN === 4) toast(S.phoneN === 1 ? "Dad's phone buzzes. He reads it as he walks." : 'Dad catches up, putting his phone away.'); } } } }
  // campfires
  for (const c of Wd.CAMPS) { if (S.ch === 1 && c.i === 6 && !S.gateOpen) continue; if (c.i !== S.cp && dist(L.x, L.y, c.x, c.y) < 85) { S.cp = c.i; S.hp = maxHp(); heroes.forEach(h => { h.hp = compMax(); h.down = 0; }); toast('Campfire! Hearts refilled and game saved.'); SFX.fire(); burst(SX(c.x, c.y), SY(c.x, c.y) - 20, '#ffb14a', 14, 160); { const ct = S.ch === 1 ? T.CAMP[c.i] : Saga.campText(c.i), ck = gKey(c.i); if (ct && !S.campSeen.includes(ck)) { S.campSeen.push(ck); later(.9, () => { if (S.mode === 'play' && !S.cut) say(ct); }); } } save(); } }
  for (const c of chests) { if (c.open || (c.gold && !goldOk())) continue; if (dist(L.x, L.y, c.x, c.y) < 52) { openChest(c); return; } }
  for (const p of pickups) { p.t += dt; if (dist(L.x, L.y, p.x, p.y) < 42) { p.got = true; S.hp = Math.min(maxHp(), S.hp + 1); SFX.pop(); floatText(L.x, L.y, 64, '+1 heart', '#ff8fa0'); } }
  pickups = pickups.filter(p => !p.got && p.t < 25);
  S.hopT = Math.max(0, S.hopT - dt); Saga.tick(dt);
  if (S.maxCh > 1 && !S.cut && !(B && B.active)) { const w = wayPos(), d = dist(L.x, L.y, w.x, w.y); if (d < 48 && S.wayArm) { S.wayArm = false; openTravel(false); return; } if (d > 95) S.wayArm = true; }
  if (chDone() && S.ch < LAST && !S.cut && dist(L.x, L.y, Wd.PORTAL.x, Wd.PORTAL.y) < 70) { goChapter(S.ch + 1); return; }
  storyTriggers(dt); if (S.mode !== 'play') return;
  const ri = Wd.regIdx(L.x); if (ri !== S.zone && !S.cut) { S.zone = ri; S.ztitle = { n: Wd.REG[ri].name, t: 0, first: !S.themeSeen[S.ch] && ri === (S.ch === 1 ? 1 : 0) }; if (S.ztitle.first) S.themeSeen[S.ch] = true; } if (S.ztitle) { S.ztitle.t += dt; if (S.ztitle.t > 3.2) S.ztitle = null; }
  updBoss(easy() ? dt * .75 : dt);
  for (const t of tele) {
    t.t += dt; if (t.t < t.max) continue; t.done = true; if (t.silent) continue;
    if (t.type === 'circle') { S.shake = Math.max(S.shake, 10); SFX.boom(); part({ x: SX(t.x, t.y), y: SY(t.x, t.y), life: .5, max: .5, s: t.r, col: '#ffb36a', k: 'r' }); burstW(t.x, t.y, 4, '#a8743e', 14, 240); for (const h of heroes) if (dist(h.x, h.y, t.x, t.y) < t.r + 10) hurtHero(h, t.x, t.y); }
    else { const c = Math.cos(t.a), s = Math.sin(t.a); for (let k = 40; k < t.len; k += 50) part({ x: SX(t.x + c * k, t.y + s * k), y: SY(t.x + c * k, t.y + s * k), vy: -110, g: 320, life: .6, max: .6, s: 7, col: '#6b8a3a' }); SFX.boom(); for (const h of heroes) { const dx = h.x - t.x, dy = h.y - t.y, al = dx * c + dy * s, pp = Math.abs(-dx * s + dy * c); if (al > 0 && al < t.len && pp < t.w / 2 + 14) hurtHero(h, h.x - c * 20, h.y - s * 20); } }
  }
  tele = tele.filter(t => !t.done);
  for (const s of eShots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; s.sp += dt * 8; for (const h of heroes) if (s.life > 0 && !h.down && !h.trap && dist(s.x, s.y, h.x, h.y) < s.r + 16) { hurtHero(h, s.x, s.y); s.life = 0; } }
  eShots = eShots.filter(s => s.life > 0);
  // enemies
  for (const e of enemies) {
    if (e.dead) { e.resp -= dt; if (e.resp <= 0 && dist(L.x, L.y, e.hx, e.hy) > 900) Object.assign(e, { dead: false, hp: e.max, x: e.hx, y: e.hy }); continue; }
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt;
    if (e.kbt > 0) { e.kbt -= dt; e.x += e.kx * dt; e.y += e.ky * dt; if (e.ai !== 'crow') Wd.collide(e, 14, S); continue; }
    if (summon && summon.t < 1.3 && dist(e.x, e.y, summon.tx, summon.ty) < 420) continue;
    if (e.elite) { eliteAI(e, dt); continue; }
    const tg = !S.cut && (e.minion || dist(e.x, e.y, e.hx, e.hy) < 700) ? pickTarget(e, easy() ? 250 : 340) : null, aggro = !!tg, dP = tg ? dist(e.x, e.y, tg.x, tg.y) : 1e9;
    if (e.ai === 'beetle') {
      if (e.chg > 0) { e.chg -= dt; e.x += e.cdx * 430 * dt; e.y += e.cdy * 430 * dt; Wd.collide(e, 16, S); for (const h of heroes) if (dist(e.x, e.y, h.x, h.y) < 32) hurtHero(h, e.x, e.y); continue; }
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.chg = .5; const t2 = tg || L, d = dist(e.x, e.y, t2.x, t2.y) || 1; e.cdx = (t2.x - e.x) / d; e.cdy = (t2.y - e.y) / d; } continue; }
      if (aggro && dP < 280 && e.cd <= 0) { e.wind = .6; e.cd = 2.6; continue; }
    }
    if (e.ai === 'shoot') {
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0 && tg) { const d = dP || 1; eShots.push({ x: e.x, y: e.y, vx: (tg.x - e.x) / d * 215, vy: (tg.y - e.y) / d * 215, life: 2.4, r: 11, sp: 0, kind: 'c', col: e.shotCol || '#ffffff' }); tone(620, .1, 'triangle', .04, 0, 1.6); } continue; }
      if (aggro && dP < 440 && e.cd <= 0) { e.wind = .55; e.cd = 2.8 + Math.random(); e.face = ((tg.x - e.x) + (tg.y - e.y)) < 0 ? -1 : 1; continue; }
    }
    let tx, ty; if (aggro) { tx = tg.x; ty = tg.y; } else { if (e.t > e.wt) { e.wt = e.t + ran(1.5, 3); e.wx = e.hx + ran(-140, 140); e.wy = e.hy + ran(-140, 140); } tx = e.wx; ty = e.wy; }
    if (aggro && e.ai === 'shoot') { if (dP < 210) { tx = e.x * 2 - tg.x; ty = e.y * 2 - tg.y; } else if (dP < 330) { tx = e.x; ty = e.y; } }
    let dx = tx - e.x, dy = ty - e.y; const d = Math.hypot(dx, dy) || 1; let sp = e.spd * (aggro ? 1 : .45); dx /= d; dy /= d;
    if (e.ai === 'slime') { const ph = (e.t * 1.5) % 1; sp *= ph < .45 ? 1.7 : .1; e.hop = ph < .45 ? Math.sin(ph / .45 * Math.PI) : 0; }
    if (e.ai === 'crow' && aggro) { const w = Math.sin(e.t * 3) * .9, nx = dx - dy * w, ny = dy + dx * w, nl = Math.hypot(nx, ny) || 1; dx = nx / nl; dy = ny / nl; }
    if (d > 8) { e.x += dx * sp * dt; e.y += dy * sp * dt; if (Math.abs(dx + dy) > .1) e.face = (dx + dy) < 0 ? -1 : 1; }
    if (e.ai !== 'crow') Wd.collide(e, 14, S);
    // a creature has to stay right on top of you for a moment before it hurts, and then it needs a rest
    if (tg && dP < 34) { e.tt = (e.tt || 0) + dt; if (e.tt > (easy() ? .6 : .28)) { hurtHero(tg, e.x, e.y); e.tt = -.8; } } else if (e.tt > 0) e.tt = Math.max(0, e.tt - dt * 2);
  }
  // shots
  for (const s of shots) {
    if (s.kind === 'homing') {
      s.age += dt; let tg = s.tg && !s.tg.dead && (s.tg !== B || (B && B.active && !B.beaten)) && (!s.tg.hp || s.tg.hp > 0) ? s.tg : null; if (!tg) { tg = nearestTarget(s.x, s.y, 560); s.tg = tg; }
      let a = Math.atan2(s.vy, s.vx); if (tg && s.age > .14) { const want = Math.atan2(tg.y - s.y, tg.x - s.x), df = Math.atan2(Math.sin(want - a), Math.cos(want - a)); a += clamp(df, -7.5 * dt, 7.5 * dt); }
      a += s.side * Math.cos(s.age * 10) * 2.4 * dt; const ns = Math.min(600, Math.hypot(s.vx, s.vy) + 320 * dt); s.vx = Math.cos(a) * ns; s.vy = Math.sin(a) * ns;
      if (Math.random() < dt * 45) part({ x: SX(s.x, s.y), y: SY(s.x, s.y) - 26, life: .45, max: .45, s: 3, col: S.up.rainbow ? rainbow() : '#ffc0ec', k: 'st' });
    }
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    for (const e of enemies) { if (e.dead || s.hit.has(e)) continue; if (dist(s.x, s.y, e.x, e.y) < s.r + 18) { s.hit.add(e); const d = Math.hypot(s.vx, s.vy) || 1; hitEnemy(e, s.dmg, s.vx / d, s.vy / d, s.kind === 'wave' ? 200 : 150); if (!s.pierce) { s.life = 0; break; } } }
    if (s.life > 0 && B && B.active && !B.beaten && !s.hit.has(B) && dist(s.x, s.y, B.x, B.y) < s.r + B.r) { s.hit.add(B); hitBoss(s.dmg); if (!s.pierce) s.life = 0; }
    if (s.kind === 'spark' && Math.random() < dt * 30) part({ x: SX(s.x, s.y), y: SY(s.x, s.y) - 26, life: .3, max: .3, s: 3, col: S.up.rainbow ? rainbow() : '#ffe9a0' });
  }
  shots = shots.filter(s => s.life > 0);
}
function zoneMusic() {
  const x = lead().x, i = Wd.regIdx(x), r = Wd.REG[i];
  if (S.musReg == null) S.musReg = i;
  if (i !== S.musReg) { const depthIn = Math.min(x - r.x0, r.x1 - x), need = Math.min(420, (r.x1 - r.x0) * .3); if (depthIn > need) S.musReg = i; }
  return Wd.REG[S.musReg].music;
}
function eliteAI(e, dt) {
  const tg = S.cut ? null : pickTarget(e, 460), sc = e.sc;
  for (const h of heroes) if (!h.down && !h.trap && dist(e.x, e.y, h.x, h.y) < 26 * sc) hurtHero(h, e.x, e.y);
  if (e.st === 'wind') { e.wind -= dt; if (e.wind <= 0) { e.st = 'act'; e.actT = 0; } return; }
  if (e.st === 'act') {
    e.actT += dt;
    if (e.ai === 'acorn' || e.ai === 'beetle') { const sp = e.ai === 'beetle' ? 680 : 600; e.x += e.cdx * sp * dt; e.y += e.cdy * sp * dt; Wd.collide(e, 24, S); if (Math.random() < dt * 30) part({ x: SX(e.x, e.y), y: SY(e.x, e.y), vy: -30, life: .4, max: .4, s: 4, col: '#c8b084' }); if (e.actT > e.len / sp) { e.st = 'idle'; e.cd = 2.8; } }
    else if (e.ai === 'slime') { const k = Math.min(1, e.actT / .9); e.x = lerp(e.hx0, e.hx1, k); e.y = lerp(e.hy0, e.hy1, k); e.hop = Math.sin(k * Math.PI) * 2.4; if (k >= 1) { e.hop = 0; e.st = 'idle'; e.cd = 3; S.shake = 10; SFX.boom(); part({ x: SX(e.x, e.y), y: SY(e.x, e.y), life: .5, max: .5, s: 120, col: '#9ae06a', k: 'r' }); for (const h of heroes) if (!h.down && !h.trap && dist(h.x, h.y, e.x, e.y) < 125) hurtHero(h, e.x, e.y); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; eShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, life: 1.6, r: 12, sp: 0, kind: 'goo' }); } } }
    else { const dx = e.hx1 - e.x, dy = e.hy1 - e.y, d = Math.hypot(dx, dy); if (d < 20 || e.actT > 1.2) { e.st = 'idle'; e.cd = 2.6; SFX.boom(); for (const h of heroes) if (!h.down && !h.trap && dist(h.x, h.y, e.x, e.y) < 95) hurtHero(h, e.x, e.y); burstW(e.x, e.y, 10, '#2a2a3a', 14, 200); } else { e.x += dx / d * 720 * dt; e.y += dy / d * 720 * dt; } }
    return;
  }
  e.cd -= dt; e.hop = 0;
  let tx = e.hx, ty = e.hy, sp = e.spd * .5;
  if (tg) {
    tx = tg.x; ty = tg.y; sp = e.spd; const d = dist(e.x, e.y, tg.x, tg.y); e.fdx = (tg.x - e.x) / (d || 1); e.fdy = (tg.y - e.y) / (d || 1);
    if (e.ai === 'crow' && !e.called) { e.called = true; for (let i = 0; i < 3; i++) { const m = mkEnemy({ x: e.x + ran(-80, 80), y: e.y + ran(-80, 80), type: e.type, ai: 'crow', tier: e.tier, minion: true, worry: e.worry, dark: e.dark }); enemies.push(m); } toast(e.name + ' called the flock!'); }
    if (e.cd <= 0 && d < 430) {
      e.st = 'wind';
      if (e.ai === 'acorn' || e.ai === 'beetle') { e.wind = e.ai === 'beetle' ? 1.1 : .9; e.cdx = e.fdx; e.cdy = e.fdy; e.len = Math.min(480, d + 140); tele.push({ type: 'line', x: e.x, y: e.y, a: Math.atan2(e.cdy, e.cdx), len: e.len, w: 64, t: 0, max: e.wind, silent: true }); }
      else if (e.ai === 'slime') { e.wind = .7; e.hx0 = e.x; e.hy0 = e.y; e.hx1 = tg.x; e.hy1 = tg.y; tele.push({ type: 'circle', x: tg.x, y: tg.y, r: 125, t: 0, max: e.wind + .9, silent: true }); }
      else { e.wind = .9; e.hx1 = tg.x; e.hy1 = tg.y; tele.push({ type: 'circle', x: tg.x, y: tg.y, r: 95, t: 0, max: e.wind + .3, silent: true }); }
      return;
    }
  }
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1; if (d > 40) { e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; if (Math.abs(dx + dy) > .1) e.face = (dx + dy) < 0 ? -1 : 1; }
  if (e.ai !== 'crow') Wd.collide(e, 24, S);
}
function camTarget() { const L = lead(); let x = SX(L.x, L.y), y = SY(L.x, L.y) - 40; { const m = (L.mv || 0) * (S.mode === 'play' && !S.cut ? 44 : 0); x += isoX(L.dir[0], L.dir[1]) * m; y += isoY(L.dir[0], L.dir[1]) * m; } if (B && B.active && !B.beaten) { x += (SX(B.x, B.y) - x) * .3; y += (SY(B.x, B.y) - 80 - y) * .3; } return [x, y]; }
function snapCam() { const [x, y] = camTarget(); cam.x = x; cam.y = y; }

/* ================= render ================= */
const leaves = []; for (let i = 0; i < 18; i++) leaves.push({ x: Math.random(), y: Math.random(), vx: ran(-20, 10), vy: ran(25, 50), r: ran(0, TAU), vr: ran(-2, 2), s: ran(4, 7) });
let VIG = null, lastW = 0;
function boxKey(b) { const L = lead(); return depth(clamp(L.x, b.x0, b.x1), clamp(L.y, b.y0, b.y1)); }
function render(dt) {
  if (S.pro) { S.pro.t += dt; drawPrologue(dt); return; }
  const { W, H, DPR, SC } = view; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = Wd.bg || '#2d5a3c'; ctx.fillRect(0, 0, W, H);
  S.shake = Math.max(0, S.shake - dt * 30); const shx = (Math.random() - .5) * S.shake, shy = (Math.random() - .5) * S.shake;
  const hw = W / 2 / SC, hh = H / 2 / SC; V = { sx0: cam.x - hw, sx1: cam.x + hw, sy0: cam.y - hh, sy1: cam.y + hh };
  { const cs = [toWorld(V.sx0, V.sy0), toWorld(V.sx1, V.sy0), toWorld(V.sx0, V.sy1), toWorld(V.sx1, V.sy1)]; V.wx0 = Math.min(...cs.map(c => c[0])) - 150; V.wx1 = Math.max(...cs.map(c => c[0])) + 150; V.wy0 = Math.min(...cs.map(c => c[1])) - 150; V.wy1 = Math.max(...cs.map(c => c[1])) + 300; }
  ctx.setTransform(DPR * SC, 0, 0, DPR * SC, (W / 2 - cam.x * SC + shx) * DPR, (H / 2 - cam.y * SC + shy) * DPR);
  const inS = (sx, sy, m) => sx > V.sx0 - m && sx < V.sx1 + m && sy > V.sy0 - m && sy < V.sy1 + m * 2;
  Wd.drawGround(V); Wd.drawPathsWater(V, S); Wd.smallsInView(V, o => { const sx = SX(o.x, o.y), sy = SY(o.x, o.y); if (inS(sx, sy, 30)) Wd.drawSmall(o); });
  for (const t of tele) { const k = t.t / t.max, sx = SX(t.x, t.y), sy = SY(t.x, t.y); C.fillStyle = `rgba(230,60,50,${.12 + .18 * k})`; C.strokeStyle = 'rgba(230,60,50,.8)'; C.lineWidth = 3;
    if (t.type === 'circle') { ell(sx, sy, t.r, t.r / 2); C.fillStyle = 'rgba(230,60,50,.3)'; ell(sx, sy, t.r * k, t.r / 2 * k); C.beginPath(); C.ellipse(sx, sy, t.r, t.r / 2, 0, 0, TAU); C.stroke(); }
    else { const c = Math.cos(t.a), s = Math.sin(t.a), px = -s * t.w / 2, py = c * t.w / 2, p = (u, v) => [SX(t.x + c * u + px * v, t.y + s * u + py * v), SY(t.x + c * u + px * v, t.y + s * u + py * v)]; const a = p(0, -1), b = p(t.len, -1), cc = p(t.len, 1), d = p(0, 1); poly([...a, ...b, ...cc, ...d]); const b2 = p(t.len * k, -1), c2 = p(t.len * k, 1); C.fillStyle = 'rgba(230,60,50,.3)'; poly([...a, ...b2, ...c2, ...d]); } }
  const L = []; const lx = lead();
  Wd.treesInView(V, t => { const sx = SX(t.x, t.y), sy = SY(t.x, t.y); if (inS(sx, sy, 160)) L.push([depth(t.x, t.y), 0, t, sx, sy]); });
  for (const h of Wd.hedge) { if (!S.logGone || true) { const sx = SX(h.x, h.y), sy = SY(h.x, h.y); if (inS(sx, sy, 60)) L.push([depth(h.x, h.y), 1, h, sx, sy]); } }
  for (const c of chests) { if (c.gold && !goldOk()) continue; const sx = SX(c.x, c.y), sy = SY(c.x, c.y); if (inS(sx, sy, 60)) L.push([depth(c.x, c.y), 2, c, sx, sy]); }
  for (const c of Wd.CAMPS) { if (S.ch === 1 && c.i === 6 && !S.gateOpen) continue; const sx = SX(c.x, c.y), sy = SY(c.x, c.y); if (inS(sx, sy, 60)) L.push([depth(c.x, c.y), 3, c, sx, sy]); }
  for (const s of Wd.SIGNS) { const sx = SX(s.x, s.y), sy = SY(s.x, s.y); if (inS(sx, sy, 120)) L.push([depth(s.x, s.y), 4, s, sx, sy]); }
  for (const e of enemies) { if (e.dead) continue; const sx = SX(e.x, e.y), sy = SY(e.x, e.y); if (inS(sx, sy, 80)) L.push([depth(e.x, e.y), 5, e, sx, sy]); }
  for (const g of ghosts) L.push([depth(g.e.x, g.e.y), 24, g, SX(g.e.x, g.e.y), SY(g.e.x, g.e.y)]);
  for (const p of pickups) L.push([depth(p.x, p.y), 6, p, SX(p.x, p.y), SY(p.x, p.y)]);
  for (const m of Wd.MEMS) if (!S.mems.includes(m.id)) { const sx = SX(m.x, m.y), sy = SY(m.x, m.y); if (inS(sx, sy, 60)) L.push([depth(m.x, m.y), 22, m, sx, sy]); }
  if (V.wx1 > 6300 && V.wx0 < 7100) for (const l of Wd.LANTERNS) L.push([depth(l.x, l.y), 23, l, SX(l.x, l.y), SY(l.x, l.y)]);
  for (const g of glim) if (g.state === 'run') L.push([depth(g.x, g.y), 7, g, SX(g.x, g.y), SY(g.x, g.y)]);
  { const sb = Saga.boss(); if (sb && !sb.hidden) L.push([depth(sb.x, sb.y), 8, sb, SX(sb.x, sb.y), SY(sb.x, sb.y)]); for (const x of Saga.extras()) L.push([depth(x.x, x.y), 30, x, SX(x.x, x.y), SY(x.x, x.y)]); }
  for (const B2 of S.ch === 1 ? [KB, BB] : []) if (B2 && (B2.active || B2.beaten || B2 === BB || !S.kingBeaten)) { const sx = SX(B2.x, B2.y), sy = SY(B2.x, B2.y); if (inS(sx, sy, 300)) L.push([depth(B2.x, B2.y), 8, B2, sx, sy]); }
  heroes.forEach((h, i) => L.push([depth(h.x, h.y), 9, i, SX(h.x, h.y), SY(h.x, h.y)]));
  if (dog.mode !== 'hidden' && dog.mode !== 'gone') L.push([depth(dog.x, dog.y), 10, dog, SX(dog.x, dog.y), SY(dog.x, dog.y)]);
  if (S.ch === 1 && V.wx1 > 3300 && V.wx0 < 4000) { L.push([boxKey(Wd.CABIN), 11, null]); for (const id in Wd.FRIEND_SPOTS) { const [x, y] = Wd.FRIEND_SPOTS[id]; if (summon && summon.f.id === id) continue; L.push([depth(x, y), 12, id, SX(x, y), SY(x, y)]); } }
  if (S.ch === 1 && V.wx1 > 6900) { const w1 = { x0: Wd.WALL_X0, x1: Wd.WALL_X1, y0: 0, y1: Wd.GATE_Y - 70 }, w2 = { x0: Wd.WALL_X0, x1: Wd.WALL_X1, y0: Wd.GATE_Y + 70, y1: 4200 }; L.push([boxKey(w1), 14, w1]); L.push([boxKey(w2), 14, w2]); L.push([boxKey({ x0: Wd.WALL_X0, x1: Wd.WALL_X1, y0: Wd.GATE_Y - 70, y1: Wd.GATE_Y + 70 }), 15]); L.push([depth(7105, Wd.GATE_Y - 88), 16, Wd.GATE_Y - 88]); L.push([depth(7105, Wd.GATE_Y + 88), 16, Wd.GATE_Y + 88]); }
  if (S.maxCh > 1) { const w = wayPos(); L.push([depth(w.x, w.y), 31, w, SX(w.x, w.y), SY(w.x, w.y)]); }
  if (S.ch !== 1) L.push([depth(Wd.PORTAL.x, Wd.PORTAL.y) + 200, 19]);
  if (S.ch === 1 && V.wx1 > 7300) { L.push([boxKey(Wd.CASTLE), 17]); L.push([depth(Wd.FOUNT.x, Wd.FOUNT.y), 18]); L.push([depth(Wd.PORTAL.x, Wd.PORTAL.y) + 200, 19]); }
  if (S.ch === 1 && !S.logGone && V.wx1 > 4000 && V.wx0 < 4700) L.push([boxKey({ x0: Wd.HEDGE_X - 40, x1: Wd.HEDGE_X + 40, y0: Wd.LOG_Y - 110, y1: Wd.LOG_Y + 110 }), 20]);
  if (S.ch === 1 && V.wx0 < -2000) L.push([depth(Wd.DOOR.x, Wd.DOOR.y), 21]);
  L.sort((a, b) => a[0] - b[0]);
  const HP = heroes.map(h => [SX(h.x, h.y), SY(h.x, h.y)]);
  for (const it of L) {
    const o = it[2], sx = it[3], sy = it[4];
    switch (it[1]) {
      case 0: { const sp = treeSprite(o.type, o.v), s = o.s; const behind = HP.some(([hx, hy]) => hx > sx - 50 * s && hx < sx + 50 * s && hy < sy - 6 && hy > sy - 170 * s); if (behind) C.globalAlpha = .42; C.drawImage(sp.c, sx - sp.ox * s, sy - sp.oy * s, sp.w * s, sp.h * s); C.globalAlpha = 1; break; }
      case 1: drawBramble2(sx, sy, o.v); break;
      case 2: drawChest(o, o.x, o.y, sx, sy); break;
      case 3: drawCamp(o, sx, sy, o.i === S.cp); break;
      case 4: drawSign(o.t, sx, sy); break;
      case 5: if (o.elite) { C.fillStyle = `rgba(200,60,60,${.18 + .08 * Math.sin(S.t * 4)})`; ell(sx, sy, 46, 18); C.save(); C.translate(sx, sy); C.scale(o.sc, o.sc); drawWorry(o, 0, 0); drawEnemy(o, 0, 0); C.restore(); const hy = sy - (o.ai === 'crow' ? 120 : 92); txt(o.name, sx, hy - 12, 14, '#fff3e0', 'center', 700, 4); C.fillStyle = 'rgba(20,30,20,.55)'; rr(sx - 34, hy, 68, 7, 3.5); C.fillStyle = '#e0574a'; rr(sx - 34, hy, 68 * Math.max(0, o.hp / o.max), 7, 3.5); } else if (o.flash > 0) { const q = o.flash / .12; C.save(); C.translate(sx, sy); C.scale(1 + .2 * q, 1 - .16 * q); drawWorry(o, 0, 0); drawEnemy(o, 0, 0); C.restore(); } else { drawWorry(o, sx, sy); drawEnemy(o, sx, sy); } break;
      case 24: { const k = o.t / .3, sc = (o.e.sc || 1); C.save(); C.globalAlpha = k; C.translate(sx, sy - (1 - k) * 14); C.scale(sc * (1 + .5 * (1 - k)), sc * (.25 + .75 * k)); drawEnemy(o.e, 0, 0); C.restore(); C.globalAlpha = 1; break; }
      case 6: { const bb = Math.sin(S.t * 4 + o.x) * 3; C.fillStyle = 'rgba(20,40,20,.2)'; ell(sx, sy, 10, 4); C.fillStyle = '#ef4b5c'; heart(sx, sy - 28 + bb, 22); break; }
      case 7: drawDog(sx, sy, 1, S.t * 12, true, Math.min(1, o.t * 3) * (1 - Math.max(0, (o.t - 1.2) / .7)), 0, null); break;
      case 30: o.draw(sx, sy); break;
      case 31: { const t = S.t; C.fillStyle = 'rgba(12,24,16,.28)'; ell(sx, sy, 34, 11); C.fillStyle = `hsla(${(t * 50) % 360},80%,70%,.3)`; ell(sx, sy - 4, 40 + Math.sin(t * 3) * 3, 16); for (let i = 3; i >= 0; i--) { C.fillStyle = `hsla(${(t * 60 + i * 40) % 360},85%,${62 + i * 6}%,${.5 + i * .1})`; ell(sx, sy - 34, 17 - i * 3.4, 30 - i * 6); } C.fillStyle = '#8f949c'; rr(sx - 27, sy - 58, 9, 60, 3); rr(sx + 18, sy - 58, 9, 60, 3); C.fillStyle = '#a6abb4'; rr(sx - 30, sy - 68, 60, 12, 5); C.fillStyle = '#6f747c'; C.fillRect(sx - 27, sy - 20, 9, 2); C.fillRect(sx + 18, sy - 36, 9, 2); C.fillStyle = '#fff6c8'; star(sx, sy - 62, 4); txt('Travel', sx, sy - 82, 14, '#fff8e7', 'center', 700, 4); break; }
      case 8: if (o.draw) o.draw(o, sx, sy); else if (o.kind === 'king') { if (!o.beaten) drawKingSlime(o, sx, sy); } else { const k = fearScale(); if (k > 1.01) { C.fillStyle = `rgba(30,15,50,${.5 * (k - 1) / .42})`; ell(sx, sy - 10, 200 * k, 70 * k); } C.save(); C.translate(sx, sy); C.scale(k, k); drawBramble(o, 0, 0); C.restore(); } break;
      case 9: { const h = heroes[o], isL = o === S.leader; if (isL && S.inv > 0 && S.dashT <= 0 && Math.floor(S.t * 14) % 2) break; if (!isL && !S.cut) { C.fillStyle = 'rgba(255,255,255,.0)'; } if (h.trap === 'roots') drawTrap('roots', sx, sy, S.t); drawPerson(h.p, sx, sy - (isL && S.hopT > 0 ? Math.sin((1 - S.hopT / .6) * Math.PI) * 64 : 0), h.f, h.w, h.mv || 0, h.atk, { outfit: S.outfit, ap: h.atk > 0 ? 1 - h.atk / (h.atkD || .2) : null, lean: isL && S.dashT > 0 ? .28 : 0, phone: h.phone > 0, alpha: h.down > 0 ? .55 : (h.inv > 0 && !isL && Math.floor(S.t * 14) % 2 ? .5 : 1) }); if (h.down > 0) { for (let i = 0; i < 3; i++) { const a = S.t * 3 + i * 2.1; C.fillStyle = '#ffe27a'; star(sx + Math.cos(a) * 14, sy - 84 + Math.sin(a) * 5, 4); } if (h.revT > 0) { C.strokeStyle = '#ff8fa0'; C.lineWidth = 4; C.beginPath(); C.arc(sx, sy - 40, 26, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, h.revT)); C.stroke(); } } if (h.trap && h.trap !== 'roots') drawTrap(h.trap, sx, sy, S.t); if (isL) { C.fillStyle = h.p.col; poly([sx - 6, sy - 82 * (h.p.scale || 1) - 4, sx + 6, sy - 82 * (h.p.scale || 1) - 4, sx, sy - 74 * (h.p.scale || 1) - 4]); } break; }
      case 10: drawDog(sx, sy, dog.f, dog.w, dog.moving, dog.alpha, dog.hop, null); break;
      case 11: drawCabin(Wd.CABIN); break;
      case 12: { const fp = PEOPLE[o]; drawPerson(fp, sx, sy, o === 'mark' || o === 'scott' ? 1 : -1, S.t * 3, false, 0, {}); if (!S.friendsMet) { C.fillStyle = '#fff8e7'; rr(sx - 11, sy - 104, 22, 24, 8); txt('!', sx, sy - 92, 18, '#d6453a', 'center', 700); } break; }
      case 14: drawWallSeg(o.x0, o.y0, o.x1, o.y1, 110); break;
      case 15: if (!S.gateOpen) { isoBox(Wd.WALL_X0 + 4, Wd.GATE_Y - 70, Wd.WALL_X1 - 4, Wd.GATE_Y + 70, 100, '#8a5a32', '#7a4a26', '#5e3a1e'); const gx = SX(Wd.WALL_X0, Wd.GATE_Y), gy = SY(Wd.WALL_X0, Wd.GATE_Y); C.fillStyle = '#f2b632'; circ(gx, gy - 52, 9); C.fillStyle = '#7a4a26'; rr(gx - 3, gy - 54, 6, 10, 2); } else { isoBox(Wd.WALL_X0 - 90, Wd.GATE_Y - 74, Wd.WALL_X0, Wd.GATE_Y - 66, 100, '#8a5a32', '#7a4a26', '#5e3a1e'); isoBox(Wd.WALL_X0 - 90, Wd.GATE_Y + 66, Wd.WALL_X0, Wd.GATE_Y + 74, 100, '#8a5a32', '#7a4a26', '#5e3a1e'); } break;
      case 16: drawGateTower(7105, o); break;
      case 17: drawCastle(Wd.CASTLE, S.doorOpen || S.rescued, S.nG >= 9); break;
      case 18: drawFountain(SX(Wd.FOUNT.x, Wd.FOUNT.y), SY(Wd.FOUNT.x, Wd.FOUNT.y), S.t); break;
      case 19: drawPortal(SX(Wd.PORTAL.x, Wd.PORTAL.y), SY(Wd.PORTAL.x, Wd.PORTAL.y), S.t, S.portal); break;
      case 20: drawLog(null, SX(Wd.HEDGE_X, Wd.LOG_Y - 110), SY(Wd.HEDGE_X, Wd.LOG_Y - 110), SX(Wd.HEDGE_X, Wd.LOG_Y + 110), SY(Wd.HEDGE_X, Wd.LOG_Y + 110)); break;
      case 22: drawMemory(o, sx, sy, S.t); break;
      case 23: drawLantern(o, sx, sy, S.t); break;
      case 21: drawSecretDoor(SX(Wd.DOOR.x, Wd.DOOR.y), SY(Wd.DOOR.x, Wd.DOOR.y), S.stones, S.t); break;
    }
  }
  for (const s of eShots) { const sx = SX(s.x, s.y), sy = SY(s.x, s.y) - 22; C.save(); C.translate(sx, sy); C.rotate(s.sp); if (s.col) { C.fillStyle = s.col; circ(0, 0, s.r * .85); C.fillStyle = 'rgba(255,255,255,.6)'; circ(-3, -3, 3); } else if (s.kind === 'goo') { C.fillStyle = '#7cc46a'; circ(0, 0, 11); C.fillStyle = 'rgba(255,255,255,.5)'; circ(-3, -3, 3); } else { C.fillStyle = '#b5733a'; ell(0, 2, 10, 11); C.fillStyle = '#6b4428'; C.beginPath(); C.ellipse(0, -2, 12, 8, 0, Math.PI, TAU); C.fill(); } C.restore(); }
  for (const s of shots) { const sx = SX(s.x, s.y), sy = SY(s.x, s.y) - 26; if (s.kind !== 'wave') { C.fillStyle = 'rgba(12,24,16,.16)'; ell(sx, sy + 26, 7, 2.6); } if (s.kind === 'wave') { C.strokeStyle = S.up.rainbow ? rainbow() : 'rgba(255,255,255,.9)'; C.lineWidth = 5; C.beginPath(); C.ellipse(sx, sy + 10, s.r, s.r / 2, 0, 0, TAU); C.stroke(); } else if (s.kind === 'homing') { const r = s.r * (s.small ? .75 : 1); C.fillStyle = 'rgba(255,190,235,.3)'; circ(sx, sy, r * 1.7); C.strokeStyle = 'rgba(255,220,245,.8)'; C.lineWidth = 2; C.beginPath(); C.arc(sx, sy, r * 1.25, s.age * 12, s.age * 12 + 4); C.stroke(); C.fillStyle = S.up.rainbow ? rainbow() : '#ffb8e8'; star(sx, sy, r); C.fillStyle = '#fff'; circ(sx, sy, r * .3); } else { const r = s.r * (s.small ? .75 : 1); C.fillStyle = 'rgba(255,240,180,.35)'; circ(sx, sy, r * 1.6); C.fillStyle = S.up.rainbow ? rainbow() : '#ffe27a'; star(sx, sy, r * 1.25); C.fillStyle = '#fff'; circ(sx, sy, r * .35); } }
  for (const s of slashes) {
    const p = 1 - s.life / s.max, head = Math.min(1, p / .42), tail = Math.max(0, (p - .3) / .7), fade = Math.min(1, s.life / s.max * 1.7), a0 = s.a - s.arc, aT = a0 + 2 * s.arc * tail, aH = a0 + 2 * s.arc * head, n = 16, th = s.r * (s.small ? .22 : s.glow ? .42 : .3);
    const pt = (a, R) => { const x = s.x + Math.cos(a) * R, y = s.y + Math.sin(a) * R; return [SX(x, y), SY(x, y) - 22]; };
    if (s.glow) C.globalCompositeOperation = 'lighter';
    C.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = pt(aT + (aH - aT) * i / n, s.r); i ? C.lineTo(x, y) : C.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const u = i / n, [x, y] = pt(aT + (aH - aT) * u, s.r - th * Math.sin(u * Math.PI) * (.35 + .65 * u)); C.lineTo(x, y); }
    C.closePath(); C.fillStyle = S.up.rainbow ? rainbow() : s.col; C.globalAlpha = fade * (s.small ? .55 : .85); C.fill();
    C.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = pt(aT + (aH - aT) * i / n, s.r); i ? C.lineTo(x, y) : C.moveTo(x, y); } C.strokeStyle = '#ffffff'; C.lineWidth = s.small ? 1.5 : 2.6; C.lineCap = 'round'; C.globalAlpha = fade; C.stroke();
    if (s.glow && head < 1) { const [x, y] = pt(aH, s.r); C.fillStyle = '#e8f6ff'; C.globalAlpha = .9; circ(x, y, s.small ? 5 : 8); }
    C.globalAlpha = 1; C.globalCompositeOperation = 'source-over';
  }
  C.globalCompositeOperation = 'lighter';
  for (const f of Wd.ffl) { if (f.x < V.wx0 || f.x > V.wx1 || f.y < V.wy0 || f.y > V.wy1) continue; const sx = SX(f.x, f.y) + Math.sin(S.t * .7 + f.p) * 18, sy = SY(f.x, f.y) - 30 + Math.cos(S.t * .9 + f.p) * 12, a = .5 + .5 * Math.sin(S.t * 3 + f.p); C.fillStyle = f.c; C.globalAlpha = .18 * a; circ(sx, sy, 9); C.globalAlpha = .9 * a; circ(sx, sy, 2); }
  C.globalAlpha = 1; C.globalCompositeOperation = 'source-over';
  for (const p of parts) { const k = p.life / p.max; C.globalAlpha = Math.min(1, k * 1.8);
    if (p.k === 's') { C.fillStyle = p.col; circ(p.x, p.y, p.s * (.4 + .6 * k)); } else if (p.k === 'st') { C.fillStyle = p.col; star(p.x, p.y, p.s * (.6 + .6 * k)); } else if (p.k === 'h') { C.fillStyle = p.col; heart(p.x, p.y, p.s * 2.4); } else if (p.k === 'b') { C.fillStyle = p.col; circ(p.x, p.y, p.s); }
    else if (p.k === 'r') { C.strokeStyle = p.col; C.lineWidth = 8 * k; C.beginPath(); C.ellipse(p.x, p.y, p.s * (1.25 - k * .5), p.s * .5 * (1.25 - k * .5), 0, 0, TAU); C.stroke(); } else if (p.k === 't') txt(p.text, p.x, p.y, 18 * (1 + .55 * clamp((k - .82) / .18, 0, 1)), p.col, 'center', 700, 4);
    else if (p.k === 'fl') { C.globalCompositeOperation = 'lighter'; C.globalAlpha = k; C.fillStyle = p.col; star(p.x, p.y, p.s * (1.4 - k * .6)); C.fillStyle = '#fff'; circ(p.x, p.y, p.s * .22 * k); C.globalCompositeOperation = 'source-over'; }
    else if (p.k === 'gh') drawPerson(heroes[p.id].p, p.x, p.y, p.f, p.w, 1, 0, { outfit: S.outfit, alpha: k * .32, lean: .28 }); }
  C.globalAlpha = 1;
  // screen overlays
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const [cwx] = toWorld(cam.x, cam.y), reg = Wd.REG[Wd.regIdx(cwx)];
  ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const bx = ((i * .31 + S.t * .008) % 1.3 - .15) * W, g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, reg.id === 'thicket' ? 'rgba(190,160,255,.04)' : 'rgba(255,235,190,.07)'); g.addColorStop(1, 'rgba(255,245,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 70 + i * 15, 0); ctx.lineTo(bx + 70 + i * 15 - H * .45, H); ctx.lineTo(bx - H * .45, H); ctx.closePath(); ctx.fill(); } ctx.globalCompositeOperation = 'source-over';
  const tintA = (id, col, a) => { const r = Wd.REG.find(r => r.id === id); if (!r) return; const f = clamp(1 - Math.abs(cwx - (r.x0 + r.x1) / 2) / ((r.x1 - r.x0) / 2 + 400), 0, 1); if (f > 0) { ctx.fillStyle = col.replace('A', (a * Math.min(1, f * 2)).toFixed(3)); ctx.fillRect(0, 0, W, H); } };
  tintA('thicket', 'rgba(30,20,60,A)', .28); tintA('creek', 'rgba(225,242,245,A)', .1); tintA('autumn', 'rgba(255,190,90,A)', .06);
  if (Wd.tint) { ctx.fillStyle = Wd.tint; ctx.fillRect(0, 0, W, H); }
  for (const l of leaves) { if (S.mode !== 'pause') { l.x += l.vx * dt / W; l.y += l.vy * dt / H; l.r += l.vr * dt; if (l.y > 1.05) { l.y = -.05; l.x = Math.random(); } if (l.x < -.05) l.x = 1.05; } ctx.save(); ctx.translate(l.x * W, l.y * H); ctx.rotate(l.r); ctx.fillStyle = reg.leaf; ctx.globalAlpha = .75; ctx.beginPath(); ctx.ellipse(0, 0, l.s, l.s * .45, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,214,160,.055)'; ctx.fillRect(0, 0, W, H);
  if (!VIG || lastW !== W * H) { lastW = W * H; VIG = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); VIG.addColorStop(0, 'rgba(10,30,20,0)'); VIG.addColorStop(1, 'rgba(8,16,12,.42)'); }
  ctx.fillStyle = VIG; ctx.fillRect(0, 0, W, H);
  if (S.flash > 0) { S.flash = Math.max(0, S.flash - dt * .7); ctx.fillStyle = `rgba(255,255,255,${S.flash})`; ctx.fillRect(0, 0, W, H); }
  if (S.mode === 'summon' && summon) drawSummonCine(); else if (S.mode !== 'title') drawHUD(dt);
}
function miniChest(x, y, g) { ctx.fillStyle = g ? '#f2b632' : '#a8643a'; rr(x - 9, y - 6, 18, 12, 3); ctx.fillStyle = g ? '#c98a12' : '#7a4526'; rr(x - 9, y - 8, 18, 5, 2); }
function wrapText(t, maxW, font) { ctx.font = font; const out = []; let cur = ''; for (const w of t.split(' ')) { const nx = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(nx).width > maxW) { out.push(cur); cur = w; } else cur = nx; } if (cur) out.push(cur); return out; }
// The HUD fits itself to the screen: wide (desktop), narrow (phone held upright) or short (phone held sideways).
function drawHUD(dt) {
  const { W, H } = view, short = H < 480, narrow = W < 640 || short, mh = maxHp(), x0 = 10, y0 = 10, bossOn = B && B.active && !B.beaten;
  const nb = S.maxCh > 1 ? 3 : 2, btnW = 10 + nb * 46 + (nb - 1) * 8 + 8;   // room the round buttons take at the top right
  // hearts: shrink them until they fit in two rows
  const availW = Math.min(narrow ? 250 : 330, W - btnW - x0 - 4); let hs = narrow ? 17 : 21, per;
  for (;;) { per = Math.max(5, Math.floor((availW - 20) / (hs + 4))); if (Math.ceil(mh / per) <= 2 || hs <= 11) break; hs -= 2; }
  const gap = hs + 4, rows = Math.ceil(mh / per), lh = short ? 19 : 22;
  const pw = Math.max(Math.min(mh, per) * gap + 20, narrow ? 184 : 226), ph = rows * gap + 12 + lh * 3 + (S.friendsMet ? lh + 4 : 0);
  ctx.fillStyle = 'rgba(255,248,231,.93)'; rr(x0, y0, pw, ph, 18);
  for (let i = 0; i < mh; i++) { const hx = x0 + 12 + hs / 2 + (i % per) * gap, hy = y0 + 10 + Math.floor(i / per) * gap; ctx.fillStyle = 'rgba(150,80,80,.2)'; heart(hx, hy + 1.5, hs); if (i < S.hp) { ctx.fillStyle = S.outfit === 3 ? '#f2b632' : '#ef4b5c'; heart(hx, hy, hs); ctx.fillStyle = 'rgba(255,255,255,.55)'; circ(hx - hs * .22, hy + hs * .3, hs * .1); } }
  let y = y0 + 10 + rows * gap + 8; txt('Lv ' + S.lvl, x0 + 12, y + 2, narrow ? 15 : 17, '#2f6b45', 'left', 700); const bx = x0 + (narrow ? 62 : 68), bw = pw - (bx - x0) - 14; ctx.fillStyle = '#e8dcc0'; rr(bx, y - 2, bw, 8, 4); ctx.fillStyle = '#7cc46a'; rr(bx, y - 2, Math.max(4, bw * clamp(S.xp / xpNeed(S.lvl), 0, 1)), 8, 4);
  y += lh; const Ld = lead(); ctx.fillStyle = Ld.p.col; circ(x0 + 18, y, 6); { let cx = x0 + 12; heroes.forEach((h, i) => { if (i === S.leader) return; ctx.fillStyle = h.p.col; circ(cx + 4, y + lh, 4); cx += 12; for (let k = 0; k < compMax(); k++) { ctx.fillStyle = k < h.hp ? '#ef4b5c' : 'rgba(150,80,80,.25)'; heart(cx + k * 11, y + lh - 5, 9); } if (h.down > 0) txt('needs help', cx, y + lh, 10, '#a0402a', 'left', 600); cx += compMax() * 11 + 14; }); }
  txt(Ld.p.name + ' leads · ' + ({ mom: 'Sparkle Shot', dad: 'Staff Sweep', kid: 'Brave Blade' })[Ld.id], x0 + 30, y, narrow ? 13 : 14, '#4a4234', 'left', 500); y += lh;
  if (S.friendsMet) { y += lh + 2; const f = FRIENDS[S.nextFriend % 4], full = S.meter >= 100; ctx.fillStyle = '#e8dcc0'; rr(x0 + 12, y - 6, pw - 24, 12, 6); ctx.fillStyle = full ? `hsl(${(S.t * 200) % 360},80%,60%)` : '#b48cff'; rr(x0 + 12, y - 6, Math.max(6, (pw - 24) * S.meter / 100), 12, 6); txt(full ? `${PEOPLE[f.id].name} is ready! (${isTouch ? 'Friend' : 'F'})` : `Friend: ${PEOPLE[f.id].name}`, x0 + pw / 2, y, 11, '#2b2a26', 'center', 600); }
  // treasure counts: under the panel, or beside it when the screen is short (and out of the way during a boss)
  const cwl = chests.filter(c => !c.gold), cgl = chests.filter(c => c.gold), gk = goldOk(), df = Math.round(S.up.def * 100), cw = (gk ? 150 : 86) + 74 + (df ? 56 : 0), pillOn = !(short && bossOn), cx0 = short ? x0 + pw + 8 : x0, cy = short ? y0 : y0 + ph + 8;
  if (pillOn) { ctx.fillStyle = 'rgba(255,248,231,.93)'; rr(cx0, cy, cw, 30, 15); miniChest(cx0 + 20, cy + 16, false); txt(cwl.filter(c => c.open).length + '/' + cwl.length, cx0 + 35, cy + 15, 14, '#4a4234', 'left', 600); if (gk) { miniChest(cx0 + 88, cy + 16, true); txt(cgl.filter(c => c.open).length + '/' + cgl.length, cx0 + 103, cy + 15, 14, '#8a5a00', 'left', 600); } const mx = cx0 + cw - 66 - (df ? 56 : 0); if (df) { const sx = cx0 + cw - 48; ctx.fillStyle = '#6a9ad0'; ctx.beginPath(); ctx.moveTo(sx - 7, cy + 7); ctx.lineTo(sx + 7, cy + 7); ctx.lineTo(sx + 7, cy + 15); ctx.quadraticCurveTo(sx + 6, cy + 22, sx, cy + 25); ctx.quadraticCurveTo(sx - 6, cy + 22, sx - 7, cy + 15); ctx.closePath(); ctx.fill(); txt(df + '%', sx + 11, cy + 15, 14, '#2f5a8a', 'left', 600); } ctx.fillStyle = '#b48cff'; star(mx, cy + 15, 7); txt(Wd.MEMS.filter(m => S.mems.includes(m.id)).length + '/' + Wd.MEMS.length, mx + 11, cy + 15, 14, '#5a3a8a', 'left', 600); }
  // the free strip along the top, between the panel and the round buttons
  const gapL = x0 + pw + 8 + (short && pillOn ? cw + 8 : 0), gapW = W - btnW - gapL, stackB = short ? y0 + ph : cy + 30;
  let tcx = W / 2, tmax = Math.min(W - 24, 640), ty = narrow ? stackB + 12 : 70;
  if (short) { tcx = (x0 + pw + W) / 2; tmax = W - (x0 + pw) - 24; ty = 66; }
  if (!bossOn && gapW >= 210 && !short) { const pw2 = Math.min(340, gapW - 50), px = gapL + (gapW - pw2) / 2, py = 30; ctx.fillStyle = 'rgba(255,248,231,.93)'; rr(px - 18, py - 15, pw2 + 40, 30, 15); ctx.fillStyle = '#ddd0b0'; rr(px, py - 2, pw2, 4, 2); const rg = S.ch === 1 ? Wd.REG.slice(1) : Wd.REG, x00 = rg[0].x0, span = S.ch === 1 ? 8500 : rg[rg.length - 1].x1 - x00; rg.forEach(r => { ctx.fillStyle = r.g[0]; circ(px + (r.x0 - x00) / span * pw2, py, 4.5); }); ctx.fillStyle = '#d0463a'; poly([px + pw2 - 6, py + 5, px + pw2 + 4, py - 9, px + pw2 + 14, py + 5]); const fx = px + clamp((Ld.x - x00) / span, 0, 1) * pw2; ctx.fillStyle = '#fff'; circ(fx, py, 9); ctx.fillStyle = Ld.p.col; circ(fx, py, 6.5); }
  if (bossOn) {
    const top = gapW >= 230, bw2 = top ? Math.min(540, gapW) : Math.min(540, W - 20), bx2 = top ? gapL + (gapW - bw2) / 2 : (W - bw2) / 2, by = top ? y0 : stackB + 8, fs = bw2 < 330 ? 13 : 16, lv = 'LEVEL ' + B.lvl;
    ctx.fillStyle = 'rgba(255,248,231,.95)'; rr(bx2, by, bw2, 52, 18); ctx.font = `700 ${fs}px Fredoka, sans-serif`; const lw = ctx.measureText(lv).width; let nm = B.name; ctx.font = `600 ${fs}px Fredoka, sans-serif`; if (ctx.measureText(nm).width > bw2 - lw - 44) nm = nm.split(',')[0];
    txt(nm, bx2 + 16, by + 16, fs, '#5b3b22', 'left', 600); txt(lv, bx2 + bw2 - 16, by + 16, fs, '#d6453a', 'right', 700); ctx.fillStyle = '#e8dcc0'; rr(bx2 + 14, by + 30, bw2 - 28, 12, 6); ctx.fillStyle = B.phase === 3 ? '#e85a3a' : B.phase === 2 ? '#e8a23a' : '#7cc46a'; rr(bx2 + 14, by + 30, Math.max(6, (bw2 - 28) * B.hp / B.max), 12, 6);
    ty = short ? Math.max(ty, by + 62) : by + 64;
  }
  // messages wrap onto as many lines as they need
  let toastB = 0; { const fs = narrow ? 15 : 17, font = `600 ${fs}px Fredoka, sans-serif`; let yy = ty;
    for (const t of toasts) { if (S.mode === 'play' || S.mode === 'dialog') t.life -= dt; const lines = wrapText(t.t, tmax - 36, font), w = Math.min(tmax, Math.max(...lines.map(l => ctx.measureText(l).width)) + 36), h = 14 + lines.length * (fs + 4); ctx.globalAlpha = clamp(t.life * 2, 0, 1); ctx.fillStyle = 'rgba(255,248,231,.95)'; rr(tcx - w / 2, yy, w, h, Math.min(17, h / 2)); lines.forEach((l, i) => txt(l, tcx, yy + 7 + (fs + 4) * (i + .5), fs, '#2b2a26', 'center', 600)); ctx.globalAlpha = 1; yy += h + 7; toastB = yy; } }
  toasts = toasts.filter(t => t.life > 0);
  if (S.ztitle && !bossOn) { const t = S.ztitle.t, a = t < .5 ? t / .5 : t > 2.4 ? Math.max(0, (3.2 - t) / .8) : 1, zs = Math.min(narrow ? 30 : 44, W * .078), zy = Math.max(short ? H * .5 : H * .36, toastB + zs * .9); ctx.globalAlpha = a; txt(S.ztitle.n, W / 2, zy, zs, '#fff8e7', 'center', 700, 8); txt(CHN[S.ch], W / 2, zy + zs * .95, Math.max(13, zs * .44), '#fff8e7', 'center', 500, 5); if (S.ztitle.first) txt(THEME[S.ch], W / 2, zy + zs * .95 + Math.max(18, zs * .6), Math.max(12, zs * .38), '#ffe9b0', 'center', 500, 4); ctx.globalAlpha = 1; }
  $('bMap').hidden = S.maxCh < 2 || S.mode !== 'play';
  $('tFriend').style.display = S.friendsMet || S.askPrompt ? 'block' : 'none'; $('tFriend').textContent = S.askPrompt ? (S.askBtn || 'Ask') : 'Friend'; $('tFriend').classList.toggle('ready', S.meter >= 100 || S.askPrompt);
  if (S.askPrompt && S.mode === 'play') {
    const a = .75 + .25 * Math.sin(S.t * 6), msg = S.askMsg || (isTouch ? 'Tap Ask to ask for help' : 'Press F to ask for help'), room = short ? W - 290 : W - 20; let fs = 20; ctx.font = `700 ${fs}px Fredoka, sans-serif`; let tw = ctx.measureText(msg).width; if (tw + 40 > room) { fs = Math.max(13, Math.floor(fs * (room - 40) / tw)); ctx.font = `700 ${fs}px Fredoka, sans-serif`; tw = ctx.measureText(msg).width; }
    const w = tw + 40, hh = fs * 2.1, px = short ? 12 + room / 2 : W / 2, py = short ? H - hh - 14 : H - (isTouch ? 300 : 140); ctx.globalAlpha = a; ctx.fillStyle = '#b48cff'; rr(px - w / 2, py, w, hh, hh / 2); txt(msg, px, py + hh / 2, fs, '#fff', 'center', 700); ctx.globalAlpha = 1;
  }
}

/* ================= loop ================= */
let last = performance.now(); const tbtns = $('tbtns');
function frame(now) {
  let dt = Math.min(.05, (now - last) / 1000); last = now; const rdt = dt; if (S.hitstop > 0) { S.hitstop -= dt; dt *= .06; }
  try {
    if (S.mode !== 'pause') { S.t += dt; AT.t = S.t; }
    if (S.mode === 'title') { const L = lead(); L.x += 90 * dt; if (L.x > 6000) { L.x = 200; heroes.forEach(h => { h.x = 150; }); } L.y = Wd.pathY(L.x); L.dir = [.98, .2]; L.f = 1; L.moving = true; L.w += dt * 11; let slot = 0; S.cut = true; heroes.forEach((h, i) => { if (i !== S.leader) updCompanion(h, dt, slot++); }); }
    else if (S.mode === 'summon') updSummon(dt);
    else if (['play', 'dialog', 'popup', 'end'].includes(S.mode)) update(dt);
    if (S.mode !== 'pause') { for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; } parts = parts.filter(p => p.life > 0); for (const s of slashes) { s.life -= dt; if (s.glow && Math.random() < dt * 70) { const p = 1 - s.life / s.max, a = s.a - s.arc + 2 * s.arc * Math.min(1, p / .42), x = s.x + Math.cos(a) * s.r * ran(.7, 1), y = s.y + Math.sin(a) * s.r * ran(.7, 1); part({ x: SX(x, y), y: SY(x, y) - 22, vy: -30, life: .45, max: .45, s: ran(2, 4), col: '#d8efff', k: 'st' }); } } slashes = slashes.filter(s => s.life > 0); for (const g of ghosts) g.t -= dt; ghosts = ghosts.filter(g => g.t > 0); for (const h of heroes) h.mv = (h.mv || 0) + ((h.moving ? 1 : 0) - (h.mv || 0)) * (1 - Math.exp(-dt * 13)); }
    const [tx, ty] = camTarget(), k = 1 - Math.exp(-rdt * 5.5); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    const tb = S.mode === 'play' ? 'grid' : 'none'; if (tbtns.style.display !== tb) tbtns.style.display = tb;
    const mus = S.pro ? (S.pro.epi ? 'acoustic' : 'acoustic2') : Saga.music() || S.mode === 'title' ? 'calm' : (B && B.active && !B.beaten) ? 'boss' : S.cut || S.mode === 'end' ? 'tender' : zoneMusic();
    music(mus, S.mode === 'pause'); render(dt);
  } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}
/* ================= chapters: travel menu and the saga hooks ================= */
const travel = document.createElement('div'); travel.className = 'ov'; travel.innerHTML = '<div class="card"><h2>Travel</h2><div class="col" id="trList"></div><p class="keys">Go back to any world you have reached.</p></div>'; document.body.append(travel);
const bTravel = document.createElement('button'); bTravel.className = 'big alt'; bTravel.textContent = 'Travel to another land'; $('bQuit').before(bTravel);
const wayPos = () => ({ x: Wd.CAMPS[0].x - 105, y: Wd.CAMPS[0].y - 45 });
function openTravel(fromPause) {
  const L = $('trList'); L.textContent = ''; S.mode = 'pause'; atkHeld = false; for (const k in K) K[k] = false;
  const back = () => { travel.classList.remove('show'); if (fromPause) $('pause').classList.add('show'); else S.mode = 'play'; };
  for (let n = 1; n <= S.maxCh; n++) { const here = n === S.ch, b = document.createElement('button'); b.className = 'big' + (here ? '' : ' alt'); b.textContent = CHN[n] + (here ? ' (you are here)' : ''); b.addEventListener('click', () => { travel.classList.remove('show'); if (here) S.mode = 'play'; else goChapter(n); }); L.append(b); }
  const c = document.createElement('button'); c.className = 'big alt'; c.textContent = 'Close'; c.addEventListener('click', back); L.append(c);
  $('pause').classList.remove('show'); travel.classList.add('show');
}
bTravel.addEventListener('click', () => openTravel(true));
$('bMap').addEventListener('click', () => { if (S.mode === 'play' && !S.cut && !(B && B.active)) openTravel(false); });
Saga.init({
  S, heroes, lead, say, toast, popup, later, part, burstW, heartsFx, floatText, hurt, hurtHero, hitEnemy, hitBoss, nearestTarget, mkEnemy, save, SX, SY, isTouch, endTrial, dmgFor, maxHp, dmgRaw, dog, T, W1,
  chapterEnd, showEnd, goChapter, snapCam, epilogue, rebuildUp, placeParty, STONE_SVG, CHEST_SVG, KEY_SVG, FRIENDS,
  get enemies() { return enemies; }, addEnemy: e => enemies.push(e), clearMinions: () => { enemies = enemies.filter(e => !e.minion); }, tele: t => tele.push(t), shot: s => eShots.push(s), clearHaz: () => { tele = []; eShots = []; },
  pickup: (x, y) => pickups.push({ x, y, t: 0 }), setBoss: b => { B = b; }, get B() { return B; }, get Wd() { return Wd; }, get chests() { return chests; },
});
S.t = 0; initRun(null, 'Soren', 'normal'); KB = makeBoss('king'); BB = makeBoss('bramble');
{ const sv = loadSave(); if (sv) { $('bCont').hidden = false; if (sv.kid) $('kidName').value = sv.kid; } }
if (location.hash === '#debug') window.__G = { S, heroes, get B() { return B; }, get KB() { return KB; }, get BB() { return BB; }, chests, dog, get enemies() { return enemies; }, callFriend, get CASTLE() { return Wd.CASTLE; }, get Wd() { return Wd; }, goChapter, Saga, save, loadWorld, hitBoss, rebuildUp, toast };
requestAnimationFrame(frame);
