// Every character in the game, built from a handful of flat-shaded shapes.
import { SPECIES23, PAL23, buildSpecies23 } from './creatures23.js';
// Rule of the style: one clear silhouette, three or four colours, one thing that glows.

export const PEOPLE = {
  mom:   { id: 'mom',   name: 'Mom',   skin: '#f6d3bc', hair: '#dc4e24', hairHi: '#f47a40', hairLo: '#9e2e12', eyeCol: '#3f8a66', style: 'pony',  scrunchie: '#2fb5a8', top: '#f4eee2', stripes: '#3d4f86', waist: 0.88, pants: '#3d4f76', item: 'wand',    col: '#e2552a', cloak: '#2f8f7c' },
  dad:   { id: 'dad',   name: 'Dad',   skin: '#f2c9aa', hair: '#5a3a26', hairHi: '#7c5438', hairLo: '#3a2212', eyeCol: '#5a3e2a', style: 'poofy', top: '#2f7fc0', hood: true, hoodCol: '#1f5f98', waist: 1.04, pants: '#3c4660', item: 'staff',   col: '#2f7fc0', cloak: '#4a5484', scale: 1.06, wide: 1.06 },
  kid:   { id: 'kid',   name: 'Soren', skin: '#f8d6c0', hair: '#a07244', hairHi: '#c4965e', hairLo: '#6c4b2c', eyeCol: '#3d6fa8', style: 'kid',   top: '#2c4a9a', collar: '#4fae6c', waist: 0.94, pants: '#34446c', freckles: true, item: 'sword',   col: '#e0a020', cloak: '#c0503c', scale: 0.84 },
  mark:  { id: 'mark',  name: 'Mark',  skin: '#f2c9aa', hair: '#b08e5e', hairHi: '#d0ae7e', hairLo: '#785a38', eyeCol: '#487a5c', style: 'side',  glasses: 'round', top: '#3f8f6a', pants: '#b8a680', item: 'scalpel', col: '#3fa37a' },
  scott: { id: 'scott', name: 'Scott', skin: '#f0c5a4', hair: '#4e3222', hairHi: '#6e4a34', hairLo: '#2c1a10', eyeCol: '#4a3a30', style: 'poofy', beard: '#4e3222', top: '#a9c89a', pants: '#6a7a8e', item: 'gavel', scale: 1.08, col: '#6a8a5a' },
  sean:  { id: 'sean',  name: 'Sean',  skin: '#f2c9aa', hair: '#8e745c', hairHi: '#a88e74', hairLo: '#5e4a38', eyeCol: '#50688a', style: 'bald',  glasses: 'round', mustache: '#8e6e4e', top: '#35363c', pants: '#2c3c60', item: 'knife', col: '#5a5a7a' },
  etan:  { id: 'etan',  name: 'Etan',  skin: '#eec19e', hair: '#3c2c24', hairHi: '#584236', hairLo: '#221610', eyeCol: '#46342a', style: 'buzz',  glasses: 'rect',  beard: '#3c2c24', beret: '#a8303e', apron: true, top: '#55565c', pants: '#2c2c36', item: 'ladle', col: '#8a2a3a' }
};

export const OUTFITS = [
  { name: 'Adventure cloaks' },
  { name: 'Leaf Cloaks', top: '#6ab858', cape: '#3f8a44' },
  { name: 'Ranger Gear', top: '#9a6a3c', cape: '#2f7a54' },
  { name: 'Golden Armor', top: '#f6c844', cape: '#d6453a', gold: true },
  { name: 'Royal Robes', top: '#7a4ab8', cape: '#c83a3a', gold: true },
  { name: 'Moonlight Cloaks', top: '#6f8fae', cape: '#7a5ab8' },
  { name: 'Snow Parkas', top: '#e8eef6', cape: '#4f8cc0' },
  { name: 'Desert Wraps', top: '#e6c890', cape: '#d0683c' },
  { name: 'City Jackets', top: '#444a58', cape: '#2c303c' }
];

// The names players see. Dark-wood cousins get a "Shadow" prefix in game.js.
export const SPECIES = {
  acorn:  { name: 'Bristle Boar', tip: 'Bristle Boar. It paws the ground, then charges in a straight line. Step aside, then strike.' },
  slime:  { name: 'Bog Toad',     tip: 'Bog Toad. It squashes down, then leaps. Get out of the ring before it lands.' },
  crow:   { name: 'Dusk Crow',    tip: 'Dusk Crow. It circles, climbs, then dives. After a dive it sits dazed on the ground.' },
  beetle: { name: 'Horn Beetle',  tip: 'Horn Beetle. Its shell shrugs off hits from the front. A third-swing finisher flips it over.' },
  ...SPECIES23
};

const TAU = Math.PI * 2;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = t => t * t * (3 - 2 * t);
const easeOut = t => 1 - (1 - t) * (1 - t);

let _starTex = null;
function starTexture(THREE) {
  if (_starTex) return _starTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#fff';
  for (const [rx, ry] of [[30, 2.2], [2.2, 30]]) { c.beginPath(); c.ellipse(32, 32, rx, ry, 0, 0, TAU); c.fill(); }
  _starTex = new THREE.CanvasTexture(cv);
  return _starTex;
}

export function kit(THREE) {
  const flat = (color, o = {}) => new THREE.MeshStandardMaterial({
    color, roughness: 1, metalness: 0, flatShading: true,
    emissive: o.em ?? 0x000000, emissiveIntensity: o.ei ?? 0,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: o.alpha != null, opacity: o.alpha ?? 1
  });
  const lit = color => new THREE.MeshBasicMaterial({ color });
  const m = (geo, mat, x = 0, y = 0, z = 0) => {
    const k = new THREE.Mesh(geo, mat);
    k.position.set(x, y, z);
    const unlit = mat.isMeshBasicMaterial;
    k.castShadow = !unlit;
    k.receiveShadow = !unlit;
    if (unlit) { k.userData.castShadow = false; k.userData.receiveShadow = false; }
    return k;
  };
  const G = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
  const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cone = (r, h, s = 5) => new THREE.ConeGeometry(r, h, s);
  const cyl = (rt, rb, h, s = 6, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
  const disc = (r, color, opacity) => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    d.rotation.x = -Math.PI / 2;
    d.position.y = 0.035;
    d.userData.castShadow = false; d.userData.receiveShadow = false;
    return d;
  };
  const ring = (r0, r1, color, opacity) => {
    const d = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
    d.rotation.x = -Math.PI / 2;
    d.position.y = 0.05;
    d.userData.castShadow = false; d.userData.receiveShadow = false;
    return d;
  };
  const glint = (color = 0xffffff) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(THREE), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    s.visible = false;
    return s;
  };
  return { flat, lit, m, G, ico, box, cone, cyl, disc, ring, glint };
}

export function turnToward(obj, target, rate = 0.3) {
  let df = target - obj.rotation.y;
  while (df > Math.PI) df -= TAU;
  while (df < -Math.PI) df += TAU;
  obj.rotation.y += df * rate;
}

// ---------------------------------------------------------------- weapons
function buildWeapon(THREE, K, item) {
  const { flat, lit, m, G, ico, box, cone, cyl } = K;
  const g = G();
  g.userData.rest = -0.5;
  const wood = flat(0x8a5a36), steel = flat(0xe6ecf6, { em: 0xa8c0ff, ei: 0.25 }), gold = flat(0xf6c844, { em: 0x8a5a00, ei: 0.3 });
  const alongZ = mesh => { mesh.rotation.x = Math.PI / 2; return mesh; };
  if (item === 'wand') {
    g.add(alongZ(m(cyl(0.018, 0.024, 0.36, 5), wood, 0, 0, 0.14)));
    const tip = m(new THREE.OctahedronGeometry(0.085, 0), lit(0xfff2a0), 0, 0, 0.36);
    const halo = K.glint(0xffd060); halo.visible = true; halo.scale.set(0.3, 0.3, 1); halo.position.set(0, 0, 0.36);
    g.add(tip, halo);
    g.userData.tip = tip;
    g.userData.rest = -0.75;
  } else if (item === 'staff') {
    g.add(alongZ(m(cyl(0.026, 0.03, 1.2, 5), wood, 0, 0, 0.18)));
    g.add(alongZ(m(new THREE.TorusGeometry(0.085, 0.022, 4, 7, Math.PI * 1.5), wood, 0, 0, 0.82)));
    const tip = m(new THREE.OctahedronGeometry(0.075, 0), lit(0xa8e8ff), 0, 0, 0.82);
    const halo = K.glint(0x70c8ff); halo.visible = true; halo.scale.set(0.32, 0.32, 1); halo.position.set(0, 0, 0.82);
    g.add(tip, halo);
    g.userData.tip = tip;
    g.userData.rest = -Math.PI / 2;
  } else if (item === 'sword' || item === 'toysword') {
    const toy = item === 'toysword';
    const blade = toy ? flat(0xc49a62) : steel;
    g.add(alongZ(m(cyl(0.022, 0.022, 0.12, 5), toy ? wood : flat(0x5a3a6a), 0, 0, 0)));
    g.add(m(box(0.2, 0.035, 0.04), toy ? wood : gold, 0, 0, 0.07));
    g.add(m(box(0.065, 0.022, toy ? 0.34 : 0.46), blade, 0, 0, toy ? 0.26 : 0.32));
    const pt = alongZ(m(cone(0.036, 0.09, 4), blade, 0, 0, toy ? 0.47 : 0.59));
    pt.scale.z = 0.35;
    g.add(pt);
    if (!toy) g.add(m(ico(0.032), gold, 0, 0, -0.075));
    g.userData.rest = -0.55;
  } else if (item === 'scalpel' || item === 'knife') {
    g.add(alongZ(m(cyl(0.018, 0.02, 0.14, 5), item === 'knife' ? flat(0x2c2c36) : flat(0xb8c0cc), 0, 0, 0.02)));
    g.add(m(box(0.04, 0.014, item === 'knife' ? 0.26 : 0.14), steel, 0, 0, item === 'knife' ? 0.22 : 0.16));
  } else if (item === 'gavel') {
    g.add(alongZ(m(cyl(0.02, 0.024, 0.42, 5), wood, 0, 0, 0.16)));
    g.add(m(box(0.26, 0.13, 0.13), flat(0x6a4226), 0, 0, 0.38));
    g.add(m(box(0.28, 0.05, 0.05), gold, 0, 0, 0.38));
  } else if (item === 'ladle') {
    g.add(alongZ(m(cyl(0.016, 0.018, 0.44, 5), flat(0xb8c0cc), 0, 0, 0.18)));
    g.add(m(new THREE.SphereGeometry(0.075, 6, 4, 0, TAU, Math.PI / 2, Math.PI / 2), flat(0xb8c0cc, { double: true }), 0, 0.02, 0.44));
  } else if (item === 'hanger') {
    const wire = flat(0xc8ccd8);
    const a = m(box(0.36, 0.018, 0.018), wire, 0, 0, 0.16);
    const b = m(box(0.21, 0.018, 0.018), wire, -0.09, 0, 0.24); b.rotation.y = 0.75;
    const c = m(box(0.21, 0.018, 0.018), wire, 0.09, 0, 0.24); c.rotation.y = -0.75;
    g.add(a, b, c, alongZ(m(cyl(0.012, 0.012, 0.1, 4), wire, 0, 0, 0.36)));
  } else if (item === 'broom') {
    g.add(alongZ(m(cyl(0.022, 0.022, 1.1, 5), wood, 0, 0, 0.2)));
    g.add(alongZ(m(cyl(0.05, 0.13, 0.26, 6), flat(0xe6c46a), 0, 0, -0.46)));
    g.userData.rest = -Math.PI / 2;
  }
  return g;
}

