// Chapters 2 and 3, the ending, Esper as a fighter, and the secret door.
// Each chapter is a world plus one trial that only one person in the family can face.
import { T2 } from './story2.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (a, b, c, d) => Math.hypot(c - a, d - b);

let G = null;
export function initSaga(ctx) { G = ctx; }

/* ================= treasure for chapters 2 and 3 ================= */
const HEART = ['Heart Container', 'Your family gets one more heart.', u => u.hearts++];
const POWER = ['Sparkle Power', 'Every attack hits harder.', u => (u.power += 0.2)];
const BRAVE = ['Brave Heart', 'One more heart, and stronger attacks.', u => { u.hearts++; u.power += 0.2; }];
const GHEART = ['Golden Heart', 'One more heart, filled with gold.', u => u.hearts++];
const STAR = ['Star Power', 'Your attacks are now much stronger.', u => (u.power += 0.35)];
const OUTFIT = {
  2: ['Snow Parkas', 'New outfit! Thick, warm parkas. The whole family shrugs off more hits (+12% armor).', u => { u.outfits.push(6); u.def += 0.12; }],
  3: ['City Jackets', 'New outfit! Sharp, tough jackets. The whole family shrugs off more hits (+12% armor).', u => { u.outfits.push(8); u.def += 0.12; }]
};
const SPECIAL = {
  2: ['A Bobble Hat for Esper', 'A blue bobble hat, and warm mittens for everyone: ouches come less often (+8% armor).', u => { u.inv += 0.25; u.def += 0.08; u.hats.push('bobble'); }],
  3: ['A Family Photo', 'All four of you, squished into the frame. Attacks get much stronger.', u => (u.power += 0.4)]
};
export const rewards = (ch, gold) => (gold ? [GHEART, STAR, SPECIAL[ch]] : [HEART, POWER, OUTFIT[ch], HEART, POWER, BRAVE]);
export function applyRewards(u, S) {
  for (let ch = 2; ch <= 3; ch++) {
    const w = rewards(ch, false), g = rewards(ch, true);
    for (let i = 0; i < Math.min((S.cx && S.cx[ch]) || 0, w.length); i++) w[i][2](u);
    for (let i = 0; i < Math.min((S.cg && S.cg[ch]) || 0, g.length); i++) g[i][2](u);
    if (S.sg[ch] && S.sg[ch].beaten) u.hearts++;
  }
  if (S.post.secret) { u.hearts += 3; u.power += 0.5; u.hats.push('crown'); }
}

