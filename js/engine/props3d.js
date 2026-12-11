// High-craft InstancedMesh flora/trees/rocks + canvas-textured paw prints + lantern-lit Royal Bridge & landmarks.
import { SCALE, to3X, to3Z } from './renderer3d.js';
import { buildExtraProps, isExtraTree, EXTRA_SMALLS } from './propsExtra.js';
import { seeThrough } from './seethrough.js';

const TREE_PALETTES = {
  round:   [0x4fae6c, 0x63c076, 0x80d282],
  round2:  [0x8fb654, 0xa8c862, 0xc4da76],
  maple:   [0xe8683e, 0xf28c46, 0xf8b456],
  pine:    [0x2d7f7c, 0x38948a, 0x48aa96, 0x62c0a2],
  tall:    [0x3a9468, 0x4caa72, 0x66be80],
  dark:    [0x5850aa, 0x6e64c4, 0x8c80dc],
  topiary: [0x4fae6c, 0x63c076, 0x80d282]
};

const FLOWER_COLS = [0xff9ec0, 0xffe070, 0xffffff, 0xc4a8ff, 0xffa066, 0x9ad4ff];

function createPawTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 128, 128);
  c.fillStyle = '#4f3018';
  // Main central pad
  c.beginPath();
  c.ellipse(52, 64, 22, 26, 0, 0, Math.PI * 2);
  c.fill();
  // 4 toe beans pointing +X
  for (const [tx, ty, rx, ry] of [
    [82, 34, 11, 8],
    [96, 52, 11, 8],
    [96, 76, 11, 8],
    [82, 94, 11, 8]
  ]) {
    c.beginPath();
    c.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  return tex;
}

