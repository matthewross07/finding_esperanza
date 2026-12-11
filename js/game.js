// Finding Esperanza — Retro Procedural 3D Edition (Phase 1 Vertical Slice)
// Preserves narrative (story.js, story2.js), 3-hero party, trials, and 7-style + ambient Web Audio.
import { createRunRNG, generateSeedCode } from './engine/prng.js';
import { initAudio, setMuted, setAudioRng, audio, tone, SFX, music, updateAmbience } from './engine/audio.js';
import { createRenderer3D, to3X, to3Z } from './engine/renderer3d.js';
import { buildWorldProps3D } from './engine/props3d.js';
import { PEOPLE, OUTFITS, SPECIES, createPersonRig, createDogRig, createEnemyRig, createBossRig } from './engine/actors3d.js';
import { createCombatFX3D } from './engine/combatfx3d.js';
import { createSummons3D } from './engine/summons3d.js';
import { createCinematics3D, drawSummonOverlay } from './engine/cinematics.js';
import { createWorld1, buildSpawn1 } from './world.js';
import { T } from './story.js';
import { T2 } from './story2.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b, c, d) => Math.hypot(c - a, d - b);
const $ = id => document.getElementById(id);
const SILENT_DEBUG = new URLSearchParams(location.search).get('mute') === '1';
if (SILENT_DEBUG) setMuted(true);

// ---------- Canvases & 3D Engine ----------
const cv3d = $('cv3d');
const cv2d = $('cv2d');
const ctx = cv2d.getContext('2d');
const view = { W: window.innerWidth, H: window.innerHeight, DPR: 1 };

const r3d = createRenderer3D(cv3d);
const fx3d = createCombatFX3D(r3d);
const summons3d = createSummons3D(r3d, { burst: (...a) => burstW(...a), clearing: (...a) => { if (props3d) props3d.setClearing(...a); } });
const cine3d = createCinematics3D(r3d);

function resizeAll() {
  view.DPR = Math.min(2, window.devicePixelRatio || 1);
  view.W = window.innerWidth;
  view.H = window.innerHeight;
  cv2d.width = Math.round(view.W * view.DPR);
  cv2d.height = Math.round(view.H * view.DPR);
  r3d.resize();
}
addEventListener('resize', resizeAll);
resizeAll();

// ---------- Seeded RNG Helpers ----------
let runRNG = createRunRNG(null);
let Rcomb = runRNG.stream('combat');
const ran = (a, b) => Rcomb.range(a, b);
const rNext = () => Rcomb.next();

// ---------- Game State ----------
const S = {};
const KX2 = 0.7071;
const heroes = ['mom', 'dad', 'kid'].map(id => ({
  id, p: PEOPLE[id], x: 0, y: 0, f: 1, w: 0, moving: false,
  atk: 0, cd: 0, kbt: 0, kx: 0, ky: 0, dir: [KX2, KX2],
  hp: 5, down: 0, inv: 0, revT: 0, svx: 0, svy: 0, mv: 0, trap: null, phone: 0, combo: 0, comboT: 0, roll: 0, focus: 0
}));
const BASE = { mom: { cd: 0.36, base: 6, ranged: true }, dad: { cd: 0.46, base: 11 }, kid: { cd: 0.24, base: 5 } };
const ROLL_T = 0.32;
const COMBO_WINDOW = 0.5;
const lead = () => heroes[S.leader];
const PRON = { mom: ['her', 'her', 'she'], dad: ['him', 'his', 'he'], kid: ['him', 'his', 'he'] };

let Wd = null;
let props3d = null;
let chests = [], enemies = [], shots = [], eShots = [], tele = [], parts = [], slashes = [], pickups = [], timers = [], toasts = [];
let glim = [], summon = null, B = null, KB = null, BB = null;
let SPAWN = [];
let friendBag = null;

const GLIMPSE_AHEAD = 560;
const dog = { x: 0, y: 0, f: -1, w: 0, moving: false, mode: 'hidden', t: 0, a: 0, alpha: 1, hop: 0 };

// 3D Actor Rig Pools
let heroRigs = [];
let dogRig = null;
let glimRigs = [];
let friendRigs = {};
const enemyRigs = new Map();
let bossRigs = {};

function rebuildActorRigs() {
  r3d.disposeGroup(r3d.actorsGroup);
  enemyRigs.clear();
  heroRigs = heroes.map(h => {
    const rig = createPersonRig(r3d.THREE, h.p);
    r3d.actorsGroup.add(rig.root);
    return rig;
  });
  dogRig = createDogRig(r3d.THREE);
  dogRig.root.visible = false;
  r3d.actorsGroup.add(dogRig.root);

  glimRigs = glim.map(() => {
    const dr = createDogRig(r3d.THREE);
    dr.root.visible = false;
    r3d.actorsGroup.add(dr.root);
    return dr;
  });

  friendRigs = {};
  for (const id in Wd.FRIEND_SPOTS) {
    const rig = createPersonRig(r3d.THREE, PEOPLE[id]);
    r3d.actorsGroup.add(rig.root);
    friendRigs[id] = rig;
  }

  bossRigs = {
    king: createBossRig(r3d.THREE, 'king'),
    bramble: createBossRig(r3d.THREE, 'bramble')
  };
  r3d.actorsGroup.add(bossRigs.king.root, bossRigs.bramble.root);
}

// ---------- Rewards & Tiered Seeded Shuffle ----------
const WOOD_R = [
  ['Heart Container', 'Your family gets one more heart.', u => u.hearts++],
  ['Sparkle Power', 'Every attack hits harder.', u => u.power += 0.2],
  ["Mom's Double Sparkle", 'Mom now throws two sparkles at once!', u => u.shots = 2],
  ['Leaf Cloaks', 'New outfit! Leafy cloaks that turn aside thorns and tusks. The whole family shrugs off more hits (+8% armor).', u => { u.outfits.push(1); u.inv += 0.1; u.def += 0.08; }],
  ["Dad's Whirling Staff", "Dad's staff sweep now goes all the way around!", u => u.spin = true],
  ['Heart Container', 'Your family gets one more heart.', u => u.hearts++],
  ["{kid}'s Sword Wave", "{kid}'s sword now sends out a magic wave!", u => u.wave = true],
  ['Speedy Boots', 'Everyone walks faster and dashes farther.', u => { u.speed = 1.12; u.dash = 3.3; }],
  ['Friendship Bracelet', 'The friend meter fills 30% faster.', u => u.bracelet = true],
  ['Big Sparkles', 'Attacks get bigger and stronger.', u => { u.size = 1.35; u.power += 0.15; }],
  ["Mom's Triple Sparkle", 'Three sparkles at once!', u => u.shots = 3],
  ['Heart Container', 'Your family gets one more heart.', u => u.hearts++],
  ['Brave Heart', 'One more heart, and stronger attacks.', u => { u.hearts++; u.power += 0.25; }],
  ['Ranger Gear', 'New outfit! Sturdy ranger gear: stronger attacks, and you shrug off more hits (+10% armor).', u => { u.outfits.push(2); u.power += 0.15; u.def += 0.1; }],
];
const GOLD_R = [
  ['Golden Armor', 'New outfit! Shining golden armor. Hits bounce right off it (+15% armor).', u => { u.outfits.push(3); u.inv += 0.4; u.def += 0.15; }],
  ['Rainbow Attacks', 'Every attack sparkles in rainbow colors and hits much harder.', u => u.rainbow = true],
  ['Golden Heart', 'One more heart, filled with gold.', u => u.hearts++],
  ['Star Power', 'Your attacks are now super strong.', u => u.power += 0.4],
  ['Star Roll', 'Rolling now leaves a trail of stars!', u => { u.dash = 4; u.stars = true; }],
  ['Friend Horn', 'Your friend meter starts full at every boss fight.', u => u.horn = true],
  ['Golden Heart', 'One more heart, filled with gold.', u => u.hearts++],
  ['Party Hat for Esper', 'A tiny party hat. Esper will love it... when you catch her.', u => u.hats.push('party')],
  ['Royal Robes', 'New outfit! Royal robes: stronger attacks, and a little more armor (+8%).', u => { u.outfits.push(4); u.power += 0.2; u.def += 0.08; }],
  ['Crown for Esper', 'A tiny golden crown, for a very good girl.', u => u.hats.push('crown')],
];
const FRIENDS = [
  { id: 'scott', line: 'OBJECTION! ...Sustained!', fx: 'gavel' },
  { id: 'etan', line: 'A bisque of doom. Ladled with love.', fx: 'acid' },
  { id: 'mark', line: 'Hold still. This is poetry.', fx: 'carve' },
  { id: 'sean', line: "You didn't see me. That's the point.", fx: 'knives' },
];

function buildLootOrders(rng) {
  const Rl = rng.stream('loot');
  const woodOrder = [
    ...Rl.shuffle([0, 1, 2, 3, 4]),
    ...Rl.shuffle([5, 6, 7, 8, 9]),
    ...Rl.shuffle([10, 11, 12, 13])
  ];
  const goldOrder = [
    ...Rl.shuffle([0, 1, 2, 3, 4]),
    ...Rl.shuffle([5, 6, 7, 8, 9])
  ];
  return { woodOrder, goldOrder };
}

const easy = () => S.diff === 'easy';
function rebuildUp() {
  const u = { hearts: 5, power: 1, shots: 1, spin: false, wave: false, speed: 1, dash: 2.8, size: 1, rainbow: false, stars: false, bracelet: false, horn: false, inv: 1.1, def: 0, outfits: [0], hats: [] };
  const wo = S.woodOrder || WOOD_R.map((_, i) => i);
  const go = S.goldOrder || GOLD_R.map((_, i) => i);
  for (let i = 0; i < Math.min(S.nW, wo.length); i++) WOOD_R[wo[i]][2](u);
  for (let i = 0; i < Math.min(S.nG, go.length); i++) GOLD_R[go[i]][2](u);
  if (S.kingBeaten) u.hearts++;
  if (easy()) { u.hearts += 2; u.inv *= 1.5; u.def += 0.3; }
  u.def = Math.min(easy() ? 0.8 : 0.6, u.def);
  S.up = u;
}
const maxHp = () => S.up.hearts + Math.floor((S.lvl - 1) / 3);
const xpNeed = l => 30 + l * 25;
const dmgRaw = id => BASE[id].base * S.up.power * (1 + 0.1 * (S.lvl - 1)) * (S.up.rainbow ? 1.4 : 1);
const dmgFor = id => dmgRaw(id) * (easy() ? 1.8 : 1);
const rainbow = () => `hsl(${(S.t * 360) % 360},90%,65%)`;

// ---------- Save / Load ----------
const SKEY = 'finding-esperanza-v3';
const FLAGS = ['momHelped', 'friendsMet', 'logGone', 'kingBeaten', 'hasKey', 'gateOpen', 'rescued', 'chapterDone', 'doorSeen', 'kingMet', 'brambleMet'];

function save() {
  try {
    const o = {
      v: 3, seedCode: S.seedCode, kid: S.kid, diff: S.diff,
      quality: r3d.state.quality, moodOverride: r3d.state.moodOverride,
      lvl: S.lvl, xp: S.xp, nW: S.nW, nG: S.nG, cp: S.cp,
      leader: S.leader, meter: S.meter, nextFriend: S.nextFriend,
      outfit: S.outfit, stones: S.stones, glimpse: S.glimpse, mems: S.mems,
      seen: S.seen, camps: S.campSeen, open: S.open, ch: S.ch, maxCh: S.maxCh,
      cps: { ...S.cps, [S.ch]: S.cp }, sg: S.sg, post: S.post
    };
    FLAGS.forEach(f => (o[f] = !!S[f]));
    localStorage.setItem(SKEY, JSON.stringify(o));
  } catch (_) {}
}

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SKEY) || 'null');
    if (!s || s.v !== 3) return null;
    return s;
  } catch (_) {
    return null;
  }
}

const CHN = { 1: 'Chapter 1 · The Whispering Wood' };
const THEME = { 1: 'where small worries hide' };
const chDone = () => !!S.chapterDone;
const goldOk = () => !!S.hasKey;

function loadWorld() {
  Wd = createWorld1(runRNG);
  r3d.buildWorldVisuals(Wd, runRNG);
  props3d = buildWorldProps3D(r3d, Wd, runRNG);
  fx3d.clear();
  summons3d.clear();

  chests = Wd.CHESTS.map(c => ({ ...c, open: S.open.includes(c.id) }));
  glim = Wd.GLIMPSES.map((g, i) => ({ ...g, x0: g.x, state: S.glimpse.includes(i) ? 'gone' : 'wait', t: 0 }));
  SPAWN = buildSpawn1(Wd, runRNG);
  spawnEnemies();

  shots = []; eShots = []; tele = []; parts = []; slashes = []; pickups = [];
  summon = null; B = null; S.trial = null; S.askPrompt = false; S.askFn = null; S.cut = false;
  heroes.forEach(h => { h.trap = null; h.phone = 0; });
  Wd.LANTERNS.forEach(l => (l.lit = false));
  Object.assign(dog, { mode: 'hidden', alpha: 1, hop: 0 });
  S.portal = chDone() ? 1 : 0;
  S.portalOpening = false;
  S.musReg = null;
  S.zone = -1;

  KB = makeBoss('king');
  BB = makeBoss('bramble');
  if (S.kingBeaten) KB.beaten = true;
  if (S.hasKey) BB.beaten = true;

  rebuildActorRigs();
}

function showEnd(kick, h, p) {
  S.mode = 'end';
  atkHeld = false;
  $('endKick').textContent = kick;
  $('endH').textContent = h;
  $('endP').textContent = p;
  $('endStats').textContent = `Level ${S.lvl} · Heart Stones ${S.stones}/3 · Memories ${S.mems.length} · Seed ${S.seedCode}`;
  $('bNext').hidden = true;
  $('endNext').hidden = false;
  $('endNext').textContent = 'Phase 1 vertical slice complete! Chapters 2 & 3 arrive in Phase 3.';
  $('end').classList.add('show');
}

function initRun(sv, kid, diff, seedInput) {
  const chosenSeed = sv?.seedCode || seedInput || generateSeedCode();
  runRNG = createRunRNG(chosenSeed);
  Rcomb = runRNG.stream('combat');
  setAudioRng(() => runRNG.stream('audio').next());
  const { woodOrder, goldOrder } = buildLootOrders(runRNG);
  friendBag = runRNG.stream('loot').bag([0, 1, 2, 3]);

  Object.assign(S, {
    mode: 'title',
    seedCode: runRNG.code,
    woodOrder,
    goldOrder,
    t: S.t || 0,
    kid: sv?.kid || kid || 'Soren',
    diff: sv?.diff || diff || 'easy',
    lvl: sv?.lvl || 1,
    xp: sv?.xp || 0,
    nW: sv?.nW || 0,
    nG: sv?.nG || 0,
    cp: sv?.cps?.[1] ?? sv?.cp ?? 0,
    leader: sv?.leader ?? 2,
    meter: sv?.meter || 0,
    nextFriend: sv?.nextFriend || 0,
    outfit: sv?.outfit || 0,
    stones: sv?.stones || 0,
    glimpse: sv?.glimpse || [],
    mems: sv?.mems || [],
    pro: null,
    flash: 0,
    cue: {},
    themeSeen: {},
    hitstop: 0,
    slow: 0,
    focus: 0,
    pdCd: 0,
    tgt: null,
    trialFriend: null,
    ch: 1,
    maxCh: 1,
    cps: sv?.cps || {},
    sg: sv?.sg || {},
    open: sv?.open || [],
    post: sv?.post || {},
    hopT: 0,
    askFn: null,
    askMsg: null,
    seen: sv?.seen || {},
    campSeen: sv?.camps || [],
    musReg: null,
    trial: null,
    askPrompt: false,
    helpAsked: false,
    phoneT: 25,
    phoneN: 0,
    shake: 0,
    cut: false,
    zone: -1,
    ztitle: null,
    portal: 0,
    msgCd: 0
  });
  FLAGS.forEach(f => (S[f] = !!sv?.[f]));
  if (sv?.quality) r3d.setQuality(sv.quality);
  if (sv?.moodOverride) r3d.setMoodOverride(sv.moodOverride);

  PEOPLE.kid.name = S.kid;
  rebuildUp();
  if (!S.up.outfits.includes(S.outfit)) S.outfit = 0;

  loadWorld();
  timers = [];
  toasts = [];
  S.hp = maxHp();
  S.inv = 0;
  S.dashT = 0;
  S.dashCd = 0;

  placeParty(Wd.CAMPS[S.cp] || Wd.CAMPS[0]);
  snapCam();
}

const compMax = () => 3 + Math.floor((S.up ? S.up.hearts : 5) / 3);
function placeParty(c) {
  heroes.forEach((h, i) => {
    h.x = c.x + 50 - i * 30;
    h.y = c.y - 20 + i * 24;
    h.kbt = 0;
    h.hp = compMax();
    h.down = 0;
    h.inv = 0;
    h.revT = 0;
    h.svx = 0;
    h.svy = 0;
    h.mv = 0;
  });
}

// ---------- Enemies ----------
const WORRY = {
  buzz: { tcol: '#d4e6ff', words: ['Bzzt...', 'Ping!', 'Just one more...', 'Later... later...'] },
  weight: { tcol: '#ffe4b8', words: ['So much to do...', 'Do not forget...', 'Hurry, hurry...', 'And then... and then...'] },
  dread: { tcol: '#e6d8ff', words: ['What was that?', 'Too dark...', 'Stay close...', 'Is anyone there?'] }
};
const ESTAT = { acorn: [34, 85], slime: [47, 65], crow: [26, 125], beetle: [74, 55] };