/* ================= shared boss pieces ================= */
const L = () => G.lead();
function base(ch, sub, name, lvl, units, r) {
  const A = G.Wd.ARENA;
  return {
    kind: 'saga', sub, ch, name, lvl, units, x: A.cx + 150, y: A.cy, home: { x: A.cx + 150, y: A.cy },
    r, max: 1000, hp: 1000, active: false, beaten: false, phase: 1, cd: 2.6, t: 0, flash: 0, stun: 0, pat: 0, ht: 12, arena: A, wind: 0
  };
}
// Boss health follows the family's strength, so it is a fair fight however many chests you found.
function sizeUp(B) {
  const fresh = B.hp >= B.max;
  B.max = Math.round(B.units * G.dmgRaw('kid') * (G.easy() ? 0.7 : 1));
  B.hp = fresh ? B.max : Math.min(B.hp, B.max);
}
function trap(who, idx, kind, spots) {
  const S = G.S;
  S.trial = who;
  S.trialFriend = null;
  S.leader = { mom: 0, dad: 1, kid: 2 }[who];
  idx.forEach((i, k) => {
    const h = G.heroes[i];
    Object.assign(h, { trap: kind, x: spots[k][0], y: spots[k][1], moving: false, f: 1, down: 0 });
    G.burstW(h.x, h.y, 30, '#fff6c8', 14, 160);
  });
}
function phase(B, lines) {
  const f = B.hp / B.max, ph = f < 0.33 ? 3 : f < 0.66 ? 2 : 1;
  if (ph !== B.phase) { B.phase = ph; G.SFX.roar(); G.shake(14); if (lines && lines[ph - 2]) G.toast(lines[ph - 2]); B.cd = 1.2; }
}
// A wind-up before every volley: a ring gathers round the boss and a rising note plays, then the shots fly.
function windup(B, col, fn, t = 0.6) {
  G.tele({ type: 'circle', x: B.x, y: B.y, r: 160, t: 0, max: t, col, silent: true });
  G.tone(280, t, 'triangle', 0.035, 0, 2.4);
  // A story scene in between cancels the volley: nothing flies out of a cutscene unannounced.
  const gen = B.gen = (B.gen || 0);
  G.later(t, () => { if (B.active && !B.beaten && !(B.stun > 0) && G.S.mode === 'play' && B.gen === gen) fn(); });
}
function ring(B, n, sp, col, off = 0, life = 3) {
  for (let i = 0; i < n; i++) {
    const a = off + (i * TAU) / n;
    G.eShot({ x: B.x + Math.cos(a) * 50, y: B.y + Math.sin(a) * 50, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, r: 13, sp: 0, kind: 'c', col });
  }
}
function aim(B, sp, kind, col, spread = 0) {
  const l = L(), a = Math.atan2(l.y - B.y, l.x - B.x) + spread;
  G.eShot({ x: B.x + Math.cos(a) * 60, y: B.y + Math.sin(a) * 60, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 3, r: 14, sp: 0, kind, col });
}
const slam = (x, y, r, max, col) => G.tele({ type: 'circle', x, y, r, t: 0, max, col });
const line = (x, y, a, len, w, max, col) => G.tele({ type: 'line', x, y, a, len, w, t: 0, max, col });
function minion(B, type, ai, worry, n, cap) {
  const alive = G.enemies().filter(e => e.minion && !e.dead).length;
  for (let i = 0; i < Math.min(n, cap - alive); i++) {
    const e = G.mkEnemy({ type, ai, x: B.x + G.ran(-130, 130), y: B.y + G.ran(-130, 130), tier: 1, minion: true, worry });
    e.max = e.hp = Math.round(G.dmgRaw('kid') * 3.2);
    G.addEnemy(e);
    G.burstW(e.x, e.y, 10, '#fff6c8', 8, 120);
  }
}
function drift(B, dt, sp, keep) {
  const l = L(), dx = l.x - B.x, dy = l.y - B.y, d = Math.hypot(dx, dy) || 1, A = B.arena;
  if (d > keep) { B.x += (dx / d) * sp * dt; B.y += (dy / d) * sp * dt; }
  B.x = clamp(B.x, A.x0 + 80, A.x1 - 60);
  B.y = clamp(B.y, A.y0 + 60, A.y1 - 60);
}
const contact = (B, k = 1) => { const l = L(); if (dist(l.x, l.y, B.x, B.y) < B.r * k + 10) G.hurt(B.x, B.y); };
function begin(B, intro, again) {
  const S = G.S;
  G.setBoss(B);
  B.active = true;
  sizeUp(B);
  G.SFX.roar();
  G.shake(10);
  const sg = S.sg[B.ch] || (S.sg[B.ch] = {});
  if (S.up.horn && S.friendsMet) S.meter = 100;
  B.start();
  G.say(sg.met ? again : intro);
  sg.met = true;
}
function win(ch) {
  const S = G.S, sg = S.sg[ch];
  sg.beaten = true;
  S.stones = Math.max(S.stones, ch);
  G.rebuildUp();
  S.hp = G.maxHp();
  ST.boss = null;
  G.save();
  G.say(T2.BOSS[ch].win, () => G.popup(G.STONE_SVG, `Heart Stone ${ch} of 3`, 'A Heart Stone!', 'Your family gets one more heart, and a new page is in the Family Journal. Esper is waiting by the light, just past the arena.', 'Onward!'));
}

export const ST = { boss: null, secretOn: false, friends: [], phone: null };