function createFernRosetteGeometry(THREE) {
  const positions = [];
  const fronds = 5;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + 0.2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const px = -sa * 0.085, pz = ca * 0.085;
    const tx = ca * 0.42, tz = sa * 0.42;
    const mx = ca * 0.22, mz = sa * 0.22;
    // Two triangles per arched frond
    positions.push(0, 0.03, 0,  mx + px, 0.24, mz + pz,  tx, 0.14, tz);
    positions.push(0, 0.03, 0,  tx, 0.14, tz,  mx - px, 0.24, mz - pz);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function perturbRockGeometry(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 0.82 + 0.32 * Math.abs(Math.sin(x * 7.3 + y * 5.1 + z * 9.7));
    pos.setXYZ(i, x * n, y * n, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Populate worldGroup with high-craft batched InstancedMesh trees/flora/rocks and interactive 3D landmarks.
 */
export function buildWorldProps3D(r3d, W) {
  const { THREE, worldGroup, state } = r3d;
  const isPBR = state.quality === 'pbr';
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const hAt = (wx, wy) => W.sampleHeight(wx, wy).height;

  // ---------- 1. Higher-Detail Instanced Trees ----------
  const pineTrees = [];
  const roundTrees = [];
  const tallTrees = [];
  const topiaryTrees = [];

  for (const t of W.trees) {
    if (isExtraTree(t.type)) continue;
    if (t.type === 'pine') pineTrees.push(t);
    else if (t.type === 'tall') tallTrees.push(t);
    else if (t.type === 'topiary') topiaryTrees.push(t);
    else roundTrees.push(t);
  }

  const trunkMat = seeThrough(new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.94, flatShading: !isPBR }));

  // Alpine Pines: 8-sided flared trunk + 4 sculpted overlapping cone tiers
  if (pineTrees.length) {
    const tGeo = new THREE.CylinderGeometry(0.11, 0.26, 1.15, 8);
    tGeo.translate(0, 0.56, 0);
    const c1 = new THREE.ConeGeometry(1.06, 1.35, 8);
    c1.translate(0, 1.28, 0);
    const c2 = new THREE.ConeGeometry(0.84, 1.25, 8);
    c2.translate(0, 2.02, 0);
    const c3 = new THREE.ConeGeometry(0.62, 1.12, 8);
    c3.translate(0, 2.72, 0);
    const c4 = new THREE.ConeGeometry(0.4, 0.95, 8);
    c4.translate(0, 3.36, 0);

    const fMat = seeThrough(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, flatShading: true }));
    const imT = new THREE.InstancedMesh(tGeo, trunkMat, pineTrees.length);
    const im1 = new THREE.InstancedMesh(c1, fMat, pineTrees.length);
    const im2 = new THREE.InstancedMesh(c2, fMat, pineTrees.length);
    const im3 = new THREE.InstancedMesh(c3, fMat, pineTrees.length);
    const im4 = new THREE.InstancedMesh(c4, fMat, pineTrees.length);
    const pal = TREE_PALETTES.pine;

    pineTrees.forEach((t, i) => {
      const y = hAt(t.x, t.y) - 0.12;
      dummy.position.set(to3X(t.x), y, to3Z(t.y));
      dummy.rotation.set(0, t.rot || 0, 0);
      const sc = t.s * 1.18;
      dummy.scale.set(sc, sc * (0.94 + (t.v % 3) * 0.08), sc);
      dummy.updateMatrix();
      imT.setMatrixAt(i, dummy.matrix);
      im1.setMatrixAt(i, dummy.matrix);
      im2.setMatrixAt(i, dummy.matrix);
      im3.setMatrixAt(i, dummy.matrix);
      im4.setMatrixAt(i, dummy.matrix);
      const shade = 0.88 + (t.v % 5) * 0.05;
      im1.setColorAt(i, col.setHex(pal[0]).multiplyScalar(shade));
      im2.setColorAt(i, col.setHex(pal[1]).multiplyScalar(shade));
      im3.setColorAt(i, col.setHex(pal[2]).multiplyScalar(shade));
      im4.setColorAt(i, col.setHex(pal[3]).multiplyScalar(shade));
    });
    [imT, im1, im2, im3, im4].forEach(im => {
      im.userData.tree = true;
      im.frustumCulled = false;
      im.castShadow = isPBR;
      im.receiveShadow = isPBR;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    });
  }

  // Round / Maple / Dark trees: 8-sided trunk + branch forks + 5 sculpted detail-1 icosahedron puffs
  if (roundTrees.length) {
    const tGeo = new THREE.CylinderGeometry(0.13, 0.28, 1.45, 8);
    tGeo.translate(0, 0.72, 0);
    const brGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.7, 6);
    brGeo.rotateZ(0.62);
    brGeo.translate(-0.24, 1.38, 0);

    const p1 = new THREE.IcosahedronGeometry(0.78, 1); p1.translate(0, 2.05, 0);
    const p2 = new THREE.IcosahedronGeometry(0.62, 1); p2.translate(-0.46, 1.92, 0.22);
    const p3 = new THREE.IcosahedronGeometry(0.6, 1);  p3.translate(0.44, 1.98, -0.18);
    const p4 = new THREE.IcosahedronGeometry(0.56, 1); p4.translate(0.12, 2.48, 0.28);
    const p5 = new THREE.IcosahedronGeometry(0.54, 1); p5.translate(-0.18, 2.42, -0.32);

    const crMat = seeThrough(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, flatShading: true }));
    const imT = new THREE.InstancedMesh(tGeo, trunkMat, roundTrees.length);
    const imB = new THREE.InstancedMesh(brGeo, trunkMat, roundTrees.length);
    const puffs = [p1, p2, p3, p4, p5].map(g => new THREE.InstancedMesh(g, crMat, roundTrees.length));

    roundTrees.forEach((t, i) => {
      const y = hAt(t.x, t.y) - 0.12;
      dummy.position.set(to3X(t.x), y, to3Z(t.y));
      dummy.rotation.set(0, t.rot || 0, 0);
      const sc = t.s * 1.12;
      dummy.scale.set(sc, sc * (0.92 + (t.v % 4) * 0.06), sc);
      dummy.updateMatrix();
      imT.setMatrixAt(i, dummy.matrix);
      imB.setMatrixAt(i, dummy.matrix);

      const pal = TREE_PALETTES[t.type] || TREE_PALETTES.round;
      const baseShade = 0.88 + (t.v % 4) * 0.05;
      puffs.forEach((im, pi) => {
        im.setMatrixAt(i, dummy.matrix);
        const litBoost = pi >= 3 ? 1.12 : 0.92;
        im.setColorAt(i, col.setHex(pal[(t.v + pi) % pal.length]).multiplyScalar(baseShade * litBoost));
      });
    });

    [imT, imB, ...puffs].forEach(im => {
      im.userData.tree = true;
      im.frustumCulled = false;
      im.castShadow = isPBR;
      im.receiveShadow = isPBR;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    });
  }

  // Tall canopy trees (Fern Hollow)
  if (tallTrees.length) {
    const tGeo = new THREE.CylinderGeometry(0.14, 0.28, 2.5, 8);
    tGeo.translate(0, 1.25, 0);
    const cr1 = new THREE.IcosahedronGeometry(0.95, 1); cr1.translate(0, 3.05, 0);
    const cr2 = new THREE.IcosahedronGeometry(0.72, 1); cr2.translate(0.45, 2.85, 0.25);
    const cr3 = new THREE.IcosahedronGeometry(0.72, 1); cr3.translate(-0.42, 2.9, -0.2);
    const crMat = seeThrough(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, flatShading: true }));
    const imT = new THREE.InstancedMesh(tGeo, trunkMat, tallTrees.length);
    const im1 = new THREE.InstancedMesh(cr1, crMat, tallTrees.length);
    const im2 = new THREE.InstancedMesh(cr2, crMat, tallTrees.length);
    const im3 = new THREE.InstancedMesh(cr3, crMat, tallTrees.length);
    const pal = TREE_PALETTES.tall;
    tallTrees.forEach((t, i) => {
      dummy.position.set(to3X(t.x), hAt(t.x, t.y) - 0.12, to3Z(t.y));
      dummy.rotation.set(0, t.rot || 0, 0);
      dummy.scale.setScalar(t.s * 1.15);
      dummy.updateMatrix();
      [imT, im1, im2, im3].forEach(im => im.setMatrixAt(i, dummy.matrix));
      im1.setColorAt(i, col.setHex(pal[t.v % pal.length]).multiplyScalar(1.08));
      im2.setColorAt(i, col.setHex(pal[(t.v + 1) % pal.length]));
      im3.setColorAt(i, col.setHex(pal[(t.v + 2) % pal.length]).multiplyScalar(0.92));
    });
    [imT, im1, im2, im3].forEach(im => {
      im.userData.tree = true;
      im.frustumCulled = false;
      im.castShadow = isPBR;
      im.receiveShadow = isPBR;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    });
  }

  // Courtyard Topiaries
  if (topiaryTrees.length) {
    const potGeo = new THREE.CylinderGeometry(0.36, 0.26, 0.45, 8);
    potGeo.translate(0, 0.22, 0);
    const s1 = new THREE.IcosahedronGeometry(0.68, 1); s1.translate(0, 1.3, 0);
    const s2 = new THREE.IcosahedronGeometry(0.46, 1); s2.translate(0, 2.15, 0);
    const potMat = new THREE.MeshStandardMaterial({ color: 0x9c6540, roughness: 0.9, flatShading: true });
    const leafMat = seeThrough(new THREE.MeshStandardMaterial({ color: 0x3b7034, roughness: 0.85, flatShading: true }));
    const imP = new THREE.InstancedMesh(potGeo, potMat, topiaryTrees.length);
    const im1 = new THREE.InstancedMesh(s1, leafMat, topiaryTrees.length);
    const im2 = new THREE.InstancedMesh(s2, leafMat, topiaryTrees.length);
    topiaryTrees.forEach((t, i) => {
      dummy.position.set(to3X(t.x), hAt(t.x, t.y) - 0.05, to3Z(t.y));
      dummy.rotation.set(0, t.rot || 0, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      imP.setMatrixAt(i, dummy.matrix); im1.setMatrixAt(i, dummy.matrix); im2.setMatrixAt(i, dummy.matrix);
    });
    [imP, im1, im2].forEach(im => {
      im.userData.tree = true;
      im.frustumCulled = false;
      im.castShadow = isPBR;
      im.receiveShadow = isPBR;
      im.instanceMatrix.needsUpdate = true;
      worldGroup.add(im);
    });
  }

  // ---------- 2. Upgraded Boulders, Bushes, 5-Petal Wildflowers, Grass Tufts & Toadstools ----------
  const buckets = { grass: [], flower: [], bush: [], rock: [], shroom: [], shroomP: [], fern: [], reed: [], leaves: [] };
  for (const s of W.smalls) if (!EXTRA_SMALLS.has(s.k)) (buckets[s.k] || buckets.leaves).push(s);

  if (buckets.rock.length) {
    const rGeo = perturbRockGeometry(new THREE.IcosahedronGeometry(0.36, 1));
    const rMat = new THREE.MeshStandardMaterial({ color: 0x767f84, roughness: 0.92, flatShading: true });
    const im = new THREE.InstancedMesh(rGeo, rMat, buckets.rock.length);
    buckets.rock.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y) + 0.06, to3Z(o.y));
      dummy.rotation.set(o.c * 3, o.rot, o.c * 2);
      dummy.scale.set(o.s * 1.15, o.s * 0.68, o.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.frustumCulled = false;
    im.castShadow = isPBR;
    im.receiveShadow = isPBR;
    im.instanceMatrix.needsUpdate = true;
    worldGroup.add(im);
  }

  if (buckets.bush.length) {
    const b1 = new THREE.IcosahedronGeometry(0.38, 1); b1.translate(0, 0.24, 0);
    const b2 = new THREE.IcosahedronGeometry(0.28, 1); b2.translate(0.22, 0.2, 0.14);
    const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const im1 = new THREE.InstancedMesh(b1, bMat, buckets.bush.length);
    const im2 = new THREE.InstancedMesh(b2, bMat, buckets.bush.length);
    buckets.bush.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y) - 0.02, to3Z(o.y));
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.set(o.s * 1.1, o.s * 0.85, o.s * 1.1);
      dummy.updateMatrix();
      im1.setMatrixAt(i, dummy.matrix);
      im2.setMatrixAt(i, dummy.matrix);
      const rc = W.REG[o.ri].g[0];
      im1.setColorAt(i, col.set(rc).multiplyScalar(0.85));
      im2.setColorAt(i, col.set(rc).multiplyScalar(1.05));
    });
    [im1, im2].forEach(im => {
      im.frustumCulled = false;
      im.castShadow = isPBR;
      im.receiveShadow = isPBR;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    });
  }

  // Real 5-Petal Wildflowers (green stem + 5 colored petals + bright golden center)
  if (buckets.flower.length) {
    const stemGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.2, 5);
    stemGeo.translate(0, 0.1, 0);
    const petalGeo = new THREE.CylinderGeometry(0.14, 0.05, 0.04, 5);
    petalGeo.translate(0, 0.21, 0);
    const ctrGeo = new THREE.SphereGeometry(0.045, 6, 5);
    ctrGeo.translate(0, 0.23, 0);

    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b7834, roughness: 0.85 });
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, flatShading: true });
    const ctrMat = new THREE.MeshStandardMaterial({ color: 0xf5cb42, emissive: 0x503a00, emissiveIntensity: 0.2, roughness: 0.5 });

    const imSt = new THREE.InstancedMesh(stemGeo, stemMat, buckets.flower.length);
    const imPt = new THREE.InstancedMesh(petalGeo, petalMat, buckets.flower.length);
    const imCt = new THREE.InstancedMesh(ctrGeo, ctrMat, buckets.flower.length);

    buckets.flower.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y), to3Z(o.y));
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.setScalar(o.s * 1.1);
      dummy.updateMatrix();
      imSt.setMatrixAt(i, dummy.matrix);
      imPt.setMatrixAt(i, dummy.matrix);
      imCt.setMatrixAt(i, dummy.matrix);
      imPt.setColorAt(i, col.setHex(FLOWER_COLS[Math.floor(o.c * FLOWER_COLS.length) % FLOWER_COLS.length]));
    });
    [imSt, imPt, imCt].forEach(im => {
      im.frustumCulled = false;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    });
  }

  // Fanned 3-blade grass tufts
  if (buckets.grass.length) {
    const b1 = new THREE.ConeGeometry(0.045, 0.28, 3); b1.translate(0, 0.14, 0);
    const b2 = new THREE.ConeGeometry(0.04, 0.24, 3); b2.rotateZ(0.35); b2.translate(-0.07, 0.12, 0);
    const b3 = new THREE.ConeGeometry(0.04, 0.24, 3); b3.rotateZ(-0.35); b3.translate(0.07, 0.12, 0);
    const gMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const im1 = new THREE.InstancedMesh(b1, gMat, buckets.grass.length);
    const im2 = new THREE.InstancedMesh(b2, gMat, buckets.grass.length);
    const im3 = new THREE.InstancedMesh(b3, gMat, buckets.grass.length);
    buckets.grass.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y) - 0.02, to3Z(o.y));
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.setScalar(o.s);
      dummy.updateMatrix();
      [im1, im2, im3].forEach(im => {
        im.setMatrixAt(i, dummy.matrix);
        im.setColorAt(i, col.set(W.REG[o.ri].g[0]).multiplyScalar(0.95));
      });
    });
    [im1, im2, im3].forEach(im => {
      im.frustumCulled = false;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    });
  }

  // Domed Toadstools & Bioluminescent Spooky Forest Mushrooms
  const addShroomBatch = (items, isPurple) => {
    if (!items.length) return;
    const stGeo = new THREE.CylinderGeometry(0.055, 0.08, 0.2, 6);
    stGeo.translate(0, 0.1, 0);
    const capGeo = new THREE.SphereGeometry(0.2, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.52);
    capGeo.translate(0, 0.18, 0);
    const stMat = new THREE.MeshStandardMaterial({ color: isPurple ? 0xd9cef0 : 0xf3ead8, roughness: 0.85 });
    const capMat = isPurple
      ? new THREE.MeshStandardMaterial({ color: 0x8fd6dc, emissive: 0x3aa0b4, emissiveIntensity: 0.2, roughness: 1, flatShading: true })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, flatShading: true });
    const imS = new THREE.InstancedMesh(stGeo, stMat, items.length);
    const imC = new THREE.InstancedMesh(capGeo, capMat, items.length);
    items.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y), to3Z(o.y));
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.setScalar(o.s * 1.15);
      dummy.updateMatrix();
      imS.setMatrixAt(i, dummy.matrix);
      imC.setMatrixAt(i, dummy.matrix);
      if (!isPurple) imC.setColorAt(i, col.setHex(o.c < 0.5 ? 0xe0574a : 0xf0a04a));
    });
    [imS, imC].forEach(im => {
      im.frustumCulled = false;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      worldGroup.add(im);
    });
  };
  addShroomBatch(buckets.shroom, false);
  addShroomBatch(buckets.shroomP, true);

  if (buckets.fern.length) {
    const fnGeo = createFernRosetteGeometry(THREE);
    const fnMat = new THREE.MeshStandardMaterial({ color: 0x387836, roughness: 0.82, side: THREE.DoubleSide, flatShading: true });
    const im = new THREE.InstancedMesh(fnGeo, fnMat, buckets.fern.length);
    buckets.fern.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y), to3Z(o.y));
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.set(o.s * 1.15, o.s, o.s * 1.15);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    worldGroup.add(im);
  }

  if (buckets.reed.length) {
    const rdGeo = new THREE.CylinderGeometry(0.024, 0.04, 0.62, 5);
    rdGeo.translate(0, 0.3, 0);
    const hdGeo = new THREE.CylinderGeometry(0.052, 0.048, 0.22, 6);
    hdGeo.translate(0, 0.56, 0);
    const rdMat = new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 0.85 });
    const hdMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.92, flatShading: true });
    const im = new THREE.InstancedMesh(rdGeo, rdMat, buckets.reed.length);
    const imH = new THREE.InstancedMesh(hdGeo, hdMat, buckets.reed.length);
    buckets.reed.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y) - 0.05, to3Z(o.y));
      dummy.rotation.set(0.1, o.rot, 0.08);
      dummy.scale.setScalar(o.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      imH.setMatrixAt(i, dummy.matrix);
    });
    [im, imH].forEach(m => {
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
      worldGroup.add(m);
    });
  }

  if (buckets.leaves.length) {
    const lvGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.03, 5);
    lvGeo.translate(0, 0.02, 0);
    const lvMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const im = new THREE.InstancedMesh(lvGeo, lvMat, buckets.leaves.length);
    buckets.leaves.forEach((o, i) => {
      dummy.position.set(to3X(o.x), hAt(o.x, o.y) + 0.01, to3Z(o.y));
      dummy.rotation.set(0, o.rot, 0);
      dummy.scale.set(o.s, 1, o.s * 0.7);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, col.setHex(o.c < 0.35 ? 0xc9542a : o.c < 0.7 ? 0xe07a2e : 0xf2b13a));
    });
    im.frustumCulled = false;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    worldGroup.add(im);
  }

  // Hedge barrier along HEDGE_X
  if (W.hedge.length) {
    const hGeo = new THREE.IcosahedronGeometry(0.85, 1);
    hGeo.translate(0, 0.55, 0);
    const hMat = seeThrough(new THREE.MeshStandardMaterial({ color: 0x2f5a22, roughness: 0.92, flatShading: true }));
    const im = new THREE.InstancedMesh(hGeo, hMat, W.hedge.length);
    W.hedge.forEach((h, i) => {
      dummy.position.set(to3X(h.x), hAt(h.x, h.y) - 0.05, to3Z(h.y));
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.set(1.0, 0.95 + (h.v % 3) * 0.15, 1.15);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.frustumCulled = false;
    im.castShadow = isPBR;
    im.receiveShadow = isPBR;
    im.instanceMatrix.needsUpdate = true;
    worldGroup.add(im);
  }

  // ---------- 3. Crisp Canvas-Textured Paw Prints along Trail ----------
  const pawGeo = new THREE.PlaneGeometry(0.44, 0.44);
  pawGeo.rotateX(-Math.PI / 2);
  const pawMat = new THREE.MeshBasicMaterial({
    map: createPawTexture(THREE),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const pawMesh = new THREE.InstancedMesh(pawGeo, pawMat, W.paws.length);
  const pawEntries = W.paws.map((p, i) => {
    const y = hAt(p.x, p.y) + 0.04;
    dummy.position.set(to3X(p.x), y, to3Z(p.y));
    dummy.rotation.set(0, -p.a, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    pawMesh.setMatrixAt(i, dummy.matrix);
    return { p, y };
  });
  pawMesh.frustumCulled = false;
  pawMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(pawMesh);

  // ---------- 4. Lantern-Lit Royal Bridge over Misty Creek ----------
  const bridgeLanterns = [];
  if (W.BRIDGE) {
    const bx = to3X(W.BRIDGE.x);
    const bz = to3Z(W.BRIDGE.y);
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(bx, W.WATER_LEVEL + 0.42, bz);

    const plankMat = new THREE.MeshStandardMaterial({ color: 0xa66f3c, roughness: 0.88, flatShading: true });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x6b4222, roughness: 0.9, flatShading: true });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6d7278, roughness: 0.94, flatShading: true });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe090, emissive: 0xffa830, emissiveIntensity: 1.4 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 3.4), plankMat);
    deck.castShadow = isPBR;
    deck.receiveShadow = isPBR;
    bridgeGroup.add(deck);

    for (let i = -5; i <= 5; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 3.5), i % 2 ? plankMat : railMat);
      plank.position.set(i * 0.58, 0.02, 0);
      plank.castShadow = isPBR;
      plank.receiveShadow = isPBR;
      bridgeGroup.add(plank);
    }

    for (const sz of [-1.65, 1.65]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.16, 0.18), railMat);
      rail.position.set(0, 0.68, sz);
      rail.castShadow = isPBR;
      bridgeGroup.add(rail);
      for (const px of [-3.2, -1.6, 0, 1.6, 3.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), railMat);
        post.position.set(px, 0.38, sz);
        post.castShadow = isPBR;
        bridgeGroup.add(post);
      }
      // Glowing bridge corner lanterns
      for (const px of [-3.2, 3.2]) {
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.22), bulbMat);
        bulb.position.set(px, 0.98, sz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 4), railMat);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(px, 1.18, sz);
        bridgeGroup.add(bulb, cap);
      }
    }
    bridgeLanterns.push({ wx: W.BRIDGE.x - 100, wy: W.BRIDGE.y, y: W.WATER_LEVEL + 1.5 });

    for (const sx of [-3.5, 3.5]) {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 3.8), stoneMat);
      abut.position.set(sx, -0.35, 0);
      abut.receiveShadow = isPBR;
      bridgeGroup.add(abut);
    }
    worldGroup.add(bridgeGroup);
  }

  // ---------- 5. Campfires ----------
  const campVisuals = W.CAMPS.map(c => {
    const g = new THREE.Group();
    const y = hAt(c.x, c.y);
    g.position.set(to3X(c.x), y, to3Z(c.y));

    if (W.CH === 3) {
      // In the city the warm place is a fire barrel with a bench beside it.
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0x8a4a2c, roughness: 0.7, metalness: 0.3, flatShading: true }));
      barrel.position.y = 0.45;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: 0x8a6a48, flatShading: true }));
      bench.position.set(0, 0.45, -1.1);
      for (const s of [-0.75, 0.75]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.45), new THREE.MeshStandardMaterial({ color: 0x2c2c3a })); leg.position.set(s, 0.22, -1.1); g.add(leg); }
      g.add(barrel, bench);
    }
    const stMat = new THREE.MeshStandardMaterial({ color: W.CH === 2 ? 0x8a94a8 : 0x6f737a, roughness: 0.94, flatShading: true });
    for (let i = 0; i < (W.CH === 3 ? 0 : 8); i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), stMat);
      st.position.set(Math.cos(a) * 0.56, 0.08, Math.sin(a) * 0.56);
      st.scale.set(1.2, 0.7, 1);
      st.castShadow = isPBR;
      g.add(st);
    }

    const logMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.92, flatShading: true });
    for (let i = 0; i < (W.CH === 3 ? 0 : 2); i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 6), logMat);
      lg.rotation.z = Math.PI / 2;
      lg.rotation.y = i === 0 ? 0.5 : -0.5;
      lg.position.y = 0.09;
      g.add(lg);
    }

    const fOut = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.74, 6), new THREE.MeshBasicMaterial({ color: 0xff7b1f }));
    fOut.position.y = W.CH === 3 ? 1.15 : 0.38;
    const fIn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 6), new THREE.MeshBasicMaterial({ color: 0xffdc5e }));
    fIn.position.y = W.CH === 3 ? 1.05 : 0.28;
    g.add(fOut, fIn);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.45, 18),
      new THREE.MeshBasicMaterial({ color: 0xffa838, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.04;
    g.add(glowRing);

    worldGroup.add(g);
    return { camp: c, group: g, fOut, fIn, glowRing, wx: c.x, wy: c.y, y };
  });

  // ---------- 6. Treasure Chests ----------
  // Tapered plank body on four feet, brass straps and corner posts, a barrel lid
  // on a back hinge, and treasure light inside that shows when the lid lifts.
  const chestMap = new Map();
  const archGeo = (r, len, flat) => {
    const geo = new THREE.CylinderGeometry(r, r, len, 6, 1, false, 0, Math.PI);
    geo.rotateZ(Math.PI / 2);
    geo.scale(1, flat, 1);
    return geo;
  };
  for (const c of W.CHESTS) {
    const g = new THREE.Group();
    const y = hAt(c.x, c.y);
    g.position.set(to3X(c.x), y, to3Z(c.y));
    g.rotation.y = -0.45;
    const body = new THREE.Group();
    g.add(body);
    const sc = c.gold ? 1.28 : 1.14;
    body.scale.setScalar(sc);

    const mat = (color, em = 0x000000, ei = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.9, metalness: o.m ?? 0, flatShading: true, emissive: em, emissiveIntensity: ei });
    const woodA = c.gold ? mat(0xf6bc3a, 0x8a5200, 0.35, { r: 0.5, m: 0.3 }) : mat(0xb06c3c);
    const woodB = c.gold ? mat(0xdc9426, 0x8a5200, 0.3, { r: 0.5, m: 0.3 }) : mat(0x8a4e2a);
    const trim = c.gold ? mat(0xfff3b8, 0xffd060, 0.45, { r: 0.4, m: 0.4 }) : mat(0xecc060, 0x7a5010, 0.3, { r: 0.45, m: 0.4 });
    const dark = mat(c.gold ? 0x7a4a10 : 0x3e2414);
    const cm = (geo, m, parent, x = 0, yy = 0, z = 0) => {
      const k = new THREE.Mesh(geo, m);
      k.position.set(x, yy, z);
      k.castShadow = isPBR;
      k.receiveShadow = isPBR;
      parent.add(k);
      return k;
    };

    const BW = 1.04, BH = 0.5, BD = 0.68, Y0 = 0.1;
    for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cm(new THREE.BoxGeometry(0.17, 0.12, 0.17), dark, body, fx * 0.4, 0.06, fz * 0.24);
    const boxGeo = new THREE.BoxGeometry(BW, BH, BD);
    const bp = boxGeo.attributes.position;
    for (let k = 0; k < bp.count; k++) if (bp.getY(k) < 0) { bp.setX(k, bp.getX(k) * 0.9); bp.setZ(k, bp.getZ(k) * 0.88); }
    boxGeo.computeVertexNormals();
    cm(boxGeo, woodA, body, 0, Y0 + BH / 2, 0);
    // Darker plank row and straps.
    cm(new THREE.BoxGeometry(BW * 0.955, 0.15, BD * 0.955), woodB, body, 0, Y0 + 0.2, 0).scale.set(1.012, 1, 1.02);
    for (const sx of [-1, 1]) cm(new THREE.BoxGeometry(0.13, BH + 0.02, BD + 0.045), trim, body, sx * 0.31, Y0 + BH / 2 + 0.01, 0);
    for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cm(new THREE.BoxGeometry(0.1, BH + 0.03, 0.1), trim, body, fx * (BW / 2 - 0.035), Y0 + BH / 2 + 0.015, fz * (BD / 2 - 0.035));
    cm(new THREE.BoxGeometry(BW + 0.07, 0.08, BD + 0.07), dark, body, 0, Y0 + BH - 0.01, 0);
    for (const sx of [-1, 1]) {
      const ring = cm(new THREE.TorusGeometry(0.09, 0.025, 4, 8), trim, body, sx * (BW / 2 + 0.03), Y0 + 0.28, 0);
      ring.rotation.y = Math.PI / 2;
    }

    // What is inside.
    const glowMat = new THREE.MeshBasicMaterial({ color: c.gold ? 0xfff0a0 : 0xffe08a });
    const inside = new THREE.Group();
    inside.visible = false;
    body.add(inside);
    const glowTop = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.1, 0.03, BD - 0.1), glowMat);
    glowTop.position.y = Y0 + BH + 0.03;
    inside.add(glowTop);
    const coinMat = mat(0xffd84a, 0xffb020, 0.9, { r: 0.4, m: 0.5 });
    for (let k = 0; k < 6; k++) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 7), coinMat);
      coin.position.set(-0.3 + (k % 3) * 0.3 + (k > 2 ? 0.12 : 0), Y0 + BH + 0.075 + (k % 2) * 0.03, -0.12 + Math.floor(k / 3) * 0.22);
      coin.rotation.set(0.5 + k * 0.7, k, 0.3 * k);
      inside.add(coin);
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat(c.gold ? 0xff5a7a : 0x6ad8ff, c.gold ? 0xff2a5a : 0x2aa8ff, 0.9));
    gem.position.set(0.02, Y0 + BH + 0.16, 0.02);
    inside.add(gem);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, Y0 + BH + 0.03, -BD / 2);
    body.add(lidPivot);
    const LR = BD / 2 + 0.02;
    cm(archGeo(LR, BW + 0.04, 0.84), woodA, lidPivot, 0, 0, BD / 2);
    for (const sx of [-1, 1]) cm(archGeo(LR + 0.022, 0.13, 0.86), trim, lidPivot, sx * 0.31, 0, BD / 2);
    for (const sx of [-1, 1]) cm(archGeo(LR + 0.012, 0.07, 0.85), trim, lidPivot, sx * (BW / 2 - 0.005), 0, BD / 2);
    cm(new THREE.BoxGeometry(BW + 0.02, 0.035, BD + 0.02), dark, lidPivot, 0, 0.005, BD / 2);
    // Lock plate and its jewel.
    cm(new THREE.BoxGeometry(0.24, 0.27, 0.07), trim, lidPivot, 0, -0.04, BD + 0.035);
    const jewel = cm(new THREE.OctahedronGeometry(0.075, 0), mat(c.gold ? 0xff4a6a : 0x4a2a16, c.gold ? 0xff2a5a : 0x000000, c.gold ? 0.9 : 0), lidPivot, 0, -0.05, BD + 0.08);
    jewel.scale.set(1, 1.2, 0.6);
    if (c.gold) {
      const star = cm(new THREE.OctahedronGeometry(0.12, 0), trim, lidPivot, 0, LR * 0.84 + 0.03, BD / 2);
      star.scale.set(1.5, 0.5, 1.5);
    }

    // Light that pours out when it opens.
    const beamMat = new THREE.MeshBasicMaterial({ color: c.gold ? 0xfff0a0 : 0xffe9b0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.36, 3.6, 12, 1, true), beamMat);
    beam.position.y = Y0 + BH + 1.8;
    beam.visible = false;
    body.add(beam);

    let aura = null, motes = null;
    if (c.gold) {
      aura = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 1.2, 24),
        new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.05;
      g.add(aura);
      motes = new THREE.Group();
      const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff3b8 });
      for (let k = 0; k < 4; k++) {
        const mo = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), moteMat);
        mo.position.set(Math.cos(k * 1.57) * 0.95, 0.7 + (k % 2) * 0.5, Math.sin(k * 1.57) * 0.95);
        motes.add(mo);
      }
      g.add(motes);
    }

    worldGroup.add(g);
    chestMap.set(c.id, { c, group: g, body, sc, lidPivot, aura, motes, inside, glowMat, beam, beamMat, gem, openAt: null, seen: false });
  }

  // ---------- 7. Collectible Memories ----------
  const WHO_COL = { kid: 0xb48cff, dad: 0x70b8ff, mom: 0xffbe55 };
  const memMap = new Map();
  for (const m of W.MEMS) {
    const g = new THREE.Group();
    const y = hAt(m.x, m.y);
    g.position.set(to3X(m.x), y + 0.6, to3Z(m.y));
    const colHex = WHO_COL[m.who] || 0xffe27a;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 0.65, roughness: 0.2, flatShading: true })
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.035, 6, 18),
      new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.72 })
    );
    halo.rotation.x = Math.PI / 3;
    g.add(core, halo);
    worldGroup.add(g);
    memMap.set(m.id, { m, group: g, halo, baseY: y + 0.6 });
  }

  // ---------- 8. Wooden Signposts ----------
  const signEntries = [];
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6e4320, roughness: 0.9, flatShading: true });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xb87e48, roughness: 0.85, flatShading: true });
  for (const s of W.SIGNS) {
    const g = new THREE.Group();
    const y = hAt(s.x, s.y);
    g.position.set(to3X(s.x), y, to3Z(s.y));
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.92, 6), postMat);
    post.position.y = 0.45;
    post.castShadow = isPBR;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.1), boardMat);
    board.position.y = 0.96;
    board.rotation.y = -0.5;
    board.castShadow = isPBR;
    g.add(post, board);
    worldGroup.add(g);
    signEntries.push({ s, group: g });
  }

  // ---------- 9. Cabin (Fern Hollow) ----------
  let cabinSmoke = null;
  if (W.CABIN) {
    const { x0, y0, x1, y1 } = W.CABIN;
    const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
    const cy = hAt(mx, my);
    const cab = new THREE.Group();
    cab.position.set(to3X(mx), cy, to3Z(my));

    const wood = new THREE.MeshStandardMaterial({ color: 0x8b572e, roughness: 0.9, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x4b2c18, roughness: 0.92, flatShading: true });
    const roofM = new THREE.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.85, flatShading: true });
    const stone = new THREE.MeshStandardMaterial({ color: 0x6d737b, roughness: 0.95, flatShading: true });
    const winMat = new THREE.MeshStandardMaterial({ color: 0xffd36a, emissive: 0xff9f2e, emissiveIntensity: 1.25, roughness: 0.25 });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 6.8), wood);
    walls.position.y = 1.25;
    walls.castShadow = isPBR;
    walls.receiveShadow = isPBR;
    cab.add(walls);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.2, 4), roofM);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.55;
    roof.scale.set(1.0, 1.0, 1.15);
    roof.castShadow = isPBR;
    cab.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.1, 0.7), stone);
    chimney.position.set(-1.4, 3.8, -1.5);
    chimney.castShadow = isPBR;
    cab.add(chimney);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, 0.14), dark);
    door.position.set(-0.6, 0.85, 3.45);
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.11), dark);
    winFrame.position.set(1.2, 1.45, 3.41);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.14), winMat);
    win.position.set(1.2, 1.45, 3.45);
    for (const bx of [-2.82, 2.82]) {
      for (const bz of [-3.42, 3.42]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.55, 0.24), dark);
        beam.position.set(bx, 1.27, bz);
        cab.add(beam);
      }
    }
    cab.add(door, winFrame, win);

    worldGroup.add(cab);

    const smCount = 16;
    const smPos = new Float32Array(smCount * 3);
    const smLife = [];
    for (let i = 0; i < smCount; i++) {
      smLife.push(i / smCount);
      smPos[i * 3] = to3X(mx) - 1.4;
      smPos[i * 3 + 1] = cy + 4.9 + (i / smCount) * 3.5;
      smPos[i * 3 + 2] = to3Z(my) - 1.5;
    }
    const smGeo = new THREE.BufferGeometry();
    smGeo.setAttribute('position', new THREE.BufferAttribute(smPos, 3));
    cabinSmoke = new THREE.Points(smGeo, new THREE.PointsMaterial({ color: 0xebf2fa, size: 0.75, transparent: true, opacity: 0.42, depthWrite: false }));
    cabinSmoke.userData = { life: smLife, ox: to3X(mx) - 1.4, oy: cy + 4.9, oz: to3Z(my) - 1.5 };
    worldGroup.add(cabinSmoke);
  }

  // ---------- 10. Log, Castle Wall, Gate, Castle, Fountain, Portal, Secret Door, Lanterns ----------
  let logMesh = null;
  if (W.LOG_Y != null) {
    const lg = new THREE.Group();
    const ly = hAt(W.HEDGE_X, W.LOG_Y);
    lg.position.set(to3X(W.HEDGE_X), ly + 0.55, to3Z(W.LOG_Y));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.65, 5.4, 10), new THREE.MeshStandardMaterial({ color: 0x6f4422, roughness: 0.92, flatShading: true }));
    trunk.rotation.x = Math.PI / 2;
    trunk.castShadow = isPBR;
    lg.add(trunk);
    worldGroup.add(lg);
    logMesh = lg;
  }

  let gateMesh = null;
  if (W.CASTLE) {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9cfba, roughness: 0.9, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc23c32, roughness: 0.75, flatShading: true });
    const wyTop = hAt(W.WALL_X0, 1000);
    const wNorth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, (W.GATE_Y - 70) * SCALE), wallMat);
    wNorth.position.set(to3X((W.WALL_X0 + W.WALL_X1) * 0.5), wyTop + 1.5, to3Z((W.GATE_Y - 70) * 0.5));
    const wSouth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.2, (W.WY1 - (W.GATE_Y + 70)) * SCALE), wallMat);
    wSouth.position.set(to3X((W.WALL_X0 + W.WALL_X1) * 0.5), wyTop + 1.5, to3Z((W.WY1 + W.GATE_Y + 70) * 0.5));
    wNorth.castShadow = wSouth.castShadow = isPBR;
    worldGroup.add(wNorth, wSouth);

    for (const gy of [W.GATE_Y - 88, W.GATE_Y + 88]) {
      const t = new THREE.Group();
      t.position.set(to3X(7105), hAt(7105, gy), to3Z(gy));
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 4.2, 10), wallMat);
      cyl.position.y = 2.1;
      const rf = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.8, 10), roofMat);
      rf.position.y = 5.0;
      cyl.castShadow = rf.castShadow = isPBR;
      t.add(cyl, rf);
      worldGroup.add(t);
    }

    gateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.8, 140 * SCALE),
      new THREE.MeshStandardMaterial({ color: 0x6e4020, roughness: 0.85, flatShading: true })
    );
    gateMesh.position.set(to3X(7105), hAt(7105, W.GATE_Y) + 1.4, to3Z(W.GATE_Y));
    gateMesh.castShadow = isPBR;
    worldGroup.add(gateMesh);
  }

  if (W.CASTLE) {
    const { x0, y0, x1, y1 } = W.CASTLE;
    const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
    const cy = hAt(mx, my);
    const cg = new THREE.Group();
    cg.position.set(to3X(mx), cy, to3Z(my));

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.88, flatShading: true });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc23c32, roughness: 0.72, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2b632, roughness: 0.4, metalness: 0.4, flatShading: true });

    const bodyW = (x1 - x0) * SCALE, bodyD = (y1 - y0) * SCALE;
    const body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, 4.5, bodyD), wallMat);
    body.position.y = 2.25;
    body.castShadow = body.receiveShadow = isPBR;
    cg.add(body);

    const keep = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.44, 7.6, bodyD * 0.44), wallMat);
    keep.position.y = 3.8;
    keep.castShadow = isPBR;
    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(bodyW * 0.36, 3.2, 4), roofMat);
    keepRoof.rotation.y = Math.PI / 4;
    keepRoof.position.y = 9.1;
    keepRoof.castShadow = isPBR;
    cg.add(keep, keepRoof);

    for (const [cx, cz] of [[-bodyW * 0.5, -bodyD * 0.5], [bodyW * 0.5, -bodyD * 0.5], [-bodyW * 0.5, bodyD * 0.5], [bodyW * 0.5, bodyD * 0.5]]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 6.4, 10), wallMat);
      tw.position.set(cx, 3.2, cz);
      tw.castShadow = isPBR;
      const tr = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.5, 10), roofMat);
      tr.position.set(cx, 7.6, cz);
      tr.castShadow = isPBR;
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 0.08), goldMat);
      fl.position.set(cx + 0.4, 9.2, cz);
      cg.add(tw, tr, fl);
    }

    const cDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 2.8, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x54341a, roughness: 0.9, flatShading: true })
    );
    cDoor.position.set(-bodyW * 0.5 - 0.05, 1.4, 0);
    cg.add(cDoor);
    worldGroup.add(cg);
  }

  // Courtyard Fountain
  if (W.FOUNT) {
    const fg = new THREE.Group();
    const fy = hAt(W.FOUNT.x, W.FOUNT.y);
    fg.position.set(to3X(W.FOUNT.x), fy, to3Z(W.FOUNT.y));
    const st = new THREE.MeshStandardMaterial({ color: 0xdcd5c2, roughness: 0.85, flatShading: true });
    const wat = new THREE.MeshStandardMaterial({ color: 0x4ca9cf, roughness: 0.25, metalness: 0.1 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.6, 14), st);
    basin.position.y = 0.3;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.62, 14), wat);
    pool.position.y = 0.31;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.8, 10), st);
    spire.position.y = 1.0;
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.24, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0xa2eeff, emissive: 0x3b9ac8, emissiveIntensity: 0.4, transparent: true, opacity: 0.78 })
    );
    spout.position.y = 2.15;
    fg.add(basin, pool, spire, spout);
    worldGroup.add(fg);
  }

  let portalGroup = null;
  {
    portalGroup = new THREE.Group();
    portalGroup.position.set(to3X(W.PORTAL.x), hAt(W.PORTAL.x, W.PORTAL.y) + 2.0, to3Z(W.PORTAL.y));
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.18, 8, 22), new THREE.MeshBasicMaterial({ color: 0xb48cff }));
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.14, 8, 20), new THREE.MeshBasicMaterial({ color: 0xffd76a }));
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.95, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    portalGroup.add(ring1, ring2, core);
    portalGroup.visible = false;
    worldGroup.add(portalGroup);
  }

  const doorSockets = [];
  if (W.DOOR) {
    const dg = new THREE.Group();
    const dy = hAt(W.DOOR.x, W.DOOR.y);
    dg.position.set(to3X(W.DOOR.x), dy, to3Z(W.DOOR.y));
    const st = new THREE.MeshStandardMaterial({ color: 0x5c6074, roughness: 0.9, flatShading: true });
    const arch = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 5.4), st);
    arch.position.y = 2.6;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 6.0), st);
    cap.position.y = 5.35;
    const portal = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 3.6, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x2c2246, emissive: 0x6f3cc2, emissiveIntensity: 0.75 })
    );
    portal.position.y = 1.8;
    dg.add(arch, cap, portal);
    for (let i = 0; i < 3; i++) {
      const sock = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({ color: 0x565468, emissive: 0xff4a6a, emissiveIntensity: 0.15 })
      );
      sock.position.set(0.95, 3.8 + (i === 1 ? 0.65 : 0), (i - 1) * 1.4);
      dg.add(sock);
      doorSockets.push(sock);
    }
    worldGroup.add(dg);
  }

  const lanternMeshes = W.LANTERNS.map(l => {
    const g = new THREE.Group();
    const y = hAt(l.x, l.y);
    g.position.set(to3X(l.x), y, to3Z(l.y));
    const iron = new THREE.MeshStandardMaterial({ color: 0x2c2824, roughness: 0.85, flatShading: true });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.5, 8), iron);
    post.position.y = 0.75;
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0x6f7c9e, emissive: 0x9cd2ff, emissiveIntensity: 0.45 });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.38), bulbMat);
    bulb.position.y = 1.65;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.3, 4), iron);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 2.02;
    const guideMat = new THREE.MeshBasicMaterial({ color: 0x9cd2ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
    const guide = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.98, 20), guideMat);
    guide.rotation.x = -Math.PI / 2;
    guide.position.y = 0.06;
    g.add(post, bulb, cap, guide);
    worldGroup.add(g);
    return { l, g, bulbMat, guideMat, guide, wx: l.x, wy: l.y, y };
  });

  function updateWorldProps(t, S, camWx, camWz) {
    let pawDirty = false;
    for (let i = 0; i < pawEntries.length; i++) {
      const pe = pawEntries[i];
      if (pe.p.court) {
        const wantScale = S.gateOpen ? 1 : 0.0001;
        dummy.position.set(to3X(pe.p.x), pe.y, to3Z(pe.p.y));
        dummy.rotation.set(0, -pe.p.a, 0);
        dummy.scale.setScalar(wantScale);
        dummy.updateMatrix();
        pawMesh.setMatrixAt(i, dummy.matrix);
        pawDirty = true;
      }
    }
    if (pawDirty) pawMesh.instanceMatrix.needsUpdate = true;

    for (const c of S._chests || []) {
      const entry = chestMap.get(c.id);
      if (!entry) continue;
      entry.group.visible = !c.gold || S._goldOk;
      // A chest found already open (a loaded save) skips the opening.
      if (!entry.seen) { entry.seen = true; if (c.open) entry.openAt = -99; }
      if (c.open && entry.openAt == null) entry.openAt = t;
      if (!c.open) entry.openAt = null;
      const e = entry, sc = e.sc;
      if (!c.open) {
        // Closed: every few seconds it hops and the lid lifts a crack.
        const ph = (t * 0.36 + c.x * 0.013) % 1;
        const hop = ph < 0.16 ? Math.sin((ph / 0.16) * Math.PI) : 0;
        const wig = ph < 0.16 ? Math.sin((ph / 0.16) * Math.PI * 4) * 0.05 : 0;
        e.body.position.y = hop * 0.16;
        e.body.rotation.z = wig;
        e.body.scale.set(sc * (1 - hop * 0.05), sc * (1 + hop * 0.08), sc * (1 - hop * 0.05));
        e.lidPivot.rotation.x = -hop * 0.22;
        e.inside.visible = hop > 0.05;
        e.glowMat.color.setHex(c.gold ? 0xfff0a0 : 0xffe08a);
        e.beam.visible = false;
      } else {
        const ot = t - e.openAt;
        const u = Math.min(1, Math.max(0, ot / 0.5));
        const c1 = 2.6, back = 1 + (c1 + 1) * (u - 1) ** 3 + c1 * (u - 1) ** 2;
        e.lidPivot.rotation.x = -1.62 * back;
        const pop = ot < 0.45 ? Math.sin((ot / 0.45) * Math.PI) : 0;
        e.body.position.y = pop * 0.22;
        e.body.rotation.z = 0;
        e.body.scale.set(sc * (1 + pop * 0.1), sc * (1 - pop * 0.12 + (ot < 0.12 ? 0 : pop * 0.2)), sc * (1 + pop * 0.1));
        e.inside.visible = true;
        const cool = Math.min(1, Math.max(0, (ot - 2.5) / 3));
        e.glowMat.color.setHex(c.gold ? 0xfff0a0 : 0xffe08a).multiplyScalar(1 - cool * 0.55);
        e.gem.rotation.y = t * 1.6;
        e.gem.position.y = 0.78 + Math.sin(t * 2.2) * 0.04 + Math.min(1, ot * 2) * 0.12;
        const bo = ot < 0 ? 0 : Math.min(1, ot / 0.18) * Math.max(0, 1 - ot / 2.2);
        e.beam.visible = bo > 0.01;
        e.beamMat.opacity = bo * 0.5;
        e.beam.rotation.y = t * 0.8;
        e.beam.scale.set(1 + Math.sin(t * 9) * 0.04, 0.6 + Math.min(1, ot / 0.3) * 0.4, 1 + Math.sin(t * 9) * 0.04);
      }
      if (entry.aura) {
        entry.aura.visible = !c.open && S._goldOk;
        const p = 0.9 + Math.sin(t * 3 + c.x) * 0.14;
        entry.aura.scale.set(p, p, 1);
        entry.motes.visible = !c.open && S._goldOk;
        entry.motes.rotation.y = t * 0.9;
        entry.motes.children.forEach((mo, k) => { mo.position.y = 0.75 + Math.sin(t * 2 + k * 1.6) * 0.3; mo.rotation.y = t * 3; });
      }
    }

    for (const m of W.MEMS) {
      const entry = memMap.get(m.id);
      if (!entry) continue;
      entry.group.visible = !S.mems.includes(m.id);
      if (entry.group.visible) {
        entry.group.position.y = entry.baseY + Math.sin(t * 2.4 + m.x) * 0.14;
        entry.group.rotation.y = t * 1.4;
        entry.halo.rotation.z = t * 1.8;
      }
    }

    if (logMesh) logMesh.visible = !S.logGone;
    if (gateMesh) gateMesh.visible = !S.gateOpen;

    if (portalGroup) {
      portalGroup.visible = S.portal > 0.01;
      portalGroup.scale.setScalar(Math.max(0.01, S.portal));
      portalGroup.rotation.z = t * 1.6;
    }

    doorSockets.forEach((sock, i) => {
      const lit = i < (S.stones || 0);
      sock.material.emissiveIntensity = lit ? 1.4 + Math.sin(t * 3 + i) * 0.3 : 0;
      sock.material.color.setHex(lit ? 0xff4a6a : 0x3a3a46);
    });

    if (cabinSmoke) {
      const pos = cabinSmoke.geometry.attributes.position;
      const life = cabinSmoke.userData.life;
      const { ox, oy, oz } = cabinSmoke.userData;
      for (let i = 0; i < life.length; i++) {
        life[i] = (life[i] + 0.004) % 1;
        const l = life[i];
        pos.setXYZ(i, ox + Math.sin(t * 1.2 + i) * 0.25 + l * 0.6, oy + l * 3.8, oz + Math.cos(t * 1.1 + i) * 0.25);
      }
      pos.needsUpdate = true;
    }

    const lights = [];
    for (const bl of bridgeLanterns) {
      const dx = to3X(bl.wx) - camWx, dz = to3Z(bl.wy) - camWz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 36 * 36) {
        lights.push({ d2, x: to3X(bl.wx), y: bl.y, z: to3Z(bl.wy), color: 0xffa840, intensity: 1.8, distance: 16 });
      }
    }
    for (const cv of campVisuals) {
      const hide = S.ch === 1 && cv.camp.i === 6 && !S.gateOpen;
      cv.group.visible = !hide;
      if (hide) continue;
      const fk = t * 10 + cv.camp.i;
      const active = cv.camp.i === S.cp;
      cv.fOut.scale.set(1, 0.85 + Math.sin(fk) * 0.22, 1);
      cv.fIn.scale.set(1, 0.85 + Math.cos(fk * 1.3) * 0.2, 1);
      cv.glowRing.material.opacity = active ? 0.28 : 0.14;
      const dx = to3X(cv.wx) - camWx, dz = to3Z(cv.wy) - camWz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 36 * 36) {
        lights.push({
          d2, x: to3X(cv.wx), y: cv.y + 1.2, z: to3Z(cv.wy),
          color: 0xff9b3d, intensity: (active ? 2.5 : 1.55) + Math.sin(fk * 1.5) * 0.25, distance: 16
        });
      }
    }
    for (const lm of lanternMeshes) {
      lm.bulbMat.emissiveIntensity = lm.l.lit ? 1.8 : 0.45 + Math.sin(t * 4 + lm.wx) * 0.15;
      lm.bulbMat.emissive.setHex(lm.l.lit ? 0xffc85a : 0x9cd2ff);
      lm.bulbMat.color.setHex(lm.l.lit ? 0xffd27a : 0x7689ad);
      lm.guideMat.color.setHex(lm.l.lit ? 0xffd27a : 0x9cd2ff);
      lm.guideMat.opacity = lm.l.lit ? 0.52 : 0.28 + Math.sin(t * 4 + lm.wx) * 0.14;
      const gp = lm.l.lit ? 1.05 : 0.92 + Math.sin(t * 4 + lm.wx) * 0.1;
      lm.guide.scale.set(gp, gp, 1);
      if (lm.l.lit) {
        const dx = to3X(lm.wx) - camWx, dz = to3Z(lm.wy) - camWz;
        const d2 = dx * dx + dz * dz;
        if (d2 < 36 * 36) {
          lights.push({ d2, x: to3X(lm.wx), y: lm.y + 1.7, z: to3Z(lm.wy), color: 0xffcf70, intensity: 2.6 + Math.sin(t * 7 + lm.wx) * 0.2, distance: 18 });
        }
      }
    }

    if (W.DOOR) {
      const dx = to3X(W.DOOR.x) - camWx, dz = to3Z(W.DOOR.y) - camWz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 38 * 38) {
        lights.push({ d2, x: to3X(W.DOOR.x) + 1.5, y: hAt(W.DOOR.x, W.DOOR.y) + 2.4, z: to3Z(W.DOOR.y), color: 0xb48cff, intensity: 2.2, distance: 18 });
      }
    }

    extra.update(t, S, camWx, camWz, lights);
    lights.sort((a, b) => a.d2 - b.d2);
    return lights.slice(0, 4);
  }

  const extra = buildExtraProps(r3d, W);

  // ---------- Clearings ----------
  // A summon needs a stage: trees on the spot, and between it and the camera,
  // shrink into the ground for as long as it lasts (k: 0 = forest as it was, 1 = cleared).
  const treeMeshes = worldGroup.children.filter(o => o.isInstancedMesh && o.userData.tree);
  const clrM = new THREE.Matrix4(), clrS = new THREE.Vector3();
  let clearSet = null, clearKey = '';
  function restoreClearing() {
    if (!clearSet) return;
    for (const e of clearSet) { e.im.setMatrixAt(e.i, e.m); e.im.instanceMatrix.needsUpdate = true; }
    clearSet = null;
    clearKey = '';
  }
  function setClearing(cx, cz, camX, camZ, k) {
    const key = k > 0 ? cx.toFixed(2) + ',' + cz.toFixed(2) : '';
    if (key !== clearKey) restoreClearing();
    if (k <= 0) return;
    if (!clearSet) {
      clearSet = [];
      clearKey = key;
      for (const im of treeMeshes) {
        for (let i = 0; i < im.count; i++) {
          im.getMatrixAt(i, clrM);
          const vx = clrM.elements[12] - cx, vz = clrM.elements[14] - cz;
          const along = vx * camX + vz * camZ;
          const perp = Math.abs(vx * camZ - vz * camX);
          if (vx * vx + vz * vz < 6.2 * 6.2 || (along > -3 && along < 9 && perp < 5.2)) clearSet.push({ im, i, m: clrM.clone() });
        }
      }
    }
    const sc = Math.max(0.001, 1 - k);
    for (const e of clearSet) {
      clrM.copy(e.m).scale(clrS.set(sc, sc, sc));
      e.im.setMatrixAt(e.i, clrM);
      e.im.instanceMatrix.needsUpdate = true;
    }
  }

  return { updateWorldProps, signEntries, setClearing };
}