function mkEnemy(s) {
  const zm = 1 + s.tier * 0.55;
  const b = ESTAT[s.ai || s.type] || ESTAT.slime;
  const isElite = !!s.elite;
  const maxHpVal = Math.round(b[0] * zm * (isElite ? (easy() ? 2.6 : 4) : 1));
  return {
    type: s.type, ai: s.ai || s.type,
    x: s.x, y: s.y, hx: s.x, hy: s.y,
    z: s.tier, tier: s.tier, dark: s.dark,
    max: maxHpVal, hp: maxHpVal,
    spd: b[1] * (1 + s.tier * 0.06) * (easy() ? 0.85 : 1) * (isElite ? 0.85 : 1),
    t: rNext() * 5, wt: 0, wx: s.x, wy: s.y,
    face: 1, flash: 0, kbt: 0, kx: 0, ky: 0,
    dead: false, dieT: 0, bornT: s.minion ? 0.35 : 0, resp: 0,
    hop: 0, alt: 1, poise: 0, moving: false,
    st: 'idle', stT: 0, stD: 0, tl: null, hitSet: new Set(),
    cd: 0.8 + rNext() * 1.2, cdx: 0, cdy: 0, orb: rNext() < 0.5 ? 1 : -1,
    minion: s.minion, worry: s.worry,
    sc: isElite ? 1.75 : 1, r: isElite ? 30 : 18,
    ...(isElite ? { elite: true, name: s.elite } : {})
  };
}
function spawnEnemies() {
  enemies = SPAWN.map(mkEnemy);
}

// ---------- Particles & Story UI Helpers ----------
function part(o) {
  if (parts.length > 500) parts.splice(0, 120);
  parts.push(Object.assign({ vx: 0, vy: 0, vz: 0, g: 0, life: 0.6, max: 0.6, s: 4, col: '#fff', k: 's' }, o));
}
function burstW(wx, wy, h, col, n, sp, k) {
  const baseH = Wd ? Wd.sampleHeight(wx, wy).height : 0;
  for (let i = 0; i < n; i++) {
    const a = ran(0, TAU);
    const v = ran(0.3, 1) * (sp || 160);
    const l = ran(0.35, 0.8);
    part({
      wx,
      wy,
      wy3: baseH,
      h: h * 0.025,
      vx: Math.cos(a) * v,
      vz: Math.sin(a) * v,
      vy: ran(1.5, 4.2),
      g: 9.5,
      life: l,
      max: l,
      s: ran(2.2, 4.2),
      col,
      k: k || 's'
    });
  }
}
function floatText(wx, wy, h, t, col) {
  part({ wx, wy, h: h * 0.03, vy: 1.6, life: 0.9, max: 0.9, k: 't', text: String(t), col: col || '#fff' });
}
function heartsFx(wx, wy, n) {
  for (let i = 0; i < n; i++) {
    part({ wx: wx + ran(-24, 24), wy: wy + ran(-24, 24), h: 1.1, vy: 1.8, life: 0.95, max: 0.95, s: 4, col: '#ff6b8a', k: 'h' });
  }
}
function toast(t) {
  toasts.push({ t, life: 3.2 });
  if (toasts.length > 3) toasts.shift();
}

const WHO = { Mom: '#d9562a', Dad: '#2f78b0', Esperanza: '#b0765c', Brambleroot: '#5b7a2a', 'King Blorpus': '#3f8f3a', Tip: '#2f6b45', Mark: '#3fa37a', Scott: '#6a8a5a', Sean: '#5a5a7a', Etan: '#8a2a3a' };
function say(lines, cb) {
  S.dq = lines.slice();
  S.dcb = cb || null;
  S.mode = 'dialog';
  atkHeld = false;
  nextLine();
}
function nextLine() {
  if (!S.dq.length) {
    $('dlg').hidden = true;
    S.mode = 'play';
    const cb = S.dcb;
    S.dcb = null;
    if (cb) cb();
    return;
  }
  let [who, t, cueName] = S.dq.shift();
  if (cueName) S.cue[cueName] = S.t;
  if (who === 'KID') who = S.kid;
  t = t.replace(/\{kid\}/g, S.kid);
  $('dWho').textContent = who;
  $('dWho').style.display = who ? 'block' : 'none';
  $('dWho').style.color = WHO[who] || '#c98a12';
  $('dTxt').textContent = t;
  $('dTxt').style.fontStyle = who ? 'normal' : 'italic';
  $('dlg').hidden = false;
  S.dlgReady = performance.now() + 260;
}

const CHEST_SVG = g => {
  const [body, shade, lid, trim] = g ? ['#f6bc3a', '#dc9426', '#c98312', '#fff3b8'] : ['#b06c3c', '#8a4e2a', '#74401f', '#ecc060'];
  const star = (x, y, r) => `<path d="M${x} ${y - r}l${r * 0.28} ${r * 0.72}l${r * 0.72} ${r * 0.28}l${-r * 0.72} ${r * 0.28}l${-r * 0.28} ${r * 0.72}l${-r * 0.28} ${-r * 0.72}l${-r * 0.72} ${-r * 0.28}l${r * 0.72} ${-r * 0.28}z" fill="#fffbe0"/>`;
  return `<svg viewBox="0 0 92 80"><defs><radialGradient id="chG"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".55" stop-color="#ffd24a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient></defs>`
    + `<circle cx="46" cy="34" r="36" fill="url(#chG)"/><ellipse cx="46" cy="75" rx="33" ry="4" fill="rgba(0,0,0,.16)"/>`
    + `<path d="M15 33L19 13Q46 1 73 13L77 33z" fill="${lid}"/><path d="M20 33L23 17Q46 8 69 17L72 33z" fill="#4a2a14" opacity=".55"/>`
    + `<path d="M26 14l4 0l1 19h-7zM62 14l4 0l2 19h-7z" fill="${trim}" opacity=".9"/>`
    + `<path d="M16 28h60v10H16z" fill="#fff1a8"/><circle cx="33" cy="30" r="5" fill="#ffd84a"/><circle cx="44" cy="27" r="5.5" fill="#ffe27a"/><circle cx="56" cy="30" r="5" fill="#ffd84a"/><path d="M50 18l5 7l-5 7l-5-7z" fill="${g ? '#ff5a7a' : '#6ad8ff'}"/>`
    + `<path d="M12 37h68l-4 33a4 4 0 0 1-4 3.500H20a4 4 0 0 1-4-3.500z" fill="${body}"/><path d="M14.500 52h63l-1.200 10H15.700z" fill="${shade}"/>`
    + `<path d="M23 37h9l-.800 36.500h-7.200zM60 37h9l-1 36.500h-7.200z" fill="${trim}"/><rect x="9.500" y="33.500" width="73" height="6.500" rx="2.500" fill="${g ? '#7a4a10' : '#3e2414'}"/>`
    + `<rect x="39.500" y="36" width="13" height="15" rx="3" fill="${trim}"/><circle cx="46" cy="42" r="2.300" fill="#4a2a14"/><rect x="45" y="42" width="2" height="5.500" rx="1" fill="#4a2a14"/>`
    + star(13, 14, 6) + star(80, 20, 4.5) + star(70, 5, 3.5) + `</svg>`;
};
const KEY_SVG = '<svg viewBox="0 0 92 80"><circle cx="28" cy="40" r="18" fill="none" stroke="#f2b632" stroke-width="9"/><rect x="42" y="35" width="40" height="10" rx="4" fill="#f2b632"/><rect x="66" y="43" width="7" height="14" rx="2" fill="#f2b632"/><rect x="76" y="43" width="6" height="10" rx="2" fill="#f2b632"/></svg>';
const STONE_SVG = '<svg viewBox="0 0 92 80"><circle cx="46" cy="42" r="30" fill="rgba(255,80,110,.2)"/><path d="M46 66C20 48 22 22 36 20c6-1 10 4 10 8 0-4 4-9 10-8 14 2 16 28-10 46z" fill="#ff4a6a"/><circle cx="38" cy="32" r="4" fill="#fff" opacity=".7"/></svg>';

function popup(icon, kick, title, desc, btn, cb) {
  S.mode = 'popup';
  atkHeld = false;
  $('pIcon').innerHTML = icon;
  $('pKick').textContent = kick;
  $('pTitle').textContent = title;
  $('pDesc').textContent = desc;
  $('pOk').textContent = btn;
  $('pop').classList.add('show');
  S.popCb = cb || null;
  S.popReady = performance.now() + 420;
}
function closePop() {
  if (performance.now() < S.popReady) return;
  $('pop').classList.remove('show');
  S.mode = 'play';
  const cb = S.popCb;
  S.popCb = null;
  if (cb) cb();
}
// Show a popup after a beat, so what set it off (a chest lid lifting) is seen first.
function popupSoon(delay, ...args) {
  const go = () => { if (S.mode === 'play') popup(...args); else later(0.25, go); };
  later(delay, go);
}
function later(t, f) {
  timers.push({ t, f });
}

// ---------- Combat ----------
function nearestTarget(x, y, r) {
  let best = null, bd = r;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = dist(x, y, e.x, e.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (B && B.active && !B.beaten) {
    const d = dist(x, y, B.x, B.y) - B.r;
    if (d < bd) best = B;
  }
  return best;
}
function addMeter(v) {
  if (!S.friendsMet) return;
  S.meter = Math.min(100, S.meter + v * (S.up.bracelet ? 1.3 : 1));
}
function worryLift(e) {
  const w = WORRY[e.worry];
  if (!w || !Rcomb.chance(0.32)) return;
  floatText(e.x, e.y, 74, Rcomb.pick(w.words), w.tcol);
}
function speciesName(e) {
  return (e.dark ? 'Shadow ' : '') + (SPECIES[e.ai] || SPECIES.slime).name;
}
function setSt(e, st, d = 0) { e.st = st; e.stT = 0; e.stD = d; }
function cancelTele(e) { if (e.tl) { e.tl.done = true; e.tl = null; } }
function flipBeetle(e) {
  cancelTele(e);
  e.poise = 0;
  setSt(e, 'flip', easy() ? 3.2 : 2.4);
  floatText(e.x, e.y, 86, 'Flipped!', '#9ff0ff');
  burstW(e.x, e.y, 20, '#9ff0ff', 8, 160, 'st');
}
function staggerEnemy(e, dur) {
  if (e.ai === 'beetle') return flipBeetle(e);
  cancelTele(e);
  e.poise = 0;
  e.hop = 0;
  setSt(e, 'stun', dur);
  burstW(e.x, e.y, 30, '#fff6c8', 6, 120, 'st');
}
// o.fin: a combo finisher (breaks guards, staggers). o.pure: ignores armour (friend summons).
function hitEnemy(e, d, ax, ay, kb, o = {}) {
  if (e.dead) return;
  const fin = !!o.fin;
  const open = e.st === 'recover' || e.st === 'stun' || e.st === 'flip';
  let col = '#ffffff';
  if (e.ai === 'beetle' && !open && !o.pure) {
    // The shell faces wherever the beetle faces. Hits from the front glance off.
    const front = e.fdx != null && (-ax * e.fdx - ay * e.fdy) > 0.25;
    if (front && fin) flipBeetle(e);
    else if (front) {
      d *= easy() ? 0.55 : 0.35;
      kb *= 0.3;
      col = '#c8d4e0';
      part({ wx: e.x - ax * 14, wy: e.y - ay * 14, h: 0.5, life: 0.22, max: 0.22, s: 20, col: '#e8f0ff', k: 'r' });
      tone(1250, 0.05, 'square', 0.03, 0, 0.7);
      if (Rcomb.chance(0.3)) floatText(e.x, e.y, 96, 'Clank!', '#d8dde0');
    }
  }
  if (open && !o.pure) { d *= 1.5; col = '#ffe27a'; }
  if (e.elite) kb *= 0.3;
  e.hp -= d;
  e.flash = 0.12;
  e.kbt = 0.14;
  e.kx = ax * kb;
  e.ky = ay * kb;
  floatText(e.x, e.y, 52, Math.round(d), col);
  burstW(e.x, e.y, 18, '#fff6c8', fin ? 9 : 4, fin ? 190 : 120, fin ? 'st' : 's');
  SFX.hit();
  addMeter(d * 0.2);

  if (e.hp <= 0) {
    worryLift(e);
    cancelTele(e);
    e.dead = true;
    e.dieT = 0.32;
    e.hop = 0;
    // Calmed creatures stay calm for a good while, and never come back while you are close.
    e.resp = e.minion ? 1e9 : easy() ? 420 : 300;
    burstW(e.x, e.y, 18, '#fff6c8', 12, 200);
    burstW(e.x, e.y, 18, Wd.REG[1 + Math.min(4, e.tier)]?.leaf || '#ffd76a', 6, 140, 'st');
    part({ wx: e.x, wy: e.y, h: 0.12, life: 0.4, max: 0.4, s: 46 * (e.sc || 1), col: '#fff6c8', k: 'r' });
    gainXP(e.minion ? 4 : e.elite ? 60 + e.tier * 25 : 8 + e.tier * 6);
    if (e.elite) {
      e.resp = 1e9;
      for (let i = 0; i < 3; i++) pickups.push({ x: e.x + ran(-50, 50), y: e.y + ran(-50, 50), t: 0 });
      toast(e.name + ' is calm again. The worry lifted.');
      r3d.state.shake = 10;
    } else if (Rcomb.chance(easy() ? 0.45 : 0.22)) {
      pickups.push({ x: e.x, y: e.y, t: 0 });
    }
    SFX.pop();
    return;
  }
  // Enough damage in a short time, or one finisher, knocks a creature out of its attack.
  e.poise = (e.poise || 0) + d / e.max + (fin ? 0.6 : 0);
  if (!open && e.poise >= (e.elite ? 1.0 : 0.55)) staggerEnemy(e, e.elite ? 0.8 : 1.0);
}
function hitBoss(d, fromFriend) {
  if (!B || B.beaten) return;
  if (B === BB && S.trial === 'kid' && !fromFriend) d *= [0.25, 0.55, 0.82, 1][lanternsLit()];
  if ((B.rest || 0) > 0 && !fromFriend) d *= 1.35;
  B.hp -= d;
  B.flash = 0.1;
  floatText(B.x + ran(-40, 40), B.y, B.kind === 'king' ? 140 : 190, Math.round(d), fromFriend ? '#9affc8' : '#ffe27a');
  burstW(B.x, B.y, ran(40, 120), '#fff6c8', 4, 140);
  SFX.hit();
  if (!fromFriend) addMeter(d / (B.max * 0.45) * 100);
  if (B.hp <= 0) {
    B.hp = 0;
    bossDefeated();
  }
}
function gainXP(n) {
  S.xp += n * (easy() ? 1.5 : 1);
  while (S.xp >= xpNeed(S.lvl)) {
    S.xp -= xpNeed(S.lvl);
    S.lvl++;
    S.hp = Math.min(maxHp(), S.hp + 2);
    SFX.level();
    toast('Level up! Now level ' + S.lvl);
    const L = lead();
    burstW(L.x, L.y, 30, '#ffd24a', 18, 220, 'st');
  }
}

// Three-beat combo. Beats one and two are quick; the third is the finisher:
// it hits harder, reaches further, staggers, and flips Horn Beetles.
function heroAttack(h, mult, isLead) {
  const bs = BASE[h.id];
  const tgt = nearestTarget(h.x, h.y, bs.ranged ? 470 : 185);
  if (!tgt && !isLead) return;
  const step = h.comboT > 0 ? (h.combo % 3) + 1 : 1;
  const fin = step === 3;
  h.combo = step;
  h.atkD = h.atk = { mom: fin ? 0.34 : 0.22, dad: fin ? 0.46 : 0.3, kid: fin ? 0.36 : 0.18 }[h.id];
  h.cd = bs.cd * (fin ? 1.85 : 1) * (isLead ? 1 : 1.6);
  h.comboT = h.cd + COMBO_WINDOW;

  let ax = h.dir[0], ay = h.dir[1], td = 1e9;
  if (tgt) {
    td = dist(h.x, h.y, tgt.x, tgt.y) || 1;
    ax = (tgt.x - h.x) / td;
    ay = (tgt.y - h.y) / td;
    h.dir = [ax, ay];
    h.f = (ax + ay) >= 0 ? 1 : -1;
  }
  let dmg = dmgFor(h.id) * mult * (fin ? 1.8 : 1);
  let counter = false;
  if (isLead && S.focus > 0) {
    // A blow thrown right after a clean dodge.
    counter = true;
    S.focus = 0;
    dmg *= 2;
    floatText(h.x, h.y, 96, 'Counter!', '#9ff0ff');
    r3d.state.punch = 1;
  }
  const a0 = Math.atan2(ay, ax);

  if (bs.ranged) {
    const big = fin || counter;
    shots.push({
      x: h.x + Math.cos(a0) * 16, y: h.y + Math.sin(a0) * 16, vx: Math.cos(a0) * (big ? 540 : 620), vy: Math.sin(a0) * (big ? 540 : 620),
      life: 0.8, dmg, r: (big ? 20 : 12) * S.up.size, hit: new Set(), pierce: big, kind: 'spark', small: !isLead, fin: big
    });
    for (let i = 1; i < S.up.shots; i++) {
      const side = i % 2 ? 1 : -1;
      const a = a0 + side * 1.6;
      shots.push({ x: h.x, y: h.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, life: 1.8, dmg: dmg * 0.85, r: 11 * S.up.size, hit: new Set(), pierce: false, kind: 'homing', side, age: 0, tg: tgt, small: !isLead });
    }
    if (isLead) { SFX.shot(); if (big) tone(990, 0.18, 'triangle', 0.05, 0, 1.6); }
    return;
  }

  const dad = h.id === 'dad';
  // Step into the swing.
  const reach = dad ? 100 : 78;
  if (td > reach * 0.55 || !tgt) {
    const lunge = fin ? 330 : 240;
    h.kx = ax * lunge; h.ky = ay * lunge; h.kbt = fin ? 0.11 : 0.075;
  }
  const rad = reach * (S.up.size > 1 ? 1.12 : 1) * (fin ? 1.3 : 1);
  const full = fin || (dad && S.up.spin);
  const arc = dad ? 1.3 : 1.1;
  const life = dad ? (fin ? 0.42 : 0.3) : (fin ? 0.32 : 0.18);
  slashes.push({ x: h.x + ax * 12, y: h.y + ay * 12, a: a0, arc: full ? Math.PI : arc, r: rad, life, max: life, col: counter ? '#9ff0ff' : dad ? '#a8d4ff' : '#ffe9a8', small: !isLead, glow: dad, fin, dir: step === 2 ? -1 : 1 });

  let hits = 0;
  const fx = [];
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (d > rad + (e.r || 18)) continue;
    let df = Math.atan2(dy, dx) - a0;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    if (full || Math.abs(df) <= arc || d < 34) {
      hitEnemy(e, dmg, dx / d, dy / d, (dad ? 360 : 230) * (fin ? 1.7 : 1), { fin: fin && isLead });
      hits++;
      fx.push([e.x, e.y]);
    }
  }
  if (B && B.active && !B.beaten) {
    const d = dist(h.x, h.y, B.x, B.y);
    if (d < rad + B.r) {
      hitBoss(dmg);
      hits++;
      fx.push([lerp(h.x, B.x, 0.7), lerp(h.y, B.y, 0.7)]);
    }
  }
  if (!dad && S.up.wave) {
    shots.push({ x: h.x, y: h.y, vx: ax * 460, vy: ay * 460, life: fin ? 0.6 : 0.45, dmg: dmg * 0.7, r: fin ? 30 : 22, hit: new Set(), pierce: true, kind: 'wave', a: a0 });
  }
  if (dad && fin) {
    // The slam leaves a ring on the ground whether or not it connects.
    part({ wx: h.x + ax * 40, wy: h.y + ay * 40, h: 0.12, life: 0.45, max: 0.45, s: rad, col: '#bfe0ff', k: 'r' });
    burstW(h.x + ax * 40, h.y + ay * 40, 6, '#d8efff', 8, 200, 'st');
  }
  if ((dad || fin) && hits) {
    for (const [ex, ey] of fx) {
      part({ wx: ex, wy: ey, h: 0.2, life: 0.4, max: 0.4, s: isLead ? 56 : 38, col: dad ? '#bfe0ff' : '#fff1b8', k: 'r' });
      burstW(ex, ey, 24, dad ? '#d8efff' : '#fff1b8', 5, 160, 'st');
    }
  }
  if (isLead) {
    if (hits) {
      S.hitstop = fin ? 0.11 : dad ? 0.06 : 0.04;
      r3d.state.shake = Math.max(r3d.state.shake, fin ? 9 : dad ? 5 : 2.5);
      if (fin) r3d.state.punch = Math.max(r3d.state.punch, 0.7);
    }
    if (dad) hits || fin ? SFX.staffHit() : SFX.staff();
    else SFX.swing();
    if (fin) tone(dad ? 110 : 660, 0.16, dad ? 'sine' : 'triangle', 0.06, 0, dad ? 0.6 : 1.5);
  } else if (dad && hits && Rcomb.chance(0.5)) {
    SFX.staff();
  }
}