// ---------------------------------------------------------------- people
// People are the one place the style bends: bodies and hair stay faceted, but each
// head is smooth with a painted face, so you can tell at a glance who is who.
function stripeTexture(THREE, base, stripe) {
  const cv = document.createElement('canvas');
  cv.width = 8; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = base; c.fillRect(0, 0, 8, 128);
  c.fillStyle = stripe;
  for (let y = 6; y < 128; y += 21) c.fillRect(0, y, 8, 9);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function faceTexture(THREE, p) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = p.skin;
  c.fillRect(0, 0, 512, 256);
  const cx = 256, eyeY = 126, sp = 30;
  const kid = p.id === 'kid', mom = p.id === 'mom';
  const el = (x, y, rx, ry, a0 = 0, a1 = TAU) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, a0, a1); };

  // Cheeks
  c.fillStyle = mom || kid ? 'rgba(232,110,100,0.42)' : 'rgba(214,118,98,0.26)';
  for (const d of [-1, 1]) { el(cx + d * 46, 151, 15, 9); c.fill(); }

  const rx = kid ? 14 : 12.5, ry = kid ? 15 : mom ? 14 : 13;
  const browY = eyeY - ry - 9;
  c.lineCap = 'round';
  for (const d of [-1, 1]) {
    const ex = cx + d * sp;
    c.fillStyle = '#fffdf8'; el(ex, eyeY, rx, ry); c.fill();
    c.fillStyle = p.eyeCol || '#4a6858'; el(ex, eyeY + 1, ry * 0.74, ry * 0.74); c.fill();
    c.fillStyle = '#1c1622'; el(ex, eyeY + 1, ry * 0.42, ry * 0.42); c.fill();
    c.fillStyle = '#ffffff'; el(ex - 3.6, eyeY - 3.8, 3.3, 3.3); c.fill();
    // Lash line
    c.strokeStyle = '#2a1a1c';
    c.lineWidth = mom ? 4.6 : 3.4;
    el(ex, eyeY, rx + 0.5, ry + 0.5, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    if (mom) {
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(ex + d * (rx - 1), eyeY - 5); c.lineTo(ex + d * (rx + 6), eyeY - 10); c.stroke();
    }
    // Brow, in the person's own hair colour
    c.strokeStyle = p.hairLo || p.hair;
    c.lineWidth = mom ? 4.2 : kid ? 5 : 6.4;
    c.beginPath();
    c.moveTo(ex - d * 13, browY + 3);
    c.quadraticCurveTo(ex, browY - (mom ? 4 : 2), ex + d * 14, browY + 1.5);
    c.stroke();
  }

  if (p.freckles) {
    c.fillStyle = 'rgba(170,92,52,0.7)';
    for (const [fx, fy] of [[-38, 146], [-30, 151], [-44, 153], [-24, 145], [38, 146], [30, 151], [44, 153], [24, 145], [-6, 146], [6, 147]]) {
      el(cx + fx, fy, 2.1, 2.1); c.fill();
    }
  }

  // Smile
  c.strokeStyle = mom ? '#b8504a' : '#93463c';
  c.lineWidth = 3.8;
  const sw = kid ? 18 : 15;
  c.beginPath();
  c.moveTo(cx - sw, 162);
  c.quadraticCurveTo(cx, 162 + (kid ? 15 : 10), cx + sw, 162);
  c.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

function torsoGeometry(THREE, w) {
  const pts = [
    [0.001, 0.45], [0.185 * (0.5 + 0.5 * w), 0.46], [0.19 * (0.5 + 0.5 * w), 0.52], [0.16 * w, 0.61],
    [0.18 * w, 0.72], [0.208, 0.84], [0.21, 0.92], [0.155, 0.975], [0.068, 0.998], [0.001, 0.998]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 9);
  geo.scale(1.04, 1, 0.74);
  return geo;
}

function headGeometry(THREE) {
  const geo = new THREE.SphereGeometry(0.21, 28, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i) * 1.06, z = pos.getZ(i);
    if (y < -0.04) {
      const k = Math.min(1, (-y - 0.04) / 0.19);
      x *= 1 - 0.16 * k;
      z *= 1 - 0.08 * k;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.rotateY(-Math.PI / 2); // the middle of the face texture looks straight ahead (+Z)
  geo.computeVertexNormals();
  return geo;
}

export function createPersonRig(THREE, p, itemOverride = null, opts = {}) {
  const K = kit(THREE);
  const { flat, lit, m, G, ico, box, cone, cyl } = K;
  const s = (p.scale || 1) * (opts.plain ? 1 : 1.08);
  const wide = p.wide || 1;
  const waist = p.waist || 1;
  const root = G();

  root.add(K.disc(0.34 * s, 0x1a1238, 0.2));
  const leadRing = K.ring(0.46 * s, 0.52 * s, 0xffe08a, 0.9);
  const leadRing2 = K.ring(0.36 * s, 0.38 * s, 0xffffff, 0.5);
  leadRing.visible = leadRing2.visible = false;
  root.add(leadRing, leadRing2);
  const revRing = K.ring(0.56, 0.66, 0xff8fb0, 0.9);
  revRing.visible = false;
  root.add(revRing);

  const bodyPivot = G();
  bodyPivot.scale.setScalar(s);
  root.add(bodyPivot);
  const tilt = G(0, 0.55, 0);
  bodyPivot.add(tilt);
  const core = G(0, -0.55, 0);
  tilt.add(core);

  const skin = flat(p.skin), pants = flat(p.pants), shoe = flat(p.shoe || 0x4a3428);
  const hairM = flat(p.hair), hairHi = flat(p.hairHi || p.hair);
  const stripeTex = p.stripes ? stripeTexture(THREE, p.top, p.stripes) : null;
  const topMat = flat(stripeTex ? 0xffffff : p.top);
  topMat.map = stripeTex;
  const capeMat = flat(p.cloak || p.top, { double: true });
  const headMat = new THREE.MeshStandardMaterial({ map: faceTexture(THREE, p), roughness: 1, metalness: 0 });

  // Legs: hip, knee, shoe
  const thighGeo = cyl(0.076, 0.06, 0.23, 6); thighGeo.translate(0, -0.115, 0);
  const shinGeo = cyl(0.058, 0.05, 0.22, 6); shinGeo.translate(0, -0.11, 0);
  const mkLeg = x => {
    const hip = G(x, 0.47, 0);
    const knee = G(0, -0.21, 0);
    knee.add(m(shinGeo, pants), m(box(0.115, 0.075, 0.21), shoe, 0, -0.235, 0.036));
    hip.add(m(thighGeo, pants), knee);
    core.add(hip);
    return { hip, knee };
  };
  const legL = mkLeg(0.095), legR = mkLeg(-0.095);
  const pelvis = m(cyl(0.168 * waist, 0.178 * waist, 0.1, 8), pants, 0, 0.47, 0);
  pelvis.scale.set(1.02, 1, 0.74);
  core.add(pelvis);

  // Upper body twists as one piece for sword sweeps.
  const upper = G();
  core.add(upper);
  const torso = m(torsoGeometry(THREE, waist), topMat);
  torso.scale.x = wide;
  upper.add(torso);
  const extras = [];
  if (p.collar) {
    const col = m(cyl(0.118, 0.165, 0.09, 8), flat(p.collar), 0, 0.965, 0); col.scale.z = 0.78;
    const strap = m(new THREE.TorusGeometry(0.21, 0.017, 4, 10), flat(0x7a5230), 0, 0.72, 0);
    strap.scale.set(0.95, 1.45, 0.74); strap.rotation.z = 0.65;
    extras.push(col, strap);
  }
  if (p.hood) {
    const hd = m(ico(0.15, 0), flat(p.hoodCol || p.top), 0, 0.97, -0.13); hd.scale.set(1.3, 0.7, 0.9);
    extras.push(hd);
    for (const x of [-0.045, 0.045]) extras.push(m(cyl(0.009, 0.009, 0.16, 4), flat(0xf0ece2), x, 0.86, 0.152));
  }
  if (p.apron) {
    extras.push(m(box(0.3, 0.44, 0.04), flat(0xf4f0e6), 0, 0.66, 0.145));
    extras.push(m(box(0.2, 0.03, 0.045), flat(0xd8d2c4), 0, 0.72, 0.147));
  }
  extras.forEach(e => upper.add(e));

  // Cape: a mantle on the shoulders and half a cone hanging from it.
  const capeGroup = G();
  const mantle = m(cyl(0.15, 0.25 * wide, 0.12, 7), capeMat, 0, 0.93, -0.02); mantle.scale.z = 0.8;
  const capePivot = G(0, 0.95, -0.05);
  const cape = m(new THREE.CylinderGeometry(0.17 * wide, 0.33 * wide, 0.6, 6, 1, true, Math.PI * 0.5, Math.PI), capeMat, 0, -0.3, 0);
  cape.scale.z = 0.85;
  capePivot.add(cape);
  capeGroup.add(mantle, capePivot);
  upper.add(capeGroup);

  // Arms: shoulder cap, sleeve, hand
  const armGeo = cyl(0.056, 0.046, 0.32, 6); armGeo.translate(0, -0.15, 0);
  const mkArm = x => {
    const sh = G(x * wide, 0.91, 0);
    sh.rotation.z = x > 0 ? 0.14 : -0.14;
    sh.add(m(ico(0.068, 0), topMat), m(armGeo, topMat), m(ico(0.054, 1), skin, 0, -0.34, 0));
    upper.add(sh);
    return sh;
  };
  const armL = mkArm(0.24), armR = mkArm(-0.24);
  const weaponPivot = G(0, -0.34, 0.02);
  armR.add(weaponPivot);
  const item = itemOverride || p.item;
  const weapon = buildWeapon(THREE, K, item === 'none' ? null : item);
  weaponPivot.add(weapon);
  weaponPivot.rotation.x = weapon.userData.rest;
  const phone = m(box(0.09, 0.15, 0.02), lit(0xbfe2ff), 0, -0.37, 0.05);
  phone.visible = false;
  armR.add(phone);

  // Neck and head. Everything on the head is built at one size, then the whole
  // head is scaled up a little so faces read from the game camera.
  upper.add(m(cyl(0.058, 0.07, 0.14, 6), skin, 0, 1.03, 0));
  const head = G(0, 1.27, 0);
  upper.add(head);
  const hs = G();
  hs.scale.setScalar(1.25);
  head.add(hs);
  hs.add(m(headGeometry(THREE), headMat));
  const nose = m(new THREE.SphereGeometry(0.021, 8, 6), new THREE.MeshStandardMaterial({ color: p.skin, roughness: 1 }), 0, -0.03, 0.212);
  nose.scale.set(1.15, 0.85, 1.05);
  hs.add(nose);
  for (const sx of [-1, 1]) {
    const ear = m(ico(0.042, 1), skin, sx * 0.203, -0.01, -0.015);
    ear.scale.set(0.55, 1.05, 0.82);
    hs.add(ear);
  }

  const lock = (pts, r, mat) => m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], q[2]))), 6, r, 5, false), mat);
  const capBase = (to, tiltX, r = 0.224) => {
    const c = m(new THREE.SphereGeometry(r, 10, 5, 0, TAU, 0, Math.PI * to), hairM);
    c.scale.set(1.02, 1.06, 1.02);
    c.rotation.x = tiltX;
    hs.add(c);
    return c;
  };
  let ponyPivot = null;
  if (p.style === 'pony') {
    // Parted red hair framing the face, and a high ponytail in a teal scrunchie.
    capBase(0.54, -0.58);
    hs.add(
      lock([[-0.04, 0.218, 0.08], [-0.14, 0.175, 0.155], [-0.208, 0.06, 0.09], [-0.2, -0.08, 0.03]], 0.05, hairHi),
      lock([[-0.03, 0.218, 0.08], [0.1, 0.18, 0.165], [0.205, 0.065, 0.09], [0.2, -0.08, 0.03]], 0.05, hairHi)
    );
    const scr = m(new THREE.TorusGeometry(0.062, 0.026, 4, 8), flat(p.scrunchie || 0x2fb5a8), 0, 0.175, -0.175);
    scr.rotation.x = -0.8;
    hs.add(scr);
    ponyPivot = G(0, 0.175, -0.18);
    ponyPivot.add(
      lock([[0, 0, 0], [0, 0.06, -0.09], [0.01, -0.05, -0.2], [0, -0.24, -0.22], [0, -0.4, -0.15]], 0.072, hairM),
      lock([[0.03, 0.02, -0.04], [0.06, -0.06, -0.19], [0.03, -0.3, -0.2]], 0.044, hairHi)
    );
    hs.add(ponyPivot);
  } else if (p.style === 'poofy') {
    capBase(0.52, -0.62);
    const puffs = [
      [0, 0.26, 0.02, 0.1, 1], [-0.09, 0.24, 0.05, 0.086, 0], [0.09, 0.245, 0.04, 0.088, 1],
      [-0.045, 0.218, 0.13, 0.075, 1], [0.05, 0.214, 0.125, 0.077, 0], [-0.15, 0.188, 0.06, 0.072, 0],
      [0.15, 0.188, 0.06, 0.072, 1], [-0.19, 0.11, 0, 0.068, 0], [0.19, 0.11, 0, 0.068, 1],
      [0, 0.235, -0.09, 0.096, 0], [-0.115, 0.195, -0.12, 0.084, 1], [0.115, 0.195, -0.12, 0.084, 0],
      [0, 0.13, -0.18, 0.09, 0], [-0.115, 0.09, -0.17, 0.076, 0], [0.115, 0.09, -0.17, 0.076, 1]
    ];
    puffs.forEach(([x, y, z, r, hi], i) => {
      const pf = m(ico(r, 0), hi ? hairHi : hairM, x, y, z);
      pf.rotation.set(i * 1.3, i * 2.1, i * 0.7);
      hs.add(pf);
    });
  } else if (p.style === 'kid') {
    // Tousled side-swept crest with two cowlicks.
    capBase(0.5, -0.66);
    hs.add(
      lock([[-0.09, 0.21, 0.08], [0.01, 0.188, 0.168], [0.13, 0.158, 0.13], [0.195, 0.09, 0.03]], 0.047, hairHi),
      lock([[-0.05, 0.242, 0.02], [0.06, 0.218, 0.11], [0.155, 0.172, 0.07]], 0.045, hairM)
    );
    const c1 = m(cone(0.052, 0.14, 5), hairHi, -0.04, 0.265, -0.02); c1.rotation.set(-0.35, 0, 0.45);
    const c2 = m(cone(0.044, 0.12, 5), hairM, 0.045, 0.26, -0.04); c2.rotation.set(-0.4, 0, -0.35);
    hs.add(c1, c2);
  } else if (p.style === 'side') {
    capBase(0.5, -0.62);
    hs.add(
      lock([[-0.12, 0.2, 0.09], [-0.02, 0.2, 0.165], [0.11, 0.165, 0.14], [0.19, 0.08, 0.04]], 0.046, hairHi),
      lock([[-0.14, 0.17, 0.1], [-0.19, 0.09, 0.05], [-0.19, 0, -0.04]], 0.036, hairM)
    );
  } else if (p.style === 'buzz') {
    capBase(0.5, -0.62, 0.219);
  } else if (p.style === 'bald') {
    const fr = m(new THREE.CylinderGeometry(0.212, 0.214, 0.1, 8, 1, true, Math.PI * 0.58, Math.PI * 0.84), flat(p.hair, { double: true }), 0, 0.005, -0.02);
    hs.add(fr);
  }
  if (p.beret) {
    const br = m(cyl(0.255, 0.2, 0.09, 8), flat(p.beret), -0.02, 0.215, -0.02); br.rotation.z = 0.18;
    hs.add(br, m(ico(0.028, 0), flat(p.beret), -0.04, 0.275, -0.02));
  }
  if (p.beard) {
    const bd = m(new THREE.SphereGeometry(0.206, 9, 5, 0, TAU, Math.PI * 0.6, Math.PI * 0.32), flat(p.beard), 0, -0.035, 0.028);
    hs.add(bd);
  }
  if (p.mustache) {
    const ms = m(box(0.13, 0.032, 0.04), flat(p.mustache), 0, -0.066, 0.206);
    hs.add(ms);
  }
  if (p.glasses) {
    const gm = flat(0x2a2230);
    for (const sx of [-1, 1]) {
      const rim = p.glasses === 'round'
        ? m(new THREE.TorusGeometry(0.047, 0.008, 4, 10), gm, sx * 0.077, 0.012, 0.204)
        : m(new THREE.TorusGeometry(0.052, 0.008, 4, 4), gm, sx * 0.077, 0.012, 0.204);
      if (p.glasses !== 'round') { rim.rotation.z = Math.PI / 4; rim.scale.set(1, 1, 1); }
      rim.rotation.y = sx * 0.34;
      hs.add(rim);
      hs.add(m(box(0.09, 0.01, 0.01), gm, sx * 0.165, 0.016, 0.13).rotateY(sx * 1.1));
    }
    hs.add(m(box(0.05, 0.01, 0.01), gm, 0, 0.018, 0.216));
  }
  const crown = G(0, 0.215, 0);
  const goldM = flat(0xf6c844, { em: 0x8a5a00, ei: 0.35 });
  crown.add(m(cyl(0.13, 0.122, 0.06, 6), goldM));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; crown.add(m(cone(0.03, 0.075, 4), goldM, Math.cos(a) * 0.122, 0.06, Math.sin(a) * 0.122)); }
  crown.visible = false;
  hs.add(crown);

  const bubble = m(ico(0.92, 1), flat(0x8be068, { alpha: 0.4 }), 0, 0.8, 0);
  bubble.visible = false;
  bubble.castShadow = false; bubble.userData.castShadow = false;
  root.add(bubble);

  let lastOutfit = -1;
  function applyOutfit(idx) {
    if (idx === lastOutfit) return;
    lastOutfit = idx;
    const of = OUTFITS[idx] || OUTFITS[0];
    const own = idx === 0 || !of.top;
    topMat.map = own ? stripeTex : null;
    topMat.color.set(own ? (stripeTex ? '#ffffff' : p.top) : of.top);
    topMat.needsUpdate = true;
    extras.forEach(e => (e.visible = idx === 0));
    const capeCol = opts.plain && idx === 0 ? null : (of.cape || (idx === 0 ? p.cloak : null));
    capeGroup.visible = !!capeCol;
    if (capeCol) capeMat.color.set(capeCol);
    crown.visible = !!of.gold;
  }

  function update(h, isLead, outfitIdx, hopY = 0, t = 0) {
    applyOutfit(outfitIdx);
    const mv = h.mv || 0;
    const sw = Math.sin(h.w || 0) * mv;
    let armRx = sw * 0.6, armLx = -sw * 0.6, weapX = weapon.userData.rest, twist = 0, lean = mv * 0.1, lift = 0, armRz = -0.14;

    if (h.seated) {
      legL.hip.rotation.x = legR.hip.rotation.x = -1.48;
      legL.knee.rotation.x = legR.knee.rotation.x = 1.44;
    } else {
      legL.hip.rotation.x = sw * 0.75; legR.hip.rotation.x = -sw * 0.75;
      legL.knee.rotation.x = Math.max(0, -sw) * 0.6; legR.knee.rotation.x = Math.max(0, sw) * 0.6;
    }

    const ap = h.atk > 0 ? clamp01(1 - h.atk / (h.atkD || 0.22)) : -1;
    const step = h.combo || 1;
    phone.visible = h.phone > 0;
    weapon.visible = !phone.visible;
    if (phone.visible) {
      armRx = -1.0;
    } else if (ap >= 0) {
      const e = easeOut(ap);
      if (item === 'wand') {
        // Flick the wand up and forward; the third cast lifts off the ground.
        armRx = -2.5 + e * 1.3;
        weapX = 0.9 - e * 0.5;
        lean = -0.1 + e * 0.25;
        if (step === 3) { lift = Math.sin(ap * Math.PI) * 0.22; armLx = -2.2 + e; }
      } else if (step === 3 && item === 'staff') {
        // Overhead slam.
        armRx = -3.0 + e * 2.5; armLx = armRx;
        weapX = 1.2 - e * 0.5;
        lean = -0.2 + e * 0.55;
        lift = Math.sin(clamp01(ap * 1.6) * Math.PI) * 0.2;
      } else if (step === 3) {
        // Spin attack.
        twist = -e * TAU;
        armRx = -1.45; armRz = -0.5; weapX = 1.45;
        lift = Math.sin(ap * Math.PI) * 0.14;
      } else {
        // Side-to-side sweep, alternating direction.
        const dir = step === 2 ? -1 : 1;
        twist = dir * (1.25 - e * 2.5);
        armRx = -1.4; armRz = -0.35; weapX = 1.4;
        lean = 0.16;
      }
    }

    // Held poses for the summon set pieces.
    if (h.pose === 'raise') { armRx = -2.85 + Math.sin(t * 5) * 0.06; weapX = 0.55; lean = -0.14; }
    else if (h.pose === 'slam') { armRx = -0.8; weapX = 1.3; lean = 0.34; }
    else if (h.pose === 'point') { armRx = -1.5; weapX = 1.5; lean = 0.1; }
    else if (h.pose === 'stir') { armRx = -1.1 + Math.sin(t * 6) * 0.2; armRz = -0.2 + Math.cos(t * 6) * 0.24; weapX = 0.3; lean = 0.2; }

    armR.rotation.x = armRx;
    armR.rotation.z = armRz;
    armL.rotation.x = armLx;
    weaponPivot.rotation.x = weapX;
    upper.rotation.y = twist;
    if (weapon.userData.tip) weapon.userData.tip.rotation.z = t * 3.2;
    if (ponyPivot) { ponyPivot.rotation.x = -0.1 + mv * 0.3 + Math.sin(t * 3.1) * 0.05; ponyPivot.rotation.z = sw * 0.16; }
    capePivot.rotation.x = 0.1 + mv * 0.42 + Math.sin(t * 2.3 + s * 7) * 0.05 + (h.roll > 0 ? 0.6 : 0);
    head.rotation.x = Math.sin(t * 1.7 + s * 3) * 0.03 - lean * 0.3;

    // Dodge roll: one forward somersault.
    const roll = h.roll > 0 ? clamp01(h.roll) : 0;
    tilt.rotation.x = lean + (roll > 0 ? easeOut(1 - roll) * TAU : 0);
    const sq = roll > 0 ? 0.82 : 1;
    tilt.scale.set(1, sq, 1);

    bodyPivot.position.y = hopY + lift + Math.abs(Math.cos(h.w || 0)) * 0.06 * mv + (roll > 0 ? Math.sin(roll * Math.PI) * 0.12 : 0);
    if (h.dir) turnToward(bodyPivot, Math.atan2(h.dir[0], h.dir[1]), 0.34);
    else bodyPivot.rotation.y = h.f >= 0 ? Math.PI * 0.25 : -Math.PI * 0.75;

    leadRing.visible = leadRing2.visible = isLead;
    if (isLead) {
      const rp = 1 + Math.sin(t * 3.4) * 0.05;
      leadRing.scale.set(rp, rp, 1);
      leadRing2.rotation.z = t * 0.8;
      leadRing.material.color.setHex(h.focus > 0 ? 0x9ff0ff : 0xffe08a);
    }

    bubble.visible = !!h.trap;
    if (h.trap) bubble.material.color.setHex(h.trap === 'ice' ? 0xb8e2ff : h.trap === 'mute' ? 0x9aa4b8 : h.trap === 'roots' ? 0x7a5a3a : 0x8be068);
    revRing.visible = h.down > 0;
    if (h.down > 0) {
      tilt.rotation.z = 1.4;
      tilt.position.y = 0.22;
      const k = 0.7 + Math.min(1, h.revT || 0) * 0.5;
      revRing.scale.set(k, k, 1);
    } else {
      tilt.rotation.z = 0;
      tilt.position.y = 0.55;
    }
  }

  return { root, bodyPivot, update };
}

