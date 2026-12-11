// Props for the Snowy Mountains and the City, plus the unexplained landmarks of every chapter.
// Built alongside props3d.js; returns an update() that animates them and offers point lights.
import { SCALE, to3X, to3Z } from './renderer3d.js';
import { createDogRig } from './actors3d.js';
import { seeThrough } from './seethrough.js';

const EXTRA_TREES = new Set(['snowpine', 'bare', 'lamp', 'citytree']);
export const EXTRA_SMALLS = new Set(['mound', 'crystal', 'grassS', 'crack', 'litter', 'planter', 'cone']);
export const isExtraTree = t => EXTRA_TREES.has(t);

function windowTextures(THREE) {
  const N = 256, cells = 8, cw = N / cells;
  const base = document.createElement('canvas');
  const glow = document.createElement('canvas');
  base.width = base.height = glow.width = glow.height = N;
  const b = base.getContext('2d'), g = glow.getContext('2d');
  b.fillStyle = '#ffffff'; b.fillRect(0, 0, N, N);
  g.fillStyle = '#000000'; g.fillRect(0, 0, N, N);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    const x = i * cw + cw * 0.22, y = j * cw + cw * 0.2, w = cw * 0.56, h = cw * 0.5;
    b.fillStyle = 'rgba(255,255,255,0.0)';
    b.fillStyle = '#c8c4cc'; b.fillRect(x - 2, y + h, w + 4, 3);
    const lit = rnd() < 0.42;
    b.fillStyle = lit ? '#ffe2a0' : '#4a5470';
    b.fillRect(x, y, w, h);
    b.fillStyle = 'rgba(255,255,255,0.25)'; b.fillRect(x, y, w * 0.4, h);
    if (lit) { g.fillStyle = rnd() < 0.3 ? '#ffd0a0' : '#ffc870'; g.fillRect(x, y, w, h); }
  }
  const mk = cv => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  return { map: mk(base), emissiveMap: mk(glow) };
}