function pickTarget(e, r) {
  let best = null, bd = 1e9;
  heroes.forEach((h, i) => {
    if (h.down > 0 || h.trap) return;
    const d = dist(e.x, e.y, h.x, h.y) * (i === S.leader ? 0.8 : 1);
    if (d < bd) { bd = d; best = h; }
  });
  return bd < r ? best : null;
}

function blockedHit(h) {
  floatText(h.x, h.y, 84, 'Blocked!', '#bfe0ff');
  part({ wx: h.x, wy: h.y, h: 0.3, life: 0.3, max: 0.3, s: 34, col: '#d8efff', k: 'r' });
  tone(880, 0.08, 'triangle', 0.05, 0, 1.4);
}
function hurtHero(h, sx, sy) {
  if (h === lead()) return hurt(sx, sy);
  if (h.inv > 0 || h.down > 0 || h.trap || S.cut || S.mode !== 'play') return;
  if (Rcomb.chance(S.up.def)) { blockedHit(h); h.inv = 0.6; return; }
  h.hp--;
  h.inv = easy() ? 3 : 2.2;
  const d = dist(sx, sy, h.x, h.y) || 1;
  h.kx = ((h.x - sx) / d) * 380;
  h.ky = ((h.y - sy) / d) * 380;
  h.kbt = 0.15;
  burstW(h.x, h.y, 26, '#ff6b6b', 8);
  tone(300, 0.2, 'sawtooth', 0.04, 0, 0.5);
  if (h.hp <= 0) {
    h.hp = 0;
    h.down = easy() ? 5 : 12;
    h.revT = 0;
    toast(`${h.p.name} needs a minute. Stand next to ${PRON[h.id][0]} to help ${PRON[h.id][0]} up.`);
  }
}
function revive(h, auto) {
  h.down = 0;
  h.revT = 0;
  h.hp = auto ? 1 : Math.ceil(compMax() / 2);
  h.inv = 1.2;
  heartsFx(h.x, h.y, 5);
  SFX.heal();
  toast(auto ? `${h.p.name} is back on ${PRON[h.id][1]} feet.` : 'A hug! ' + h.p.name + ' is back up.');
}
function perfectDodge(sx, sy) {
  if (S.pdCd > 0) return;
  const L = lead();
  S.pdCd = 0.9;
  S.focus = 2.4;
  S.slow = 0.28;
  r3d.state.punch = 0.6;
  floatText(L.x, L.y, 90, 'Dodged!', '#9ff0ff');
  part({ wx: L.x, wy: L.y, h: 0.3, life: 0.4, max: 0.4, s: 44, col: '#9ff0ff', k: 'r' });
  tone(1320, 0.12, 'sine', 0.05, 0, 1.5);
  addMeter(5);
}
function hurt(sx, sy) {
  const L = lead();
  if (S.mode !== 'play' || S.cut) return;
  // Rolling through an attack at the right moment opens a counter window.
  if (S.dashT > 0) { perfectDodge(sx, sy); return; }
  if (S.inv > 0) return;
  if (Rcomb.chance(S.up.def)) { blockedHit(L); S.inv = Math.max(S.inv, 0.6); return; }
  S.hp--;
  S.inv = S.up.inv;
  S.focus = 0;
  L.combo = 0; L.comboT = 0;
  const d = dist(sx, sy, L.x, L.y) || 1;
  L.kx = ((L.x - sx) / d) * 420;
  L.ky = ((L.y - sy) / d) * 420;
  L.kbt = 0.16;
  r3d.state.shake = 8;
  S.hitstop = Math.max(S.hitstop, 0.06);
  SFX.hurt();
  burstW(L.x, L.y, 26, '#ff6b6b', 10);
  addMeter(6);
  if (S.hp <= 0) faint();
}
function faint() {
  S.mode = 'faint';
  atkHeld = false;
  const inBoss = B && B.active;
  $('fade').textContent = inBoss
    ? (easy() ? 'The boss keeps its scratches. Rest up and try again!' : 'Rest up, team. The boss healed too. You can do it!')
    : 'Whew! The family rests by the campfire...';
  $('fade').classList.add('on');
  setTimeout(() => {
    placeParty(Wd.CAMPS[S.cp]);
    S.hp = maxHp();
    S.inv = 1.5;
    if (B && B.active) {
      endTrial();
      S.askPrompt = false;
      if (!easy()) Wd.LANTERNS.forEach(l => (l.lit = false));
      B.active = false;
      B.wind = 0;
      B.pend = null;
      B.hop = 0;
      Object.assign(B, B.home);
      if (!easy()) B.hp = B.max;
      S.askFn = null;
      tele = [];
      eShots = [];
      enemies = enemies.filter(e => !e.minion);
    }
    snapCam();
    $('fade').classList.remove('on');
    S.mode = 'play';
    toast('Hearts refilled. You can do it!');
  }, 2200);
}
function dash() {
  if (S.dashCd > 0 || S.cut) return;
  const L = lead();
  // Roll the way the stick points, or the way the hero faces.
  let ix = 0, iy = 0;
  if (K.ArrowLeft || K.KeyA) ix--;
  if (K.ArrowRight || K.KeyD) ix++;
  if (K.ArrowUp || K.KeyW) iy--;
  if (K.ArrowDown || K.KeyS) iy++;
  ix += joy.x; iy += joy.y;
  if (Math.hypot(ix, iy) > 0.2) {
    let [wx, wy] = r3d.screenToWorldDir(ix, iy);
    const wl = Math.hypot(wx, wy) || 1;
    L.dir = [wx / wl, wy / wl];
  }
  S.dashT = ROLL_T;
  S.dashCd = 0.62;
  S.inv = Math.max(S.inv, ROLL_T + 0.04);
  L.atk = 0;
  L.kbt = 0;
  SFX.dash();
  burstW(L.x, L.y, 6, '#ffffff', 6, 90);
}
function switchLeader() {
  if (S.cut) return;
  if (S.trial) {
    toast(({ kid: 'This trial is ' + S.kid + "'s to face.", mom: 'Mom has to face this one... for now.' })[S.trial]);
    return;
  }
  const n1 = (S.leader + 1) % 3;
  const n2 = (S.leader + 2) % 3;
  if (heroes[n1].down > 0 && heroes[n2].down > 0) {
    toast('Help ' + heroes.filter((_, i) => i !== S.leader).map(h => h.p.name).join(' and ') + ' up first!');
    return;
  }
  if (heroes[n1].down > 0) S.leader = n1;
  S.leader = (S.leader + 1) % 3;
  const L = lead();
  burstW(L.x, L.y, 30, L.p.col, 14, 150);
  toast(L.p.name + ' leads! ' + ({ mom: 'Sparkle Shot', dad: 'Staff Sweep', kid: 'Brave Blade' })[L.id]);
  SFX.pop();
}

// ---------- Friends ----------
const SUMMON = {
  scott: { D: 10, hit: 5.2, bg: '20,16,48', card: ['SCOTT', 'Public Defender · Summon: Gavel of Justice'], lines: [[1.4, 3, 'Your Honor... I OBJECT.'], [3.1, 4.9, '...to every rotten thing this bully has ever done.'], [6.4, 8.8, 'Case closed. Pro bono.']], big: 'ORDER IN THE COURT!!' },
  etan: { D: 8.5, hit: 5.6, bg: '52,26,10', card: ['ETAN', 'Chef · Poet · Landlord · Summon: Bisque of Doom'], lines: [[6.2, 8, 'Bon appétit.']], poem: ['Oh, broth.', 'Oh, bubbling green.', 'You are the saddest soup', 'this forest has ever seen.'] },
  mark: { D: 8.5, hit: 5.8, bg: '10,18,44', card: ['MARK', 'Doctor · Poet · Summon: Surgical Sonnet'], lines: [[1.2, 2.2, 'Hold still.'], [6.3, 8.2, 'Clean incision. Lovely meter.']], poem: ['This will not hurt a bit,', 'or maybe just a smidge.', 'A little rhyme, a little cut,', 'then off you go. Goodbye!'] },
  sean: { D: 8, hit: 5.4, bg: '4,4,8', card: ['SEAN', 'Inclusion Expert · Assassin · Summon: Everyone Is Invited'], lines: [[1.4, 2.8, '...you never saw me.'], [6, 7.8, 'Everyone is welcome here. Except you.']] }
};
function callFriend() {
  if (!S.friendsMet || S.meter < 100 || summon || S.cut) return;
  const idx = friendBag ? friendBag() : S.nextFriend % 4;
  const f = FRIENDS[idx];
  S.nextFriend++;
  S.meter = 0;
  if (S.trial === 'kid') S.trialFriend = PEOPLE[f.id].name;
  startSummon(f, null);
}
function startSummon(f, special) {
  const L = lead();
  let tx = L.x + 200 * L.dir[0], ty = L.y + 200 * L.dir[1], tgt = null;
  if (special === 'log') {
    tx = Wd.HEDGE_X; ty = Wd.LOG_Y;
  } else if (B && B.active && !B.beaten) {
    tgt = B; tx = B.x; ty = B.y;
  } else {
    const e = nearestTarget(L.x, L.y, 700);
    if (e) { tgt = e; tx = e.x; ty = e.y; }
  }
  summon = {
    f, def: SUMMON[f.id], t: 0, tx, ty, tgt, tgtBoss: tgt === B && B && B.active,
    applied: false, special, cues: new Set(), seen: !!S.seen[f.id]
  };
  S.mode = 'summon';
  atkHeld = false;
  for (const k in K) K[k] = false;
  SFX.poof();
  save();
}
function cue(s, at, key, fn) {
  if (s.t >= at && !s.cues.has(key)) { s.cues.add(key); fn(); }
}
function applySummon(s) {
  const L = lead();
  r3d.state.shake = s.f.id === 'scott' ? 28 : 14;
  S.flash = Math.max(S.flash, 0.4);
  if (s.special === 'log') {
    S.logGone = true;
    burstW(Wd.HEDGE_X, Wd.LOG_Y, 20, '#a8743e', 36, 320);
    return;
  }
  if (B && B.active && !B.beaten) hitBoss(B.max * 0.25, true);
  for (const e of enemies) {
    if (!e.dead && dist(e.x, e.y, s.tx, s.ty) < 650) hitEnemy(e, 999, 0, 0, 0, { pure: true });
  }
  S.hp = Math.min(maxHp(), S.hp + 3);
  heartsFx(L.x, L.y, 10);
}
function skipSummon() {
  const s = summon;
  if (!s || !s.seen) return;
  if (s.t < s.def.hit) s.t = s.def.hit - 0.05;
  else s.t = Math.max(s.t, s.def.D - 0.7);
}
function updSummon(dt) {
  const s = summon;
  if (!s) return;
  s.t += dt;
  const id = s.f.id;
  if (id === 'scott') { cue(s, 1.1, 'a', SFX.gold); cue(s, 2.6, 'b', () => tone(55, 2.6, 'sawtooth', 0.08, 0, 0.7)); cue(s, 3.6, 'c', () => tone(70, 1.4, 'sine', 0.14, 0, 0.6)); cue(s, 6.2, 'd', SFX.level); }
  if (id === 'etan') { for (let i = 0; i < 4; i++) cue(s, 1.6 + i * 0.8, 'p' + i, () => tone(520 + i * 60, 0.5, 'sine', 0.05)); cue(s, 4.8, 'l', SFX.slurp); cue(s, 6.3, 'e', SFX.heal); }
  if (id === 'mark') { for (let i = 0; i < 4; i++) cue(s, 2.3 + i * 0.75, 'p' + i, SFX.carve); cue(s, 6.3, 'e', SFX.heal); }
  if (id === 'sean') { for (let i = 0; i < 6; i++) cue(s, 2.9 + i * 0.38, 'k' + i, SFX.knives); cue(s, 6.2, 'e', SFX.heal); }
  if (!s.applied && s.t >= s.def.hit) {
    s.applied = true;
    ({ scott: SFX.gavel, etan: SFX.splash, mark: SFX.carve, sean: SFX.boom })[id]();
    if (id === 'scott') { SFX.boom(); tone(40, 1.5, 'sine', 0.3, 0, 0.5); }
    applySummon(s);
  }
  if (s.t >= s.def.D) {
    S.seen[id] = true;
    save();
    const sp = s.special;
    summon = null;
    S.mode = 'play';
    if (sp === 'log') {
      save();
      say(T.AFTER_LOG, () => { S.cut = false; });
    }
  }
}

// ---------- Bosses ----------
function makeBoss(kind) {
  if (kind === 'king') {
    return {
      kind, name: 'King Blorpus the Thirtieth', lvl: 30,
      x: Wd.KING.x + 40, y: Wd.KING.y, home: { x: Wd.KING.x + 40, y: Wd.KING.y },
      r: 70, max: 540, hp: 540, active: false, beaten: false, phase: 1,
      cd: 2, wind: 0, pend: null, flash: 0, t: 0, ht: 14, hop: 0, stun: 0, lastPat: null
    };
  }
  return {
    kind, name: 'Brambleroot, Guardian of the Gate', lvl: 99,
    x: Wd.ARENA.cx + 120, y: Wd.ARENA.cy, home: { x: Wd.ARENA.cx + 120, y: Wd.ARENA.cy },
    r: 85, max: 960, hp: 960, active: false, beaten: false, phase: 1,
    cd: 2, wind: 0, pend: null, flash: 0, t: 0, ht: 13, stun: 0, lastPat: null
  };
}