/* ================= Chapter 2: The Squall (Dad has to breathe) ================= */
function mkSquall() {
  const S = G.S;
  const B = base(2, 'squall', 'The Squall', 60, 150, 80), A = B.arena, sg = S.sg[2], T = T2.BOSS[2];
  const fires = G.Wd.FIRES;
  B.storm = 100; B.calm = !!sg.helped; B.pa = 0; B.sw = 9; B.br = 0;
  B.start = () => {
    B.storm = B.calm ? 20 : 100;
    if (!B.calm) trap('dad', [0, 2], 'ice', [[A.x0 + 40, A.cy - 120], [A.x0 + 40, A.cy + 120]]);
  };
  B.reset = () => { B.calm = !!sg.helped; B.storm = 100; };
  // While the storm is high, hits barely land: the only way through is to breathe.
  B.mod = (d, fromFriend) => {
    if (fromFriend) return d;
    const k = Math.min(1, B.storm / 100);
    if (k > 0.6) {
      B.shrug = (B.shrug || 0) + 1;
      if (G.chance(0.25)) G.floatText(B.x, B.y, 250, 'The storm shrugs it off!', '#d4e6ff');
      // Swinging harder only makes it blow harder. After a few tries, show the way out.
      if (B.shrug === 6 && !sg.tip) { sg.tip = true; G.toast('Swinging makes the storm bigger! Stand still by a warm fire, and breathe.'); }
    }
    return d * (1 - k * 0.9);
  };
  B.upd = (dt, l) => {
    phase(B, ['The Squall howls!', 'The Squall is throwing everything it has!']);
    if (l.atk > B.pa + 0.01) { B.sw = 0; if (!B.calm) B.storm = Math.min(100, B.storm + (G.easy() ? 5 : 8)); }
    B.pa = l.atk;
    B.sw += dt;
    if (!B.calm) B.storm = Math.min(100, B.storm + (G.easy() ? 2 : 4) * dt);
    else B.storm = Math.max(0, Math.min(B.storm, 35) - 6 * dt);
    S._warmAt = -1;
    const fi = fires.findIndex(f => dist(l.x, l.y, f.x, f.y) < 95);
    if (B.sw > 0.6 && fi >= 0) {
      S._warmAt = fi;
      B.storm = Math.max(0, B.storm - (B.calm ? 55 : 30) * dt);
      B.br += dt;
      if (B.br > 1.5) {
        B.br = 0; B.bn = !B.bn;
        G.floatText(l.x, l.y, 96, B.bn ? 'In... like smelling a burrito.' : "Out... like it's too hot.", '#ffe4b8');
        G.tone(B.bn ? 392 : 330, 0.9, 'sine', 0.05);
      }
    }
    G.r3d.state.gust = B.storm / 100;
    // The turn comes from Dad's breathing, not from hitting harder: past halfway the storm holds until he calms it.
    if (!B.calm && B.hp < B.max * 0.5 && B.storm > 35) {
      B.hp = B.max * 0.5;
      if (!B.holdTold) { B.holdTold = true; G.toast('The Squall won\'t shrink any more while it\'s this loud. Get Dad to a fire, and breathe.'); }
    }
    if (!B.calm && B.hp <= B.max * 0.5 && B.storm <= 35) {
      B.calm = true; sg.helped = true; G.endTrial(); G.save(); B.stun = 99; B.gen = (B.gen || 0) + 1; G.clearHaz();
      G.say(T.mid, () => { B.stun = 0; });
      return;
    }
    const k = B.storm / 100;
    drift(B, dt, 34, 200);
    contact(B, 1 + 0.4 * k);
    B.cd -= dt * (k > 0.6 ? 1.3 : 1);
    if (B.cd > 0) return;
    const a = ['gust', 'hail', 'flurry'][B.pat++ % 3], a0 = Math.atan2(l.y - B.y, l.x - B.x);
    const em = G.easy() ? 1.25 : 1;
    if (a === 'gust') for (const o of [-0.38, 0, 0.38]) line(B.x, B.y, a0 + o, 680, 60, 1.05 * em, 0x9ac8ff);
    else if (a === 'hail') {
      slam(l.x, l.y, 100, 1 * em, 0x9ac8ff);
      for (let i = 0; i < 1 + B.phase; i++) slam(clamp(l.x + G.ran(-240, 240), A.x0, A.x1), clamp(l.y + G.ran(-240, 240), A.y0, A.y1), 90, (1.1 + i * 0.12) * em, 0x9ac8ff);
    } else windup(B, 0xcfe8ff, () => { ring(B, 9 + B.phase * 2, (190 + B.phase * 30) / (G.easy() ? 1.15 : 1), 0xcfe8ff, G.ran(0, TAU)); G.whoosh(); }, 0.6 * em);
    B.cd = [0, 2.4, 2, 1.6][B.phase] * em;
  };
  B.onDefeat = () => { G.r3d.state.gust = 0; win(2); };
  return B;
}