// ---------------------------------------------------------------- Esper
// Red merle mini Aussie: copper coat, white ruff and blaze, liver patches, bobtail, one blue eye.
export function createDogRig(THREE) {
  const K = kit(THREE);
  const { flat, lit, m, G, ico, box, cone, cyl } = K;
  const root = G();
  root.add(K.disc(0.3, 0x1a1238, 0.2));
  const pivot = G();
  root.add(pivot);
  const copper = flat(0xc0683e), white = flat(0xfbf6ec), liver = flat(0x7a4a36), cream = flat(0xe8c4a0), blk = lit(0x2a1c24);

  const body = m(ico(0.2, 1), copper, 0, 0.36, 0);
  body.scale.set(0.9, 0.88, 1.6);
  pivot.add(body);
  const ruff = m(ico(0.18, 1), white, 0, 0.33, 0.22);
  ruff.scale.set(0.98, 1.1, 0.85);
  pivot.add(ruff);
  for (const [x, y, z, r, mt] of [[0.1, 0.48, -0.08, 0.1, liver], [-0.12, 0.44, 0.02, 0.09, liver], [0.03, 0.5, -0.22, 0.09, cream], [-0.08, 0.47, -0.2, 0.07, liver], [0.14, 0.38, -0.2, 0.08, cream]]) {
    const pt = m(ico(r, 0), mt, x, y, z);
    pt.scale.y = 0.6;
    pivot.add(pt);
  }

  const head = G(0, 0.58, 0.36);
  pivot.add(head);
  head.add(m(ico(0.155, 1), copper));
  head.add(m(box(0.06, 0.13, 0.12), white, 0, 0.06, 0.1));
  head.add(m(box(0.11, 0.09, 0.15), white, 0, -0.05, 0.16));
  head.add(m(ico(0.03, 0), blk, 0, -0.02, 0.245));
  const eL = m(new THREE.SphereGeometry(0.026, 6, 5), lit(0x6fc4ff), 0.075, 0.03, 0.13);
  const eR = m(new THREE.SphereGeometry(0.026, 6, 5), lit(0x4a2c1c), -0.075, 0.03, 0.13);
  head.add(eL, eR);
  const mkEar = x => {
    const p = G(x, 0.11, -0.02);
    const e = m(cone(0.075, 0.15, 4), liver, 0, 0.05, 0);
    e.scale.z = 0.5;
    const tip = m(cone(0.05, 0.08, 4), copper, x > 0 ? 0.035 : -0.035, 0.1, 0.03);
    tip.rotation.set(1.2, 0, x > 0 ? -0.6 : 0.6);
    tip.scale.z = 0.5;
    p.add(e, tip);
    head.add(p);
    return p;
  };
  const earL = mkEar(0.1), earR = mkEar(-0.1);
  const tongue = m(box(0.045, 0.012, 0.09), flat(0xff8aa0), 0, -0.1, 0.19);
  tongue.rotation.x = 0.5;
  head.add(tongue);
  const collar = m(cyl(0.125, 0.135, 0.04, 7), flat(0x2fb5a8), 0, 0.46, 0.27);
  collar.rotation.x = 0.5;
  pivot.add(collar, m(ico(0.03, 0), flat(0xf6c844, { em: 0x8a5a00, ei: 0.4 }), 0, 0.41, 0.36));

  const mkLeg = (x, z) => {
    const hip = G(x, 0.26, z);
    hip.add(m(box(0.075, 0.16, 0.08), copper, 0, -0.07, 0), m(box(0.078, 0.12, 0.085), white, 0, -0.2, 0.005));
    pivot.add(hip);
    return hip;
  };
  const legs = [mkLeg(0.1, 0.2), mkLeg(-0.1, 0.2), mkLeg(0.1, -0.22), mkLeg(-0.1, -0.22)];
  const tail = G(0, 0.44, -0.32);
  tail.add(m(ico(0.065, 0), copper, 0, 0.02, -0.02));
  pivot.add(tail);

  // Hats from the golden chests: a party hat, a crown, a bobble hat for the snow.
  const hats = {};
  const mkHat = kind => {
    const h = G(0, 0.13, 0.02);
    if (kind === 'party') {
      const c = m(cone(0.07, 0.2, 8), flat(0xff6a9a), 0, 0.09, 0);
      h.add(c, m(ico(0.03, 0), flat(0xffe060), 0, 0.2, 0), m(cyl(0.072, 0.072, 0.02, 8), flat(0x6ac8ff), 0, 0.0, 0));
      h.rotation.z = -0.25;
    } else if (kind === 'crown') {
      h.add(m(cyl(0.08, 0.075, 0.05, 8), flat(0xf6c844, { em: 0x8a5a00, ei: 0.5 })));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; h.add(m(cone(0.022, 0.07, 4), flat(0xf6c844, { em: 0x8a5a00, ei: 0.5 }), Math.cos(a) * 0.065, 0.05, Math.sin(a) * 0.065)); }
      h.add(m(new THREE.OctahedronGeometry(0.02, 0), lit(0xff4a6a), 0, 0.02, 0.08));
    } else {
      h.add(m(new THREE.SphereGeometry(0.1, 8, 5, 0, TAU, 0, Math.PI / 2), flat(0x4a8ae8)), m(cyl(0.1, 0.1, 0.03, 8), flat(0xf6f0e6)), m(ico(0.04, 0), flat(0xf6f0e6), 0, 0.11, 0));
    }
    h.visible = false;
    head.add(h);
    return h;
  };
  function setHat(kind) {
    if (kind && !hats[kind]) hats[kind] = mkHat(kind);
    for (const k in hats) hats[k].visible = k === kind;
  }

  function update(w, moving, hop = 0, t = 0, yaw = 0, alpha = 1) {
    const g = moving ? w * 1.4 : 0;
    const sw = moving ? Math.sin(g) * 0.75 : 0;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw; legs[2].rotation.x = -sw; legs[3].rotation.x = sw;
    tail.rotation.y = Math.sin(t * 16) * 0.7;
    tongue.visible = moving || hop > 0;
    head.rotation.z = Math.sin(t * 2.2) * 0.08;
    head.rotation.x = moving ? -0.08 : Math.sin(t * 1.3) * 0.05;
    earL.rotation.z = -0.35 + (moving ? Math.sin(g * 2) * 0.15 : 0);
    earR.rotation.z = 0.35 - (moving ? Math.sin(g * 2) * 0.15 : 0);
    pivot.position.y = hop * 0.04 + (moving ? Math.abs(Math.sin(g)) * 0.07 : 0);
    pivot.rotation.x = moving ? Math.sin(g) * 0.06 : 0;
    pivot.rotation.y = yaw;
    const sc = Math.max(0.001, alpha);
    pivot.scale.setScalar(0.6 + 0.4 * sc);
    root.visible = alpha > 0.02;
  }
  return { root, update, setHat };
}