function pickBossMove(bossObj, options) {
  const filtered = options.length > 1 ? options.filter(([m]) => m !== bossObj.lastPat) : options;
  const chosen = Rcomb.weighted(filtered.length ? filtered : options);
  bossObj.lastPat = chosen;
  return chosen;
}

function collectMemory(m) {
  S.mems.push(m.id);
  save();
  SFX.heal();
  burstW(m.x, m.y, 20, '#fff6c8', 16, 160, 'st');
  say(T.MEM[m.id].lines, () => toast('Memory found. Read it in the Family Journal.'));
}

function openJournal() {
  const L = $('jList');
  L.textContent = '';
  const add = (title, body, found) => {
    const li = document.createElement('li');
    const h = document.createElement('strong');
    h.textContent = found ? title : '???';
    const p = document.createElement('span');
    p.textContent = body;
    li.append(h, p);
    if (!found) li.className = 'locked';
    L.append(li);
  };
  const who = { kid: S.kid, dad: 'Dad', mom: 'Mom' };
  Wd.MEMS.forEach(m => {
    const f = S.mems.includes(m.id);
    add(T.MEM[m.id].title.replace(/\{kid\}/g, S.kid), f ? T.MEM[m.id].reflect.replace(/\{kid\}/g, S.kid) : `A memory of ${who[m.who]} is hidden somewhere in the wood.`, f);
  });
  add(T.TRIAL.mom.title, S.kingBeaten ? T.TRIAL.mom.reflect : 'Revealed after a trial.', S.kingBeaten);
  add(T.TRIAL.kid.title, S.hasKey ? T.TRIAL.kid.reflect.replace(/\{kid\}/g, S.kid) : 'Revealed after a trial.', S.hasKey);
  $('pause').classList.remove('show');
  $('journal').classList.add('show');
}

function startTrial(kind) {
  S.trial = kind;
  S.trialFriend = null;
  const trap = kind === 'mom' ? [1, 2] : [0, 1];
  S.leader = kind === 'mom' ? 0 : 2;
  const spots = kind === 'mom'
    ? [[Wd.KING.x - 230, Wd.KING.y - 270], [Wd.KING.x - 230, Wd.KING.y + 270]]
    : [[Wd.ARENA.x0 + 40, Wd.ARENA.cy - 270], [Wd.ARENA.x0 + 40, Wd.ARENA.cy + 270]];
  trap.forEach((i, k) => {
    const h = heroes[i];
    h.trap = kind === 'mom' ? 'jelly' : 'roots';
    h.x = spots[k][0];
    h.y = spots[k][1];
    h.moving = false;
    h.f = 1;
    burstW(h.x, h.y, 30, kind === 'mom' ? '#a8e07a' : '#7a5a3a', 14, 160);
  });
}

function endTrial() {
  S.trial = null;
  heroes.forEach(h => {
    if (h.trap) burstW(h.x, h.y, 30, h.trap === 'jelly' ? '#a8e07a' : '#7a5a3a', 16, 200);
    h.trap = null;
  });
}

function askHelp() {
  if (S.askFn) {
    const f = S.askFn;
    S.askFn = null;
    S.askPrompt = false;
    f();
    return;
  }
  S.askPrompt = false;
  S.helpAsked = true;
  S.momHelped = true;
  tele = [];
  eShots = [];
  endTrial();
  SFX.heal();
  if (B) { B.stun = 99; B.wind = 0; B.pend = null; }
  save();
  say(T.KING_HELP, () => { if (B) B.stun = 0; });
}

const lanternsLit = () => Wd.LANTERNS.filter(l => l.lit).length;
const fearScale = () => (S.trial === 'kid' || (B === BB && !BB.beaten && BB.active)) ? 1 + 0.42 * (1 - lanternsLit() / 3) : 1;

function bossDefeated() {
  B.beaten = true;
  B.active = false;
  tele = [];
  eShots = [];
  r3d.state.shake = 22;
  SFX.roar();
  burstW(B.x, B.y, 90, '#ffd24a', 32, 300, 'st');
  burstW(B.x, B.y, 90, '#ffffff', 24, 240);
  enemies = enemies.filter(e => !e.minion);
  const friend = S.trialFriend;
  endTrial();
  if (B.kind === 'king') {
    S.kingBeaten = true;
    rebuildUp();
    S.hp = maxHp();
    later(1.2, () => say(T.KING_WIN, () => {
      save();
      popup(CHEST_SVG(false), 'Trial complete!', "King's Jelly", 'Wobbly and delicious. Your family gets one more heart. A new page appeared in the Family Journal.', 'Squishy!');
    }));
  } else {
    later(1.4, () => say(T.BR_WIN(friend), () => {
      SFX.key();
      popup(KEY_SVG, 'Trial complete!', 'You got the Golden Key!', 'It opens the castle gate. Golden chests have appeared all over the forest, too!', 'Next!', () => {
        popup(STONE_SVG, 'Heart Stone 1 of 3', 'A Heart Stone!', 'It glows warm in your hands. Somewhere, an old door is waiting for three of these.', 'Open the gate!', () => {
          S.hasKey = true;
          S.gateOpen = true;
          S.stones = Math.max(S.stones, 1);
          save();
          toast('The castle gate is open! A new page appeared in the Family Journal.');
        });
      });
    }));
  }
}

function bossTriggers() {
  const L = lead();
  if (!S.kingBeaten && !KB.active && dist(L.x, L.y, Wd.KING.x, Wd.KING.y) < 430) {
    B = KB;
    B.active = true;
    B.cd = 2.4;
    B.choreT = 3;
    SFX.roar();
    r3d.state.shake = 10;
    if (!S.momHelped) startTrial('mom');
    if (!S.kingMet) { S.kingMet = true; say(T.KING_INTRO); }
    else say(T.KING_AGAIN(S.momHelped));
  }
  if (S.logGone && !S.hasKey && !BB.active && !BB.beaten && L.x > Wd.ARENA.x0 + 40 && L.y > Wd.ARENA.y0 - 150 && L.y < Wd.ARENA.y1 + 150) {
    B = BB;
    B.active = true;
    B.cd = 2.6;
    if (S.up.horn && S.friendsMet) S.meter = 100;
    SFX.roar();
    r3d.state.shake = 10;
    startTrial('kid');
    if (!S.brambleMet) { S.brambleMet = true; say(T.BR_INTRO(S.kid)); }
    else say(T.BR_AGAIN);
  }
}

function updBoss(dt) {
  if (!B || !B.active || B.beaten) return;
  const L = lead();
  const em = easy() ? 1.26 : 1.0;
  B.t += dt;
  B.flash = Math.max(0, B.flash - dt);
  B.stun = Math.max(0, (B.stun || 0) - dt);
  B.rest = Math.max(0, (B.rest || 0) - dt);
  const hpf = B.hp / B.max;
  const ph = B.kind === 'king' ? (hpf < 0.5 ? 2 : 1) : (hpf < 0.33 ? 3 : hpf < 0.66 ? 2 : 1);
  if (ph !== B.phase) {
    B.phase = ph;
    tele = [];
    eShots = [];
    B.wind = 0;
    B.pend = null;
    SFX.roar();
    r3d.state.shake = 14;
    toast(B.kind === 'king' ? 'King Blorpus is wobbling with rage!' : ph === 2 ? 'Brambleroot is getting grumpy!' : 'Brambleroot is giving it everything!');
    B.cd = 1.45 * em;
  }
  B.ht -= dt;
  if (B.ht <= 0) {
    B.ht = 13;
    if (S.hp < maxHp()) pickups.push({ x: B.home.x + ran(-240, 240), y: B.home.y + ran(-240, 240), t: 0 });
  }
  if (B.stun > 0) return;

  if (B.kind === 'king') {
    if (S.trial === 'mom') {
      B.choreT -= dt;
      if (B.choreT <= 0 && !S.askPrompt) {
        B.choreT = 5.2 * em;
        if (enemies.filter(e => e.minion && !e.dead).length < (easy() ? 2 : 3)) {
          const e = mkEnemy({ x: B.x + ran(-120, 120), y: B.y + ran(-120, 120), type: 'slime', tier: 1, minion: true, worry: 'weight' });
          e.max = e.hp = 22;
          enemies.push(e);
          burstW(e.x, e.y, 10, '#ffe4b8', 8, 120);
        }
      }
      if (!S.askPrompt && B.hp < B.max * (easy() ? 0.78 : 0.72)) {
        S.askPrompt = true;
        tele = [];
        eShots = [];
        B.wind = 0;
        B.pend = null;
        B.stun = 99;
        say(T.KING_ASK(isTouch), () => { if (B) B.stun = 0; });
      }
    }
    if (B.hop > 0) {
      B.hop += dt / B.hopT;
      const k = Math.min(1, B.hop);
      B.x = lerp(B.hx0, B.hx1, k);
      B.y = lerp(B.hy0, B.hy1, k);
      if (B.hop >= 1) {
        B.hop = 0;
        B.rest = easy() ? 1.5 : 1.1;
        r3d.state.shake = 14;
        SFX.boom();
        part({ wx: B.x, wy: B.y, h: 0.1, life: 0.5, max: 0.5, s: 125, col: '#9ae06a', k: 'r' });
        if (dist(L.x, L.y, B.x, B.y) < 125) hurt(B.x, B.y);
        const n = 6 + (B.phase - 1) * 2;
        const off = ran(0, TAU);
        const spd = easy() ? 185 : 215;
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * TAU;
          eShots.push({ x: B.x, y: B.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 2.2, r: 14, sp: 0, kind: 'goo' });
        }
      }
      return;
    }
    if (B.wind > 0) {
      B.wind -= dt;
      if (B.wind <= 0 && B.pend === 'jump') {
        B.pend = null;
        B.hop = 0.001;
      }
      return;
    }
    const dx = L.x - B.x, dy = L.y - B.y, d = Math.hypot(dx, dy) || 1;
    if (B.rest <= 0) {
      if (d > 125) { B.x += (dx / d) * 42 * dt; B.y += (dy / d) * 42 * dt; }
      if (d < B.r + 8) hurt(B.x, B.y);
    }
    B.cd -= dt;
    if (B.cd <= 0) {
      const opts = B.phase === 1 ? [['jump', 4], ['spawn', 1]] : [['jump', 3], ['spawn', 1]];
      const a = pickBossMove(B, opts);
      if (a === 'jump') {
        const tx = clamp(L.x + ran(-45, 45), Wd.KING.x - 360, Wd.BRIDGE.x - 185);
        const ty = clamp(L.y + ran(-45, 45), Wd.KING.y - 360, Wd.KING.y + 360);
        B.hx0 = B.x; B.hy0 = B.y; B.hx1 = tx; B.hy1 = ty;
        B.wind = 0.45 * em;
        B.pend = 'jump';
        B.hopT = (B.phase === 2 ? 0.78 : 0.92) * em;
        tele.push({ type: 'circle', x: tx, y: ty, r: 125, t: 0, max: B.wind + B.hopT, silent: true });
        B.cd = (B.phase === 2 ? 1.75 : 2.15) * em + ran(-0.15, 0.2);
      } else {
        const alive = enemies.filter(e => e.minion && !e.dead).length;
        for (let i = 0; i < Math.min(2, 3 - alive); i++) {
          const e = mkEnemy({ x: B.x + ran(-90, 90), y: B.y + ran(-90, 90), type: 'slime', tier: 1, minion: true, worry: 'weight' });
          e.max = e.hp = 24;
          enemies.push(e);
          burstW(e.x, e.y, 10, '#9ae06a', 10, 140);
        }
        B.cd = 1.9 * em;
      }
    }
    return;
  }

  // Brambleroot
  const dx = L.x - B.x, dy = L.y - B.y, d = Math.hypot(dx, dy) || 1;
  if (B.wind <= 0 && d > 170) {
    const sp = (28 + B.phase * 10) * (easy() ? 0.85 : 1);
    B.x += (dx / d) * sp * dt;
    B.y += (dy / d) * sp * dt;
  }
  B.x = clamp(B.x, Wd.ARENA.x0 + 90, Wd.ARENA.x1 - 60);
  B.y = clamp(B.y, Wd.ARENA.y0 + 60, Wd.ARENA.y1 - 60);
  if (d < B.r * fearScale() + 10) hurt(B.x, B.y);
  if (B.wind > 0) {
    B.wind -= dt;
    if (B.wind <= 0) {
      if (B.pend === 'acorns') {
        const n = 6 + B.phase * 2, off = ran(0, TAU), sp = (175 + B.phase * 22) * (easy() ? 0.85 : 1);
        for (let i = 0; i < n; i++) {
          const a = off + (i * TAU) / n;
          eShots.push({ x: B.x + Math.cos(a) * 60, y: B.y + Math.sin(a) * 60, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 3.4, r: 14, sp: ran(0, TAU), kind: 'acorn' });
        }
        SFX.swing();
      }
      B.pend = null;
    }
  }
  B.cd -= dt;
  if (B.cd <= 0 && B.wind <= 0) {
    const opts = B.phase === 1
      ? [['slam', 2], ['acorns', 2]]
      : B.phase === 2
        ? [['slam', 2], ['acorns', 2], ['roots', 2]]
        : [['roots', 2], ['slam2', 2], ['acorns', 2]];
    const a = pickBossMove(B, opts);
    if (a === 'slam' || a === 'slam2') {
      const slamDur = (1.12 - B.phase * 0.08) * em;
      for (let i = 0; i < (a === 'slam2' ? 2 : 1); i++) {
        tele.push({ type: 'circle', x: L.x + (i ? ran(-150, 150) : 0), y: L.y + (i ? ran(-150, 150) : 0), r: 120, t: 0, max: slamDur });
      }
      B.wind = slamDur;
      B.pend = null;
    } else if (a === 'acorns') {
      B.wind = 0.85 * em;
      B.pend = 'acorns';
      part({ wx: B.x, wy: B.y, h: 0.15, life: B.wind, max: B.wind, s: 135, col: '#ffe27a', k: 'r' });
    } else {
      const rootDur = 1.15 * em;
      const a0 = Math.atan2(L.y - B.y, L.x - B.x);
      for (const o of [-0.4, 0, 0.4]) tele.push({ type: 'line', x: B.x, y: B.y, a: a0 + o, len: 650, w: 46, t: 0, max: rootDur });
      B.wind = rootDur;
      B.pend = null;
    }
    B.cd = [0, 2.2, 1.85, 1.55][B.phase] * em + ran(-0.15, 0.2);
  }
}

// Chests and memories stay shut while a fight is on: any creature that is awake
// and close, or simply standing next to the thing, has to be calmed first.
const ENGAGED = { chase: 1, wind: 1, strike: 1, recover: 1, stun: 1, flip: 1 };
function foesNear(x, y) {
  if (B && B.active && !B.beaten) return true;
  const L = lead();
  for (const e of enemies) {
    if (e.dead) continue;
    const dL = dist(e.x, e.y, L.x, L.y);
    if (ENGAGED[e.st] && dL < 620) return true;
    if (dL < 300 || dist(e.x, e.y, x, y) < 300) return true;
  }
  return false;
}
function lockedByFoes(x, y) {
  if (!foesNear(x, y)) return false;
  if (S.msgCd <= 0) { toast('Calm the creatures nearby first.'); S.msgCd = 5; }
  return true;
}

// ---------- Story Triggers ----------
function storyTriggers(dt) {
  const L = lead();
  S.msgCd = Math.max(0, S.msgCd - dt);
  glim.forEach((g, i) => {
    if (g.state === 'wait' && L.x > g.x0) {
      g.state = 'run';
      g.t = 0;
      g.x = L.x + GLIMPSE_AHEAD;
      g.y = Wd.pathY(g.x);
      SFX.bark();
      S.glimpse.push(i);
      save();
      if (i === 1) later(0.8, () => { if (S.mode === 'play') say(T.GLIMPSE1); });
      else if (T.GLIMPSE_TOASTS[i]) toast(T.GLIMPSE_TOASTS[i]);
    }
    if (g.state === 'run') {
      g.t += dt;
      g.x += 380 * dt;
      g.y = Wd.pathY(g.x);
      if (g.t > 1.9) g.state = 'gone';
    }
  });

  for (const m of Wd.MEMS) {
    if (!S.mems.includes(m.id) && dist(L.x, L.y, m.x, m.y) < 55 && !S.cut) {
      if (lockedByFoes(m.x, m.y)) break;
      collectMemory(m);
      return;
    }
  }

  if (S.trial === 'kid') {
    for (const l of Wd.LANTERNS) {
      if (!l.lit && dist(L.x, L.y, l.x, l.y) < 75) {
        l.lit = true;
        tele = [];
        eShots = [];
        if (B === BB) {
          B.stun = 1.6;
          B.wind = 0;
          B.pend = null;
          part({ wx: B.x, wy: B.y, h: 0.2, life: 0.7, max: 0.7, s: 180, col: '#ffe27a', k: 'r' });
        }
        r3d.state.shake = 6;
        SFX.fire();
        burstW(l.x, l.y, 50, '#ffd27a', 20, 200, 'st');
        const n = lanternsLit();
        toast(T.LANTERN[n - 1]);
        later(1.2, () => toast(n < 3 ? 'Brambleroot shrinks back from the light!' : 'All three lanterns! The shadow is gone. Brambleroot is just an old tree now!'));
      }
    }
  }

  const cabMx = (Wd.CABIN.x0 + Wd.CABIN.x1) * 0.5;
  if (!S.friendsMet && dist(L.x, L.y, cabMx, Wd.CABIN.y1 + 160) < 300) {
    S.friendsMet = true;
    S.cut = true;
    say(T.CABIN, () => { S.cut = false; S.meter = 100; save(); });
  }

  if (!S.logGone && dist(L.x, L.y, Wd.HEDGE_X - 60, Wd.LOG_Y) < 320) {
    if (!S.friendsMet) {
      if (S.msgCd <= 0) { toast('A giant log blocks the trail. Maybe the folks at the cabin can help!'); S.msgCd = 6; }
    } else if (!summon && !S.cut) {
      S.cut = true;
      startSummon(FRIENDS[0], 'log');
    }
  }

  bossTriggers();

  if (S.gateOpen && !S.rescued && !S.cut && dist(L.x, L.y, Wd.CASTLE.x0 - 40, Wd.GATE_Y) < 260) {
    S.cut = true;
    S.doorOpen = true;
    SFX.key();
    r3d.state.shake = 6;
    Object.assign(dog, { x: Wd.CASTLE.x0 - 10, y: Wd.GATE_Y, mode: 'run', t: 0, alpha: 1 });
    later(0.6, () => SFX.bark());
  }

  if (dist(L.x, L.y, Wd.DOOR.x, Wd.DOOR.y) < 360 && !S.cut) {
    if (!S.doorSeen) { S.doorSeen = true; save(); say(T.DOOR(S.stones)); }
    else if (S.msgCd <= 0) {
      toast(`The door needs three Heart Stones (${S.stones}/3). Chapters 2 & 3 unlock in Phase 3.`);
      S.msgCd = 6;
    }
  }
}