/* ================= Chapter 3: The Big Screen (Dad has to put it down) ================= */
function mkScreen() {
  const S = G.S;
  const B = base(3, 'screen', 'The Big Screen', '∞', 190, 90), A = B.arena, sg = S.sg[3], T = T2.BOSS[3];
  B.x = B.home.x = A.cx + 230;
  B.down = !!sg.helped; B.asked = false; B.count = 1; B.burst = 0; B.bt = 0;
  B.start = () => {
    B.down = !!sg.helped; B.asked = false;
    if (!B.down) trap('dad', [0, 2], 'mute', [[A.x0 + 40, A.cy - 120], [A.x0 + 40, A.cy + 120]]);
    else S.pupOn = true;
  };
  B.reset = () => { B.asked = false; S.askMsg = null; S.askBtn = null; };
  // It cannot be beaten while Dad is still looking: damage stops at 30%.
  B.mod = d => (B.down ? d : Math.min(d, Math.max(0, B.hp - B.max * 0.3)));
  const putDown = () => {
    S.askMsg = null; S.askBtn = null; B.stun = 99; B.burst = 0; B.gen = (B.gen || 0) + 1; G.clearHaz();
    const d = G.heroes[1];
    ST.phone = { x: d.x + 34, y: d.y + 16 };
    G.SFX.pop();
    G.say(T.down, () => { B.down = true; sg.helped = true; G.endTrial(); S.pupOn = true; B.stun = 0; B.cd = 1.5; G.save(); });
  };
  B.upd = (dt, l) => {
    phase(B, ['The Big Screen flickers!', 'The Big Screen is glitching!']);
    B.count += dt * (B.down ? 0 : 40 * B.count ** 0.5);
    if (!B.down) {
      if (!B.asked && B.hp < B.max * (G.easy() ? 0.75 : 0.6)) {
        B.asked = true; B.stun = 99; B.burst = 0; B.gen = (B.gen || 0) + 1; G.clearHaz();
        G.say(T.ask(G.isTouch), () => {
          B.stun = 0; S.askPrompt = true;
          S.askMsg = G.isTouch ? 'Tap Put down to put the phone down' : 'Press F to put the phone down';
          S.askBtn = 'Put down'; S.askFn = putDown;
        });
        return;
      }
      if (B.asked) {
        B.hp = Math.min(B.max, B.hp + B.max * 0.07 * dt);
        if (!S.askPrompt && !S.askFn && B.stun <= 0) { S.askPrompt = true; S.askFn = putDown; S.askBtn = 'Put down'; }
      }
    }
    contact(B);
    if (B.burst > 0) { B.bt -= dt; if (B.bt <= 0) { B.bt = 0.24; B.burst--; aim(B, G.easy() ? 260 : 300, 'ping', 0xff5a5a, G.ran(-0.12, 0.12)); G.tone(1500, 0.06, 'sine', 0.04); } }
    B.cd -= dt;
    if (B.cd > 0) return;
    const em = G.easy() ? 1.25 : 1;
    const a = ['ping', 'banner', 'badge', 'ping'][B.pat++ % 4];
    if (a === 'ping') windup(B, 0xff5a5a, () => { B.burst = 3 + B.phase; }, 0.6 * em);
    else if (a === 'banner') { for (const o of B.phase > 1 ? [-170, 0, 170] : [-110, 110]) line(A.x1, clamp(l.y + o, A.y0 + 30, A.y1 - 30), Math.PI, 760, 64, 1.1 * em, 0xa6d4ff); }
    else {
      slam(l.x, l.y, 105, 1 * em, 0xff7a6a);
      slam(clamp(l.x - 190, A.x0, A.x1), l.y + G.ran(-120, 120), 95, 1.15 * em, 0xff7a6a);
      if (B.phase > 2) windup(B, 0xa6d4ff, () => ring(B, 12, 220, 0xa6d4ff, G.ran(0, TAU)), 0.6 * em);
    }
    B.cd = [0, 2.2, 1.8, 1.45][B.phase] * em;
  };
  B.onDefeat = finale;
  return B;
}