// ---------------------------------------------------------------- creatures
const PAL = {
  acorn:  { body: 0xa8603c, belly: 0xd89a6c, dark: 0x5a3426, eye: 0xffd060 },
  slime:  { body: 0x74b84e, belly: 0xeef0b0, dark: 0x4a8a3c, eye: 0xffe060 },
  crow:   { body: 0x2c3358, belly: 0x444e80, dark: 0x1c2040, eye: 0xfff2a0 },
  beetle: { body: 0x2f9aa6, belly: 0x1f6a7a, dark: 0x1c2c3c, eye: 0xffb040 }
};
const PAL_DARK = {
  acorn:  { body: 0x5a4a9a, belly: 0x8a7ac8, dark: 0x2c2458, eye: 0xd8a0ff },
  slime:  { body: 0x7a52b8, belly: 0xd0b8f0, dark: 0x4a2c86, eye: 0xff8ad0 },
  crow:   { body: 0x3c2c7a, belly: 0x5a48a8, dark: 0x1c1444, eye: 0x9af0ff },
  beetle: { body: 0x6a3c9a, belly: 0x44246c, dark: 0x241440, eye: 0xffe070 }
};

export function createEnemyRig(THREE, e) {
  const K = kit(THREE);
  const { flat, lit, m, G, ico, box, cone, cyl } = K;
  const root = G();
  const sc = e.sc || 1;
  const ai = PAL[e.ai] || e.ai === 'lob' ? e.ai : 'slime';
  const isNew = !!PAL23[e.type];
  const P = isNew ? PAL23[e.type] : (e.dark ? PAL_DARK : PAL)[ai];

  const shadow = K.disc(0.42 * sc, 0x1a1238, 0.24);
  root.add(shadow);
  let eliteRing = null;
  if (e.elite) {
    eliteRing = K.ring(0.74 * sc, 0.79 * sc, 0xffd060, 0.6);
    root.add(eliteRing);
  }

  const sizer = G();
  sizer.scale.setScalar(sc);
  root.add(sizer);
  const body = G();
  sizer.add(body);
  const pose = G();
  body.add(pose);

  const tracked = [];
  const tr = mt => { tracked.push(mt); return mt; };
  const bodyM = tr(flat(P.body)), bellyM = tr(flat(P.belly)), darkM = tr(flat(P.dark));
  const eyeM = lit(P.eye);
  const goldM = flat(0xf6c844, { em: 0x8a5a00, ei: 0.4 });
  const ivory = flat(0xfff4dc);
  const glint = K.glint(0xffffff);
  let parts = {};
  let newHeight = 0;

  if (isNew) {
    const b = buildSpecies23(THREE, K, e, pose, { bodyM, bellyM, darkM, eyeM, goldM, tr, P });
    parts = b.parts;
    newHeight = b.height;
    glint.position.set(0, b.glintY, b.glintZ);
  } else if (ai === 'acorn') {
    // BRISTLE BOAR: barrel body, flat pink snout, two big tusks, a mohawk of bristles.
    const barrel = m(ico(0.4, 1), bodyM, 0, 0.52, -0.02);
    barrel.scale.set(0.88, 0.84, 1.22);
    const under = m(ico(0.32, 0), bellyM, 0, 0.4, 0.02);
    under.scale.set(0.9, 0.6, 1.2);
    pose.add(barrel, under);
    const head = G(0, 0.5, 0.44);
    const skull = m(ico(0.27, 0), bodyM);
    skull.scale.set(1, 0.95, 1.05);
    const snout = m(cyl(0.12, 0.14, 0.16, 6), flat(0xf4a8a4), 0, -0.05, 0.25);
    snout.rotation.x = Math.PI / 2;
    head.add(skull, snout);
    for (const x of [-0.045, 0.045]) head.add(m(box(0.03, 0.045, 0.02), darkM, x, -0.05, 0.335));
    for (const x of [-1, 1]) {
      const tusk = m(cone(0.06, e.elite ? 0.42 : 0.32, 5), ivory, x * 0.16, 0.02, 0.2);
      tusk.rotation.set(-0.5, 0, x * -0.5);
      head.add(tusk);
      if (e.elite) { const band = m(cyl(0.052, 0.052, 0.04, 5), goldM, x * 0.16, -0.03, 0.2); band.rotation.copy(tusk.rotation); head.add(band); }
      const ear = m(cone(0.075, 0.17, 4), darkM, x * 0.19, 0.22, -0.05);
      ear.rotation.set(-0.2, 0, x * -0.55);
      head.add(ear);
      head.add(m(new THREE.SphereGeometry(0.04, 6, 5), eyeM, x * 0.125, 0.07, 0.2));
      const brow = m(box(0.11, 0.035, 0.05), darkM, x * 0.125, 0.125, 0.2);
      brow.rotation.z = x * 0.5;
      head.add(brow);
    }
    pose.add(head);
    parts.head = head;
    for (let i = 0; i < 5; i++) {
      const sp = m(cone(0.06, 0.2 + (i === 1 || i === 2 ? 0.07 : 0), 4), darkM, 0, 0.88 - Math.abs(i - 1.6) * 0.035, 0.26 - i * 0.16);
      sp.rotation.x = -0.35;
      pose.add(sp);
    }
    const tail = m(cone(0.03, 0.16, 4), darkM, 0, 0.62, -0.52);
    tail.rotation.x = -1.9;
    pose.add(tail);
    parts.legs = [[0.17, 0.26], [-0.17, 0.26], [0.17, -0.3], [-0.17, -0.3]].map(([x, z]) => {
      const hip = G(x, 0.3, z);
      hip.add(m(box(0.11, 0.24, 0.12), bodyM, 0, -0.1, 0), m(box(0.12, 0.08, 0.13), darkM, 0, -0.26, 0));
      pose.add(hip);
      return hip;
    });
    if (e.elite) { const scar = m(box(0.03, 0.2, 0.03), flat(0xf4a8a4), 0.12, 0.1, 0.22); scar.rotation.z = 0.4; head.add(scar); }
    glint.position.set(0, 0.6, 0.72);
  } else if (ai === 'slime') {
    // BOG TOAD: wide and squat, pale belly, big eyes perched on top, a throat that swells.
    const blob = m(ico(0.42, 1), bodyM, 0, 0.34, 0);
    blob.scale.set(1.25, 0.78, 1.12);
    const belly = m(ico(0.36, 1), bellyM, 0, 0.27, 0.13);
    belly.scale.set(1.12, 0.7, 1.0);
    const throat = m(ico(0.2, 1), bellyM, 0, 0.3, 0.38);
    pose.add(blob, belly, throat);
    parts.throat = throat;
    const mouth = m(box(0.56, 0.03, 0.05), darkM, 0, 0.42, 0.42);
    pose.add(mouth);
    for (const x of [-1, 1]) {
      pose.add(m(ico(0.14, 0), bodyM, x * 0.2, 0.66, 0.2));
      const eye = m(new THREE.SphereGeometry(0.1, 7, 6), eyeM, x * 0.2, 0.68, 0.27);
      const pup = m(box(0.11, 0.035, 0.03), lit(0x1c1424), x * 0.2, 0.68, 0.365);
      pose.add(eye, pup);
      const thigh = m(ico(0.2, 0), darkM, x * 0.46, 0.22, -0.16);
      thigh.scale.set(0.8, 0.9, 1.3);
      const foot = m(box(0.2, 0.05, 0.28), flat(0xf0a040), x * 0.5, 0.03, 0.02);
      const hand = m(box(0.13, 0.05, 0.16), flat(0xf0a040), x * 0.3, 0.03, 0.42);
      pose.add(thigh, foot, hand);
    }
    for (const [x, y, z, r] of [[-0.24, 0.6, -0.14, 0.07], [0.2, 0.62, -0.2, 0.08], [0, 0.66, -0.06, 0.06], [0.3, 0.5, -0.32, 0.06], [-0.34, 0.5, -0.3, 0.07]]) {
      const wart = m(ico(r, 0), darkM, x, y, z);
      wart.scale.y = 0.5;
      pose.add(wart);
    }
    if (e.elite) {
      for (const [x, z, r, col] of [[-0.22, -0.2, 0.12, 0xff7a6a], [0.2, -0.26, 0.1, 0xff7a6a], [0.02, -0.38, 0.08, 0xfff0d0]]) {
        pose.add(m(cyl(0.03, 0.035, 0.14, 5), ivory, x, 0.7, z));
        const cap = m(cone(r, r * 0.9, 6), flat(col), x, 0.8, z);
        pose.add(cap);
      }
    }
    glint.position.set(0, 0.8, 0.4);
  } else if (ai === 'crow') {
    // DUSK CROW: dark wedge of a bird, huge orange beak, bright eye, fan tail.
    const fly = G(0, 1.2, 0);
    pose.add(fly);
    parts.fly = fly;
    const torso = m(ico(0.25, 1), bodyM);
    torso.scale.set(0.82, 0.82, 1.3);
    const chest = m(ico(0.17, 0), bellyM, 0, -0.06, 0.12);
    const head = G(0, 0.16, 0.28);
    head.add(m(ico(0.17, 1), bodyM));
    const beak = m(cone(0.085, 0.3, 4), flat(0xffa030), 0, -0.03, 0.26);
    beak.rotation.x = Math.PI / 2;
    head.add(beak);
    for (const x of [-0.11, 0.11]) head.add(m(new THREE.SphereGeometry(0.045, 6, 5), eyeM, x, 0.04, 0.1));
    const crest = m(cone(0.06, 0.16, 4), darkM, 0, 0.17, -0.06);
    crest.rotation.x = -0.6;
    head.add(crest);
    const tail = m(cone(0.2, 0.36, 4), darkM, 0, 0.02, -0.44);
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(1.2, 1, 0.2);
    fly.add(torso, chest, head, tail);
    parts.head = head;
    const wingM = tr(flat(P.dark, { double: true }));
    const featherM = tr(flat(P.body, { double: true }));
    parts.wings = [-1, 1].map(sd => {
      const sh = G(sd * 0.15, 0.08, 0.02);
      const outline = pts => {
        const shp = new THREE.Shape();
        pts.forEach(([x, z], i) => (i ? shp.lineTo(x * sd, z) : shp.moveTo(x * sd, z)));
        const geo = new THREE.ShapeGeometry(shp);
        geo.rotateX(Math.PI / 2);
        return geo;
      };
      // Broad inner wing, then three long finger feathers.
      sh.add(m(outline([[0, -0.2], [0.42, -0.24], [0.5, 0.06], [0.36, 0.2], [0, 0.18]]), featherM));
      const tipG = G(sd * 0.42, 0, 0);
      tipG.add(m(outline([[0, -0.24], [0.44, -0.12], [0.3, -0.02], [0.4, 0.1], [0.22, 0.1], [0.24, 0.24], [0, 0.14]]), wingM));
      sh.add(tipG);
      fly.add(sh);
      return { sh, elbow: tipG, sd };
    });
    for (const x of [-0.07, 0.07]) fly.add(m(box(0.03, 0.12, 0.03), flat(0xffa030), x, -0.22, 0));
    if (e.elite) {
      const hat = G(0, 0.19, 0);
      const brim = m(cyl(0.24, 0.24, 0.03, 3), flat(0x241c34));
      hat.add(brim, m(cyl(0.11, 0.14, 0.12, 6), flat(0x241c34), 0, 0.06, 0), m(cyl(0.142, 0.142, 0.03, 6), goldM, 0, 0.03, 0));
      head.add(hat);
    }
    glint.position.set(0, 1.4, 0.56);
  } else {
    // HORN BEETLE: glossy split shell, small dark head, one tall forked horn.
    const tip = G(0, 0.3, 0);
    pose.add(tip);
    parts.tip = tip;
    const shellGeo = new THREE.SphereGeometry(0.42, 7, 4, 0, TAU, 0, Math.PI / 2);
    const shell = m(shellGeo, bodyM, 0, -0.02, -0.08);
    shell.scale.set(1, 0.92, 1.25);
    const seam = m(box(0.03, 0.03, 0.9), e.elite ? goldM : darkM, 0, 0.36, -0.1);
    const rim = m(cyl(0.44, 0.44, 0.05, 7), darkM, 0, -0.02, -0.08);
    rim.scale.z = 1.25;
    const collarP = m(new THREE.SphereGeometry(0.3, 6, 3, 0, TAU, 0, Math.PI / 2), bellyM, 0, -0.02, 0.36);
    collarP.scale.set(1.05, 0.8, 0.8);
    const head = m(ico(0.15, 0), darkM, 0, 0.02, 0.6);
    const underside = m(cyl(0.4, 0.4, 0.03, 7), flat(0xffe8b0), 0, -0.05, -0.08);
    underside.scale.z = 1.25;
    tip.add(shell, seam, rim, collarP, head, underside);
    const hornM = e.elite ? flat(0xe4e8f2, { em: 0x8090b0, ei: 0.35 }) : flat(0xffe8b0);
    const horn = G(0, 0.06, 0.66);
    const shaft = m(cyl(0.05, 0.09, 0.5, 5), hornM, 0, 0.2, 0.08);
    shaft.rotation.x = 0.45;
    horn.add(shaft);
    for (const x of [-1, 1]) {
      const fork = m(cone(0.05, 0.24, 4), hornM, x * 0.08, 0.5, 0.2);
      fork.rotation.set(0.3, 0, x * -0.7);
      horn.add(fork);
      tip.add(m(new THREE.SphereGeometry(0.035, 6, 5), eyeM, x * 0.1, 0.08, 0.68));
    }
    tip.add(horn);
    for (const [x, y, z, r] of [[0.16, 0.26, -0.2, 0.06], [-0.18, 0.22, 0.02, 0.05], [0.1, 0.3, 0.06, 0.04]]) {
      const dot = m(ico(r, 0), bellyM, x, y, z);
      dot.scale.y = 0.4;
      tip.add(dot);
    }
    parts.legs = [];
    for (const z of [0.3, 0.0, -0.3]) {
      for (const sd of [-1, 1]) {
        const hip = G(sd * 0.36, 0.0, z);
        const seg = m(box(0.3, 0.05, 0.06), darkM, sd * 0.13, -0.08, 0);
        seg.rotation.z = sd * -0.6;
        hip.add(seg);
        tip.add(hip);
        parts.legs.push({ hip, sd });
      }
    }
    glint.position.set(0, 0.86, 0.9);
  }
  pose.add(glint);

  let yawInit = false;
  function update(dt, s) {
    const t = s.t || 0;
    const st = s.st || 'idle';
    const p = s.stD > 0 ? clamp01((s.stT || 0) / s.stD) : 0;
    const wind = st === 'wind';
    const flash = s.flash > 0;

    // Hit flash, and a warm pulse that quickens through the wind-up.
    for (const mt of tracked) {
      if (flash) { mt.emissive.setHex(0xfff0d8); mt.emissiveIntensity = 0.36; }
      else if (wind) { mt.emissive.setHex(0xff5030); mt.emissiveIntensity = 0.12 + 0.3 * p * (0.5 + 0.5 * Math.sin(t * (14 + p * 30))); }
      else if (st === 'stun' || st === 'flip') { mt.emissive.setHex(0x8090ff); mt.emissiveIntensity = 0.12; }
      else mt.emissiveIntensity = 0;
    }
    // The tell: a star glints just before the strike.
    const gk = wind && p > 0.55 ? Math.sin(clamp01((p - 0.55) / 0.45) * Math.PI) : 0;
    glint.visible = gk > 0.02;
    if (glint.visible) { const gs = gk * 0.85; glint.scale.set(gs, gs, 1); glint.material.rotation = t * 3; }

    const fx = s.fdx, fy = s.fdy;
    if (fx != null && (fx || fy)) {
      const yaw = Math.atan2(fx, fy);
      if (!yawInit) { body.rotation.y = yaw; yawInit = true; }
      else turnToward(body, yaw, st === 'strike' ? 0.5 : 0.22);
    }

    const moving = st === 'chase' || st === 'strike' || (st === 'idle' && s.moving);
    let py = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1, pz = 0;
    const hop = s.hop || 0;

    if (ai === 'lob') {
      // Keeps its distance; leans back to throw, then whips forward.
      py = Math.abs(Math.sin(t * 3)) * 0.04;
      if (parts.arm) parts.arm.rotation.z = 0.3 + Math.sin(t * 2) * 0.1;
      if (parts.ball) parts.ball.visible = st !== 'recover';
      if (parts.spring) { parts.spring.scale.y = 1; parts.head.position.y = 0.85 + Math.sin(t * 5) * 0.03; }
      if (wind) {
        rx = -0.2 * ease(p);
        if (parts.arm) parts.arm.rotation.z = 0.3 + 1.6 * ease(p);
        if (parts.spring) { parts.spring.scale.y = 1 - 0.6 * ease(p); parts.head.position.y = 0.85 - 0.24 * ease(p); }
      } else if (st === 'strike' || (st === 'recover' && p < 0.25)) {
        rx = 0.22;
        if (parts.arm) parts.arm.rotation.z = -0.9;
        if (parts.spring) { parts.spring.scale.y = 1.5; parts.head.position.y = 1.1; }
      } else if (st === 'stun') rz = Math.sin(t * 7) * 0.14;
      parts.head.rotation.z = st === 'stun' ? Math.sin(t * 9) * 0.3 : Math.sin(t * 1.7) * 0.06;
    } else if (ai === 'acorn') {
      const run = st === 'strike' ? 26 : 13;
      parts.legs.forEach((lg, i) => { lg.rotation.x = moving ? Math.sin(t * run + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.2 : 0)) * 0.7 : 0; });
      if (parts.spin) parts.legs.forEach(lg => { lg.rotation.x = moving ? t * run * 1.6 : lg.rotation.x * 0.9; });
      py = moving ? Math.abs(Math.sin(t * run)) * 0.05 : Math.sin(t * 2.4) * 0.012;
      parts.head.rotation.x = 0;
      if (wind) {
        rx = -0.22 * ease(p); pz = -0.14 * ease(p);
        if (!parts.spin) parts.legs[0].rotation.x = Math.sin(t * 22) * 0.8 - 0.4;
        parts.head.rotation.x = 0.35 * p;
      } else if (st === 'strike') { rx = 0.16; parts.head.rotation.x = 0.3; }
      else if (st === 'recover') { rx = 0.08; parts.head.rotation.x = 0.45 + Math.sin(t * 9) * 0.06; sy = 0.94 + Math.sin(t * 9) * 0.03; }
      else if (st === 'stun') { rz = Math.sin(t * 7) * 0.16; parts.head.rotation.x = 0.5; }
    } else if (ai === 'slime') {
      const th = parts.throat;
      let thS = 1 + Math.sin(t * 4.2) * 0.12;
      py = hop * 0.55;
      sy = 1 + hop * 0.14; sx = sz = 1 - hop * 0.06;
      if (wind) { const k = ease(p); sy = 1 - 0.36 * k; sx = sz = 1 + 0.2 * k; thS = 1 + 0.9 * k + Math.sin(t * 30) * 0.05 * k; rx = Math.sin(t * 40) * 0.02 * k; }
      else if (st === 'strike') { py = hop * 2.3; sy = 1.22; sx = sz = 0.9; rx = -0.3 + p * 0.7; }
      else if (st === 'recover') { const k = 1 - clamp01(p * 2.2); sy = 1 - 0.42 * k; sx = sz = 1 + 0.3 * k; }
      else if (st === 'stun') { rz = Math.sin(t * 7) * 0.12; sy = 0.9; }
      th.scale.setScalar(thS);
    } else if (ai === 'crow') {
      const alt = s.alt == null ? 1 : s.alt;
      const fly = parts.fly;
      let flap = Math.sin(t * 15) * 0.75, fold = 0, pitch = 0;
      fly.position.y = 0.3 + alt * 0.95 + (alt > 0.5 ? Math.sin(t * 3.4) * 0.1 : 0);
      if (wind) { fly.position.y += 0.5 * ease(p); flap = 0.95 + Math.sin(t * 34) * 0.1; pitch = -0.35 * p; }
      else if (st === 'strike') { flap = 0.3; fold = 1.0; pitch = 0.75; }
      else if (st === 'recover' || st === 'stun') { flap = -0.5 + Math.sin(t * 5) * 0.06; fold = 0.25; pitch = 0.15; parts.head.rotation.z = Math.sin(t * 10) * 0.3; }
      if (st !== 'recover' && st !== 'stun') parts.head.rotation.z = 0;
      if (fly.position.y < 0.5 && e.type === 'pigeon') fly.position.y = 0.42 + Math.abs(Math.sin(t * 9)) * 0.04;
      for (const w of parts.wings) { w.sh.rotation.z = w.sd * flap; w.elbow.rotation.z = w.sd * flap * 0.6; w.sh.rotation.y = w.sd * -fold; }
      fly.rotation.x = pitch;
      const k = 0.55 + 0.45 * (1 - alt);
      shadow.scale.set(k, k, 1);
    } else {
      const run = st === 'strike' ? 34 : 15;
      const flipped = st === 'flip';
      parts.legs.forEach((lg, i) => {
        lg.hip.rotation.y = flipped ? Math.sin(t * 22 + i * 1.3) * 0.6 : moving ? Math.sin(t * run + i * 2.1) * 0.5 : 0;
        lg.hip.rotation.z = flipped ? lg.sd * (0.9 + Math.sin(t * 18 + i) * 0.3) : 0;
      });
      parts.tip.rotation.z = flipped ? Math.PI + Math.sin(t * 6) * 0.14 : 0;
      parts.tip.position.y = flipped ? 0.42 : 0.3;
      if (wind) { rx = 0.26 * ease(p); body.rotation.y += Math.sin(t * 60) * 0.03 * p; pz = -0.1 * p; }
      else if (st === 'strike') rx = 0.2;
      else if (st === 'recover') { rx = -0.06; }
      else if (st === 'stun') rz = Math.sin(t * 7) * 0.12;
      py = moving && !flipped ? Math.abs(Math.sin(t * run * 0.5)) * 0.025 : 0;
      if (parts.badge) parts.badge.visible = Math.sin(t * (wind ? 18 : 4)) > -0.2;
    }

    if (flash) { sx *= 1.14; sz *= 1.14; sy *= 0.86; }
    pose.position.set(0, py, pz);
    pose.rotation.x = rx;
    pose.rotation.z = rz;
    pose.scale.set(sx, sy, sz);

    // Fade out with a shrink and a twirl; fade in the same way.
    let life = 1;
    if (s.dead) life = clamp01((s.dieT || 0) / 0.32);
    else if (s.bornT > 0) life = 1 - clamp01(s.bornT / 0.35);
    sizer.scale.setScalar(sc * Math.max(0.001, easeOut(life)));
    if (s.dead) sizer.rotation.y += 0.4;
    else sizer.rotation.y = 0;
    if (eliteRing) eliteRing.rotation.z = t * 0.6;
  }

  return { root, update, height: (newHeight || (ai === 'crow' ? 1.7 : ai === 'acorn' ? 1.1 : 0.95)) * sc };
}