function updDog(dt) {
  if (dog.mode === 'hidden' || dog.mode === 'gone') return;
  dog.w += dt * 10;
  dog.moving = false;
  dog.hop = 0;
  const L = lead();
  const go = (tx, ty, sp) => {
    const dx = tx - dog.x, dy = ty - dog.y, d = Math.hypot(dx, dy);
    if (d < 8) return true;
    const s = Math.min(d, sp * dt);
    dog.x += (dx / d) * s;
    dog.y += (dy / d) * s;
    dog.moving = true;
    dog.f = (dx + dy) >= 0 ? 1 : -1;
    return false;
  };
  if (dog.mode === 'run') {
    if (go(L.x + 40, L.y + 10, 360) || dist(dog.x, dog.y, L.x, L.y) < 70) {
      dog.mode = 'zoom'; dog.t = 0; dog.a = 0; SFX.bark();
    }
  } else if (dog.mode === 'zoom') {
    dog.t += dt; dog.a += dt * 6;
    dog.x = L.x + Math.cos(dog.a) * 110;
    dog.y = L.y + Math.sin(dog.a) * 110;
    dog.moving = true;
    dog.f = (-Math.sin(dog.a) + Math.cos(dog.a)) >= 0 ? 1 : -1;
    if (Rcomb.chance(dt * 8)) heartsFx(dog.x, dog.y, 1);
    if (dog.t > 2.6) {
      dog.mode = 'still';
      const D = heroes[1];
      dog.x = D.x + 50; dog.y = D.y + 20; dog.f = -1;
      say(T.RESCUE, () => {
        S.cut = true;
        SFX.whine();
        S.portalOpening = true;
        later(1.8, () => { dog.mode = 'toPortal'; SFX.bark(); });
      });
    }
  } else if (dog.mode === 'toPortal') {
    if (go(Wd.PORTAL.x - 60, Wd.PORTAL.y - 30, 300)) {
      dog.mode = 'look'; dog.f = -1; dog.t = 0; SFX.bark();
      say(T.PORTAL, () => { dog.mode = 'jump'; dog.t = 0; S.cut = true; });
    }
  } else if (dog.mode === 'jump') {
    dog.t += dt;
    go(Wd.PORTAL.x, Wd.PORTAL.y, 260);
    dog.alpha = Math.max(0, 1 - dog.t / 0.8);
    dog.hop = Math.sin(Math.min(1, dog.t / 0.8) * Math.PI) * 30;
    if (dog.t > 0.9) {
      dog.mode = 'gone';
      burstW(Wd.PORTAL.x, Wd.PORTAL.y, 60, '#c9a8ff', 28, 220, 'st');
      SFX.poof();
      later(1.2, () => {
        S.rescued = true; S.chapterDone = true; S.cp = 6; S.cut = false; save();
        const e = T2.ENDCARD[1];
        showEnd('Chapter 1 complete', e[0], e[1].replace(/\{kid\}/g, S.kid));
      });
    }
  }
}

// ---------- Chests ----------
function openChest(c) {
  c.open = true;
  S.open.push(c.id);
  if (c.gold) {
    const r = GOLD_R[S.goldOrder[Math.min(S.nG++, S.goldOrder.length - 1)]];
    rebuildUp();
    autoOutfit();
    S.hp = Math.min(maxHp(), S.hp + 1);
    SFX.gold();
    r3d.state.shake = 6;
    burstW(c.x, c.y, 30, '#ffd24a', 26, 250, 'st');
    save();
    const nG = S.nG;
    popupSoon(0.95, CHEST_SVG(true), 'Golden chest ' + nG + ' of 10', r[0], r[1], 'Amazing!', () => {
      if (nG === 10) toast('Every golden chest found! True treasure hunters!');
    });
  } else {
    const r = WOOD_R[S.woodOrder[Math.min(S.nW++, S.woodOrder.length - 1)]];
    rebuildUp();
    autoOutfit();
    S.hp = Math.min(maxHp(), S.hp + 1);
    SFX.chest();
    burstW(c.x, c.y, 30, '#ffe27a', 18, 200, 'st');
    save();
    popupSoon(0.95, CHEST_SVG(false), 'Treasure chest ' + S.nW + ' of 14', 'You found ' + r[0].replace('{kid}', S.kid) + '!', r[1].replace(/\{kid\}/g, S.kid), 'Awesome!');
  }
}
function autoOutfit() {
  const o = S.up.outfits;
  if (o.length && o[o.length - 1] > S.outfit) S.outfit = o[o.length - 1];
}

// ---------- Companions ----------
// Where is it unsafe to stand? Returns a direction to step out of the nearest danger zone.
function dangerAt(x, y, pad = 26) {
  for (const t of tele) {
    if (t.done) continue;
    if (t.type === 'circle') {
      const d = dist(x, y, t.x, t.y);
      if (d < t.r + pad) return d > 1 ? [(x - t.x) / d, (y - t.y) / d] : [1, 0];
    } else {
      const c = Math.cos(t.a), sn = Math.sin(t.a);
      const dx = x - t.x, dy = y - t.y;
      const al = dx * c + dy * sn, pp = -dx * sn + dy * c;
      if (al > -20 && al < t.len + 20 && Math.abs(pp) < t.w / 2 + pad) { const sg = pp >= 0 ? 1 : -1; return [-sn * sg, c * sg]; }
    }
  }
  return null;
}

function updCompanion(h, dt, slot) {
  const L = lead();
  h.cd = Math.max(0, h.cd - dt);
  h.comboT = Math.max(0, (h.comboT || 0) - dt);
  if (h.comboT <= 0) h.combo = 0;
  h.atk = Math.max(0, h.atk - dt);
  h.inv = Math.max(0, (h.inv || 0) - dt);
  if (h.down > 0) {
    h.moving = false;
    h.down -= dt;
    if (h.down <= 0) { revive(h, true); return; }
    if (dist(h.x, h.y, L.x, L.y) < 80) { h.revT += dt; if (h.revT > 1) revive(h, false); }
    else h.revT = Math.max(0, h.revT - dt);
    return;
  }
  if (h.trap) { h.moving = false; h.f = 1; return; }
  if (h.phone > 0) { h.phone -= dt; h.moving = false; return; }
  if (h.kbt > 0) { h.kbt -= dt; h.x += h.kx * dt; h.y += h.ky * dt; Wd.collide(h, 13, S); return; }

  const dL = dist(h.x, h.y, L.x, L.y);
  if (dL > 480) {
    h.x = L.x - L.dir[0] * 48 + ran(-16, 16);
    h.y = L.y - L.dir[1] * 48 + ran(-16, 16);
    return;
  }
  // Family members read the ground too: they step out of marked danger.
  const dz = S.cut ? null : dangerAt(h.x, h.y, 36);
  if (dz) {
    const sp = 320 * S.up.speed;
    h.x += dz[0] * sp * dt; h.y += dz[1] * sp * dt;
    h.dir = dz; h.moving = true; h.w += dt * 13;
    Wd.collide(h, 13, S);
    return;
  }
  let tgt = null;
  const bs = BASE[h.id];
  if (!S.cut && dL < 460) {
    if (B && B.active && !B.beaten && dist(L.x, L.y, B.x, B.y) < 800) tgt = B;
    else {
      let bd = bs.ranged ? 390 : 250;
      for (const e of enemies) {
        if (e.dead) continue;
        const d = dist(h.x, h.y, e.x, e.y);
        if (d < bd && (dist(L.x, L.y, e.x, e.y) < 320 || d < 120)) { bd = d; tgt = e; }
      }
    }
  }
  let tx, ty, sp = 245 * S.up.speed;
  if (tgt) {
    const d = dist(h.x, h.y, tgt.x, tgt.y);
    const want = bs.ranged ? 260 : (tgt.r || 18) + 44;
    if (d > want) { tx = tgt.x; ty = tgt.y; }
    else {
      tx = h.x; ty = h.y;
      if (h.cd <= 0) heroAttack(h, 0.4, false);
      h.f = ((tgt.x - h.x) + (tgt.y - h.y)) >= 0 ? 1 : -1;
    }
  } else {
    const px = -L.dir[1], py = L.dir[0], side = slot ? 1 : -1;
    tx = L.x - L.dir[0] * 50 + px * 46 * side;
    ty = L.y - L.dir[1] * 50 + py * 46 * side;
    if (dist(h.x, h.y, tx, ty) < 26) { tx = h.x; ty = h.y; }
  }
  if (dL > 220) sp *= 1.65;
  const dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy);
  h.moving = d > 4;
  if (h.moving) {
    const s = Math.min(d, sp * dt);
    h.x += (dx / d) * s;
    h.y += (dy / d) * s;
    if (!tgt) h.f = (dx + dy) >= 0 ? 1 : -1;
    h.dir = [dx / d, dy / d];
    h.w += dt * 11;
  }
  Wd.collide(h, 13, S);
}

// ---------- Input & UI Bindings ----------
const K = {};
let atkHeld = false;
const joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
const isAtk = c => c === 'Space' || c === 'KeyJ' || c === 'KeyK' || c === 'Enter';
const isTouch = matchMedia('(pointer:coarse)').matches;

function refreshSeedField(code) {
  $('seedInput').value = code;
}
refreshSeedField(generateSeedCode());

$('bReroll').addEventListener('click', () => {
  refreshSeedField(generateSeedCode());
});
const copySeed = async code => {
  try { await navigator.clipboard.writeText(code); toast('Seed copied: ' + code); } catch (_) { toast('Seed: ' + code); }
};
$('bCopyTitleSeed').addEventListener('click', () => copySeed($('seedInput').value || S.seedCode));
$('bCopyPauseSeed').addEventListener('click', () => copySeed(S.seedCode));

// Right-mouse drag camera yaw rotation on 3D canvas
let dragCam = false, dragLastX = 0;
cv3d.addEventListener('contextmenu', e => e.preventDefault());
cv3d.addEventListener('mousedown', e => {
  if (e.button === 2) { dragCam = true; dragLastX = e.clientX; }
});
addEventListener('mousemove', e => {
  if (!dragCam) return;
  const dx = e.clientX - dragLastX;
  dragLastX = e.clientX;
  r3d.state.camYawOffset = clamp(r3d.state.camYawOffset - dx * 0.006, -1.2, 1.2);
});
addEventListener('mouseup', () => { dragCam = false; });

addEventListener('keydown', e => {
  const c = e.code;
  if (document.activeElement === $('kidName') || document.activeElement === $('seedInput')) {
    if (c === 'Enter') $('bNew').click();
    return;
  }
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
  if (S.mode === 'dialog') { if (!e.repeat && isAtk(c) && performance.now() > S.dlgReady) nextLine(); return; }
  if (S.mode === 'popup') { if (!e.repeat && isAtk(c)) closePop(); return; }
  if (S.mode === 'summon') { if (!e.repeat && isAtk(c)) skipSummon(); return; }
  if (S.mode === 'end') { if (!e.repeat && isAtk(c)) $('bKeep').click(); return; }
  if (S.mode === 'pause') { if (c === 'Escape' || c === 'KeyP') resume(); return; }
  if (S.mode !== 'play') return;
  K[c] = true;
  if (e.repeat) { if (isAtk(c)) atkHeld = true; return; }
  if (isAtk(c)) atkHeld = true;
  if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyL') dash();
  if (c === 'Tab') switchLeader();
  if (c === 'KeyF') { if (S.askPrompt) askHelp(); else callFriend(); }
  if (c === 'KeyR') r3d.state.camYawOffset = 0;
  if (c === 'Escape' || c === 'KeyP') pause();
});
addEventListener('keyup', e => {
  K[e.code] = false;
  if (isAtk(e.code)) atkHeld = false;
});
addEventListener('blur', () => {
  for (const k in K) K[k] = false;
  atkHeld = false;
  dragCam = false;
  if (S.mode === 'play') pause();
});

function syncPauseLabels() {
  $('pSeedCode').textContent = S.seedCode;
  $('bDiff').textContent = 'Difficulty: ' + (easy() ? 'Easy' : 'Normal');
  $('bQual').textContent = 'Graphics: ' + (r3d.state.quality === 'pbr' ? 'Diorama (soft focus + glow)' : 'Simple (faster)');
  const m = r3d.state.moodOverride;
  const mNames = { golden: 'Golden Hour', amber_morning: 'Morning', storybook_dusk: 'Dusk' };
  $('bMood').textContent = 'Lighting: ' + (m === 'auto' ? `Auto (${mNames[r3d.state.mood] || r3d.state.mood})` : (mNames[m] || m));
  $('bOutfit').textContent = 'Outfit: ' + OUTFITS[S.outfit].name;
  $('bOutfit').hidden = S.up.outfits.length < 2;
}

function pause() {
  if (S.mode !== 'play') return;
  S.mode = 'pause';
  syncPauseLabels();
  $('pause').classList.add('show');
}
function resume() {
  $('pause').classList.remove('show');
  $('journal').classList.remove('show');
  S.mode = 'play';
}

$('dlg').addEventListener('click', () => { if (performance.now() > S.dlgReady) nextLine(); });
$('pOk').addEventListener('click', closePop);
cv3d.addEventListener('pointerdown', () => {
  if (S.mode === 'dialog') { if (performance.now() > S.dlgReady) nextLine(); }
  else if (S.mode === 'summon') skipSummon();
});

let diffSel = 'easy';
document.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => {
  diffSel = b.dataset.diff;
  document.querySelectorAll('[data-diff]').forEach(x => x.setAttribute('aria-pressed', x === b));
}));

$('bNew').addEventListener('click', () => startGame(null));
$('bCont').addEventListener('click', () => startGame(loadSave()));
$('bRes').addEventListener('click', resume);
$('bJournal').addEventListener('click', openJournal);
$('bJClose').addEventListener('click', () => { $('journal').classList.remove('show'); $('pause').classList.add('show'); });
$('bSnd').addEventListener('click', () => { setMuted(!audio.muted); syncSnd(); });
$('bDiff').addEventListener('click', () => {
  S.diff = easy() ? 'normal' : 'easy';
  rebuildUp();
  S.hp = Math.min(maxHp(), S.hp + (easy() ? 2 : 0));
  spawnEnemies();
  syncPauseLabels();
  save();
});
$('bQual').addEventListener('click', () => {
  r3d.setQuality(r3d.state.quality === 'micro' ? 'pbr' : 'micro');
  syncPauseLabels();
  save();
});
$('bMood').addEventListener('click', () => {
  const order = ['auto', 'golden', 'amber_morning', 'storybook_dusk'];
  const nxt = order[(order.indexOf(r3d.state.moodOverride) + 1) % order.length];
  r3d.setMoodOverride(nxt);
  syncPauseLabels();
  save();
});
$('bOutfit').addEventListener('click', () => {
  const o = S.up.outfits;
  S.outfit = o[(o.indexOf(S.outfit) + 1) % o.length];
  syncPauseLabels();
  save();
});
$('bQuit').addEventListener('click', () => {
  $('pause').classList.remove('show');
  $('touch').hidden = true;
  S.mode = 'title';
  $('bCont').hidden = !loadSave();
  refreshSeedField(generateSeedCode());
  $('title').classList.add('show');
});
$('bKeep').addEventListener('click', () => {
  $('end').classList.remove('show');
  S.mode = 'play';
  toast('Golden chests and secrets are still out there!');
});
$('bPause').addEventListener('click', () => { if (S.mode === 'pause') resume(); else pause(); });
$('bMute').addEventListener('click', () => { initAudio(); setMuted(!audio.muted); syncSnd(); });
function syncSnd() {
  $('sndWave').setAttribute('display', audio.muted ? 'none' : 'inline');
  $('sndX').setAttribute('display', audio.muted ? 'inline' : 'none');
  $('bSnd').textContent = 'Sound: ' + (audio.muted ? 'off' : 'on');
}
syncSnd();