function textTexture(THREE, text, bg, fg, w = 512, h = 192) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = fg; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
  c.fillStyle = fg;
  c.font = `bold ${Math.floor(h * 0.42)}px Fredoka, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, w / 2, h / 2 + 4);
  return new THREE.CanvasTexture(cv);
}

function clockTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(64, 64, 62, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#3a3040'; c.lineWidth = 6; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.fillStyle = '#3a3040';
    c.fillRect(64 + Math.cos(a) * 48 - 3, 64 + Math.sin(a) * 48 - 3, 6, 6);
  }
  return new THREE.CanvasTexture(cv);
}

export function buildExtraProps(r3d, W) {
  const { THREE, worldGroup, state } = r3d;
  const isPBR = state.quality === 'pbr';
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const hAt = (wx, wy) => W.sampleHeight(wx, wy).height;
  const flatMat = (color, o = {}) => seeThrough(new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.9, metalness: o.m ?? 0, flatShading: true, emissive: o.em ?? 0, emissiveIntensity: o.ei ?? 0, transparent: !!o.op, opacity: o.op ?? 1 }));
  const finish = (ims, tree = true) => ims.forEach(im => {
    im.userData.tree = tree;
    im.frustumCulled = false;
    im.castShadow = isPBR;
    im.receiveShadow = isPBR;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    worldGroup.add(im);
  });
  const place = (o, yOff = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => {
    dummy.position.set(to3X(o.x), hAt(o.x, o.y) + yOff, to3Z(o.y));
    dummy.rotation.set(rx, o.rot || 0, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    return dummy.matrix;
  };
  const by = k => W.trees.filter(t => t.type === k);
  const lampSpots = [];
  const animated = [];

  // ---------- Snowy pines: dark tiers with snow resting on each ----------
  const sp = by('snowpine');
  if (sp.length) {
    const trunk = new THREE.CylinderGeometry(0.12, 0.24, 1.0, 7); trunk.translate(0, 0.5, 0);
    const tiers = [[1.1, 1.3, 1.2], [0.86, 1.2, 1.95], [0.6, 1.05, 2.65], [0.36, 0.85, 3.25]];
    const green = flatMat(0xffffff, { r: 0.85 });
    const snow = flatMat(0xf6fbff, { r: 0.7 });
    const imT = new THREE.InstancedMesh(trunk, flatMat(0x4a3628), sp.length);
    const imG = tiers.map(([r, h, y]) => { const g = new THREE.ConeGeometry(r, h, 7); g.translate(0, y, 0); return new THREE.InstancedMesh(g, green, sp.length); });
    const imS = tiers.map(([r, h, y]) => { const g = new THREE.ConeGeometry(r * 0.72, h * 0.5, 7); g.translate(0, y + h * 0.3, 0); return new THREE.InstancedMesh(g, snow, sp.length); });
    const pal = [0x2c5e62, 0x356c6c, 0x2a5458, 0x3c7470];
    sp.forEach((t, i) => {
      const m = place(t, -0.12, t.s * 1.15, t.s * 1.15 * (0.94 + (t.v % 3) * 0.08), t.s * 1.15);
      imT.setMatrixAt(i, m);
      imG.forEach((im, k) => { im.setMatrixAt(i, m); im.setColorAt(i, col.setHex(pal[(t.v + k) % pal.length])); });
      imS.forEach(im => im.setMatrixAt(i, m));
    });
    finish([imT, ...imG, ...imS]);
  }

  // ---------- Bare winter trees with snow along the branches ----------
  const bt = by('bare');
  if (bt.length) {
    const parts = [];
    const tr = new THREE.CylinderGeometry(0.09, 0.22, 2.2, 6); tr.translate(0, 1.1, 0); parts.push(tr);
    for (const [rz, ry, len, y] of [[0.7, 0, 1.1, 1.3], [-0.6, 1.9, 1.0, 1.6], [0.55, 3.6, 0.9, 1.9], [-0.4, 4.6, 0.7, 2.2]]) {
      const g = new THREE.CylinderGeometry(0.035, 0.07, len, 5);
      g.translate(0, len / 2, 0); g.rotateZ(rz); g.rotateY(ry); g.translate(0, y, 0);
      parts.push(g);
    }
    const bark = flatMat(0x5e5058);
    const ims = parts.map(g => new THREE.InstancedMesh(g, bark, bt.length));
    const sGeo = new THREE.SphereGeometry(0.32, 6, 4); sGeo.scale(1.2, 0.45, 1.2); sGeo.translate(0, 2.25, 0);
    const imSn = new THREE.InstancedMesh(sGeo, flatMat(0xf6fbff), bt.length);
    bt.forEach((t, i) => {
      const m = place(t, -0.1, t.s * 1.1);
      ims.forEach(im => im.setMatrixAt(i, m));
      imSn.setMatrixAt(i, m);
    });
    finish([...ims, imSn]);
  }

  // ---------- Street lamps ----------
  const lamps = by('lamp');
  if (lamps.length) {
    const post = new THREE.CylinderGeometry(0.06, 0.09, 3.0, 6); post.translate(0, 1.5, 0);
    const arm = new THREE.BoxGeometry(0.06, 0.06, 0.6); arm.translate(0, 2.95, 0.26);
    const head = new THREE.CylinderGeometry(0.16, 0.24, 0.22, 6); head.translate(0, 2.88, 0.52);
    const bulb = new THREE.SphereGeometry(0.15, 8, 6); bulb.translate(0, 2.74, 0.52);
    const iron = flatMat(0x2c2c3a, { r: 0.6, m: 0.3 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xffe0a0 });
    const imP = new THREE.InstancedMesh(post, iron, lamps.length);
    const imA = new THREE.InstancedMesh(arm, iron, lamps.length);
    const imH = new THREE.InstancedMesh(head, iron, lamps.length);
    const imB = new THREE.InstancedMesh(bulb, glow, lamps.length);
    const poolGeo = new THREE.CircleGeometry(1.4, 16); poolGeo.rotateX(-Math.PI / 2); poolGeo.translate(0, 0.03, 0.52);
    const imPool = new THREE.InstancedMesh(poolGeo, new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.16, depthWrite: false }), lamps.length);
    lamps.forEach((t, i) => {
      // Lamps lean over the road.
      const toward = Math.sign(W.pathY(t.x) - t.y) || 1;
      const o = { x: t.x, y: t.y, rot: toward > 0 ? 0 : Math.PI };
      const m = place(o, 0, 1);
      [imP, imA, imH, imB, imPool].forEach(im => im.setMatrixAt(i, m));
      lampSpots.push({ wx: t.x, wy: t.y + toward * 19, y: hAt(t.x, t.y) + 2.7 });
    });
    finish([imP, imA, imH, imB]);
    imPool.userData.tree = true;
    imPool.frustumCulled = false;
    imPool.instanceMatrix.needsUpdate = true;
    worldGroup.add(imPool);
  }

  // ---------- City trees in square planters ----------
  const ct = by('citytree');
  if (ct.length) {
    const box = new THREE.BoxGeometry(0.9, 0.4, 0.9); box.translate(0, 0.2, 0);
    const trunk = new THREE.CylinderGeometry(0.07, 0.11, 1.4, 6); trunk.translate(0, 0.9, 0);
    const p1 = new THREE.IcosahedronGeometry(0.7, 1); p1.translate(0, 1.95, 0);
    const p2 = new THREE.IcosahedronGeometry(0.5, 1); p2.translate(0.32, 2.3, 0.1);
    const leaf = flatMat(0xffffff, { r: 0.85 });
    const imBox = new THREE.InstancedMesh(box, flatMat(0x8c8690), ct.length);
    const imT = new THREE.InstancedMesh(trunk, flatMat(0x4f3a2c), ct.length);
    const im1 = new THREE.InstancedMesh(p1, leaf, ct.length);
    const im2 = new THREE.InstancedMesh(p2, leaf, ct.length);
    const pal = [0x5f9a5a, 0x76ac5e, 0x4f8a5a, 0xe0a050, 0x6aa266];
    ct.forEach((t, i) => {
      const m = place({ ...t, rot: 0 }, -0.02, t.s);
      [imBox, imT, im1, im2].forEach(im => im.setMatrixAt(i, m));
      im1.setColorAt(i, col.setHex(pal[t.v % pal.length]));
      im2.setColorAt(i, col.setHex(pal[(t.v + 1) % pal.length]).multiplyScalar(1.1));
    });
    finish([imBox, imT, im1, im2]);
  }

  // ---------- City blocks ----------
  if (W.BLDGS && W.BLDGS.length) {
    const { map, emissiveMap } = windowTextures(THREE);
    const mats = new Map();
    const matFor = c => {
      if (!mats.has(c)) mats.set(c, seeThrough(new THREE.MeshStandardMaterial({ color: c, map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.85, flatShading: true })));
      return mats.get(c);
    };
    const roofMats = new Map();
    const roofFor = c => { if (!roofMats.has(c)) roofMats.set(c, flatMat(c)); return roofMats.get(c); };
    const CELL = 1.4;
    for (const b of W.BLDGS) {
      const w = (b.x1 - b.x0) * SCALE, d = (b.y1 - b.y0) * SCALE, h = b.h * 2.4;
      const geo = new THREE.BoxGeometry(w, h, d);
      const uv = geo.attributes.uv;
      // BoxGeometry faces in order +x, -x, +y, -y, +z, -z; four vertices each.
      const faceSize = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) {
        const [fw, fh] = faceSize[f];
        const off = (b.v * 0.125) % 1;
        for (let k = 0; k < 4; k++) {
          const i = f * 4 + k;
          if (f === 2 || f === 3) { uv.setXY(i, 0.01, 0.01); continue; }
          uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(fw / CELL)) * 0.125 + off, uv.getY(i) * Math.max(1, Math.round(fh / CELL)) * 0.125);
        }
      }
      const mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
      const gy = Math.min(hAt(b.x0, b.y0), hAt(b.x1, b.y1), hAt(mx, my)) - 0.1;
      const mesh = new THREE.Mesh(geo, matFor(b.col));
      mesh.position.set(to3X(mx), gy + h / 2, to3Z(my));
      mesh.castShadow = mesh.receiveShadow = isPBR;
      worldGroup.add(mesh);
      // A rim along the roof, and on tall buildings a water tank or a little antenna.
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.25, d + 0.2), roofFor(b.roof));
      rim.position.set(to3X(mx), gy + h + 0.1, to3Z(my));
      worldGroup.add(rim);
      if (b.h > 2.5 && b.v % 2 === 0) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 8), roofFor('#7a5a44'));
        tank.position.set(to3X(mx) + w * 0.2, gy + h + 0.65, to3Z(my));
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.4, 8), roofFor('#5a4034'));
        cap.position.set(tank.position.x, tank.position.y + 0.65, tank.position.z);
        worldGroup.add(tank, cap);
      } else if (b.h > 3.5) {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 4), roofFor('#3a3a44'));
        ant.position.set(to3X(mx), gy + h + 0.9, to3Z(my));
        const blink = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff4a4a }));
        blink.position.set(ant.position.x, gy + h + 1.75, ant.position.z);
        worldGroup.add(ant, blink);
        animated.push(t => { blink.visible = Math.sin(t * 3 + b.v) > 0.2; });
      }
    }
  }

  // ---------- Small things on the ground ----------
  const smalls = {};
  for (const s of W.smalls) if (EXTRA_SMALLS.has(s.k)) (smalls[s.k] ||= []).push(s);
  const scatter = (list, geos, matOrMats, tf, colorFn) => {
    if (!list || !list.length) return;
    const ims = geos.map((g, k) => new THREE.InstancedMesh(g, Array.isArray(matOrMats) ? matOrMats[k] : matOrMats, list.length));
    list.forEach((o, i) => {
      const m = tf(o);
      ims.forEach((im, k) => { im.setMatrixAt(i, m); if (colorFn && k === 0) im.setColorAt(i, col.setHex(colorFn(o))); });
    });
    finish(ims, false);
  };
  {
    const g = new THREE.IcosahedronGeometry(0.45, 1); g.scale(1.4, 0.42, 1.1);
    scatter(smalls.mound, [g], flatMat(0xffffff, { r: 0.7 }), o => place(o, -0.04, o.s * 1.2), o => (o.c < 0.5 ? 0xf4f8ff : 0xe6eef8));
  }
  {
    const g = new THREE.OctahedronGeometry(0.2, 0); g.scale(0.7, 1.8, 0.7); g.translate(0, 0.3, 0);
    const g2 = new THREE.OctahedronGeometry(0.14, 0); g2.scale(0.7, 1.6, 0.7); g2.rotateZ(0.5); g2.translate(0.15, 0.2, 0.05);
    const m = flatMat(0xbfeaff, { r: 0.2, m: 0.2, em: 0x6ac8ff, ei: 0.35 });
    scatter(smalls.crystal, [g, g2], m, o => place(o, 0, o.s));
  }
  {
    const b1 = new THREE.ConeGeometry(0.045, 0.3, 3); b1.translate(0, 0.15, 0);
    const b2 = new THREE.ConeGeometry(0.04, 0.26, 3); b2.rotateZ(0.4); b2.translate(-0.07, 0.12, 0);
    scatter(smalls.grassS, [b1, b2], flatMat(0xc8b48a), o => place(o, 0, o.s));
  }
  {
    const g = new THREE.BoxGeometry(0.9, 0.02, 0.05); g.translate(0, 0.012, 0);
    const g2 = new THREE.BoxGeometry(0.4, 0.02, 0.04); g2.rotateY(0.7); g2.translate(0.3, 0.012, 0.12);
    scatter(smalls.crack, [g, g2], flatMat(0x34384a), o => place(o, 0, o.s));
  }
  {
    const g = new THREE.BoxGeometry(0.22, 0.015, 0.16); g.translate(0, 0.02, 0);
    scatter(smalls.litter, [g], flatMat(0xffffff), o => place(o, 0, o.s, 1, o.s, 0, 0), o => (o.c < 0.4 ? 0xf2eee4 : o.c < 0.7 ? 0xe8c070 : 0x9ac4e8));
  }
  {
    const box = new THREE.BoxGeometry(0.7, 0.36, 0.42); box.translate(0, 0.18, 0);
    const bush = new THREE.IcosahedronGeometry(0.3, 1); bush.scale(1.1, 0.6, 0.7); bush.translate(0, 0.42, 0);
    scatter(smalls.planter, [bush, box], [flatMat(0xffffff), flatMat(0x9a8c84)], o => place(o, 0, o.s), o => (o.c < 0.3 ? 0xe86a7a : o.c < 0.6 ? 0x5f9a5a : 0xf2c050));
  }
  {
    const c1 = new THREE.ConeGeometry(0.14, 0.45, 8); c1.translate(0, 0.25, 0);
    const c2 = new THREE.CylinderGeometry(0.1, 0.12, 0.07, 8); c2.translate(0, 0.22, 0);
    const base = new THREE.BoxGeometry(0.32, 0.04, 0.32); base.translate(0, 0.02, 0);
    scatter(smalls.cone, [c1, c2, base], [flatMat(0xff7a2a), flatMat(0xffffff), flatMat(0xe06420)], o => place(o, 0, o.s * 0.9));
  }

  // ---------- Landmarks: one thing per land that nobody explains ----------
  const stoneM = flatMat(0x8e8c9a), stoneD = flatMat(0x6c6a7a), mossM = flatMat(0x5f9a4c);
  const addAt = (l, yOff = 0) => { const g = new THREE.Group(); g.position.set(to3X(l.x), hAt(l.x, l.y) + yOff, to3Z(l.y)); worldGroup.add(g); return g; };
  const addm = (g, k) => { g.add(k); return k; };
  const mk = (geo, mat, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, mat); k.position.set(x, y, z); k.castShadow = k.receiveShadow = isPBR; return k; };
  for (const l of W.LANDMARKS || []) {
    if (l.kind === 'head') {
      // A great stone head, sunk to the chin, eyes closed, moss in its hair.
      const g = addAt(l, -0.4);
      const head = mk(new THREE.IcosahedronGeometry(2.0, 1), stoneM, 0, 1.6, 0); head.scale.set(1, 1.25, 0.95); g.add(head);
      const nose = mk(new THREE.BoxGeometry(0.45, 0.9, 0.5), stoneD, 0, 1.6, 1.75); nose.rotation.x = -0.2; g.add(nose);
      for (const s of [-1, 1]) { const lid = mk(new THREE.BoxGeometry(0.6, 0.1, 0.2), stoneD, s * 0.6, 2.2, 1.72); lid.rotation.z = s * 0.12; g.add(lid); }
      const mouth = mk(new THREE.BoxGeometry(0.8, 0.08, 0.2), stoneD, 0, 0.9, 1.68); g.add(mouth);
      for (let i = 0; i < 6; i++) { const mo = mk(new THREE.IcosahedronGeometry(0.55, 0), mossM, Math.cos(i) * 1.2, 3.4 + (i % 2) * 0.2, Math.sin(i * 1.7) * 0.8 - 0.3); mo.scale.y = 0.5; g.add(mo); }
      g.rotation.y = -0.6;
      animated.push((t, S) => { const near = S._lead && Math.hypot(S._lead.x - l.x, S._lead.y - l.y) < 320; lidAnim(g, near, t); });
    } else if (l.kind === 'arch') {
      const g = addAt(l);
      for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.9, 3.6, 0.9), stoneM, s * 1.95, 1.8, 0));
      g.add(mk(new THREE.BoxGeometry(5.0, 0.8, 1.1), stoneD, 0, 3.9, 0));
      const rune = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), new THREE.MeshBasicMaterial({ color: 0x9ce8ff, transparent: true, opacity: 0.9 }));
      rune.position.set(0, 3.9, 0.56); g.add(rune);
      const vine = flatMat(0x4f8a44);
      for (let i = 0; i < 5; i++) g.add(mk(new THREE.IcosahedronGeometry(0.32, 0), vine, -2 + i * 0.3, 3.5 - i * 0.45, 0.48));
      g.rotation.y = 0.35;
      animated.push(t => { rune.material.opacity = 0.5 + 0.4 * Math.sin(t * 1.3); });
    } else if (l.kind === 'stump') {
      // A stump wide enough to live in. Someone does: there is a door, and a light on.
      const g = addAt(l, -0.1);
      g.add(mk(new THREE.CylinderGeometry(2.4, 2.8, 1.9, 12), flatMat(0x6e4a30), 0, 0.95, 0));
      g.add(mk(new THREE.CylinderGeometry(2.3, 2.3, 0.08, 12), flatMat(0xd8b080), 0, 1.92, 0));
      addm(g, mk(new THREE.TorusGeometry(1.4, 0.05, 4, 20), flatMat(0xb08860), 0, 1.97, 0)).rotation.x = Math.PI / 2;
      g.add(mk(new THREE.BoxGeometry(0.6, 0.95, 0.1), flatMat(0x3e2a1a), 0.6, 0.5, 2.62));
      const win = mk(new THREE.CircleGeometry(0.2, 10), new THREE.MeshBasicMaterial({ color: 0xffd070 }), -0.6, 1.1, 2.6);
      g.add(win);
      for (let i = 0; i < 4; i++) { const sh = mk(new THREE.SphereGeometry(0.22, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), flatMat(0xe0574a), Math.cos(i * 1.6) * 2.7, 0.05, Math.sin(i * 1.6) * 2.7); g.add(sh); }
      animated.push(t => { win.material.color.setHex(Math.sin(t * 0.4) > -0.3 ? 0xffd070 : 0x3a2a20); });
      lampSpots.push({ wx: l.x, wy: l.y + 80, y: hAt(l.x, l.y) + 1.2, color: 0xffc060, i: 0.9 });
    } else if (l.kind === 'stones') {
      // A ring of standing stones. Stand in the middle and they hum.
      const g = addAt(l);
      const glow = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const st = mk(new THREE.BoxGeometry(0.7, 2.2 + (i % 3) * 0.5, 0.45), stoneM, Math.cos(a) * 3.3, 1.1, Math.sin(a) * 3.3);
        st.rotation.y = -a; g.add(st);
        const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.5), new THREE.MeshBasicMaterial({ color: 0xc9a8ff, transparent: true, opacity: 0.2, side: THREE.DoubleSide }));
        rune.position.set(Math.cos(a) * 3.06, 1.4, Math.sin(a) * 3.06); rune.rotation.y = -a + Math.PI / 2; g.add(rune); glow.push(rune);
      }
      const altar = mk(new THREE.CylinderGeometry(0.9, 1.0, 0.3, 8), stoneD, 0, 0.15, 0); g.add(altar);
      animated.push((t, S) => {
        const near = S._lead && Math.hypot(S._lead.x - l.x, S._lead.y - l.y) < 110;
        glow.forEach((r, i) => { r.material.opacity += ((near ? 0.95 : 0.15 + 0.08 * Math.sin(t * 2 + i)) - r.material.opacity) * 0.08; });
      });
    } else if (l.kind === 'dogstatue') {
      // A little stone dog, deep in the dark wood. It looks a lot like Esper.
      const g = addAt(l);
      g.add(mk(new THREE.BoxGeometry(1.0, 0.4, 1.0), stoneD, 0, 0.2, 0));
      const dog = createDogRig(THREE);
      dog.root.scale.setScalar(2.2);
      dog.root.position.y = 0.4;
      dog.root.rotation.y = 0.6;
      const sm = flatMat(0x9c9aac);
      dog.root.traverse(o => { if (o.isMesh) o.material = sm; });
      g.add(dog.root);
      const flower = mk(new THREE.CylinderGeometry(0.12, 0.05, 0.1, 5), flatMat(0xff9ec0), 0.35, 0.45, 0.45);
      g.add(flower);
    } else if (l.kind === 'mitten') {
      const g = addAt(l, -0.3);
      const red = flatMat(0xd8484a), cuff = flatMat(0xf6f0e6);
      const palm = mk(new THREE.BoxGeometry(2.4, 3.0, 0.9), red, 0, 1.5, 0); palm.geometry.translate(0, 0, 0); g.add(palm);
      addm(g, mk(new THREE.SphereGeometry(1.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 3.0, 0)).scale.z = 0.38;
      const thumb = mk(new THREE.CylinderGeometry(0.42, 0.45, 1.5, 8), red, 1.45, 1.9, 0); thumb.rotation.z = -0.6; g.add(thumb);
      g.add(mk(new THREE.BoxGeometry(2.6, 0.7, 1.05), cuff, 0, 0.3, 0));
      g.add(mk(new THREE.BoxGeometry(1.8, 0.15, 0.95), cuff, 0, 2.0, 0));
      g.rotation.set(0.2, -0.4, 0.25);
    } else if (l.kind === 'bell') {
      // A bell on a wooden frame, iced shut. Something rings it when no one is near.
      const g = addAt(l);
      const wood = flatMat(0x6a4a34);
      for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.3, 3.4, 0.3), wood, s * 1.3, 1.7, 0));
      g.add(mk(new THREE.BoxGeometry(3.0, 0.3, 0.4), wood, 0, 3.45, 0));
      const pts = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(new THREE.Vector2(0.15 + Math.pow(u, 1.8) * 0.85, 1.2 - u * 1.2)); }
      const bell = new THREE.Group(); bell.position.set(0, 3.3, 0); g.add(bell);
      bell.add(mk(new THREE.LatheGeometry(pts, 10), flatMat(0xc89a48, { r: 0.4, m: 0.6 }), 0, -1.2, 0));
      for (let i = 0; i < 6; i++) { const ic = mk(new THREE.ConeGeometry(0.06, 0.4, 4), flatMat(0xdff4ff, { r: 0.2 }), Math.cos(i) * 0.9, -1.35, Math.sin(i) * 0.9); ic.rotation.x = Math.PI; bell.add(ic); }
      animated.push((t, S) => {
        const far = !S._lead || Math.hypot(S._lead.x - l.x, S._lead.y - l.y) > 500;
        bell.rotation.z = far ? Math.sin(t * 2.4) * 0.18 * Math.max(0, Math.sin(t * 0.3)) : bell.rotation.z * 0.95;
      });
    } else if (l.kind === 'cairns') {
      const g = addAt(l);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1, cx = Math.cos(a) * 1.6, cz = Math.sin(a) * 1.6;
        for (let j = 0; j < 5 - k; j++) {
          const r = 0.5 - j * 0.07;
          const st = mk(new THREE.IcosahedronGeometry(r, 0), j % 2 ? stoneM : stoneD, cx, 0.3 + j * 0.55, cz);
          st.scale.y = 0.6; st.rotation.y = j; g.add(st);
        }
      }
      // A fourth, smaller cairn, as if someone short was copying.
      for (let j = 0; j < 3; j++) addm(g, mk(new THREE.IcosahedronGeometry(0.22 - j * 0.04, 0), stoneM, 0.2, 0.15 + j * 0.24, -0.2)).scale.y = 0.6;
    } else if (l.kind === 'peak') {
      const g = addAt(l, -1);
      const rock = flatMat(0x7c88a6), snow = flatMat(0xf6faff);
      g.add(mk(new THREE.ConeGeometry(5.5, 14, 7), rock, 0, 7, 0));
      g.add(mk(new THREE.ConeGeometry(3.0, 6, 7), snow, 0, 11.2, 0));
      g.add(mk(new THREE.ConeGeometry(3.5, 8, 6), rock, -3.5, 4, 2));
      g.add(mk(new THREE.ConeGeometry(1.8, 3.2, 6), snow, -3.5, 7.0, 2));
      g.add(mk(new THREE.ConeGeometry(3.2, 7, 6), rock, 3.8, 3.5, -1.5));
    } else if (l.kind === 'billboard') {
      const g = addAt(l);
      const iron = flatMat(0x3a3a48);
      for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.25, 5.2, 0.25), iron, s * 2.4, 2.6, 0));
      const tex = textTexture(THREE, l.t, '#1a1a2e', '#7af0ff');
      const board = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.4), new THREE.MeshBasicMaterial({ map: tex }));
      board.position.set(0, 5.4, 0.15); g.add(board);
      g.add(mk(new THREE.BoxGeometry(6.7, 2.7, 0.25), iron, 0, 5.4, 0));
      animated.push(t => { board.material.color.setScalar(Math.sin(t * 7) > 0.92 ? 0.4 : 1); });
    } else if (l.kind === 'clock') {
      // A street clock that runs backwards.
      const g = addAt(l);
      const iron = flatMat(0x2e3a34, { m: 0.4, r: 0.5 });
      g.add(mk(new THREE.CylinderGeometry(0.14, 0.2, 3.4, 8), iron, 0, 1.7, 0));
      const face = new THREE.Group(); face.position.y = 3.8; g.add(face);
      addm(face, mk(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 16), iron)).rotation.x = Math.PI / 2;
      const tex = clockTexture(THREE);
      const hands = [];
      for (const side of [1, -1]) {
        const dial = new THREE.Mesh(new THREE.CircleGeometry(0.65, 20), new THREE.MeshBasicMaterial({ map: tex }));
        dial.position.z = side * 0.16; if (side < 0) dial.rotation.y = Math.PI;
        face.add(dial);
        for (const [len, w] of [[0.5, 0.05], [0.34, 0.07]]) {
          const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02), new THREE.MeshBasicMaterial({ color: 0x2a2030 }));
          h.geometry.translate(0, len / 2, 0); h.position.z = side * 0.18; face.add(h); hands.push(h);
        }
      }
      g.rotation.y = 0.5;
      animated.push(t => { hands.forEach((h, i) => { h.rotation.z = (i % 2 ? 1 / 12 : 1) * t * 0.8; }); });
    } else if (l.kind === 'tower') {
      // The tall tower behind the plaza, with a screen where its face should be.
      const g = addAt(l, -0.2);
      const glass = flatMat(0x5a6688, { r: 0.3, m: 0.4 });
      g.add(mk(new THREE.BoxGeometry(6, 22, 6), glass, 0, 11, 0));
      g.add(mk(new THREE.BoxGeometry(4.2, 4, 4.2), glass, 0, 24, 0));
      g.add(mk(new THREE.CylinderGeometry(0.1, 0.1, 5, 4), flatMat(0x2a2a34), 0, 28.5, 0));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.4), new THREE.MeshBasicMaterial({ color: 0x7af0ff }));
      scr.position.set(-3.02, 17, 0); scr.rotation.y = -Math.PI / 2; g.add(scr);
      const scr2 = scr.clone(); scr2.material = scr.material; scr2.position.set(0, 17, 3.02); scr2.rotation.y = 0; g.add(scr2);
      animated.push((t, S) => {
        const calm = S._screenCalm;
        scr.material.color.setHSL(calm ? 0.12 : (t * 0.15) % 1, calm ? 0.6 : 0.8, calm ? 0.65 : 0.6);
      });
    }
  }
  // ---------- Tower Plaza: paving rings, a paw mosaic, string lights, benches ----------
  if (W.PLAZA) {
    const P = W.PLAZA, base = hAt(P.cx, P.cy) + 0.03;
    const flatPlane = (geo, col, y) => {
      const k = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      k.rotation.x = -Math.PI / 2; k.position.set(to3X(P.cx), base + y, to3Z(P.cy)); k.receiveShadow = isPBR; worldGroup.add(k); return k;
    };
    const R = P.rx * SCALE, TAU = Math.PI * 2;
    flatPlane(new THREE.RingGeometry(R * 0.9, R * 0.93, 56), 0xe0cebc, 0);
    flatPlane(new THREE.RingGeometry(R * 0.56, R * 0.585, 48), 0xd4c0ae, 0);
    flatPlane(new THREE.CircleGeometry(R * 0.14, 40), 0xcdb6a4, 0);
    // Esper's paw, inlaid in gold stone at the centre.
    const pawM = 0xf2e0b4, pk = 0.6;
    const pad = flatPlane(new THREE.CircleGeometry(R * 0.08 * pk, 24), pawM, 0.005); pad.scale.set(1.15, 0.9, 1); pad.position.z += R * 0.03 * pk;
    for (const [dx, dz] of [[-0.11, -0.07], [-0.04, -0.13], [0.04, -0.13], [0.11, -0.07]]) {
      const toe = flatPlane(new THREE.CircleGeometry(R * 0.035 * pk, 16), pawM, 0.005);
      toe.position.x += dx * R * pk; toe.position.z += dz * R * pk;
    }
    // Benches just outside the fight, facing in.
    const wood = flatMat(0xa8744a), iron = flatMat(0x2e2a34);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.52;
      if (Math.abs(((a - P.skip + TAU * 1.5) % TAU) - Math.PI) < 0.5) continue;
      const x = P.cx + Math.cos(a) * P.rx * 0.9, y = P.cy + Math.sin(a) * P.ry * 0.9;
      const g = new THREE.Group(); g.position.set(to3X(x), hAt(x, y), to3Z(y)); worldGroup.add(g);
      g.add(mk(new THREE.BoxGeometry(1.6, 0.1, 0.5), wood, 0, 0.45, 0));
      g.add(mk(new THREE.BoxGeometry(1.6, 0.4, 0.08), wood, 0, 0.75, -0.24));
      for (const s of [-1, 1]) g.add(mk(new THREE.BoxGeometry(0.08, 0.45, 0.45), iron, s * 0.7, 0.22, 0));
      g.rotation.y = Math.atan2(-(P.cx - x), -(P.cy - y)) + Math.PI;
    }
    // String lights between the lamp posts, sagging a little and twinkling.
    const posts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      if (i % 2 === 0 || Math.abs(a - P.skip) < 0.4) continue;
      const x = P.cx + Math.cos(a) * P.rx, y = P.cy + Math.sin(a) * P.ry;
      posts.push(new THREE.Vector3(to3X(x), hAt(x, y) + 2.9, to3Z(y)));
    }
    const bulbGeo = new THREE.SphereGeometry(0.09, 6, 4);
    const bulbCols = [0xffd27a, 0xff9a8a, 0x9ae0ff, 0xc8f08a];
    const bulbs = [];
    for (let i = 0; i < posts.length; i++) {
      const a = posts[i], b = posts[(i + 1) % posts.length];
      if (a.distanceTo(b) > 20) continue;
      for (let k = 1; k < 9; k++) {
        const u = k / 9, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * 0.8;
        const m = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: bulbCols[(i + k) % 4] }));
        m.position.copy(p); worldGroup.add(m); bulbs.push(m);
      }
    }
    animated.push(t => { bulbs.forEach((m, i) => { m.scale.setScalar(0.85 + Math.max(0, Math.sin(t * 2 + i * 1.7)) * 0.4); }); });
  }

  function lidAnim(g, near, t) {
    // The head's eyes open (a faint blue) when someone stands near it.
    if (!g.userData.eyes) {
      g.userData.eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9ce8ff, transparent: true, opacity: 0 })); e.position.set(s * 0.6, 2.1, 1.7); g.add(e); return e; });
    }
    for (const e of g.userData.eyes) e.material.opacity += ((near ? 0.95 : 0) - e.material.opacity) * 0.04;
  }

  // ---------- The Squall's three warm fires ----------
  const fires = (W.FIRES || []).map(f => {
    const g = addAt(f);
    g.add(mk(new THREE.CylinderGeometry(0.75, 0.5, 0.6, 8), stoneD, 0, 0.3, 0));
    g.add(mk(new THREE.CylinderGeometry(0.85, 0.75, 0.16, 8), stoneM, 0, 0.62, 0));
    const fo = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.2, 6), new THREE.MeshBasicMaterial({ color: 0xff7b1f }));
    fo.position.y = 1.2;
    const fi = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.8, 6), new THREE.MeshBasicMaterial({ color: 0xffe070 }));
    fi.position.y = 1.05;
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.45, 28), new THREE.MeshBasicMaterial({ color: 0xffb860, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
    g.add(fo, fi, ring);
    return { f, g, fo, fi, ring, y: hAt(f.x, f.y) };
  });

  // ---------- Crosswalks: signals on each kerb, and the traffic they hold back ----------
  const lanes = (W.LANES || []).map((l, i) => {
    const y0 = W.pathY(l.x);
    const sig = [];
    for (const sd of [-1, 1]) {
      const g = addAt({ x: l.x - 60, y: y0 + sd * (W.halfRoad + 30) });
      g.add(mk(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6), flatMat(0x2c2c3a), 0, 1.2, 0));
      g.add(mk(new THREE.BoxGeometry(0.32, 0.7, 0.3), flatMat(0x22222c), 0, 2.4, 0));
      const red = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4040 }));
      red.position.set(0, 2.58, 0.16);
      const grn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0x40ff80 }));
      grn.position.set(0, 2.24, 0.16);
      g.add(red, grn);
      sig.push({ red, grn });
    }
    // A boxy little city bus, painted bright, that crosses when the light is red for walkers.
    const bus = new THREE.Group();
    const paint = flatMat([0xf2b632, 0xe85a4a, 0x4a9ae8][i % 3]);
    bus.add(mk(new THREE.BoxGeometry(2.0, 1.5, 4.4), paint, 0, 1.05, 0));
    const winMat = flatMat(0x9ad4ff, { em: 0xffe0a0, ei: 0.4 });
    for (const sx of [-1, 1]) bus.add(mk(new THREE.BoxGeometry(0.05, 0.5, 3.6), winMat, sx * 1.01, 1.4, 0));
    bus.add(mk(new THREE.BoxGeometry(1.7, 0.5, 0.05), winMat, 0, 1.4, 2.21));
    for (const [wx, wz] of [[-1, -1.4], [1, -1.4], [-1, 1.4], [1, 1.4]]) { const w = mk(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 10), flatMat(0x222228), wx, 0.32, wz); w.rotation.z = Math.PI / 2; bus.add(w); }
    const lights = [-1, 1].map(sx => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff4c0 })); h.position.set(sx * 0.6, 0.6, 2.22); bus.add(h); return h; });
    bus.visible = false;
    worldGroup.add(bus);
    return { l, y0, sig, bus, lights };
  });

  function update(t, S, camWx, camWz, lights) {
    for (const a of animated) a(t, S);
    for (const fv of fires) {
      const heat = S._fires ? S._fires[fires.indexOf(fv)] ?? 1 : 1;
      const fk = t * 10 + fv.f.x;
      fv.fo.scale.set(heat, (0.8 + Math.sin(fk) * 0.22) * heat, heat);
      fv.fi.scale.set(heat, (0.8 + Math.cos(fk * 1.3) * 0.2) * heat, heat);
      fv.ring.material.opacity = 0.18 + 0.2 * heat + (S._warmAt === fires.indexOf(fv) ? 0.25 : 0);
      const dx = to3X(fv.f.x) - camWx, dz = to3Z(fv.f.y) - camWz;
      lights.push({ d2: dx * dx + dz * dz, x: to3X(fv.f.x), y: fv.y + 1.6, z: to3Z(fv.f.y), color: 0xff9b3d, intensity: 1.2 + heat * 1.8, distance: 18 });
    }
    for (let i = 0; i < lanes.length; i++) {
      const L = lanes[i], st = S._lanes ? S._lanes[i] : null;
      const busOn = st && st.k >= 0 && st.k <= 1;
      const warn = st && st.warn;
      for (const s of L.sig) { s.red.visible = !!(busOn || (warn && Math.sin(t * 12) > 0)); s.grn.visible = !busOn && !warn; }
      L.bus.visible = !!busOn;
      if (busOn) {
        const wy = st.dir > 0 ? lerpN(W.WY0 - 200, W.WY1 + 200, st.k) : lerpN(W.WY1 + 200, W.WY0 - 200, st.k);
        L.bus.position.set(to3X(L.l.x), hAt(L.l.x, clampN(wy, 60, W.WY1 - 60)), to3Z(wy));
        L.bus.rotation.y = st.dir > 0 ? 0 : Math.PI;
        const dx = to3X(L.l.x) - camWx, dz = to3Z(wy) - camWz;
        lights.push({ d2: dx * dx + dz * dz, x: L.bus.position.x, y: L.bus.position.y + 1.4, z: L.bus.position.z + (st.dir > 0 ? 2.6 : -2.6), color: 0xfff0c0, intensity: 2.4, distance: 14 });
      }
    }
    // The few street lamps nearest the camera actually light the road.
    let best = [];
    for (const l of lampSpots) {
      const dx = to3X(l.wx) - camWx, dz = to3Z(l.wy) - camWz, d2 = dx * dx + dz * dz;
      if (d2 < 30 * 30) best.push({ d2, x: to3X(l.wx), y: l.y, z: to3Z(l.wy), color: l.color ?? 0xffd890, intensity: (l.i ?? 1.6) + Math.sin(t * 3 + l.wx) * 0.05, distance: 13 });
    }
    best.sort((a, b) => a.d2 - b.d2);
    for (const b of best.slice(0, 3)) lights.push(b);
  }
  return { update };
}
const lerpN = (a, b, t) => a + (b - a) * t;
const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);