// ---------------------------------------------------------------- bosses
export function createBossRig(THREE, kind) {
  const K = kit(THREE);
  const { flat, lit, m, G, ico, box, cone, cyl } = K;
  const root = G();
  const tracked = [];
  const tr = mt => { tracked.push(mt); return mt; };
  const setFlash = (on, warn) => {
    for (const mt of tracked) {
      if (on) { mt.emissive.setHex(0xfff0d8); mt.emissiveIntensity = 0.36; }
      else if (warn > 0) { mt.emissive.setHex(0xff5030); mt.emissiveIntensity = warn; }
      else mt.emissiveIntensity = 0;
    }
  };

  if (kind === 'king') {
    // KING BLORPUS: a Bog Toad the size of a cart, with a crown he will not take off.
    const shadow = K.disc(2.3, 0x1a1238, 0.28);
    root.add(shadow);
    const body = G();
    root.add(body);
    const pose = G();
    body.add(pose);
    const green = tr(flat(0x6fb04a)), dk = tr(flat(0x4a8a3c)), belly = tr(flat(0xf0f0b4));
    const gold = flat(0xf8cc48, { em: 0x9a6a00, ei: 0.45 });
    const blob = m(ico(1.55, 2), green, 0, 1.2, 0);
    blob.scale.set(1.22, 0.8, 1.14);
    const bel = m(ico(1.25, 1), belly, 0, 0.98, 0.5);
    bel.scale.set(1.1, 0.78, 0.95);
    const throat = m(ico(0.72, 1), belly, 0, 1.0, 1.3);
    const mouth = m(box(2.0, 0.09, 0.14), flat(0x2c3a24), 0, 1.5, 1.42);
    mouth.rotation.x = -0.25;
    pose.add(blob, bel, throat, mouth);
    for (const x of [-1, 1]) {
      pose.add(m(ico(0.46, 1), green, x * 0.7, 2.2, 0.72));
      pose.add(m(new THREE.SphereGeometry(0.32, 8, 7), lit(0xffe060), x * 0.7, 2.24, 0.96));
      pose.add(m(box(0.36, 0.1, 0.08), lit(0x1c1424), x * 0.7, 2.24, 1.26));
      const brow = m(box(0.6, 0.12, 0.3), dk, x * 0.7, 2.56, 0.98);
      brow.rotation.z = x * 0.35;
      pose.add(brow);
      const thigh = m(ico(0.68, 1), dk, x * 1.6, 0.72, -0.5);
      thigh.scale.set(0.8, 0.9, 1.3);
      const foot = m(box(0.8, 0.14, 1.0), flat(0xf0a040), x * 1.7, 0.08, 0.2);
      const hand = m(box(0.5, 0.14, 0.6), flat(0xf0a040), x * 1.05, 0.08, 1.4);
      pose.add(thigh, foot, hand);
    }
    for (const [x, y, z, r] of [[-0.9, 2.1, -0.5, 0.22], [0.95, 2.05, -0.45, 0.24], [0, 2.3, -0.7, 0.2], [-1.4, 1.6, -0.2, 0.18], [1.4, 1.55, -0.1, 0.2], [0.4, 2.2, -1.0, 0.18]]) {
      const w = m(ico(r, 0), dk, x, y, z);
      w.scale.y = 0.5;
      pose.add(w);
    }
    const crown = G(0, 2.62, 0.1);
    crown.add(m(cyl(0.66, 0.56, 0.34, 8), gold));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      crown.add(m(cone(0.13, 0.42, 4), gold, Math.cos(a) * 0.6, 0.36, Math.sin(a) * 0.6));
      crown.add(m(new THREE.OctahedronGeometry(0.09, 0), lit(i % 2 ? 0xff5a7a : 0x6ff0d0), Math.cos(a) * 0.66, 0.02, Math.sin(a) * 0.66));
    }
    crown.rotation.z = 0.12;
    pose.add(crown);
    const cape = m(new THREE.CylinderGeometry(1.2, 2.1, 1.9, 8, 1, true, Math.PI * 0.55, Math.PI * 0.9), flat(0xc83a48, { double: true }), 0, 1.1, -0.35);
    const collar = m(cyl(1.28, 1.4, 0.26, 8), flat(0xfbf6ec), 0, 1.98, -0.3);
    collar.scale.z = 0.9;
    pose.add(cape, collar);

    return {
      root,
      update(B, leadWx, leadWy) {
        const hop = B.hop || 0;
        const jumpY = Math.sin(Math.min(1, hop) * Math.PI) * 3.4;
        const crouch = (B.wind || 0) > 0 && B.pend === 'jump';
        const tired = (B.rest || 0) > 0;
        pose.position.y = jumpY;
        let sy = 1 + Math.sin(B.t * 2.6) * 0.025, sxz = 1;
        if (crouch) { sy = 0.74; sxz = 1.16; }
        else if (hop > 0) { sy = 1.14; sxz = 0.94; }
        else if (tired) { sy = 0.86 + Math.sin(B.t * 9) * 0.03; sxz = 1.08; }
        if (B.flash > 0) { sy *= 0.92; sxz *= 1.08; }
        pose.scale.set(sxz, sy, sxz);
        pose.rotation.z = tired ? Math.sin(B.t * 5) * 0.05 : 0;
        throat.scale.setScalar(crouch ? 1.5 : tired ? 1 + Math.sin(B.t * 9) * 0.25 : 1 + Math.sin(B.t * 4.5) * 0.14);
        crown.rotation.z = 0.12 + (tired ? Math.sin(B.t * 5) * 0.2 : 0);
        const k = Math.max(0.4, 1 - jumpY * 0.14);
        shadow.scale.set(k, k, 1);
        if (!(hop > 0)) turnToward(body, Math.atan2(leadWx - B.x, leadWy - B.y), 0.12);
        setFlash(B.flash > 0, crouch ? 0.3 + 0.2 * Math.sin(B.t * 30) : 0);
      }
    };
  }

  // BRAMBLEROOT: an old tree that got up. Hollow glowing eyes, root feet, long branch arms.
  const shadow = K.disc(2.8, 0x1a1238, 0.32);
  root.add(shadow);
  const body = G();
  root.add(body);
  const bark = tr(flat(0x7a5a52)), barkDk = tr(flat(0x52383c));
  const leafA = flat(0x4a8f72), leafB = flat(0x62a884), leafC = flat(0x2f6f66);
  const moss = flat(0x8fd08a, { em: 0x2f7f4a, ei: 0.4 });
  const eyeM = lit(0xffc850);
  const hollow = lit(0x1c1020);

  const trunkGeo = new THREE.CylinderGeometry(1.1, 1.8, 4.8, 8, 4);
  const tp = trunkGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const y = tp.getY(i);
    const a = Math.atan2(tp.getZ(i), tp.getX(i));
    const k = 1 + Math.sin(a * 3 + y * 1.1) * 0.1 + (Math.abs(y) < 2.3 ? Math.sin(y * 2.3 + a) * 0.05 : 0);
    tp.setX(i, tp.getX(i) * k);
    tp.setZ(i, tp.getZ(i) * k);
  }
  trunkGeo.computeVertexNormals();
  body.add(m(trunkGeo, bark, 0, 2.4, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3;
    const rootLeg = m(cone(0.5, 2.4, 5), barkDk, Math.cos(a) * 1.9, 0.42, Math.sin(a) * 1.9);
    rootLeg.rotation.z = Math.cos(a) * -1.15;
    rootLeg.rotation.x = Math.sin(a) * 1.15;
    body.add(rootLeg);
  }
  const canopy = G(0, 5.2, 0);
  body.add(canopy);
  for (const [x, y, z, r, mt] of [
    [0, 0.6, 0, 1.7, leafB], [-1.6, 0, 0.2, 1.25, leafA], [1.6, 0, 0.1, 1.3, leafA], [0, 0.1, -1.4, 1.3, leafC],
    [-0.9, 0.9, 0.9, 1.05, leafB], [1.0, 1.0, 0.8, 1.0, leafB], [0, 1.7, -0.2, 1.1, leafA], [-2.3, -0.5, 0.6, 0.85, leafC],
    [2.3, -0.5, 0.5, 0.9, leafC], [0.2, -0.3, 1.5, 0.95, leafA]
  ]) canopy.add(m(ico(r, 0), mt, x, y, z));
  for (const [x, y, z, r] of [[-1.25, 1.6, 0.7, 0.36], [1.2, 3.2, 0.5, 0.3], [0.3, 0.9, 1.5, 0.32], [-0.6, 3.9, 0.9, 0.24]]) {
    const ms = m(ico(r, 0), moss, x, y, z);
    ms.scale.y = 0.55;
    body.add(ms);
  }
  const mkArm = sd => {
    const sh = G(sd * 1.25, 3.5, 0.3);
    const upper = m(cyl(0.2, 0.3, 1.9, 5), bark, sd * 0.9, 0, 0);
    upper.rotation.z = Math.PI / 2;
    sh.add(upper);
    const hand = G(sd * 1.9, 0, 0);
    for (const [dy, dz] of [[0.25, 0], [-0.05, 0.25], [-0.1, -0.25]]) {
      const f = m(cone(0.09, 0.7, 4), barkDk, sd * 0.3, dy, dz);
      f.rotation.z = sd * -Math.PI / 2 + dy * sd * -1.2;
      f.rotation.y = dz * sd * -1.2;
      hand.add(f);
    }
    hand.add(m(ico(0.28, 0), bark));
    sh.add(hand);
    body.add(sh);
    return sh;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  const face = G(0, 3.0, 1.28);
  body.add(face);
  const eyes = [];
  for (const x of [-1, 1]) {
    const sock = m(ico(0.34, 0), hollow, x * 0.52, 0.1, 0);
    sock.scale.set(1.15, 0.85, 0.5);
    const eye = m(new THREE.SphereGeometry(0.15, 7, 6), eyeM, x * 0.52, 0.08, 0.12);
    const brow = m(box(0.7, 0.18, 0.3), barkDk, x * 0.52, 0.42, 0.12);
    brow.rotation.z = x * 0.32;
    face.add(sock, eye, brow);
    eyes.push(eye);
  }
  const mouth = m(ico(0.42, 0), hollow, 0, -0.78, 0.08);
  mouth.scale.set(1.5, 0.6, 0.45);
  face.add(mouth);
  for (const x of [-0.36, -0.12, 0.12, 0.36]) {
    const tooth = m(cone(0.07, 0.2, 4), bark, x, -0.64, 0.2);
    tooth.rotation.x = Math.PI;
    face.add(tooth);
  }
  const nose = m(cone(0.16, 0.6, 4), bark, 0, -0.2, 0.3);
  nose.rotation.x = 1.9;
  face.add(nose);
  const eyeGlow = K.glint(0xffa040);
  eyeGlow.position.set(0, 3.1, 1.7);
  body.add(eyeGlow);

  return {
    root,
    update(B, leadWx, leadWy, fearScale = 1) {
      body.scale.setScalar(fearScale);
      shadow.scale.set(fearScale, fearScale, 1);
      const calm = !!B.beaten;
      const wind = (B.wind || 0) > 0;
      leafA.color.setHex(calm ? 0x5fbf78 : 0x4a8f72);
      leafB.color.setHex(calm ? 0x86d68a : 0x62a884);
      leafC.color.setHex(calm ? 0x4aa868 : 0x2f6f66);
      eyeM.color.setHex(calm ? 0x8fe0b0 : wind || B.phase === 3 ? 0xff6a3a : 0xffc850);
      const ek = calm ? 0.6 : wind ? 1.35 + Math.sin(B.t * 30) * 0.15 : 1 + Math.sin(B.t * 2.2) * 0.08;
      eyes.forEach(e => e.scale.setScalar(ek));
      eyeGlow.visible = wind && !calm;
      if (eyeGlow.visible) { const g = 2.4 + Math.sin(B.t * 22) * 0.5; eyeGlow.scale.set(g, g, 1); eyeGlow.material.rotation = B.t * 2; }
      const sway = Math.sin(B.t * 1.6) * 0.04;
      canopy.rotation.z = sway;
      canopy.rotation.x = wind ? Math.sin(B.t * 26) * 0.03 : 0;
      const raise = calm ? -0.55 : wind ? 0.95 + Math.sin(B.t * 18) * 0.08 : 0.15 + Math.sin(B.t * 2) * 0.2;
      armL.rotation.z = -raise;
      armR.rotation.z = raise;
      mouth.scale.y = calm ? 0.18 : wind ? 0.95 : 0.6;
      if (!calm) turnToward(body, Math.atan2(leadWx - B.x, leadWy - B.y) * 0.5, 0.06);
      setFlash(B.flash > 0, 0);
    }
  };
}