// Touch controls
{
  const z = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
  z.addEventListener('pointerdown', e => {
    if (S.mode === 'summon') { skipSummon(); return; }
    if (S.mode === 'dialog') { if (performance.now() > S.dlgReady) nextLine(); return; }
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY;
    try { z.setPointerCapture(e.pointerId); } catch (_) {}
    base.style.display = 'block'; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
    knob.style.transform = '';
  });
  z.addEventListener('pointermove', e => {
    if (e.pointerId !== joy.id) return;
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy), m = 48;
    if (d > m) { dx *= m / d; dy *= m / d; }
    joy.x = dx / m; joy.y = dy / m;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const end = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; base.style.display = 'none'; };
  z.addEventListener('pointerup', end); z.addEventListener('pointercancel', end);
  const ta = $('tAtk');
  ta.addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'dialog') { if (performance.now() > S.dlgReady) nextLine(); return; } atkHeld = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => ta.addEventListener(n, () => (atkHeld = false)));
  $('tDash').addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'play') dash(); });
  $('tSwitch').addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'play') switchLeader(); });
  $('tFriend').addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode === 'play') { if (S.askPrompt) askHelp(); else callFriend(); } });
}
addEventListener('touchstart', () => { if (S.mode !== 'title' && !S.pro) $('touch').hidden = false; }, { passive: true });
if (isTouch) $('keyHint').textContent = 'Drag on the left side to walk. Buttons on the right attack, dash, switch heroes and call friends.';

// ---------- Prologue ----------
const skipBtn = document.createElement('button');
skipBtn.textContent = 'Skip intro';
skipBtn.hidden = true;
skipBtn.style.cssText = 'position:fixed;left:14px;top:14px;z-index:30;border:2px solid #f3dfb0;border-radius:999px;padding:8px 16px;font:600 14px Fredoka,sans-serif;background:rgba(255,248,231,.92);color:#4a4234;cursor:pointer';
document.body.append(skipBtn);
skipBtn.addEventListener('click', () => { if (S.pro) endPrologue(); });

function proScene(scene) {
  S.pro = { scene, t: 0 };
  S.cue = {};
}
function startPrologue() {
  proScene('kitchen');
  skipBtn.hidden = false;
  if (isTouch) $('touch').hidden = true;
  say(T.PRO_KITCHEN, () => {
    proScene('yard');
    say(T.PRO_YARD, () => {
      proScene('warp');
      S.mode = 'prologue';
      SFX.poof();
      tone(220, 2.4, 'sine', 0.08, 0, 4);
      tone(330, 2.4, 'triangle', 0.04, 0.2, 3);
    });
  });
}
function endPrologue() {
  cine3d.exitPrologue();
  S.pro = null;
  skipBtn.hidden = true;
  S.dq = [];
  S.dcb = null;
  $('dlg').hidden = true;
  S.mode = 'play';
  S.cut = true;
  S.flash = 1;
  if (isTouch) $('touch').hidden = false;
  placeParty(Wd.CAMPS[0]);
  snapCam();
  SFX.heal();
  later(0.9, () => say(T.PRO_WAKE(isTouch), () => { S.cut = false; S.zone = -1; }));
}

function startGame(sv) {
  if (!SILENT_DEBUG) initAudio();
  else setMuted(true);
  syncSnd();
  const kid = ($('kidName').value || '').replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 12) || 'Soren';
  const seedVal = $('seedInput').value.trim();
  $('title').classList.remove('show');
  initRun(sv, kid, diffSel, seedVal);
  S.mode = 'play';
  if (isTouch) $('touch').hidden = false;
  if (!sv) { save(); startPrologue(); }
  else toast('Welcome back! Follow the paw prints.');
}

// ---------- Camera & Update ----------
function snapCam() {
  const L = lead();
  const h = Wd ? Wd.sampleHeight(L.x, L.y).height : 0;
  r3d.updateCamera(0.016, L.x, L.y, h, L.dir[0], L.dir[1], false, 0, 0, true);
}

function update(dt) {
  for (const t of timers) t.t -= dt;
  const due = timers.filter(t => t.t <= 0);
  timers = timers.filter(t => t.t > 0);
  for (const t of due) t.f();

  if (S.portalOpening) S.portal = Math.min(1, S.portal + dt * 0.8);
  updDog(dt);
  if (S.mode !== 'play') return;

  // Camera yaw rotation via Q/E
  if (K.KeyQ) r3d.state.camYawOffset = clamp(r3d.state.camYawOffset + dt * 1.4, -1.2, 1.2);
  if (K.KeyE) r3d.state.camYawOffset = clamp(r3d.state.camYawOffset - dt * 1.4, -1.2, 1.2);

  const L = lead();
  let ix = 0, iy = 0;
  if (!S.cut) {
    if (K.ArrowLeft || K.KeyA) ix--;
    if (K.ArrowRight || K.KeyD) ix++;
    if (K.ArrowUp || K.KeyW) iy--;
    if (K.ArrowDown || K.KeyS) iy++;
    ix += joy.x;
    iy += joy.y;
  }
  const m = Math.hypot(ix, iy);
  if (m > 1) { ix /= m; iy /= m; }
  const mm = Math.min(1, m);
  let [wx, wy] = r3d.screenToWorldDir(ix, iy);
  const wl = Math.hypot(wx, wy);
  if (wl > 0) { wx /= wl; wy /= wl; }

  // Swinging roots you for a beat: attacks are a commitment.
  const spd = (L.id === 'kid' ? 275 : 255) * S.up.speed * (L.atk > 0 ? (BASE[L.id].ranged ? 0.55 : 0.25) : 1);
  L.comboT = Math.max(0, (L.comboT || 0) - dt);
  if (L.comboT <= 0) L.combo = 0;
  S.focus = Math.max(0, (S.focus || 0) - dt);
  S.pdCd = Math.max(0, (S.pdCd || 0) - dt);
  S.tgt = S.cut ? null : nearestTarget(L.x, L.y, BASE[L.id].ranged ? 470 : 230);
  if (mm > 0.15) {
    L.dir = [wx, wy];
    if (Math.abs(ix) > 0.1) L.f = ix < 0 ? -1 : 1;
  }
  let vx = wx * spd * mm, vy = wy * spd * mm;
  if (S.dashT > 0) {
    S.dashT -= dt;
    const rk = 0.55 + 0.9 * (S.dashT / ROLL_T);
    vx = L.dir[0] * 255 * S.up.speed * S.up.dash * 0.82 * rk;
    vy = L.dir[1] * 255 * S.up.speed * S.up.dash * 0.82 * rk;
    if (Rcomb.chance(dt * 36)) {
      burstW(L.x + ran(-8, 8), L.y + ran(-8, 8), 14, S.up.stars ? '#ffe27a' : '#ffffff', 1, 60, S.up.stars ? 'st' : 's');
    }
  }
  if (L.kbt > 0) { L.kbt -= dt; vx = L.kx; vy = L.ky; }
  if (S.dashT > 0 || L.kbt > 0) {
    L.svx = vx; L.svy = vy;
  } else {
    const k = 1 - Math.exp(-dt * (mm > 0.15 ? 20 : 14));
    L.svx += (vx - L.svx) * k;
    L.svy += (vy - L.svy) * k;
    vx = L.svx; vy = L.svy;
  }
  L.x += vx * dt;
  L.y += vy * dt;
  Wd.collide(L, 14, S);

  if (B && B.active && !B.beaten) {
    if (B.kind === 'king') L.x = clamp(L.x, Wd.KING.x - 470, Wd.BRIDGE.x - 170);
    else { L.x = clamp(L.x, Wd.ARENA.x0, Wd.ARENA.x1); L.y = clamp(L.y, Wd.ARENA.y0, Wd.ARENA.y1); }
  }
  L.moving = Math.hypot(vx, vy) > 45;
  if (L.moving) L.w += dt * (S.dashT > 0 ? 20 : 11);
  S.inv = Math.max(0, S.inv - dt);
  S.dashCd = Math.max(0, S.dashCd - dt);
  L.cd = Math.max(0, L.cd - dt);
  L.atk = Math.max(0, L.atk - dt);
  if (atkHeld && L.cd <= 0 && !S.cut && S.dashT <= 0) heroAttack(L, 1, true);

  let slot = 0;
  heroes.forEach((h, i) => { if (i !== S.leader) updCompanion(h, dt, slot++); });

  // Dad's buzzing phone story detail
  {
    const D = heroes[1];
    if (S.leader !== 1 && !S.cut && !S.trial && !(B && B.active) && !D.phone) {
      S.phoneT -= dt;
      if (S.phoneT <= 0) {
        if (enemies.some(e => !e.dead && dist(e.x, e.y, D.x, D.y) < 450)) S.phoneT = 4;
        else {
          D.phone = 2;
          S.phoneT = ran(70, 110);
          S.phoneN++;
          tone(1500, 0.07, 'sine', 0.03);
          later(0.18, () => tone(1500, 0.07, 'sine', 0.03));
          if (S.phoneN === 1 || S.phoneN === 4) {
            toast(S.phoneN === 1 ? "Dad's phone buzzes. He reads it as he walks." : 'Dad catches up, putting his phone away.');
          }
        }
      }
    }
  }

  // Campfires
  for (const c of Wd.CAMPS) {
    if (c.i === 6 && !S.gateOpen) continue;
    if (c.i !== S.cp && dist(L.x, L.y, c.x, c.y) < 85) {
      S.cp = c.i;
      S.hp = maxHp();
      heroes.forEach(h => { h.hp = compMax(); h.down = 0; });
      toast('Campfire! Hearts refilled and game saved.');
      SFX.fire();
      burstW(c.x, c.y, 20, '#ffb14a', 14, 160);
      const ct = T.CAMP[c.i];
      if (ct && !S.campSeen.includes(c.i)) {
        S.campSeen.push(c.i);
        later(0.9, () => { if (S.mode === 'play' && !S.cut) say(ct); });
      }
      save();
    }
  }

  for (const c of chests) {
    if (c.open || (c.gold && !goldOk())) continue;
    if (dist(L.x, L.y, c.x, c.y) < 52) {
      if (lockedByFoes(c.x, c.y)) break;
      openChest(c);
      return;
    }
  }
  for (const p of pickups) {
    p.t += dt;
    if (dist(L.x, L.y, p.x, p.y) < 42) {
      p.got = true;
      S.hp = Math.min(maxHp(), S.hp + 1);
      SFX.pop();
      floatText(L.x, L.y, 64, '+1 heart', '#ff8fa0');
    }
  }
  pickups = pickups.filter(p => !p.got && p.t < 25);

  S.hopT = Math.max(0, S.hopT - dt);
  storyTriggers(dt);
  if (S.mode !== 'play') return;

  const ri = Wd.regIdx(L.x);
  if (ri !== S.zone && !S.cut) {
    S.zone = ri;
    S.ztitle = { n: Wd.REG[ri].name, t: 0, first: !S.themeSeen[1] && ri === 1 };
    if (S.ztitle.first) S.themeSeen[1] = true;
  }
  if (S.ztitle) {
    S.ztitle.t += dt;
    if (S.ztitle.t > 3.2) S.ztitle = null;
  }

  updBoss(dt);

  for (const t of tele) {
    if (t.done) continue;
    t.t += dt;
    if (t.t < t.max) continue;
    t.done = true;
    if (t.silent) continue;
    if (t.type === 'circle') {
      r3d.state.shake = Math.max(r3d.state.shake, 10);
      SFX.boom();
      part({ wx: t.x, wy: t.y, h: 0.1, life: 0.5, max: 0.5, s: t.r, col: '#ffb36a', k: 'r' });
      burstW(t.x, t.y, 6, '#a8743e', 12, 220);
      for (const h of heroes) if (dist(h.x, h.y, t.x, t.y) < t.r + 10) hurtHero(h, t.x, t.y);
    } else {
      const c = Math.cos(t.a), s = Math.sin(t.a);
      SFX.boom();
      for (const h of heroes) {
        const dx = h.x - t.x, dy = h.y - t.y;
        const al = dx * c + dy * s, pp = Math.abs(-dx * s + dy * c);
        if (al > 0 && al < t.len && pp < t.w / 2 + 14) hurtHero(h, h.x - c * 20, h.y - s * 20);
      }
    }
  }
  tele = tele.filter(t => !t.done);

  for (const s of eShots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if ((s.kind === 'spark' || s.kind === 'homing') && Rcomb.chance(dt * 34)) {
      part({
        wx: s.x + ran(-5, 5),
        wy: s.y + ran(-5, 5),
        h: 0.72,
        life: 0.34,
        max: 0.34,
        s: s.small ? 2.2 : 3.2,
        col: S.up.rainbow ? rainbow() : s.kind === 'homing' ? '#ff9ee2' : '#ffe896',
        k: 'st'
      });
    } s.sp += dt * 8;
    for (const h of heroes) {
      if (s.life > 0 && !h.down && !h.trap && dist(s.x, s.y, h.x, h.y) < s.r + 16) {
        hurtHero(h, s.x, s.y); s.life = 0;
      }
    }
  }
  eShots = eShots.filter(s => s.life > 0);

  for (const e of enemies) {
    if (e.dead) {
      e.dieT = Math.max(0, (e.dieT || 0) - dt);
      e.resp -= dt;
      if (e.resp <= 0 && dist(L.x, L.y, e.hx, e.hy) > 1500) {
        Object.assign(e, { dead: false, hp: e.max, x: e.hx, y: e.hy, st: 'idle', stT: 0, bornT: 0.35, poise: 0, alt: 1, hop: 0, cd: 1 });
      }
      continue;
    }
    e.t += dt; e.flash = Math.max(0, e.flash - dt); e.cd -= dt;
    e.poise = Math.max(0, (e.poise || 0) - dt * 0.12);
    if (e.bornT > 0) e.bornT -= dt;
    if (e.kbt > 0) {
      e.kbt -= dt; e.x += e.kx * dt; e.y += e.ky * dt;
      if (e.ai !== 'crow') Wd.collide(e, 14, S);
      if (e.st !== 'strike') continue;
    }
    if (summon && summon.t < 1.3 && dist(e.x, e.y, summon.tx, summon.ty) < 420) continue;
    enemyAI(e, dt);
  }

  for (const s of shots) {
    if (s.kind === 'homing') {
      s.age += dt;
      let tg = s.tg && !s.tg.dead && (s.tg !== B || (B && B.active && !B.beaten)) && (!s.tg.hp || s.tg.hp > 0) ? s.tg : null;
      if (!tg) { tg = nearestTarget(s.x, s.y, 560); s.tg = tg; }
      let a = Math.atan2(s.vy, s.vx);
      if (tg && s.age > 0.14) {
        const want = Math.atan2(tg.y - s.y, tg.x - s.x);
        const df = Math.atan2(Math.sin(want - a), Math.cos(want - a));
        a += clamp(df, -7.5 * dt, 7.5 * dt);
      }
      a += s.side * Math.cos(s.age * 10) * 2.4 * dt;
      const ns = Math.min(600, Math.hypot(s.vx, s.vy) + 320 * dt);
      s.vx = Math.cos(a) * ns; s.vy = Math.sin(a) * ns;
    }
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if ((s.kind === 'spark' || s.kind === 'homing') && Rcomb.chance(dt * 34)) {
      part({
        wx: s.x + ran(-5, 5),
        wy: s.y + ran(-5, 5),
        h: 0.72,
        life: 0.34,
        max: 0.34,
        s: s.small ? 2.2 : 3.2,
        col: S.up.rainbow ? rainbow() : s.kind === 'homing' ? '#ff9ee2' : '#ffe896',
        k: 'st'
      });
    }
    for (const e of enemies) {
      if (e.dead || s.hit.has(e)) continue;
      if (dist(s.x, s.y, e.x, e.y) < s.r + 18) {
        s.hit.add(e);
        const d = Math.hypot(s.vx, s.vy) || 1;
        hitEnemy(e, s.dmg, s.vx / d, s.vy / d, s.kind === 'wave' ? 200 : 150);
        if (!s.pierce) { s.life = 0; break; }
      }
    }
    if (s.life > 0 && B && B.active && !B.beaten && !s.hit.has(B) && dist(s.x, s.y, B.x, B.y) < s.r + B.r) {
      s.hit.add(B);
      hitBoss(s.dmg);
      if (!s.pierce) s.life = 0;
    }
  }
  shots = shots.filter(s => s.life > 0);
}