function finale() {
  const S = G.S, A = G.Wd.ARENA, B = ST.boss, heroes = G.heroes;
  S.cut = true;
  G.clearHaz();
  G.say(T2.BOSS[3].win, () => {
    const bx = A.x1 - 260, by = A.cy;
    heroes.forEach((h, i) => { Object.assign(h, { x: bx + [0, -46, 42][i], y: by + [-40, 14, 30][i], moving: false, trap: null, down: 0, dir: [0.7, 0.7] }); });
    S.pupOn = false;
    Object.assign(G.dog, { x: bx + 4, y: by + 50, f: 1, mode: 'still', alpha: 1 });
    G.snapCam();
    S.flash = 0.8;
    G.say(T2.CLIMAX, () => {
      G.SFX.poof();
      ST.friends = ['scott', 'etan', 'mark', 'sean'].map((id, i) => {
        const fx = bx - 170 - i * 46, fy = by - 80 + i * 50;
        G.burstW(fx, fy, 30, '#fff6c8', 14, 160);
        return { id, x: fx, y: fy };
      });
      G.say(T2.FRIENDS, () => {
        G.heartsFx(heroes[1].x, heroes[1].y, 14);
        S.flash = 1;
        G.SFX.heal();
        G.later(0.6, () => G.epilogue(T2.HOME, () => {
          const sg = S.sg[3];
          sg.beaten = true; sg.done = true; S.stones = 3; S.post.esper = true; S.cut = false;
          ST.boss = null; ST.friends = []; G.dog.mode = 'hidden';
          G.rebuildUp(); S.hp = G.maxHp();
          G.placeParty(G.Wd.CAMPS[3]); G.snapCam(); G.save();
          G.showEnd('Finding Esperanza', T2.CREDITS[0], T2.CREDITS[1].replace(/\{kid\}/g, S.kid), 'credits');
        }));
      });
    });
  });
}

