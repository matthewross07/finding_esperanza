// Friend summons as in-world set pieces: the world dims, the camera leans in,
// and each friend brings their own piece of theatre down on the target.
import { SCALE, to3X, to3Z } from './renderer3d.js';
import { PEOPLE, createPersonRig } from './actors3d.js';

const TAU = Math.PI * 2;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (t, a, b) => clamp01((t - a) / (b - a));
const ease = x => { x = clamp01(x); return 1 - (1 - x) ** 3; };
const easeIn = x => { x = clamp01(x); return x * x * x; };
const back = x => { x = clamp01(x); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const bump = (t, a, b) => Math.sin(span(t, a, b) * Math.PI);
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// How dark the world goes, and toward what colour.
const DIM = { scott: [0.8, 0x0c0a26], etan: [0.7, 0x1c0c06], mark: [0.82, 0x060c24], sean: [0.97, 0x020206] };
const TINT = { scott: 0xffe27a, etan: 0xa6ff72, mark: 0xbfe6ff, sean: 0xf2f4fa };
const KEYCOL = { scott: 0xffe9c4, etan: 0xffb070, mark: 0xcfe4ff, sean: 0xe8ecff };
const HEX = { scott: '#ffd24a', etan: '#9cff6a', mark: '#cfeaff', sean: '#ffffff' };

export function createSummons3D(r3d, hooks = {}) {
  const { THREE, scene, state, camera } = r3d;
  const V3 = THREE.Vector3;
  const UP = new V3(0, 1, 0);
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const rigGroup = new THREE.Group();
  root.add(rigGroup);

  // Two lights that live in the scene for good, so the light count never changes.
  const key = new THREE.PointLight(0xffffff, 0, 19, 1.2);
  const hitL = new THREE.PointLight(0xffffff, 0, 24, 1.5);
  key.position.set(0, -100, 0);
  hitL.position.set(0, -100, 0);
  scene.add(key, hitL);

  const rigs = {};
  let cur = null;

  const std = (color, em = 0x000000, ei = 0, o = {}) => new THREE.MeshStandardMaterial({
    color, roughness: 1, metalness: 0, flatShading: true, emissive: em, emissiveIntensity: ei,
    side: o.dbl ? THREE.DoubleSide : THREE.FrontSide
  });
  const bas = (color, op = 1, o = {}) => new THREE.MeshBasicMaterial({
    color, transparent: op < 1 || !!o.fade, opacity: op, depthWrite: !(op < 1 || o.fade),
    side: o.dbl ? THREE.DoubleSide : THREE.FrontSide, depthTest: o.over ? false : true
  });
  const mk = (geo, mat, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
  };
  const grp = (parent, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
  };
  const flatRing = (r0, r1, mat, parent, x, y, z, seg = 40) => {
    const m = mk(new THREE.RingGeometry(r0, r1, seg), mat, parent, x, y, z);
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  // ------------------------------------------------------------ shared kit
  function sigil(c, at, r, color) {
    const g = grp(c.g, at.x, at.y + 0.07, at.z);
    const mat = bas(color, 0, { fade: true, dbl: true });
    flatRing(r * 0.92, r, mat, g, 0, 0, 0);
    flatRing(r * 0.6, r * 0.64, mat, g, 0, 0.005, 0);
    const pips = grp(g);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const p = mk(new THREE.CircleGeometry(r * 0.09, 4), mat, pips, Math.cos(a) * r * 0.78, 0.01, Math.sin(a) * r * 0.78);
      p.rotation.x = -Math.PI / 2;
      p.rotation.z = a;
    }
    const star = grp(g);
    for (let i = 0; i < 3; i++) {
      const b = mk(new THREE.PlaneGeometry(r * 1.14, r * 0.035), mat, star, 0, 0.012, 0);
      b.rotation.x = -Math.PI / 2;
      b.rotation.z = (i / 3) * Math.PI;
    }
    return { g, mat, pips, star };
  }

  function shockRings(c, at, color, n = 3) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const mat = bas(color, 0, { fade: true, dbl: true });
      const m = flatRing(0.82, 1, mat, c.g, at.x, at.y + 0.08 + i * 0.01, at.z, 48);
      m.visible = false;
      out.push({ m, mat });
    }
    return out;
  }
  function runRings(rings, t, t0, reach, gap = 0.16, dur = 1.5) {
    rings.forEach((r, i) => {
      const u = span(t, t0 + i * gap, t0 + i * gap + dur);
      r.m.visible = u > 0 && u < 1;
      if (!r.m.visible) return;
      const k = 0.4 + ease(u) * reach;
      r.m.scale.set(k, k, 1);
      r.mat.opacity = (1 - u) * 0.85;
    });
  }

  function spawn(c, geo, mat, x, y, z, vx, vy, vz, life, o = {}) {
    const m = mk(geo, mat, c.g, x, y, z);
    if (o.rot) m.rotation.set(o.rot * 1.3, o.rot * 2.1, o.rot * 0.7);
    c.parts.push({ m, vx, vy, vz, life, max: life, g: o.g || 0, s0: o.s0 ?? 1, s1: o.s1 ?? 1, spin: o.spin || 0, drag: o.drag || 0, floor: o.floor ?? -1e9, sway: o.sway || 0, ph: Math.random() * TAU });
  }
  function stepParts(c, dt) {
    for (let i = c.parts.length - 1; i >= 0; i--) {
      const p = c.parts[i];
      p.life -= dt;
      if (p.life <= 0) { c.g.remove(p.m); c.parts.splice(i, 1); continue; }
      const u = 1 - p.life / p.max;
      p.vy -= p.g * dt;
      if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; if (p.vy < 0) p.vy *= k; }
      p.m.position.x += (p.vx + Math.sin(p.ph + u * 9) * p.sway) * dt;
      p.m.position.y = Math.max(p.floor, p.m.position.y + p.vy * dt);
      p.m.position.z += (p.vz + Math.cos(p.ph + u * 7) * p.sway) * dt;
      if (p.spin) { p.m.rotation.x += p.spin * dt; p.m.rotation.z += p.spin * 0.7 * dt; }
      const s = (p.s0 + (p.s1 - p.s0) * u) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 5);
      p.m.scale.setScalar(Math.max(0.001, s));
    }
  }

  const toWorld = p => [p.x / SCALE, p.z / SCALE + 2100];
  function burst(c, p, h, col, n, sp, k) {
    if (!hooks.burst) return;
    const [wx, wy] = toWorld(p);
    hooks.burst(wx, wy, h, col, n, sp, k);
  }

  // ------------------------------------------------------------ Scott: Gavel of Justice
  function buildScott(c) {
    const { g, T, big, right, away, hAt } = c;
    const marble = std(0xece4d2, 0x6a64a0, 0.42);
    const marbleD = std(0xc9bfa8, 0x6a64a0, 0.36);
    const R = 3.8 * big, H = 3.5 * big;
    const cols = [];
    for (let i = 0; i < 5; i++) {
      const th = ((16 + i * 37) * Math.PI) / 180;
      const x = T.x + (right.x * Math.cos(th) + away.x * Math.sin(th)) * R;
      const z = T.z + (right.z * Math.cos(th) + away.z * Math.sin(th)) * R;
      const y0 = hAt(x, z);
      const col = grp(g, x, y0, z);
      col.rotation.y = Math.atan2(T.x - x, T.z - z);
      mk(new THREE.BoxGeometry(0.92, 0.2, 0.92), marbleD, col, 0, 0.1, 0);
      mk(new THREE.BoxGeometry(0.76, 0.16, 0.76), marble, col, 0, 0.28, 0);
      mk(new THREE.CylinderGeometry(0.25, 0.31, H, 8), marble, col, 0, 0.36 + H / 2, 0);
      mk(new THREE.BoxGeometry(0.72, 0.2, 0.72), marble, col, 0, 0.46 + H, 0);
      mk(new THREE.BoxGeometry(0.94, 0.14, 0.94), marbleD, col, 0, 0.63 + H, 0);
      cols.push({ col, y0, Ht: H + 0.9, p: new V3(x, y0, z) });
    }

    // The gavel swings on a pivot outside the colonnade; its handle passes between two columns.
    const th = (72 * Math.PI) / 180, Lh = 5.4 * big, hk = big;
    const P = new V3(
      T.x + (right.x * Math.cos(th) + away.x * Math.sin(th)) * Lh,
      T.y + 1.0 * hk,
      T.z + (right.z * Math.cos(th) + away.z * Math.sin(th)) * Lh
    );
    const gp = grp(g, P.x, P.y, P.z);
    gp.rotation.y = Math.atan2(-(T.z - P.z), T.x - P.x);
    const sw = grp(gp);
    const wood = std(0x7a4a26, 0x3a1c08, 0.7);
    const woodL = std(0xa06a38, 0x3a1c08, 0.7);
    const gold = std(0xf0c048, 0xffb020, 0.85);
    const handle = mk(new THREE.CylinderGeometry(0.17 * hk, 0.12 * hk, Lh, 7), woodL, sw, Lh / 2, 0, 0);
    handle.rotation.z = Math.PI / 2;
    mk(new THREE.IcosahedronGeometry(0.3 * hk, 0), gold, sw, 0, 0, 0);
    const head = grp(sw, Lh, 0, 0);
    mk(new THREE.CylinderGeometry(0.84 * hk, 0.84 * hk, 1.56 * hk, 10), wood, head);
    for (const sy of [-1, 1]) {
      mk(new THREE.CylinderGeometry(0.93 * hk, 0.93 * hk, 0.2 * hk, 10), gold, head, 0, sy * 0.52 * hk, 0);
      mk(new THREE.CylinderGeometry(0.7 * hk, 0.84 * hk, 0.22 * hk, 10), woodL, head, 0, sy * 0.89 * hk, 0).rotation.x = sy < 0 ? Math.PI : 0;
    }
    mk(new THREE.CylinderGeometry(0.3 * hk, 0.3 * hk, 0.12 * hk, 6), gold, head, 0, 0, 0.84 * hk).rotation.x = Math.PI / 2;

    const beamMat = bas(0xffe9a0, 0, { fade: true, dbl: true });
    const beam = mk(new THREE.ConeGeometry(2.3 * big, 10, 18, 1, true), beamMat, g, T.x, T.y + 5, T.z);
    const rings = shockRings(c, T, 0xffe27a, 3);
    const starMat = bas(0xfff6c8, 0, { fade: true, dbl: true });
    const star = mk(new THREE.CircleGeometry(1, 8), starMat, g, T.x, T.y + 0.1, T.z);
    star.rotation.x = -Math.PI / 2;

    return (t, dt) => {
      cols.forEach((k, i) => {
        const a0 = 1.0 + i * 0.16;
        const up = ease(span(t, a0, a0 + 1.2)), down = easeIn(span(t, 8.3 + i * 0.06, 9.4 + i * 0.06));
        const jolt = t > 5.2 ? Math.sin((t - 5.2) * 42) * 0.14 * Math.exp(-(t - 5.2) * 5) : 0;
        k.col.position.y = k.y0 - k.Ht * (1 - up) - k.Ht * down + jolt;
        k.col.visible = up > 0 && down < 1;
        c.cue('col' + i, a0, () => burst(c, k.p, 6, '#d8cdb4', 9, 120));
        c.cue('colD' + i, 8.3 + i * 0.06, () => burst(c, k.p, 6, '#d8cdb4', 6, 100));
      });

      let ang = 1.0 + Math.sin(t * 1.6) * 0.045;
      if (t > 4.6) ang = 1.0 + ease(span(t, 4.6, 4.9)) * 0.36;
      if (t > 4.9) ang = 1.36 * (1 - easeIn(span(t, 4.9, 5.2)));
      if (t > 5.2) ang = 0.15 * Math.exp(-(t - 5.2) * 7) * Math.abs(Math.cos((t - 5.2) * 15));
      if (t > 6.3) ang = ease(span(t, 6.3, 7.4)) * 1.05;
      sw.rotation.z = ang;
      const gs = back(span(t, 2.4, 3.0)) * (1 - easeIn(span(t, 6.9, 7.5)));
      gp.visible = gs > 0.001;
      gp.scale.setScalar(Math.max(0.001, gs));
      gold.emissiveIntensity = 0.85 + Math.sin(t * 5) * 0.25 + bump(t, 4.6, 5.2) * 1.2;
      c.cue('gav', 2.4, () => { const hp = new V3(); head.getWorldPosition(hp); burst(c, new V3(hp.x, 0, hp.z), 150, '#ffe27a', 22, 170, 'st'); });

      beamMat.opacity = Math.min(span(t, 2.4, 3.2), 1 - span(t, 5.1, 5.3)) * 0.11;
      beam.visible = beamMat.opacity > 0.002;
      beam.rotation.y = t * 0.3;

      runRings(rings, t, 5.2, 8 * big);
      const su = span(t, 5.2, 5.75);
      star.visible = su > 0 && su < 1;
      star.scale.setScalar(0.5 + ease(su) * 4.2 * big);
      star.rotation.z = t * 2;
      starMat.opacity = (1 - su) * 0.7;
      c.cue('hit', 5.2, () => {
        burst(c, T, 14, '#ffe27a', 34, 420, 'st');
        burst(c, T, 8, '#e8dcc0', 26, 300);
      });

      c.pose = t > 2.5 && t < 4.9 ? 'raise' : t >= 4.9 && t < 6.2 ? 'slam' : null;
    };
  }

  // ------------------------------------------------------------ Etan: Bisque of Doom
  function buildEtan(c) {
    const { g, T, F, big, hAt } = c;
    const d = new V3(T.x - F.x, 0, T.z - F.z).normalize();
    const C = new V3(F.x + d.x * 1.5, 0, F.z + d.z * 1.5);
    C.y = hAt(C.x, C.z);
    const pot = grp(g, C.x, C.y, C.z);
    const iron = std(0x30303c, 0x2a1830, 0.6, { dbl: true });
    const ironL = std(0x4c4c5c, 0x2a1830, 0.6);
    const prof = [[0.02, 0.16], [0.5, 0.18], [0.84, 0.44], [0.93, 0.78], [0.8, 1.08], [0.86, 1.16]].map(([r, y]) => new THREE.Vector2(r, y));
    mk(new THREE.LatheGeometry(prof, 10), iron, pot);
    const rim = mk(new THREE.TorusGeometry(0.85, 0.075, 5, 12), ironL, pot, 0, 1.16, 0);
    rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4;
      mk(new THREE.ConeGeometry(0.11, 0.34, 5), ironL, pot, Math.cos(a) * 0.55, 0.17, Math.sin(a) * 0.55).rotation.x = Math.PI;
    }
    const soupMat = bas(0x86e85c);
    const soup = mk(new THREE.CircleGeometry(0.8, 12), soupMat, pot, 0, 1.1, 0);
    soup.rotation.x = -Math.PI / 2;
    const fireA = bas(0xff8a34), fireB = bas(0xffd45a);
    const flames = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      flames.push(mk(new THREE.ConeGeometry(0.15, 0.55, 5), i % 2 ? fireA : fireB, pot, Math.cos(a) * 0.62, 0.2, Math.sin(a) * 0.62));
    }
    const logM = std(0x6a4426, 0x40200a, 0.5);
    for (let i = 0; i < 3; i++) {
      const l = mk(new THREE.CylinderGeometry(0.09, 0.09, 1.7, 6), logM, pot, 0, 0.08, 0);
      l.rotation.z = Math.PI / 2;
      l.rotation.y = (i / 3) * Math.PI;
    }
    const stir = grp(pot, 0, 1.1, 0);
    const stick = mk(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 5), std(0xb98a54, 0x40200a, 0.5), stir, 0.36, 0.5, 0);
    stick.rotation.z = -0.36;
    const bubM = bas(0xd4ffb4);
    const bubGeo = new THREE.IcosahedronGeometry(0.1, 1);
    const bubs = [];
    for (let i = 0; i < 8; i++) bubs.push(mk(bubGeo, bubM, pot, 0, 1.12, 0));

    const blobA = bas(0x8cff5a), blobB = bas(0x58c83e);
    const blobGeo = new THREE.IcosahedronGeometry(0.22, 1);
    const blobs = [];
    for (let i = 0; i < 24; i++) { const b = mk(blobGeo, i % 3 ? blobA : blobB, g); b.visible = false; blobs.push(b); }
    const A = new V3(C.x, C.y + 1.25, C.z), E = new V3(T.x, T.y + 0.3, T.z);
    const arcH = 3.4 + A.distanceTo(E) * 0.22;

    const poolMat = bas(0x43c22c, 0, { fade: true });
    const pool = mk(new THREE.CircleGeometry(1, 28), poolMat, g, T.x, T.y + 0.06, T.z);
    pool.rotation.x = -Math.PI / 2;
    const edgeMat = bas(0xd4ffb4, 0, { fade: true, dbl: true });
    const edge = flatRing(0.93, 1, edgeMat, g, T.x, T.y + 0.075, T.z, 28);
    const pBubs = [];
    for (let i = 0; i < 9; i++) { const b = mk(bubGeo, bubM, g, T.x, T.y + 0.1, T.z); b.visible = false; pBubs.push(b); }
    const steamM = bas(0xeaffe2, 0.3);
    const steamGeo = new THREE.IcosahedronGeometry(0.2, 1);
    const dropGeo = new THREE.IcosahedronGeometry(0.16, 0);
    let steamAcc = 0;

    return (t, dt) => {
      const land = back(span(t, 0.75, 1.25));
      const gone = 1 - easeIn(span(t, 7.6, 8.2));
      pot.visible = land > 0.001 && gone > 0.001;
      const boil = span(t, 1.6, 4.8);
      const shake = boil * boil * 0.07 * (t < 4.8 ? 1 : Math.max(0, 1 - (t - 4.8) * 2));
      pot.scale.setScalar(Math.max(0.001, land * gone * 1.12));
      pot.rotation.z = Math.sin(t * 31) * shake;
      pot.rotation.x = Math.cos(t * 27) * shake;
      pot.position.y = C.y + (1 - span(t, 0.75, 1.0)) * 3 + (t > 4.75 && t < 5.1 ? Math.sin(span(t, 4.75, 5.1) * Math.PI) * 0.3 : 0);
      c.cue('pot', 1.0, () => burst(c, C, 6, '#c8b090', 12, 160));
      flames.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(t * 13 + i * 2.1) * 0.35 + boil * 0.7; f.position.y = 0.16 + f.scale.y * 0.2; });
      stir.rotation.y = t * 6;
      stir.visible = t < 4.75;
      soupMat.color.setHex(0x86e85c).lerp(new THREE.Color(0xd8ff7a), 0.25 + 0.25 * Math.sin(t * 6) + boil * 0.3);
      bubs.forEach((b, i) => {
        const per = 0.55 + rnd(i) * 0.4, ph = t / per + rnd(i + 9), n = Math.floor(ph), u = ph - n;
        const a = rnd(n * 7 + i) * TAU, r = Math.sqrt(rnd(n * 3 + i * 5)) * 0.62;
        b.position.set(Math.cos(a) * r, 1.12 + u * 0.1, Math.sin(a) * r);
        b.scale.setScalar(Math.sin(u * Math.PI) * (0.8 + boil * 1.8));
      });
      steamAcc += dt;
      if (pot.visible && t > 1.2 && steamAcc > 0.13 - boil * 0.06) {
        steamAcc = 0;
        spawn(c, steamGeo, steamM, C.x + (Math.random() - 0.5) * 0.9, C.y + 1.4, C.z + (Math.random() - 0.5) * 0.9, 0, 1.1 + Math.random() * 0.6, 0, 1.4, { s0: 0.6, s1: 2.1, sway: 0.4 });
      }

      // The bisque leaves the pot in one long arc.
      const head = span(t, 4.8, 5.6) + span(t, 5.6, 6.4) * 0.9;
      blobs.forEach((b, i) => {
        const u = head - i * 0.036;
        b.visible = t > 4.8 && u > 0 && u < 1;
        if (!b.visible) return;
        b.position.lerpVectors(A, E, u);
        b.position.y += Math.sin(u * Math.PI) * arcH;
        b.scale.setScalar((1.25 - i * 0.022) * (1 + Math.sin(t * 20 + i) * 0.15));
      });

      const pu = span(t, 5.6, 6.2), fade = 1 - span(t, 7.5, 8.3);
      const pr = (0.3 + ease(pu) * 2.7) * big;
      pool.visible = edge.visible = t > 5.6 && fade > 0;
      pool.scale.set(pr, pr, 1);
      edge.scale.set(pr, pr, 1);
      poolMat.opacity = 0.82 * fade;
      edgeMat.opacity = 0.8 * fade;
      pBubs.forEach((b, i) => {
        b.visible = pool.visible;
        if (!b.visible) return;
        const per = 0.45 + rnd(i + 20) * 0.35, ph = t / per + rnd(i + 31), n = Math.floor(ph), u = ph - n;
        const a = rnd(n * 5 + i * 3) * TAU, r = Math.sqrt(rnd(n * 11 + i)) * pr * 0.85;
        b.position.set(T.x + Math.cos(a) * r, T.y + 0.1 + u * 0.25, T.z + Math.sin(a) * r);
        b.scale.setScalar(Math.sin(u * Math.PI) * 2.6 * fade);
      });
      c.cue('splash', 5.6, () => {
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU + Math.random() * 0.3, v = 2.5 + Math.random() * 3;
          spawn(c, dropGeo, i % 2 ? blobA : blobB, T.x, T.y + 0.4, T.z, Math.cos(a) * v, 4.5 + Math.random() * 3.5, Math.sin(a) * v, 1.1, { g: 13, floor: T.y + 0.1, s0: 1.2, s1: 0.7 });
        }
        burst(c, T, 10, '#b8ff8a', 22, 300);
      });
      if (pool.visible && fade > 0.3 && steamAcc === 0) {
        const a = Math.random() * TAU, r = Math.random() * pr * 0.8;
        spawn(c, steamGeo, steamM, T.x + Math.cos(a) * r, T.y + 0.3, T.z + Math.sin(a) * r, 0, 1.2, 0, 1.2, { s0: 0.7, s1: 2.2, sway: 0.4 });
      }

      c.pose = t > 1.5 && t < 4.75 ? 'stir' : t >= 4.75 && t < 6 ? 'raise' : null;
    };
  }

  // ------------------------------------------------------------ Mark: Surgical Sonnet
  function buildMark(c) {
    const { g, T, F, big, right } = c;
    const starM = bas(0xfff4c0);
    const starGeo = new THREE.OctahedronGeometry(0.075, 0);
    const stars = [];
    const mid = new V3().lerpVectors(F, T, 0.5);
    for (let i = 0; i < 54; i++) {
      const a = rnd(i) * TAU, r = 2.5 + rnd(i + 60) * 9;
      const s = mk(starGeo, starM, g, mid.x + Math.cos(a) * r, mid.y + 1.2 + rnd(i + 120) * 6, mid.z + Math.sin(a) * r);
      stars.push(s);
    }

    // The theatre lamp comes down over the patient.
    const LH = 5.6 * big;
    const lamp = grp(g, T.x, T.y + LH, T.z);
    const steel = std(0xdfe6ee, 0x8fb4d8, 0.5);
    mk(new THREE.CylinderGeometry(0.85, 1.25, 0.34, 10), steel, lamp, 0, 0.17, 0);
    mk(new THREE.CylinderGeometry(0.07, 0.07, 7, 5), steel, lamp, 0, 3.8, 0);
    const bulb = mk(new THREE.CircleGeometry(1.1, 10), bas(0xf6fcff), lamp, 0, -0.01, 0);
    bulb.rotation.x = Math.PI / 2;
    const coneMat = bas(0xcfeaff, 0, { fade: true, dbl: true });
    const cone = mk(new THREE.ConeGeometry(2.1 * big, LH, 20, 1, true), coneMat, g, T.x, T.y + LH / 2, T.z);
    const spotMat = bas(0xe4f4ff, 0, { fade: true });
    const spot = mk(new THREE.CircleGeometry(2.1 * big, 24), spotMat, g, T.x, T.y + 0.06, T.z);
    spot.rotation.x = -Math.PI / 2;

    // Four scalpels of light, one per line of the poem.
    const bladeGeo = new THREE.ConeGeometry(0.13, 0.95, 4);
    bladeGeo.scale(1, 1, 0.28);
    bladeGeo.translate(0, 0.48, 0);
    const bladeM = bas(0xfffbe0), gripM = bas(0xffd76a);
    const haloM = bas(0xffe27a, 0.28, { dbl: true });
    const Tt = new V3(T.x, T.y + 0.7 * big, T.z);
    const scal = [];
    for (let i = 0; i < 4; i++) {
      const s = grp(g);
      mk(bladeGeo, bladeM, s);
      mk(new THREE.BoxGeometry(0.08, 0.6, 0.08), gripM, s, 0, -0.3, 0);
      mk(new THREE.BoxGeometry(0.2, 0.06, 0.1), gripM, s, 0, 0, 0);
      const halo = mk(new THREE.RingGeometry(0.42, 0.5, 20), haloM, s, 0, 0.2, 0);
      const home = new V3(F.x + right.x * (i - 1.5) * 0.8, F.y + 3.25 - Math.abs(i - 1.5) * 0.3, F.z + right.z * (i - 1.5) * 0.8);
      s.scale.setScalar(1.5);
      s.visible = false;
      scal.push({ s, home, halo, q: new THREE.Quaternion().setFromUnitVectors(UP, Tt.clone().sub(home).normalize()) });
    }
    const q0 = new THREE.Quaternion();

    // The cut, and the stitches that close it.
    const xg = grp(g, Tt.x, Tt.y + 0.3, Tt.z);
    const cutM = bas(0xffe678, 0, { fade: true, dbl: true, over: true });
    const coreM = bas(0xffffff, 0, { fade: true, dbl: true, over: true });
    const stitchM = bas(0xfff8e6, 0, { fade: true, dbl: true, over: true });
    const cuts = [];
    for (const sgn of [-1, 1]) {
      const arm = grp(xg);
      arm.rotation.z = sgn * 0.78;
      const a = mk(new THREE.PlaneGeometry(1, 0.2), cutM, arm);
      const b = mk(new THREE.PlaneGeometry(1, 0.06), coreM, arm, 0, 0, 0.01);
      a.renderOrder = 20; b.renderOrder = 21;
      const st = [];
      if (sgn < 0) for (let j = 0; j < 7; j++) { const s = mk(new THREE.PlaneGeometry(0.07, 0.46), stitchM, arm, (j - 3) * 0.62 * big, 0, 0.02); s.renderOrder = 22; s.visible = false; st.push(s); }
      cuts.push({ arm, a, b, st });
    }
    const rings = shockRings(c, T, 0xffe678, 2);

    return (t, dt) => {
      const a = c.env;
      stars.forEach((s, i) => {
        s.scale.setScalar((0.5 + 0.9 * Math.abs(Math.sin(t * (1.2 + rnd(i) * 2) + i))) * a * span(t, 0.3 + rnd(i + 7) * 1.2, 1 + rnd(i + 7) * 1.2));
        s.rotation.y = t + i;
        s.position.y += dt * 0.08;
      });

      const down = ease(span(t, 0.9, 1.7)), up = easeIn(span(t, 7.2, 8.1));
      lamp.position.y = T.y + LH + (1 - down) * 9 + up * 12;
      lamp.visible = down > 0 && up < 1;
      const on = Math.min(span(t, 1.3, 1.6), 1 - span(t, 7.0, 7.4)) * (t > 1.3 && t < 1.55 ? (Math.sin(t * 90) > 0 ? 1 : 0.3) : 1);
      coneMat.opacity = on * 0.14;
      spotMat.opacity = on * 0.2;
      cone.visible = spot.visible = on > 0.01;
      bulb.visible = on > 0.01;

      scal.forEach((k, i) => {
        const born = 2.3 + i * 0.75, go = 5.2 + i * 0.13;
        const fly = span(t, go, go + 0.3);
        k.s.visible = t > born && fly < 1;
        if (!k.s.visible) return;
        const pop = back(span(t, born, born + 0.35));
        k.s.scale.setScalar(1.5 * pop * (1 + fly * 0.3));
        if (t < 4.85) {
          k.s.quaternion.identity();
          k.s.rotation.set(0, t * 2.4 + i, Math.sin(t * 2 + i) * 0.12);
          k.s.position.copy(k.home);
          k.s.position.y += Math.sin(t * 2.2 + i * 1.3) * 0.1;
        } else {
          const aim = ease(span(t, 4.85, 5.15));
          q0.set(0, 0, 0, 1);
          k.s.quaternion.copy(q0).slerp(k.q, aim);
          const e = easeIn(fly) * 0.6 + fly * 0.4;
          k.s.position.lerpVectors(k.home, Tt, e);
          k.s.position.y += Math.sin(e * Math.PI) * 0.9 - aim * (1 - fly) * 0.25;
        }
        k.halo.rotation.x = Math.PI / 2;
        k.halo.scale.setScalar(1 + Math.sin(t * 6 + i) * 0.15);
        c.cue('born' + i, born, () => burst(c, k.home, (k.home.y - F.y) * 40, '#ffe9a0', 8, 90, 'st'));
        c.cue('land' + i, go + 0.3, () => burst(c, T, 22, '#fff4c0', 7, 200, 'st'));
      });

      xg.quaternion.copy(camera.quaternion);
      const grow = ease(span(t, 5.8, 5.93)), fade = 1 - span(t, 6.0, 7.0);
      cuts.forEach((k, i) => {
        const gk = ease(span(t, 5.8 + i * 0.07, 5.93 + i * 0.07));
        k.a.scale.set(Math.max(0.001, gk * 7 * big), 0.4 + fade * 0.8, 1);
        k.b.scale.set(Math.max(0.001, gk * 7.4 * big), 1, 1);
        k.st.forEach((s, j) => { s.visible = t > 6.2 + j * 0.07; s.scale.y = back(span(t, 6.2 + j * 0.07, 6.4 + j * 0.07)); });
      });
      xg.visible = t > 5.8 && t < 8;
      cutM.opacity = grow * fade * 0.9;
      coreM.opacity = grow * Math.max(0, 1 - span(t, 6.0, 6.5));
      stitchM.opacity = Math.min(1, span(t, 6.2, 6.4)) * (1 - span(t, 7.3, 7.9)) * 0.9;
      runRings(rings, t, 5.8, 6 * big, 0.2, 1.2);
      c.cue('cut', 5.8, () => burst(c, T, 20, '#ffe678', 30, 380, 'st'));

      c.pose = t > 2.2 && t < 5.15 ? 'raise' : t >= 5.15 && t < 6.4 ? 'point' : null;
    };
  }

  // ------------------------------------------------------------ Sean: Everyone Is Invited
  function buildSean(c) {
    const { g, T, big } = c;
    const Tc = new V3(T.x, T.y + 0.8 * big, T.z);
    const bladeGeo = new THREE.ConeGeometry(0.1, 0.95, 4);
    bladeGeo.scale(1, 1, 0.26);
    bladeGeo.translate(0, 0.5, 0);
    const steel = bas(0xf2f6fc), grip = bas(0x8a90a8);
    const trailM = bas(0xffffff, 0.3);
    const trailGeo = new THREE.BoxGeometry(0.035, 2.6, 0.035);
    trailGeo.translate(0, -1.5, 0);
    const knives = [];
    for (let w = 0; w < 6; w++) {
      for (let j = 0; j < 4; j++) {
        const i = w * 4 + j;
        const a = w * 1.13 + (j / 4) * TAU + rnd(i) * 0.5;
        const k = grp(g);
        mk(bladeGeo, steel, k);
        mk(new THREE.BoxGeometry(0.28, 0.055, 0.08), grip, k, 0, 0, 0);
        mk(new THREE.BoxGeometry(0.075, 0.3, 0.075), grip, k, 0, -0.17, 0);
        const trail = mk(trailGeo, trailM, k);
        k.visible = false;
        const from = new V3(Tc.x + Math.cos(a) * 13, Tc.y + 1 + rnd(i + 40) * 4.5, Tc.z + Math.sin(a) * 13);
        const hold = new V3(Tc.x + Math.cos(a) * 1.75 * big, Tc.y - 0.3 + rnd(i + 80) * 1.9 * big, Tc.z + Math.sin(a) * 1.75 * big);
        const q = new THREE.Quaternion().setFromUnitVectors(UP, Tc.clone().sub(hold).normalize());
        knives.push({ k, trail, from, hold, q, at: 2.9 + w * 0.38 + j * 0.03, i });
      }
    }
    const lineM = bas(0xffffff, 0, { fade: true, dbl: true, over: true });
    const lg = grp(g, Tc.x, Tc.y, Tc.z);
    const lines = [];
    for (let i = 0; i < 7; i++) {
      const l = mk(new THREE.PlaneGeometry(1, 0.07), lineM, lg);
      l.rotation.z = (i / 7) * Math.PI + rnd(i + 5) * 0.3;
      l.renderOrder = 20;
      lines.push(l);
    }
    const rings = shockRings(c, T, 0xffffff, 2);
    const cols = [0xff5a7a, 0xffd24a, 0x5ad0ff, 0x8cf06a, 0xc890ff, 0xff9a4a].map(h => std(h, h, 0.75, { dbl: true }));
    const confGeo = new THREE.BoxGeometry(0.2, 0.02, 0.12);
    const tmp = new V3();

    return (t, dt) => {
      knives.forEach(n => {
        const fly = span(t, n.at, n.at + 0.26), plunge = easeIn(span(t, 5.26, 5.4));
        n.k.visible = t > n.at && t < 5.4;
        if (!n.k.visible) return;
        n.k.position.lerpVectors(n.from, n.hold, ease(fly));
        if (plunge > 0) n.k.position.lerp(Tc, plunge * 0.9);
        n.k.quaternion.copy(n.q);
        if (fly >= 1 && plunge === 0) {
          n.k.rotateZ(Math.sin(t * 34 + n.i) * 0.05 * Math.exp(-(t - n.at - 0.26) * 5));
          tmp.copy(n.hold).sub(Tc).normalize();
          n.k.position.addScaledVector(tmp, Math.sin(t * 3 + n.i) * 0.06);
        }
        n.trail.visible = fly < 1 || plunge > 0;
        n.k.scale.setScalar(1.25);
      });

      lg.quaternion.copy(camera.quaternion);
      const lu = span(t, 5.38, 6.0);
      lg.visible = lu > 0 && lu < 1;
      lines.forEach((l, i) => l.scale.set(Math.max(0.001, ease(span(t, 5.38 + i * 0.012, 5.5 + i * 0.012)) * 9 * big), 1 + (1 - lu), 1));
      lineM.opacity = (1 - lu) * 0.95;
      runRings(rings, t, 5.4, 7 * big, 0.18, 1.2);

      // Everyone is invited: the party arrives.
      c.cue('party', 5.4, () => {
        for (let i = 0; i < 110; i++) {
          const a = Math.random() * TAU, v = 1 + Math.random() * 4.2;
          spawn(c, confGeo, cols[i % cols.length], T.x + Math.cos(a) * 0.6, T.y + 0.8 + Math.random() * 1.2, T.z + Math.sin(a) * 0.6,
            Math.cos(a) * v, 5.5 + Math.random() * 6, Math.sin(a) * v, 2 + Math.random() * 0.6,
            { g: 7.5, drag: 1.5, sway: 0.9, spin: 5 + Math.random() * 7, rot: Math.random() * 6, floor: T.y + 0.05 });
        }
        burst(c, T, 20, '#ffffff', 26, 420, 'st');
      });
      c.dimK = t < 5.36 ? 1 : 0.42;
      c.rigOn = t >= 5.38;
      c.pose = t > 6 && t < 7.6 ? 'point' : null;
    };
  }

  const BUILD = { scott: buildScott, etan: buildEtan, mark: buildMark, sean: buildSean };

  // ------------------------------------------------------------ lifecycle
  function start(s, W) {
    const id = s.f.id, big = s.tgtBoss ? 1.5 : 1;
    const hAt = (x, z) => W.sampleHeight(x / SCALE, z / SCALE + 2100).height;
    const yaw = -Math.PI / 4 + state.camYawOffset;
    const right = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    const cam = { x: Math.sin(yaw), z: Math.cos(yaw) };
    const away = { x: -cam.x, z: -cam.z };
    const T = new V3(to3X(s.tx), 0, to3Z(s.ty));
    T.y = hAt(T.x, T.z);
    const F = id === 'sean'
      ? new V3(T.x + right.x * 1.9 * big + cam.x * 0.7, 0, T.z + right.z * 1.9 * big + cam.z * 0.7)
      : new V3(T.x - right.x * 3.5 * big + cam.x * 1.5, 0, T.z - right.z * 3.5 * big + cam.z * 1.5);
    F.y = hAt(F.x, F.z);

    const g = new THREE.Group();
    root.add(g);
    root.visible = true;
    if (!rigs[id]) { rigs[id] = createPersonRig(THREE, PEOPLE[id]); rigGroup.add(rigs[id].root); }
    for (const k in rigs) rigs[k].root.visible = false;

    const c = {
      s, id, g, T, F, big, right, cam, away, hAt, parts: [], cues: new Set(), env: 0, dimK: 1, rigOn: true, pose: null,
      rig: rigs[id], D: s.def.D, hit: s.def.hit
    };
    c.cue = (k, at, fn) => { if (s.t >= at && !c.cues.has(k)) { c.cues.add(k); fn(); } };
    c.sigF = sigil(c, F, 0.95, TINT[id]);
    c.sigT = sigil(c, T, 1.7 * big, TINT[id]);
    c.pillarM = bas(TINT[id], 0, { fade: true, dbl: true });
    c.pillar = mk(new THREE.CylinderGeometry(0.62, 0.8, 11, 14, 1, true), c.pillarM, g, F.x, F.y + 5.5, F.z);
    c.tick = BUILD[id](c);
    state.dimCol.setHex(DIM[id][1]);
    key.color.setHex(KEYCOL[id]);
    hitL.color.setHex(TINT[id]);
    return c;
  }

  function end() {
    if (!cur) return;
    root.remove(cur.g);
    cur.g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    for (const k in rigs) rigs[k].root.visible = false;
    root.visible = false;
    state.dim = 0;
    state.cine = null;
    if (hooks.clearing) hooks.clearing(0, 0, 0, 0, 0);
    key.intensity = 0;
    hitL.intensity = 0;
    cur = null;
  }

  function update(summon, dt, W) {
    if (!summon) { end(); return; }
    if (!cur || cur.s !== summon) { end(); cur = start(summon, W); }
    const c = cur, t = summon.t, id = c.id, { T, F, big } = c;
    const a = Math.min(span(t, 0, 0.6), 1 - span(t, c.D - 0.6, c.D));
    c.env = a;

    c.tick(t, dt);
    stepParts(c, dt);

    // Arrival and exit.
    const t0 = id === 'sean' ? 5.38 : 0.5;
    const inK = back(span(t, t0, t0 + 0.5)), outK = 1 - easeIn(span(t, c.D - 0.75, c.D - 0.3));
    const rig = c.rig;
    rig.root.visible = c.rigOn && inK * outK > 0.01;
    if (rig.root.visible) {
      rig.root.position.copy(F);
      const k = inK * outK;
      rig.root.scale.set(0.6 + 0.4 * k, k, 0.6 + 0.4 * k);
      const dir = id === 'sean' ? [c.cam.x * 0.8 - c.right.x * 0.6, c.cam.z * 0.8 - c.right.z * 0.6] : [T.x - F.x, T.z - F.z];
      rig.update({ mv: 0, w: t * 3, atk: 0, dir, pose: c.pose }, false, 0, 0, t);
    }
    c.cue('arrive', t0, () => burst(c, F, 30, HEX[id], 22, 190, 'st'));
    c.cue('leave', c.D - 0.6, () => burst(c, F, 40, HEX[id], 18, 170, 'st'));
    c.pillarM.opacity = (bump(t, t0 - 0.2, t0 + 0.8) + bump(t, c.D - 0.95, c.D - 0.2)) * 0.34;
    c.pillar.visible = c.pillarM.opacity > 0.004;
    c.pillar.scale.x = c.pillar.scale.z = 0.7 + bump(t, t0 - 0.2, t0 + 0.8) * 0.5 + bump(t, c.D - 0.95, c.D - 0.2) * 0.5;
    c.sigF.mat.opacity = Math.min(span(t, t0 - 0.25, t0 + 0.1), 1 - span(t, c.D - 0.7, c.D - 0.25)) * 0.75;
    c.sigF.g.visible = c.sigF.mat.opacity > 0.004;
    c.sigF.pips.rotation.y = t * 1.1;
    c.sigF.star.rotation.y = -t * 0.5;

    // The mark under the target tightens as the blow comes, then lets go.
    const lock = span(t, 0.8, 1.4), post = span(t, c.hit, c.hit + 0.5);
    c.sigT.mat.opacity = Math.min(lock, 1 - post) * (0.55 + 0.3 * Math.sin(t * 7)) * (id === 'sean' && t < 2.8 ? 0 : 1);
    c.sigT.g.visible = c.sigT.mat.opacity > 0.004;
    const tk = 1.25 - span(t, 0.8, c.hit) * 0.25 + post * 0.6;
    c.sigT.g.scale.set(tk, 1, tk);
    c.sigT.pips.rotation.y = -t * 1.4;
    c.sigT.star.rotation.y = t * 0.6;

    // Light, darkness and camera. The forest makes room for the stage.
    if (hooks.clearing) hooks.clearing(T.x + (F.x - T.x) * 0.3, T.z + (F.z - T.z) * 0.3, c.cam.x, c.cam.z, ease(span(t, 0.05, 0.7)) * (1 - ease(span(t, c.D - 0.7, c.D - 0.1))));
    state.dim = DIM[id][0] * a * c.dimK;
    const hitGlow = t >= c.hit ? Math.exp(-(t - c.hit) * 2.2) : 0;
    key.position.set((T.x + F.x) / 2 + c.cam.x * 3.5, T.y + 6, (T.z + F.z) / 2 + c.cam.z * 3.5);
    key.intensity = (id === 'sean' && t < 5.36 ? 0.1 : 1.1) * a;
    hitL.position.set(T.x, T.y + 1.8, T.z);
    hitL.intensity = hitGlow * (id === 'sean' ? 1.2 : 1.8) * a;
    const tall = id === 'scott' ? 3.6 : id === 'mark' ? 2.2 : 1.5;
    state.cine = {
      x: T.x + (F.x - T.x) * 0.34, y: T.y + tall * big, z: T.z + (F.z - T.z) * 0.34,
      // A tall, narrow screen sees less to either side, so the camera backs off to keep the friend in frame.
      dist: (id === 'scott' ? 35 : id === 'mark' ? 30 : 27) * (big > 1 ? 1.25 : 1) * Math.max(1, Math.min(2.3, 1.05 / camera.aspect)) - hitGlow * 1.5,
      yaw: (t / c.D - 0.5) * 0.34
    };
  }

  return { update, clear: end };
}