// ---------- Creature behaviour ----------
// Every creature follows the same readable loop:
//   chase -> wind (a tell, with the danger zone drawn on the ground) -> strike -> recover (wide open).
// Nothing hurts you just by touching you. Only a strike does.
const AI = {
  acorn:  { range: 220, wind: 0.6,  rec: 0.95, cd: [1.5, 2.4] },
  slime:  { range: 210, wind: 0.62, rec: 1.0,  cd: [1.4, 2.2] },
  crow:   { range: 270, wind: 0.55, rec: 1.3,  cd: [1.9, 2.9] },
  beetle: { range: 260, wind: 0.75, rec: 0.85, cd: [2.0, 3.0] }
};
function windingCount() {
  let n = 0;
  for (const e of enemies) if (!e.dead && !e.elite && (e.st === 'wind' || e.st === 'strike')) n++;
  return n;
}
function beginWind(e, tg) {
  const A = AI[e.ai] || AI.slime, el = !!e.elite;
  const d = dist(e.x, e.y, tg.x, tg.y) || 1;
  e.cdx = e.fdx = (tg.x - e.x) / d;
  e.cdy = e.fdy = (tg.y - e.y) / d;
  const w = A.wind * (easy() ? 1.35 : 1) * (el ? 1.3 : 1);
  setSt(e, 'wind', w);
  cancelTele(e);
  e.hitSet.clear();
  e.run = 0;
  if (e.ai === 'slime') {
    const reach = Math.min(d + 10, el ? 340 : 240);
    e.hx0 = e.x; e.hy0 = e.y;
    e.hx1 = e.x + e.cdx * reach; e.hy1 = e.y + e.cdy * reach;
    e.leapT = el ? 0.8 : 0.55;
    e.tl = { type: 'circle', x: e.hx1, y: e.hy1, r: el ? 125 : 74, t: 0, max: w + e.leapT, silent: true };
  } else {
    e.len = e.ai === 'acorn' ? (el ? 480 : 290) : e.ai === 'crow' ? Math.min(el ? 520 : 400, d + 130) : (el ? 520 : 320);
    e.tl = { type: 'line', x: e.x, y: e.y, a: Math.atan2(e.cdy, e.cdx), len: e.len + 20, w: (e.ai === 'crow' ? 42 : 52) * (el ? 1.5 : 1), t: 0, max: w, silent: true };
  }
  tele.push(e.tl);
  if (dist(e.x, e.y, lead().x, lead().y) < 600) {
    tone(e.ai === 'crow' ? 880 : e.ai === 'slime' ? 180 : 260, 0.14, e.ai === 'crow' ? 'sawtooth' : 'triangle', 0.03, 0, e.ai === 'crow' ? 0.7 : 1.5);
  }
  if (el && e.ai === 'crow' && !e.called) {
    e.called = true;
    for (let i = 0; i < 3; i++) enemies.push(mkEnemy({ x: e.x + ran(-80, 80), y: e.y + ran(-80, 80), type: e.type, ai: 'crow', tier: e.tier, minion: true, worry: e.worry, dark: e.dark }));
    toast(e.name + ' called the flock!');
  }
}
function endStrike(e) {
  const A = AI[e.ai] || AI.slime;
  setSt(e, 'recover', A.rec * (easy() ? 1.35 : 1) * (e.elite ? 0.9 : 1));
  e.cd = ran(A.cd[0], A.cd[1]) * (e.elite ? 0.8 : 1);
  e.hop = 0;
}
function strikeStep(e, dt) {
  const el = !!e.elite, sc = e.sc || 1;
  if (e.ai === 'slime') {
    const k = Math.min(1, e.stT / e.leapT);
    e.x = lerp(e.hx0, e.hx1, k);
    e.y = lerp(e.hy0, e.hy1, k);
    e.hop = Math.sin(k * Math.PI);
    if (k >= 1) {
      const r = el ? 125 : 74;
      part({ wx: e.x, wy: e.y, h: 0.1, life: 0.45, max: 0.45, s: r, col: e.dark ? '#d0a8ff' : '#b8f08a', k: 'r' });
      burstW(e.x, e.y, 6, '#e6d8b0', el ? 12 : 6, 170);
      if (el) { r3d.state.shake = Math.max(r3d.state.shake, 10); SFX.boom(); }
      else tone(120, 0.14, 'sine', 0.07, 0, 0.5);
      for (const h of heroes) if (!h.down && !h.trap && dist(h.x, h.y, e.x, e.y) < r + 6) hurtHero(h, e.x, e.y);
      if (el) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; eShots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, life: 1.6, r: 12, sp: 0, kind: 'goo' }); }
      endStrike(e);
    }
    return;
  }
  const sp = e.ai === 'acorn' ? (el ? 600 : 470) : e.ai === 'crow' ? (el ? 680 : 560) : (el ? 640 : 410);
  const px = e.x, py = e.y;
  e.x += e.cdx * sp * dt;
  e.y += e.cdy * sp * dt;
  e.run += sp * dt;
  e.moving = true;
  if (e.ai !== 'crow') Wd.collide(e, el ? 24 : 15, S);
  if (Rcomb.chance(dt * 22)) burstW(e.x, e.y, 4, e.ai === 'crow' ? '#c8d0ff' : '#e6d8b0', 1, 50);
  for (const h of heroes) {
    if (!h.down && !h.trap && !e.hitSet.has(h) && dist(e.x, e.y, h.x, h.y) < 30 * sc) { e.hitSet.add(h); hurtHero(h, e.x, e.y); }
  }
  // Charging head-first into a tree is its own punishment.
  if (e.ai !== 'crow' && e.stT > 0.1 && dist(px, py, e.x, e.y) < sp * dt * 0.4) {
    floatText(e.x, e.y, 80, 'Bonk!', '#ffe27a');
    r3d.state.shake = Math.max(r3d.state.shake, 5);
    tone(140, 0.12, 'square', 0.05, 0, 0.5);
    e.cd = 1.2;
    staggerEnemy(e, 1.5);
    return;
  }
  if (e.run >= e.len) {
    if (e.ai === 'crow' && el) {
      SFX.boom();
      part({ wx: e.x, wy: e.y, h: 0.1, life: 0.45, max: 0.45, s: 95, col: '#c8b8ff', k: 'r' });
      for (const h of heroes) if (!h.down && !h.trap && dist(h.x, h.y, e.x, e.y) < 95) hurtHero(h, e.x, e.y);
    }
    endStrike(e);
  }
}
function enemyAI(e, dt) {
  const A = AI[e.ai] || AI.slime, el = !!e.elite;
  e.stT += dt;
  e.moving = false;
  if (e.ai === 'crow') {
    const want = e.st === 'recover' || e.st === 'stun' ? 0 : e.st === 'strike' ? 0.12 : 1;
    e.alt += (want - e.alt) * Math.min(1, dt * (want > e.alt ? 2.5 : 10));
  }
  if (e.st === 'stun' || e.st === 'flip' || e.st === 'recover') {
    if (e.stT >= e.stD) setSt(e, 'idle');
    return;
  }
  if (e.st === 'wind') {
    if (e.stT >= e.stD) { cancelTele(e); setSt(e, 'strike', 0); }
    return;
  }
  if (e.st === 'strike') { strikeStep(e, dt); return; }

  const leash = e.minion || el || dist(e.x, e.y, e.hx, e.hy) < 700;
  const tg = !S.cut && leash ? pickTarget(e, el ? 480 : easy() ? 280 : 350) : null;
  if (!tg) {
    if (e.st !== 'idle') setSt(e, 'idle');
    if (e.t > e.wt) { e.wt = e.t + ran(1.5, 3.2); e.wx = e.hx + ran(-140, 140); e.wy = e.hy + ran(-140, 140); }
    moveEnemy(e, e.wx, e.wy, e.spd * 0.42, dt, 10);
    return;
  }
  if (e.st !== 'chase') {
    setSt(e, 'chase');
    if (!S.seen['sp_' + e.ai] && dist(e.x, e.y, lead().x, lead().y) < 420) {
      S.seen['sp_' + e.ai] = true;
      toast((SPECIES[e.ai] || SPECIES.slime).tip);
    }
  }
  const dx = tg.x - e.x, dy = tg.y - e.y, d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const range = A.range * (el ? 1.5 : 1);
  if (e.cd <= 0 && d < range && e.hop < 0.05 && (el || windingCount() < (easy() ? 1 : 2))) {
    beginWind(e, tg);
    return;
  }
  if (e.ai === 'crow') {
    // Circle the party just out of reach.
    const want = 205;
    const rad = clamp((d - want) / 80, -1, 1);
    const tx = ux * rad + -uy * e.orb * 0.9, ty = uy * rad + ux * e.orb * 0.9;
    const tl = Math.hypot(tx, ty) || 1;
    e.x += (tx / tl) * e.spd * dt;
    e.y += (ty / tl) * e.spd * dt;
    e.fdx = ux; e.fdy = uy;
    e.moving = true;
    return;
  }
  if (e.ai === 'slime') {
    const ph = (e.t * 1.5) % 1;
    const hopping = ph < 0.45 && d > 110;
    e.hop = hopping ? Math.sin((ph / 0.45) * Math.PI) : 0;
    e.fdx = ux; e.fdy = uy;
    if (hopping) { e.x += ux * e.spd * 1.7 * dt; e.y += uy * e.spd * 1.7 * dt; e.moving = true; }
    Wd.collide(e, 14, S);
    return;
  }
  // Boars and beetles close in, then pace sideways while they pick their moment.
  const hold = e.ai === 'acorn' ? 165 : 150;
  if (d > hold + 20) moveEnemy(e, tg.x, tg.y, e.spd, dt, 0);
  else if (d < hold - 50) moveEnemy(e, e.x - ux * 60, e.y - uy * 60, e.spd * 0.6, dt, 0);
  else moveEnemy(e, e.x - uy * e.orb * 60, e.y + ux * e.orb * 60, e.spd * 0.45, dt, 0);
  e.fdx = ux; e.fdy = uy;
}
function moveEnemy(e, tx, ty, sp, dt, stop) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
  if (d <= stop) return;
  if (e.ai === 'slime') {
    const ph = (e.t * 1.5) % 1;
    e.hop = ph < 0.45 ? Math.sin((ph / 0.45) * Math.PI) : 0;
    sp *= ph < 0.45 ? 1.7 : 0.1;
  }
  e.x += (dx / d) * sp * dt;
  e.y += (dy / d) * sp * dt;
  e.fdx = dx / d; e.fdy = dy / d;
  e.moving = true;
  if (e.ai !== 'crow') Wd.collide(e, e.elite ? 24 : 14, S);
}

function zoneMusic() {
  const x = lead().x, i = Wd.regIdx(x), r = Wd.REG[i];
  if (S.musReg == null) S.musReg = i;
  if (i !== S.musReg) {
    const depthIn = Math.min(x - r.x0, r.x1 - x);
    const need = Math.min(420, (r.x1 - r.x0) * 0.3);
    if (depthIn > need) S.musReg = i;
  }
  return Wd.REG[S.musReg].music;
}

// ---------- Sync 3D Actors ----------
function syncActors3D(t) {
  const hAt = (wx, wy) => Wd.sampleHeight(wx, wy).height;

  // Heroes
  heroes.forEach((h, i) => {
    const rig = heroRigs[i];
    if (!rig) return;
    const isL = i === S.leader;
    const blink = (isL && S.inv > 0 && S.dashT <= 0 && Math.floor(t * 14) % 2) || (!isL && h.inv > 0 && Math.floor(t * 14) % 2);
    rig.root.visible = !blink;
    const hopY = isL && S.hopT > 0 ? Math.sin((1 - S.hopT / 0.6) * Math.PI) * 1.8 : 0;
    rig.root.position.set(to3X(h.x), hAt(h.x, h.y), to3Z(h.y));
    h.roll = isL && S.dashT > 0 ? S.dashT / ROLL_T : 0;
    h.focus = isL ? S.focus : 0;
    rig.update(h, isL, S.outfit, hopY, t);
  });

  // Esper (Rescue & Glimpses)
  if (dogRig) {
    const showDog = dog.mode !== 'hidden' && dog.mode !== 'gone';
    dogRig.root.visible = showDog;
    if (showDog) {
      dogRig.root.position.set(to3X(dog.x), hAt(dog.x, dog.y), to3Z(dog.y));
      dogRig.update(dog.w, dog.moving, dog.hop || 0, t, dog.f >= 0 ? Math.PI * 0.35 : -Math.PI * 0.65, dog.alpha);
    }
  }
  glim.forEach((g, i) => {
    const rig = glimRigs[i];
    if (!rig) return;
    rig.root.visible = g.state === 'run';
    if (rig.root.visible) {
      rig.root.position.set(to3X(g.x), hAt(g.x, g.y), to3Z(g.y));
      const a = Math.min(1, g.t * 3) * (1 - Math.max(0, (g.t - 1.2) / 0.7));
      rig.update(t * 12, true, 0, t, Math.PI * 0.5, a);
    }
  });

  // Cabin Friends
  for (const id in Wd.FRIEND_SPOTS) {
    const rig = friendRigs[id];
    if (!rig) continue;
    const [fx, fy] = Wd.FRIEND_SPOTS[id];
    rig.root.visible = !(summon && summon.f.id === id);
    if (rig.root.visible) {
      rig.root.position.set(to3X(fx), hAt(fx, fy), to3Z(fy));
      rig.update({ mv: 0, w: t * 3, atk: 0, dir: [0, 1] }, false, 0, 0, t);
    }
  }

  // Enemies (only nearby within 3200 units are shown to keep draw crisp & fast)
  const lx = lead().x;
  const seenEnemies = new Set();
  for (const e of enemies) {
    let rig = enemyRigs.get(e);
    if (!rig) {
      rig = createEnemyRig(r3d.THREE, e);
      if (e.worry) {
        const wc = fx3d.createWorryCharm(e.worry);
        wc.position.y = rig.height + 0.3;
        rig.root.add(wc);
        rig.worryCharm = wc;
      }
      r3d.actorsGroup.add(rig.root);
      enemyRigs.set(e, rig);
    }
    seenEnemies.add(e);
    const vis = (!e.dead || e.dieT > 0) && Math.abs(e.x - lx) < 1900;
    rig.root.visible = vis;
    if (vis) {
      rig.root.position.set(to3X(e.x), hAt(e.x, e.y), to3Z(e.y));
      rig.update(0.016, e);
      if (rig.worryCharm) {
        rig.worryCharm.rotation.y = t * 2.2;
        rig.worryCharm.position.y = rig.height + 0.3 + Math.sin(t * 3 + e.hx) * 0.08;
        rig.worryCharm.visible = !e.dead;
      }
    }
  }
  for (const [e, rig] of enemyRigs) {
    if (!seenEnemies.has(e)) {
      r3d.actorsGroup.remove(rig.root);
      enemyRigs.delete(e);
    }
  }

  // Bosses
  if (bossRigs.king && KB) {
    bossRigs.king.root.visible = !KB.beaten;
    if (bossRigs.king.root.visible) {
      bossRigs.king.root.position.set(to3X(KB.x), hAt(KB.x, KB.y), to3Z(KB.y));
      bossRigs.king.update(KB, lead().x, lead().y);
    }
  }
  if (bossRigs.bramble && BB) {
    bossRigs.bramble.root.visible = true;
    bossRigs.bramble.root.position.set(to3X(BB.x), hAt(BB.x, BB.y), to3Z(BB.y));
    bossRigs.bramble.update(BB, lead().x, lead().y, fearScale());
  }
}