/* ================= the secret door: The Weight of Everything ================= */
function mkWeight() {
  const S = G.S, W = G.Wd, A = W.SECRET;
  const B = base(7, 'weight', 'The Weight of Everything', 999, 420, 95);
  B.arena = A; B.x = B.home.x = A.cx + 40; B.y = B.home.y = A.cy; B.hopT = 0;
  B.start = () => { S.pupOn = true; };
  B.reset = () => { ST.secretOn = false; ST.boss = null; B.hp = B.max; S.pupOn = false; };
  B.upd = (dt, l) => {
    phase(B, ['The Weight is wobbling!', 'The Weight is coming apart at the seams!']);
    const em = G.easy() ? 1.2 : 1;
    if (B.hopT > 0) {
      B.hopT -= dt;
      if (B.hopT <= 0) {
        B.x = B.hx; B.y = B.hy; G.shake(16); G.SFX.boom();
        ring(B, 10 + B.phase * 2, 230 / em, 0xb48cff, G.ran(0, TAU), 2.4);
        if (dist(l.x, l.y, B.x, B.y) < 150) G.hurt(B.x, B.y);
      }
      return;
    }
    drift(B, dt, 46 + B.phase * 10, 190);
    contact(B);
    B.cd -= dt;
    if (B.cd > 0) return;
    const a = ['slam', 'ring', 'lines', 'minions', 'jump', 'ring'][B.pat++ % 6], a0 = Math.atan2(l.y - B.y, l.x - B.x);
    if (a === 'slam') {
      slam(l.x, l.y, 120, 0.95 * em, 0xb48cff);
      for (let i = 0; i < 1 + B.phase; i++) slam(clamp(l.x + G.ran(-260, 260), A.x0, A.x1), clamp(l.y + G.ran(-260, 260), A.y0, A.y1), 100, (1.05 + i * 0.1) * em, 0xb48cff);
    } else if (a === 'ring') {
      windup(B, 0xa6d4ff, () => {
        ring(B, 10 + B.phase * 2, (210 + B.phase * 25) / em, 0xa6d4ff, G.ran(0, TAU));
        if (B.phase > 1) G.later(0.5, () => { if (B.active) ring(B, 10 + B.phase * 2, 250 / em, 0xffe4b8, G.ran(0, TAU)); });
      }, 0.6 * em);
    } else if (a === 'lines') for (const o of B.phase > 2 ? [-1, -0.5, 0, 0.5, 1] : [-0.45, 0, 0.45]) line(B.x, B.y, a0 + o, 720, 50, 1 * em, 0xb48cff);
    else if (a === 'minions') {
      const pick = B.pat % 3;
      minion(B, ['acorn', 'crow', 'beetle'][pick], ['acorn', 'crow', 'beetle'][pick], ['buzz', 'weight', 'dread'][pick], 2 + (B.phase > 1 ? 1 : 0), 6);
    } else {
      B.hx = clamp(l.x, A.x0 + 80, A.x1 - 80); B.hy = clamp(l.y, A.y0 + 60, A.y1 - 60); B.hopT = 0.95 * em;
      G.tele({ type: 'circle', x: B.hx, y: B.hy, r: 150, t: 0, max: B.hopT, silent: true, col: 0xb48cff });
    }
    B.cd = [0, 1.75, 1.4, 1.1][B.phase] * em;
  };
  B.onDefeat = () => {
    ST.boss = null; ST.secretOn = false; S.pupOn = false; S.post.secret = true;
    G.rebuildUp(); S.hp = G.maxHp(); G.save();
    G.say(T2.SECRET.win, () => G.popup(G.CHEST_SVG(true), 'The true ending', "Esper's Golden Crown", 'Three more hearts, much stronger attacks, and a tiny crown for a very good girl. A last page is in the Family Journal.', 'Good girl!'));
  };
  return B;
}
export function secret() {
  const S = G.S;
  if (ST.secretOn || S.cut) return;
  ST.secretOn = true;
  const again = !!S.post.doorOpened;
  S.post.doorOpened = true;
  S.cut = true;
  G.SFX.key();
  G.shake(12);
  const B = mkWeight();
  ST.boss = B;
  G.save();
  G.say(again ? T2.SECRET.again : T2.SECRET.intro, () => {
    S.cut = false;
    G.setBoss(B);
    B.active = true;
    sizeUp(B);
    G.SFX.roar();
    B.start();
  });
}

/* ================= entering a chapter ================= */
export function enter(ch) {
  const S = G.S;
  ST.boss = null; ST.secretOn = false; ST.friends = []; ST.phone = null;
  S.pupOn = false; S.askMsg = null; S.askBtn = null;
  S.sg[ch] = S.sg[ch] || {};
  if (ch === 2 && !S.sg[2].beaten) ST.boss = mkSquall();
  if (ch === 3 && !S.sg[3].beaten) ST.boss = mkScreen();
}
export function arrive(ch) {
  const S = G.S;
  if (ch > 1 && !S.sg[ch].intro) {
    S.sg[ch].intro = true;
    S.cut = true;
    G.later(0.9, () => G.say(T2.INTRO[ch], () => { S.cut = false; G.save(); }));
  }
}