// ---------- 2D HUD & World-Projected Labels ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}
function heart(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.32);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.62, x, y + s * 0.78, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.78, x + s * 0.5, y + s * 0.62, x + s * 0.5, y + s * 0.32);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.fill();
}
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); ctx.fill(); }
function star(x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}
function txt(s, x, y, size, col, align = 'left', weight = 600, outline = 0) {
  ctx.font = `${weight} ${size}px Fredoka, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = outline;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20,36,26,.85)';
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = col;
  ctx.fillText(s, x, y);
}
function wrapText(t, maxW, font) {
  ctx.font = font;
  const out = [];
  let cur = '';
  for (const w of t.split(' ')) {
    const nx = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(nx).width > maxW) { out.push(cur); cur = w; }
    else cur = nx;
  }
  if (cur) out.push(cur);
  return out;
}

function drawHUD(dt) {
  const { W, H, DPR } = view;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (S.flash > 0) {
    S.flash = Math.max(0, S.flash - dt * 0.7);
    ctx.fillStyle = `rgba(255,255,255,${S.flash})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (S.mode === 'summon' && summon) {
    drawSummonOverlay(ctx, view, summon, isTouch, r3d.projectToScreen(summon.tx, summon.ty, summon.tgtBoss ? 2 : 1.1));
    return;
  }
  if (S.mode === 'title' || S.pro) return;

  // World-projected crisp labels (floating damage, enemy HP, boss tags, nearby signposts)
  const L = lead();
  for (const e of enemies) {
    if (e.dead || Math.abs(e.x - L.x) > 1400) continue;
    const awake = e.st !== 'idle';
    if (!(e.elite || awake || e.hp < e.max)) continue;
    const p = r3d.projectToScreen(e.x, e.y, (e.ai === 'crow' ? 0.9 + 1.2 * (e.alt ?? 1) : e.ai === 'acorn' ? 1.3 : 1.15) * (e.sc || 1) + 0.25);
    if (!p.visible) continue;
    if (e.elite) {
      txt(e.name, p.x, p.y - 14, 14, '#ffe9a8', 'center', 700, 4);
      ctx.fillStyle = 'rgba(24,18,48,.7)'; rr(p.x - 34, p.y - 3, 68, 7, 3.5);
      ctx.fillStyle = '#ffb24a'; rr(p.x - 33, p.y - 2, 66 * Math.max(0, e.hp / e.max), 5, 2.5);
    } else {
      // Say what it is, so nobody has to guess.
      txt(speciesName(e), p.x, p.y - 9, 11.5, e.dark ? '#e0d0ff' : '#fff8e7', 'center', 600, 3.5);
      if (e.hp < e.max) {
        ctx.fillStyle = 'rgba(24,18,48,.65)'; rr(p.x - 17, p.y - 1, 34, 5, 2.5);
        ctx.fillStyle = '#ff7a6a'; rr(p.x - 16, p.y, 32 * Math.max(0, e.hp / e.max), 3, 1.5);
      }
    }
  }
  if (B && !B.beaten && Math.abs(B.x - L.x) < 1600) {
    const p = r3d.projectToScreen(B.x, B.y, B.kind === 'king' ? 3.8 : 6.4);
    if (p.visible) {
      ctx.fillStyle = '#b83a32';
      rr(p.x - 30, p.y - 11, 60, 22, 11);
      txt('Lv ' + B.lvl, p.x, p.y, 14, '#fff', 'center', 700);
    }
  }
  for (const sg of Wd.SIGNS) {
    if (dist(L.x, L.y, sg.x, sg.y) < 380) {
      const p = r3d.projectToScreen(sg.x, sg.y, 1.55);
      if (p.visible) {
        ctx.font = '600 13px Fredoka, sans-serif';
        const sw = ctx.measureText(sg.t).width + 18;
        ctx.fillStyle = 'rgba(138, 90, 50, 0.94)';
        rr(p.x - sw / 2, p.y - 13, sw, 26, 8);
        txt(sg.t, p.x, p.y, 13, '#fff8e7', 'center', 600);
      }
    }
  }
  if (!S.friendsMet) {
    for (const id in Wd.FRIEND_SPOTS) {
      const [fx, fy] = Wd.FRIEND_SPOTS[id];
      if (dist(L.x, L.y, fx, fy) < 900) {
        const p = r3d.projectToScreen(fx, fy, 1.85);
        if (p.visible) {
          ctx.fillStyle = '#fff8e7';
          rr(p.x - 10, p.y - 12, 20, 22, 7);
          txt('!', p.x, p.y, 16, '#d6453a', 'center', 700);
        }
      }
    }
  }
  for (const p of parts) {
    if (p.k !== 't') continue;
    const sc = r3d.projectToScreen(p.wx, p.wy, p.h);
    if (!sc.visible) continue;
    const k = clamp(p.life / p.max, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.8);
    txt(p.text, sc.x, sc.y, 17 * (1 + 0.4 * clamp((k - 0.82) / 0.18, 0, 1)), p.col, 'center', 700, 4);
    ctx.restore();
  }

  // Top-left compact HUD pill
  const short = H < 480, narrow = W < 640 || short, mh = maxHp(), x0 = 10, y0 = 10, bossOn = B && B.active && !B.beaten;
  const btnW = 10 + 2 * 44 + 16;
  const availW = Math.min(narrow ? 240 : 310, W - btnW - x0 - 4);
  let hs = narrow ? 16 : 19, per;
  for (;;) { per = Math.max(5, Math.floor((availW - 20) / (hs + 4))); if (Math.ceil(mh / per) <= 2 || hs <= 11) break; hs -= 2; }
  const gap = hs + 4, rows = Math.ceil(mh / per), lh = short ? 18 : 21;
  const pw = Math.max(Math.min(mh, per) * gap + 20, narrow ? 180 : 218);
  const ph = rows * gap + 12 + lh * 3 + (S.friendsMet ? lh + 4 : 0);

  ctx.fillStyle = 'rgba(255,248,231,.9)';
  rr(x0, y0, pw, ph, 17);
  for (let i = 0; i < mh; i++) {
    const hx = x0 + 12 + hs / 2 + (i % per) * gap;
    const hy = y0 + 10 + Math.floor(i / per) * gap;
    ctx.fillStyle = 'rgba(150,80,80,.2)';
    heart(hx, hy + 1.5, hs);
    if (i < S.hp) {
      ctx.fillStyle = S.outfit === 3 ? '#f2b632' : '#ef4b5c';
      heart(hx, hy, hs);
    }
  }

  let y = y0 + 10 + rows * gap + 8;
  txt('Lv ' + S.lvl, x0 + 12, y + 2, narrow ? 14 : 16, '#2f6b45', 'left', 700);
  const bx = x0 + (narrow ? 60 : 66), bw = pw - (bx - x0) - 14;
  ctx.fillStyle = '#e8dcc0'; rr(bx, y - 2, bw, 7, 3.5);
  ctx.fillStyle = '#7cc46a'; rr(bx, y - 2, Math.max(4, bw * clamp(S.xp / xpNeed(S.lvl), 0, 1)), 7, 3.5);

  y += lh;
  ctx.fillStyle = L.p.col; circ(x0 + 18, y, 5.5);
  {
    let cx = x0 + 12;
    heroes.forEach((h, i) => {
      if (i === S.leader) return;
      ctx.fillStyle = h.p.col; circ(cx + 4, y + lh, 4); cx += 11;
      for (let k = 0; k < compMax(); k++) {
        ctx.fillStyle = k < h.hp ? '#ef4b5c' : 'rgba(150,80,80,.25)';
        heart(cx + k * 10, y + lh - 4.5, 8.5);
      }
      if (h.down > 0) txt('needs help', cx, y + lh, 10, '#a0402a', 'left', 600);
      cx += compMax() * 10 + 12;
    });
  }
  txt(L.p.name + ' leads · ' + ({ mom: 'Sparkle Shot', dad: 'Staff Sweep', kid: 'Brave Blade' })[L.id], x0 + 29, y, narrow ? 12.5 : 13.5, '#4a4234', 'left', 500);
  y += lh;

  if (S.friendsMet) {
    y += lh + 2;
    const full = S.meter >= 100;
    ctx.fillStyle = '#e8dcc0'; rr(x0 + 12, y - 6, pw - 24, 12, 6);
    ctx.fillStyle = full ? `hsl(${(S.t * 200) % 360},80%,60%)` : '#b48cff';
    rr(x0 + 12, y - 6, Math.max(6, ((pw - 24) * S.meter) / 100), 12, 6);
    txt(full ? `Friend ready! (${isTouch ? 'Friend' : 'F'})` : 'Friend meter', x0 + pw / 2, y, 10.5, '#2b2a26', 'center', 600);
  }

  // Compact treasure & memory pill
  const cwl = chests.filter(c => !c.gold), cgl = chests.filter(c => c.gold), gk = goldOk(), df = Math.round(S.up.def * 100);
  const cw = (gk ? 142 : 82) + 70 + (df ? 52 : 0), pillOn = !(short && bossOn);
  const cx0 = short ? x0 + pw + 8 : x0, cy = short ? y0 : y0 + ph + 8;
  if (pillOn) {
    ctx.fillStyle = 'rgba(255,248,231,.9)';
    rr(cx0, cy, cw, 28, 14);
    ctx.fillStyle = '#a8643a'; rr(cx0 + 11, cy + 9, 14, 10, 2);
    txt(cwl.filter(c => c.open).length + '/' + cwl.length, cx0 + 30, cy + 14, 13, '#4a4234', 'left', 600);
    if (gk) {
      ctx.fillStyle = '#f2b632'; rr(cx0 + 78, cy + 9, 14, 10, 2);
      txt(cgl.filter(c => c.open).length + '/' + cgl.length, cx0 + 97, cy + 14, 13, '#8a5a00', 'left', 600);
    }
    const mx = cx0 + cw - 62 - (df ? 52 : 0);
    ctx.fillStyle = '#b48cff'; star(mx, cy + 14, 6.5);
    txt(Wd.MEMS.filter(m => S.mems.includes(m.id)).length + '/' + Wd.MEMS.length, mx + 10, cy + 14, 13, '#5a3a8a', 'left', 600);
    if (df) {
      txt('🛡 ' + df + '%', cx0 + cw - 48, cy + 14, 12.5, '#2f5a8a', 'left', 600);
    }
  }

  // Trail progress / Boss bar / Toasts
  const gapL = x0 + pw + 8 + (short && pillOn ? cw + 8 : 0), gapW = W - btnW - gapL, stackB = short ? y0 + ph : cy + 28;
  let tcx = W / 2, tmax = Math.min(W - 24, 620), ty = narrow ? stackB + 12 : 66;
  if (short) { tcx = (x0 + pw + W) / 2; tmax = W - (x0 + pw) - 24; ty = 62; }

  if (!bossOn && gapW >= 200 && !short) {
    const pw2 = Math.min(320, gapW - 46), px = gapL + (gapW - pw2) / 2, py = 28;
    ctx.fillStyle = 'rgba(255,248,231,.9)'; rr(px - 16, py - 14, pw2 + 36, 28, 14);
    ctx.fillStyle = '#ddd0b0'; rr(px, py - 2, pw2, 4, 2);
    const rg = Wd.REG.slice(1), x00 = rg[0].x0, span = 8500;
    rg.forEach(r => { ctx.fillStyle = r.g[0]; circ(px + ((r.x0 - x00) / span) * pw2, py, 4); });
    const fx = px + clamp((L.x - x00) / span, 0, 1) * pw2;
    ctx.fillStyle = '#fff'; circ(fx, py, 8.5);
    ctx.fillStyle = L.p.col; circ(fx, py, 6);
  }
  if (bossOn) {
    const top = gapW >= 220, bw2 = top ? Math.min(520, gapW) : Math.min(520, W - 20);
    const bx2 = top ? gapL + (gapW - bw2) / 2 : (W - bw2) / 2, by = top ? y0 : stackB + 8;
    const fs = bw2 < 330 ? 13 : 15.5, lv = 'LEVEL ' + B.lvl;
    ctx.fillStyle = 'rgba(255,248,231,.94)'; rr(bx2, by, bw2, 50, 17);
    let nm = B.name.split(',')[0];
    txt(nm, bx2 + 16, by + 16, fs, '#5b3b22', 'left', 600);
    txt(lv, bx2 + bw2 - 16, by + 16, fs, '#d6453a', 'right', 700);
    ctx.fillStyle = '#e8dcc0'; rr(bx2 + 14, by + 30, bw2 - 28, 11, 5.5);
    ctx.fillStyle = B.phase === 3 ? '#e85a3a' : B.phase === 2 ? '#e8a23a' : '#7cc46a';
    rr(bx2 + 14, by + 30, Math.max(6, ((bw2 - 28) * B.hp) / B.max), 11, 5.5);
    ty = short ? Math.max(ty, by + 60) : by + 62;
  }

  let toastB = 0;
  {
    const fs = narrow ? 14.5 : 16.5, font = `600 ${fs}px Fredoka, sans-serif`;
    let yy = ty;
    for (const t of toasts) {
      if (S.mode === 'play' || S.mode === 'dialog') t.life -= dt;
      const lines = wrapText(t.t, tmax - 36, font);
      const w = Math.min(tmax, Math.max(...lines.map(l => ctx.measureText(l).width)) + 34);
      const h = 14 + lines.length * (fs + 4);
      ctx.save();
      ctx.globalAlpha = clamp(t.life * 2, 0, 1);
      ctx.fillStyle = 'rgba(255,248,231,.94)';
      rr(tcx - w / 2, yy, w, h, Math.min(16, h / 2));
      lines.forEach((l, i) => txt(l, tcx, yy + 7 + (fs + 4) * (i + 0.5), fs, '#2b2a26', 'center', 600));
      ctx.restore();
      yy += h + 7;
      toastB = yy;
    }
  }
  toasts = toasts.filter(t => t.life > 0);

  if (S.ztitle && !bossOn) {
    const t = S.ztitle.t, a = t < 0.5 ? t / 0.5 : t > 2.4 ? Math.max(0, (3.2 - t) / 0.8) : 1;
    const zs = Math.min(narrow ? 28 : 42, W * 0.075);
    const zy = Math.max(short ? H * 0.48 : H * 0.34, toastB + zs * 0.9);
    ctx.save();
    ctx.globalAlpha = a;
    txt(S.ztitle.n, W / 2, zy, zs, '#fff8e7', 'center', 700, 8);
    txt(CHN[1], W / 2, zy + zs * 0.95, Math.max(13, zs * 0.44), '#fff8e7', 'center', 500, 5);
    if (S.ztitle.first) txt(THEME[1], W / 2, zy + zs * 0.95 + Math.max(18, zs * 0.6), Math.max(12, zs * 0.38), '#ffe9b0', 'center', 500, 4);
    ctx.restore();
  }

  $('tFriend').style.display = S.friendsMet || S.askPrompt ? 'block' : 'none';
  $('tFriend').textContent = S.askPrompt ? 'Ask' : 'Friend';
  $('tFriend').classList.toggle('ready', S.meter >= 100 || S.askPrompt);

  if (S.askPrompt && S.mode === 'play') {
    const a = 0.75 + 0.25 * Math.sin(S.t * 6);
    const msg = isTouch ? 'Tap Ask to ask for help' : 'Press F to ask for help';
    const w = 260, hh = 42, px = W / 2, py = H - (isTouch ? 280 : 120);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#b48cff';
    rr(px - w / 2, py, w, hh, 21);
    txt(msg, px, py + hh / 2, 18, '#fff', 'center', 700);
    ctx.restore();
  }
}

// ---------- Main Frame Loop ----------
let last = performance.now();
const tbtns = $('tbtns');

function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const rdt = dt;
  if (S.hitstop > 0) { S.hitstop -= dt; dt *= 0.06; }
  else if (S.slow > 0) { S.slow -= dt; dt *= 0.3; }

  try {
    if (S.mode !== 'pause') S.t += dt;

    if (S.mode === 'title') {
      const L = lead();
      L.x += 90 * dt;
      if (L.x > 6000) { L.x = 200; heroes.forEach(h => { h.x = 150; }); }
      L.y = Wd.pathY(L.x);
      L.dir = [0.98, 0.2];
      L.f = 1;
      L.moving = true;
      L.w += dt * 11;
      let slot = 0;
      S.cut = true;
      heroes.forEach((h, i) => { if (i !== S.leader) updCompanion(h, dt, slot++); });
    } else if (S.mode === 'summon') {
      updSummon(dt);
    } else if (['play', 'dialog', 'popup', 'end'].includes(S.mode)) {
      update(dt);
    }

    if (S.mode !== 'pause') {
      for (const p of parts) {
        if (p.wx != null) {
          p.wx += (p.vx || 0) * dt;
          p.wy += (p.vz || 0) * dt;
          p.h = Math.max(0.05, (p.h || 0) + (p.vy || 0) * dt);
          if (p.g) p.vy -= p.g * dt;
        }
        p.life -= dt;
      }
      parts = parts.filter(p => p.life > 0);
      for (const s of slashes) s.life -= dt;
      slashes = slashes.filter(s => s.life > 0);
      for (const h of heroes) {
        h.mv = (h.mv || 0) + ((h.moving ? 1 : 0) - (h.mv || 0)) * (1 - Math.exp(-dt * 13));
      }
    }

    const tb = S.mode === 'play' ? 'grid' : 'none';
    if (tbtns.style.display !== tb) tbtns.style.display = tb;

    summons3d.update(!S.pro && summon ? summon : null, S.mode === 'pause' ? 0 : rdt, Wd);
    if (S.pro) {
      const doneWarp = cine3d.updatePrologue(S.pro, S, dt);
      if (doneWarp) endPrologue();
    } else {
      const L = lead();
      const lH = Wd.sampleHeight(L.x, L.y).height;
      const bossOn = !!(B && B.active && !B.beaten);
      r3d.updateCamera(rdt, L.x, L.y, lH, L.dir[0], L.dir[1], bossOn, B ? B.x : 0, B ? B.y : 0, false);

      S._chests = chests;
      S._goldOk = goldOk();
      const nearLights = props3d.updateWorldProps(S.t, S, to3X(L.x), to3Z(L.y));
      syncActors3D(S.t);
      fx3d.sync(Wd, S, { tele, shots, eShots, slashes, pickups, parts, target: S.mode === 'play' && !S.cut ? S.tgt : null }, S.t);

      const curReg = Wd.REG[Wd.regIdx(L.x)];
      r3d.updateAtmosphere(rdt, S.t, L.x, curReg.id, fearScale(), nearLights);

      const creekProx = clamp(1 - Math.abs(L.x - Wd.creekX(L.y)) / 900, 0, 1);
      const activeCamp = Wd.CAMPS.find(c => dist(L.x, L.y, c.x, c.y) < 350);
      const campProx = activeCamp ? clamp(1 - dist(L.x, L.y, activeCamp.x, activeCamp.y) / 350, 0, 1) : 0;
      updateAmbience({
        biome: curReg.id,
        creekProx,
        campProx,
        bossActive: bossOn,
        timeOfDay: r3d.getActiveMoodKey(),
        paused: S.mode === 'pause',
        active: S.mode !== 'title'
      });
    }

    const mus = S.pro
      ? (S.pro.epi ? 'acoustic' : 'acoustic2')
      : S.mode === 'title'
        ? 'calm'
        : (B && B.active && !B.beaten)
          ? 'boss'
          : S.cut || S.mode === 'end'
            ? 'tender'
            : zoneMusic();
    music(mus, S.mode === 'pause');

    r3d.render();
    drawHUD(dt);
  } catch (e) {
    console.error(e);
  }
  requestAnimationFrame(frame);
}

// ---------- Boot ----------
S.t = 0;
initRun(null, 'Soren', 'easy', $('seedInput').value);
{
  const sv = loadSave();
  if (sv) {
    $('bCont').hidden = false;
    if (sv.kid) $('kidName').value = sv.kid;
    if (sv.seedCode) $('seedInput').value = sv.seedCode;
  }
}
if (location.hash === '#debug') {
  window.__G = {
    S, heroes, get B() { return B; }, get KB() { return KB; }, get BB() { return BB; },
    chests, dog, get enemies() { return enemies; }, get Wd() { return Wd; },
    r3d, callFriend, save, loadWorld, hitBoss, rebuildUp, toast, endPrologue, askHelp,
    startSummon, FRIENDS, get summon() { return summon; }
  };
}
requestAnimationFrame(frame);