/* ================= per-frame chapter logic ================= */
export function triggers() {
  const S = G.S, ch = S.ch;
  if (ch === 1) return;
  const sg = S.sg[ch], l = L(), W = G.Wd, A = W.ARENA, B = ST.boss, dog = G.dog;
  if (!sg.beaten && B && !B.active && !S.cut && l.x > A.x0 + 40 && l.y > A.y0 - 120 && l.y < A.y1 + 120) {
    begin(B, T2.BOSS[ch].intro, T2.BOSS[ch].again);
    return;
  }
  if (sg.beaten && !sg.done && ch < 3 && S.mode === 'play') {
    S.portalOpening = true;
    if (dog.mode === 'hidden') Object.assign(dog, { x: W.PORTAL.x - 70, y: W.PORTAL.y + 40, f: -1, mode: 'still', alpha: 1 });
    if (dog.mode === 'still' && !S.cut && dist(l.x, l.y, W.PORTAL.x, W.PORTAL.y) < 320) {
      S.cut = true;
      G.SFX.bark();
      G.say(T2.BOSS[ch].end, () => { dog.mode = 'jump'; dog.t = 0; S.cut = true; });
    }
  }
}

/* ================= Esper, fighting beside the family ================= */
export const pup = { x: 0, y: 0, f: 1, w: 0, moving: false, cd: 0, on: false, hop: 0, dir: [0, 1] };
export function pupTick(dt) {
  const S = G.S;
  const want = (S.post.esper || S.pupOn) && (G.dog.mode === 'hidden' || G.dog.mode === 'gone') && !S.cut, l = L();
  if (want && !pup.on) { pup.on = true; pup.x = l.x - 40; pup.y = l.y + 30; pup.cd = 1; }
  else if (!want) { pup.on = false; return; }
  pup.cd -= dt; pup.w += dt * 12; pup.hop = Math.max(0, pup.hop - dt * 40);
  if (dist(pup.x, pup.y, l.x, l.y) > 900) { pup.x = l.x - 40; pup.y = l.y + 30; }
  let tx = l.x - l.dir[0] * 40 - l.dir[1] * 60, ty = l.y - l.dir[1] * 40 + l.dir[0] * 60, sp = 330, tg = null;
  if (pup.cd <= 0) { tg = G.nearestTarget(l.x, l.y, 340); if (tg) { tx = tg.x; ty = tg.y; sp = 460; } }
  const dx = tx - pup.x, dy = ty - pup.y, d = Math.hypot(dx, dy) || 1, reach = tg ? (tg.r || 18) + 30 : 26;
  if (tg && d < reach) {
    const dmg = G.dmgFor('kid') * 0.8;
    if (tg === G.getBoss()) G.hitBoss(dmg); else G.hitEnemy(tg, dmg, dx / d, dy / d, 150);
    pup.cd = 0.85; pup.hop = 10;
    if (G.chance(0.3)) G.SFX.bark();
    G.heartsFx(pup.x, pup.y, 1);
  }
  pup.moving = d > reach;
  if (pup.moving) {
    const s = Math.min(d, sp * dt);
    pup.x += (dx / d) * s; pup.y += (dy / d) * s;
    pup.dir = [dx / d, dy / d];
  }
}

/* ================= journal ================= */
export function trialPages(S) {
  const out = [];
  for (let ch = 2; ch <= Math.min(3, S.maxCh); ch++) out.push([T2.TRIAL[ch].title, T2.TRIAL[ch].reflect, !!(S.sg[ch] && S.sg[ch].beaten)]);
  if (S.maxCh >= 3) out.push([T2.TRIAL[6].title, T2.TRIAL[6].reflect, !!(S.sg[3] && S.sg[3].done)]);
  if (S.post.esper) out.push([T2.TRIAL[7].title, T2.TRIAL[7].reflect, !!S.post.secret]);
  return out;
}
