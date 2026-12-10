// High-craft sculpted 3D characters, Red-Merle Esperanza, creatures, and multi-part hero bosses.

export const PEOPLE = {
  mom:   { id: 'mom',   name: 'Mom',   skin: '#f5d0b8', hair: '#d84a22', hairHi: '#f0723c', hairLo: '#9e2e12', eyeCol: '#3f725a', scrunchie: '#269e94', style: 'pony',  cap: null, glasses: null,    top: '#f2ece2', stripes: true, waist: 0.88, pants: '#364a62', item: 'wand',    col: '#d9562a', cloak: '#2e6656' },
  dad:   { id: 'dad',   name: 'Dad',   skin: '#f2c8a8', hair: '#543520', hairHi: '#744e32', hairLo: '#3a2212', eyeCol: '#4c3828', style: 'poofy', cap: null, glasses: null,    top: '#266490', hood: true,   waist: 1.04, pants: '#3a4052', item: 'staff',   col: '#2f78b0', cloak: '#3f455c' },
  kid:   { id: 'kid',   name: 'Soren', skin: '#f8d4bc', hair: '#966c44', hairHi: '#b88b5a', hairLo: '#6c4b2c', eyeCol: '#3d6188', style: 'kid',   top: '#24386c', collar: '#2f6e48', waist: 0.94, pants: '#344464', freckles: true, scale: 0.84, item: 'sword', col: '#c98a12', cloak: '#8e4834' },
  mark:  { id: 'mark',  name: 'Mark',  skin: '#f2c8a8', hair: '#a8865a', hairHi: '#c8a678', hairLo: '#785a38', eyeCol: '#486852', style: 'side',  glasses: 'round', top: '#2f4a3a', pants: '#b5a27a', item: 'scalpel', col: '#3fa37a' },
  scott: { id: 'scott', name: 'Scott', skin: '#f0c4a2', hair: '#4a3020', hairHi: '#6b4832', hairLo: '#2c1a10', eyeCol: '#483a30', style: 'poofy', beard: '#4a3020', top: '#a9c49a', pants: '#6a7a8a', item: 'gavel', scale: 1.08, col: '#6a8a5a' },
  sean:  { id: 'sean',  name: 'Sean',  skin: '#f2c8a8', hair: '#8a7058', hairHi: '#a48a70', hairLo: '#5e4a38', eyeCol: '#506478', style: 'bald',  glasses: 'round', mustache: '#8a6a4a', top: '#2f3033', pants: '#2a3a5a', item: 'knife', col: '#5a5a7a' },
  etan:  { id: 'etan',  name: 'Etan',  skin: '#eec09c', hair: '#3a2a22', hairHi: '#564034', hairLo: '#221610', eyeCol: '#423026', style: 'buzz',  glasses: 'rect',  beard: '#3a2a22', beret: '#8a2a3a', apron: true, top: '#4a4a4c', pants: '#2a2a32', item: 'ladle', col: '#8a2a3a' }
};

export const OUTFITS = [
  { name: 'Adventure cloaks' },
  { name: 'Leaf Cloaks', top: '#5aa04a', cape: '#3f7a34', leaf: true },
  { name: 'Ranger Gear', top: '#8a5a32', cape: '#2f6b45', belt: true },
  { name: 'Golden Armor', top: '#f2c040', cape: '#d6453a', gold: true },
  { name: 'Royal Robes', top: '#6a3fa0', cape: '#c0392b', trim: true },
  { name: 'Moonlight Cloaks', top: '#5f7f98', cape: '#7a5aa8' },
  { name: 'Snow Parkas', top: '#e4ebf2', cape: '#4f86b0', belt: true, fur: true },
  { name: 'Desert Wraps', top: '#e2c48c', cape: '#c8643a' },
  { name: 'City Jackets', top: '#3c424e', cape: '#2a2e38', scarf: true }
];

function mat(THREE, color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.72,
    metalness: o.metal ?? 0.05,
    flatShading: !!o.flat,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emInt ?? 0,
    map: o.map ?? null
  });
}

function sh(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createStripedSweaterTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#f2ece2';
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#4c6478';
  for (let y = 10; y < 128; y += 20) {
    c.fillRect(0, y, 128, 7);
    c.fillStyle = 'rgba(255,255,255,0.12)';
    c.fillRect(0, y + 1, 128, 1.5);
    c.fillStyle = '#4c6478';
  }
  c.fillStyle = 'rgba(110,95,80,0.06)';
  for (let x = 0; x < 128; x += 4) c.fillRect(x, 0, 1.5, 128);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFaceTexture(THREE, p) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');

  // Warm base skin tone + subtle forehead light & soft under-chin warmth
  c.fillStyle = p.skin;
  c.fillRect(0, 0, 512, 256);
  const grad = c.createLinearGradient(0, 40, 0, 235);
  grad.addColorStop(0, 'rgba(255,244,230,0.16)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(130,65,45,0.18)');
  c.fillStyle = grad;
  c.fillRect(0, 0, 512, 256);

  const cx = 256;
  const browY = 110;
  const eyeY = 124;
  const cheekY = 141;
  const smileY = 157;

  // Soft rosy cheek blush
  for (const dx of [-39, 39]) {
    const cg = c.createRadialGradient(cx + dx, cheekY, 2, cx + dx, cheekY, 17);
    cg.addColorStop(0, p.id === 'mom' || p.id === 'kid' ? 'rgba(225,115,105,0.34)' : 'rgba(205,110,95,0.22)');
    cg.addColorStop(1, 'rgba(225,115,105,0)');
    c.fillStyle = cg;
    c.beginPath(); c.ellipse(cx + dx, cheekY, 17, 10, 0, 0, Math.PI * 2); c.fill();
  }

  // Expressive storybook eyes
  const eyeRx = p.id === 'kid' ? 11.5 : 10.5;
  const eyeRy = p.id === 'kid' ? 11 : p.id === 'mom' ? 10 : 9;
  for (const side of [-1, 1]) {
    const ex = cx + side * 26;
    // Soft upper eyelid crease
    c.strokeStyle = 'rgba(120,65,48,0.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(ex, eyeY - 2, eyeRx + 1, eyeRy + 1, 0, Math.PI * 1.15, Math.PI * 1.85);
    c.stroke();

    // Almond sclera
    c.fillStyle = '#fdfaf7';
    c.beginPath();
    c.ellipse(ex, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    c.fill();

    // Rich colored iris
    const ir = eyeRy * 0.72;
    const ig = c.createLinearGradient(ex, eyeY - ir, ex, eyeY + ir);
    ig.addColorStop(0, '#1e1c24');
    ig.addColorStop(0.45, p.eyeCol || '#4a6858');
    ig.addColorStop(1, p.eyeCol || '#688c76');
    c.fillStyle = ig;
    c.beginPath();
    c.arc(ex, eyeY + 0.5, ir, 0, Math.PI * 2);
    c.fill();

    // Glossy pupil
    c.fillStyle = '#18141c';
    c.beginPath();
    c.arc(ex, eyeY + 0.5, ir * 0.52, 0, Math.PI * 2);
    c.fill();

    // Twin catchlights
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(ex - 2.6, eyeY - 2.4, 2.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(ex + 2.2, eyeY + 2.4, 1.1, 0, Math.PI * 2); c.fill();

    // Clean lash line
    c.strokeStyle = '#2d1c16';
    c.lineWidth = p.id === 'mom' ? 3.2 : 2.5;
    c.lineCap = 'round';
    c.beginPath();
    c.ellipse(ex, eyeY, eyeRx + 0.5, eyeRy, 0, Math.PI * 1.08, Math.PI * 1.92);
    c.stroke();
    if (p.id === 'mom') {
      c.beginPath();
      c.moveTo(ex + side * (eyeRx - 1), eyeY - 3);
      c.lineTo(ex + side * (eyeRx + 4), eyeY - 6);
      c.stroke();
    }

    // Expressive eyebrows strictly above eyes
    c.strokeStyle = p.hairLo || p.hair;
    c.lineWidth = p.id === 'mom' ? 3.2 : 4.2;
    c.beginPath();
    c.moveTo(ex - side * 11, browY + 2);
    c.quadraticCurveTo(ex, browY - (p.id === 'mom' ? 3.5 : 2), ex + side * 11, browY + 1);
    c.stroke();
  }

  // Freckles for Soren
  if (p.freckles) {
    c.fillStyle = 'rgba(165,92,52,0.58)';
    for (const [fx, fy] of [
      [-31, 138], [-25, 142], [-35, 144], [-21, 137],
      [31, 138], [25, 142], [35, 144], [21, 137],
      [-5, 137], [5, 138]
    ]) {
      c.beginPath(); c.arc(cx + fx, fy, 1.6, 0, Math.PI * 2); c.fill();
    }
  }

  // Warm gentle smile + subtle rosy tint
  c.strokeStyle = p.id === 'mom' ? '#b0564b' : '#8e4c3f';
  c.lineWidth = 2.8;
  c.lineCap = 'round';
  const sw = p.id === 'kid' ? 16 : 14;
  c.beginPath();
  c.moveTo(cx - sw, smileY - 2);
  c.quadraticCurveTo(cx, smileY + (p.id === 'kid' ? 9 : 6.5), cx + sw, smileY - 2);
  c.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

function createMerleCoatTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  // Rich warm merle ivory-fawn base
  c.fillStyle = '#d8b59b';
  c.fillRect(0, 0, 256, 256);

  const blotches = [
    ['#b56544', 44, 58, 42, 26, 0.3], ['#b56544', 176, 130, 44, 30, -0.4], ['#b56544', 102, 206, 40, 28, 0.2],
    ['#b56544', 210, 42, 34, 24, 0.5], ['#9c4d32', 24, 168, 30, 22, -0.2], ['#9c4d32', 132, 68, 28, 18, 0.4],
    ['#743925', 68, 84, 18, 13, -0.3], ['#743925', 196, 86, 16, 18, 0.2], ['#743925', 46, 182, 20, 14, 0.5],
    ['#743925', 148, 182, 18, 14, -0.4], ['#efe3d3', 124, 38, 30, 16, 0.1], ['#efe3d3', 90, 134, 24, 14, -0.2]
  ];
  for (const [col, x, y, rx, ry, rot] of blotches) {
    c.fillStyle = col;
    c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill();
  }
  // Fine merle ticking speckles & painterly fur strokes
  c.fillStyle = '#5c2b1a';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 53 + 17) % 244 + 6;
    const sy = (i * 89 + 23) % 244 + 6;
    c.beginPath(); c.ellipse(sx, sy, 4 + (i % 4), 2.5 + (i % 3), i * 0.7, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = 'rgba(255,245,232,0.22)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 70; i++) {
    const fx = (i * 37) % 256;
    const fy = (i * 61) % 244;
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 5, fy + 9); c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createAussieHeadTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  // Rich mottled cinnamon-red merle coat
  c.fillStyle = '#ab5c3e';
  c.fillRect(0, 0, 256, 256);

  for (const [col, x, y, rx, ry, rot] of [
    ['#c98362', 78, 92, 34, 28, 0.2], ['#c98362', 178, 92, 34, 28, -0.2],
    ['#6c3622', 94, 72, 16, 13, 0.4], ['#6c3622', 168, 108, 14, 16, -0.3],
    ['#6c3622', 52, 118, 14, 12, 0.1], ['#6c3622', 204, 78, 15, 11, 0.3],
    ['#6c3622', 36, 178, 22, 18, 0.2], ['#c98362', 220, 176, 22, 18, -0.2]
  ]) {
    c.fillStyle = col;
    c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill();
  }

  // Soft warm copper-tan cheek markings & Aussie eyebrow pips
  c.fillStyle = '#dca268';
  for (const sx of [-28, 28]) {
    c.beginPath(); c.ellipse(128 + sx, 156, 14, 10, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(128 + sx * 0.68, 104, 6.5, 4.5, sx > 0 ? 0.25 : -0.25, 0, Math.PI * 2); c.fill();
  }

  // Crisp signature Australian Shepherd white facial blaze + lower muzzle & chest transition
  c.fillStyle = '#f6efe4';
  c.beginPath();
  c.moveTo(128, 36);
  c.quadraticCurveTo(136, 74, 133, 112);
  c.quadraticCurveTo(140, 134, 162, 160);
  c.quadraticCurveTo(156, 212, 128, 220);
  c.quadraticCurveTo(100, 212, 94, 160);
  c.quadraticCurveTo(116, 134, 123, 112);
  c.quadraticCurveTo(120, 74, 128, 36);
  c.closePath();
  c.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

function buildWeapon(THREE, item) {
  const g = new THREE.Group();
  if (!item || item === 'none') return g;

  if (item === 'wand') {
    const rod = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.56, 8), mat(THREE, 0xcad2e0, { metal: 0.5, rough: 0.3 })));
    rod.position.y = 0.28;
    const hook = sh(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI * 1.4), mat(THREE, 0xcad2e0, { metal: 0.5 })));
    hook.position.set(0.04, -0.02, 0);
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.13 : 0.055;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.035, bevelEnabled: false });
    starGeo.center();
    const star = new THREE.Mesh(starGeo, mat(THREE, 0xfff3b0, { emissive: 0xffd750, emissiveIntensity: 1.0, rough: 0.2 }));
    star.position.y = 0.64;
    g.add(rod, hook, star);
    g.userData.tip = star;
  } else if (item === 'hanger') {
    const wireMat = mat(THREE, 0xd0d6de, { metal: 0.55, rough: 0.3 });
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 10, Math.PI * 1.3), wireMat);
    hook.position.y = 0.22;
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), wireMat);
    barL.rotation.z = 0.95; barL.position.set(-0.08, 0.13, 0);
    const barR = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), wireMat);
    barR.rotation.z = -0.95; barR.position.set(0.08, 0.13, 0);
    const barB = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 6), wireMat);
    barB.rotation.z = Math.PI / 2; barB.position.set(0, 0.06, 0);
    const shirt = sh(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.06), mat(THREE, 0xe87b64)));
    shirt.position.set(0, -0.05, 0);
    g.add(hook, barL, barR, barB, shirt);
  } else if (item === 'staff') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.35, 0),
      new THREE.Vector3(0.02, 0.35, 0.01),
      new THREE.Vector3(-0.02, 0.95, -0.02),
      new THREE.Vector3(-0.09, 1.28, 0.02),
      new THREE.Vector3(0.03, 1.38, 0.04)
    ]);
    const shaft = sh(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.036, 7, false), mat(THREE, 0x5c3e26)));
    const grip = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), mat(THREE, 0x2e2014)));
    grip.position.y = 0.28;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat(THREE, 0xd4eeff, { emissive: 0x7bc8ff, emissiveIntensity: 1.1, rough: 0.15 }));
    gem.position.set(0, 1.24, 0.02);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), mat(THREE, 0x629642));
    leaf.scale.set(1.6, 0.7, 0.7);
    leaf.position.set(0.06, 0.96, 0);
    g.add(shaft, grip, gem, leaf);
    g.userData.tip = gem;
  } else if (item === 'broom') {
    const shaft = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8), mat(THREE, 0x8a6a3a)));
    shaft.position.y = 0.42;
    const head = sh(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 8), mat(THREE, 0xc8a860)));
    head.position.y = -0.25;
    g.add(shaft, head);
  } else if (item === 'sword' || item === 'toysword') {
    const glow = item === 'sword';
    const blade = sh(new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.72, 4),
      mat(THREE, glow ? 0xffe69a : 0xc89a60, glow ? { emissive: 0xffb838, emissiveIntensity: 0.55 } : {})
    ));
    blade.scale.set(1, 1, 0.45);
    blade.position.y = 0.44;
    const guard = sh(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.08), mat(THREE, 0x6b4a2e)));
    guard.position.y = 0.08;
    const pommel = sh(new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), mat(THREE, 0xd9a83a)));
    pommel.position.y = -0.02;
    g.add(blade, guard, pommel);
  } else if (item === 'gavel') {
    const handle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 8), mat(THREE, 0x6b4022)));
    handle.position.y = 0.26;
    const head = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 10), mat(THREE, 0x8a542e)));
    head.rotation.z = Math.PI / 2;
    head.position.y = 0.55;
    g.add(handle, head);
  } else if (item === 'ladle') {
    const handle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), mat(THREE, 0xb8bcc0, { metal: 0.5 })));
    handle.position.y = 0.26;
    const cup = sh(new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat(THREE, 0x90dc6a, { emissive: 0x4ca832, emissiveIntensity: 0.3 })));
    cup.position.y = 0.54;
    g.add(handle, cup);
  } else if (item === 'scalpel') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.02), mat(THREE, 0x9ad8ff, { emissive: 0x5ab8ff, emissiveIntensity: 0.5 }));
    b.position.y = 0.22;
    g.add(b);
  } else if (item === 'knife') {
    const b = sh(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.36, 4), mat(THREE, 0xd8dde0, { metal: 0.6 })));
    b.position.y = 0.22;
    g.add(b);
  }
  return g;
}

function buildTailoredTorsoGeometry(THREE, waistScale = 1.0) {
  const w = waistScale;
  const pts = [
    new THREE.Vector2(0.001, 0.45),
    new THREE.Vector2(0.185 * (0.5 + 0.5 * w), 0.46),
    new THREE.Vector2(0.188 * (0.5 + 0.5 * w), 0.52),
    new THREE.Vector2(0.158 * w, 0.61),
    new THREE.Vector2(0.178 * w, 0.72),
    new THREE.Vector2(0.205, 0.84),
    new THREE.Vector2(0.208, 0.92),
    new THREE.Vector2(0.155, 0.97),
    new THREE.Vector2(0.068, 0.995),
    new THREE.Vector2(0.001, 0.995)
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.04, 1.0, 0.72);
  geo.computeVertexNormals();
  return geo;
}

function buildSculptedHeadGeometry(THREE) {
  const geo = new THREE.SphereGeometry(0.21, 28, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    y *= 1.06;
    if (y < -0.04) {
      const k = Math.min(1, (-y - 0.04) / 0.19);
      x *= 1 - 0.16 * k;
      z *= 1 - 0.08 * k;
    }
    if (y > -0.08 && y < 0.02) {
      // Soft cheek warmth
      const ck = 1 - Math.abs(y + 0.03) / 0.06;
      x *= 1 + 0.03 * ck;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.rotateY(-Math.PI / 2); // Map canvas center u=0.5 straight forward to +Z
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build an articulated, expressive 3D storybook person rig (Nicole/Mom, Matt/Dad, Soren, & Friends).
 */
export function createPersonRig(THREE, p, itemOverride = null, opts = {}) {
  const root = new THREE.Group();
  const s = (p.scale || 1) * 1.06;

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.38 * s, 16),
    new THREE.MeshBasicMaterial({ color: 0x0b160e, transparent: true, opacity: 0.3, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45 * s, 0.58 * s, 20),
    new THREE.MeshBasicMaterial({ color: p.col, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  ring.visible = false;
  root.add(ring);

  const bodyPivot = new THREE.Group();
  bodyPivot.scale.setScalar(s);
  root.add(bodyPivot);

  const stripeTex = p.stripes ? createStripedSweaterTexture(THREE) : null;
  const torsoMat = mat(THREE, p.top, { map: stripeTex, rough: 0.78 });
  const pantsMat = mat(THREE, p.pants, { rough: 0.8 });
  const shoeMat = mat(THREE, 0x3b2a22, { rough: 0.72 });
  const soleMat = mat(THREE, 0x1e1917, { rough: 0.9 });
  const skinMat = mat(THREE, p.skin, { rough: 0.68 });
  const headMat = mat(THREE, 0xffffff, { map: createFaceTexture(THREE, p), rough: 0.65, metal: 0.02 });
  const capeMat = mat(THREE, p.cloak || p.top, { rough: 0.85 });
  const hairMat = mat(THREE, p.hair, { rough: 0.72 });
  const hairHiMat = mat(THREE, p.hairHi || p.hair, { rough: 0.68 });

  // Pelvis / waistband connecting tailored torso to articulated legs
  const pelvis = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.165 * (p.waist || 1), 0.175 * (p.waist || 1), 0.1, 12), pantsMat));
  pelvis.scale.set(1.02, 1, 0.72);
  pelvis.position.y = 0.47;
  bodyPivot.add(pelvis);

  // Articulated 2-Segment Legs (Thigh -> Knee -> Lower Leg -> Rounded Shoe)
  const thighGeo = new THREE.CylinderGeometry(0.072, 0.056, 0.23, 10);
  thighGeo.translate(0, -0.11, 0);
  const shinGeo = new THREE.CylinderGeometry(0.056, 0.046, 0.22, 10);
  shinGeo.translate(0, -0.11, 0);
  const shoeUpperGeo = new THREE.SphereGeometry(0.068, 12, 8);
  shoeUpperGeo.scale(0.85, 0.68, 1.55);
  shoeUpperGeo.translate(0, -0.22, 0.032);
  const shoeSoleGeo = new THREE.CylinderGeometry(0.062, 0.066, 0.025, 10);
  shoeSoleGeo.scale(0.85, 1, 1.55);
  shoeSoleGeo.translate(0, -0.25, 0.032);

  function buildLeg(xOffset) {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.47, 0);
    const knee = new THREE.Group();
    knee.position.set(0, -0.21, 0);
    knee.add(
      sh(new THREE.Mesh(shinGeo, pantsMat)),
      sh(new THREE.Mesh(shoeUpperGeo, shoeMat)),
      sh(new THREE.Mesh(shoeSoleGeo, soleMat))
    );
    hip.add(sh(new THREE.Mesh(thighGeo, pantsMat)), knee);
    bodyPivot.add(hip);
    return { hip, knee };
  }
  const legL = buildLeg(-0.095);
  const legR = buildLeg(0.095);

  // Tailored Sculpted Torso
  const torso = sh(new THREE.Mesh(buildTailoredTorsoGeometry(THREE, p.waist || 1), torsoMat));
  bodyPivot.add(torso);

  if (p.collar) {
    const colMesh = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.16, 0.09, 12), mat(THREE, p.collar)));
    colMesh.scale.set(1, 1, 0.76);
    colMesh.position.y = 0.96;
    const strap = sh(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.016, 6, 18), mat(THREE, 0x6b4728)));
    strap.scale.set(0.95, 1.45, 0.72);
    strap.position.set(0, 0.72, 0);
    strap.rotation.z = 0.65;
    bodyPivot.add(colMesh, strap);
  }
  if (p.hood) {
    const hood = sh(new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 8), mat(THREE, 0x1a486b)));
    hood.scale.set(1.25, 0.65, 0.85);
    hood.position.set(0, 0.96, -0.12);
    const strMat = mat(THREE, 0xeae6dc);
    for (const sx of [-0.045, 0.045]) {
      const ds = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), strMat);
      ds.position.set(sx, 0.86, 0.145);
      bodyPivot.add(ds);
    }
    bodyPivot.add(hood);
  }
  if (p.apron) {
    const ap = sh(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.44, 0.05), mat(THREE, 0xefece4)));
    ap.position.set(0, 0.64, 0.135);
    bodyPivot.add(ap);
  }

  // Flowing Draped Cape + Mantle (hidden when opts.plain)
  const capeGroup = new THREE.Group();
  const mantle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.12, 12), capeMat));
  mantle.scale.set(1.08, 1, 0.76);
  mantle.position.set(0, 0.92, -0.02);
  const cape = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 0.56, 10, 1, false, Math.PI * 0.64, Math.PI * 0.72), capeMat));
  cape.position.set(0, 0.65, -0.05);
  capeGroup.add(mantle, cape);
  capeGroup.visible = !opts.plain && !!p.cloak;
  bodyPivot.add(capeGroup);

  // Slender Neck
  const neck = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.14, 10), skinMat));
  neck.position.y = 1.03;
  bodyPivot.add(neck);

  // Expressive Sculpted Head + Mapped Storybook Face
  const head = new THREE.Group();
  head.position.y = 1.22;
  const skull = sh(new THREE.Mesh(buildSculptedHeadGeometry(THREE), headMat));
  head.add(skull);

  // Delicate Button Nose & Sculpted Ears
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), skinMat);
  nose.scale.set(1.15, 0.85, 1.05);
  nose.position.set(0, -0.026, 0.212);
  head.add(nose);

  const earGeo = new THREE.SphereGeometry(0.042, 8, 6);
  earGeo.scale(0.55, 1.05, 0.82);
  for (const sx of [-1, 1]) {
    const ear = sh(new THREE.Mesh(earGeo, skinMat));
    ear.position.set(sx * 0.202, -0.01, -0.015);
    ear.rotation.y = sx * -0.25;
    head.add(ear);
  }

  // Open wire glasses for Friends who wear glasses (none on Mom or Dad)
  if (p.glasses === 'round' || p.glasses === 'rect') {
    const gMat = mat(THREE, 0x2a2026, { metal: 0.35 });
    for (const sx of [-0.072, 0.072]) {
      const rim = p.glasses === 'round'
        ? new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 6, 14), gMat)
        : new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.056, 0.01), new THREE.MeshBasicMaterial({ color: 0x2a2026, wireframe: true }));
      rim.position.set(sx, 0.008, 0.215);
      head.add(rim);
    }
  }

  // Sculpted Hairstyles — Every style keeps front hairline strictly ABOVE eyebrows (y >= +0.11)!
  let ponytailPivot = null;
  if (p.style === 'pony') {
    // High-forehead tilted base cap (zero brow coverage) + parted sweeping locks + bright red ponytail
    const capBase = sh(new THREE.Mesh(new THREE.SphereGeometry(0.222, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat));
    capBase.scale.set(1.02, 1.06, 1.02);
    capBase.rotation.x = -0.58;
    head.add(capBase);

    const partL = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.215, 0.08),
      new THREE.Vector3(-0.13, 0.175, 0.16),
      new THREE.Vector3(-0.2, 0.09, 0.08),
      new THREE.Vector3(-0.19, -0.02, -0.08)
    ]), 12, 0.045, 7, false), hairHiMat));
    const partR = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03, 0.215, 0.08),
      new THREE.Vector3(0.09, 0.178, 0.17),
      new THREE.Vector3(0.195, 0.095, 0.08),
      new THREE.Vector3(0.19, -0.02, -0.08)
    ]), 12, 0.046, 7, false), hairHiMat));
    head.add(partL, partR);

    const scrunchie = sh(new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.02, 8, 12), mat(THREE, p.scrunchie || 0x269e94)));
    scrunchie.position.set(0, 0.05, -0.215);
    head.add(scrunchie);

    ponytailPivot = new THREE.Group();
    ponytailPivot.position.set(0, 0.05, -0.225);
    const tailWave = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.015, -0.09, -0.09),
      new THREE.Vector3(-0.01, -0.24, -0.1),
      new THREE.Vector3(0, -0.35, -0.04)
    ]), 14, 0.062, 8, false), hairMat));
    const tailLock = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, -0.01, -0.02),
      new THREE.Vector3(0.05, -0.14, -0.11),
      new THREE.Vector3(0.02, -0.29, -0.07)
    ]), 10, 0.038, 7, false), hairHiMat));
    ponytailPivot.add(tailWave, tailLock);
    head.add(ponytailPivot);
  } else if (p.style === 'poofy') {
    // High-forehead tidy base + voluminous sculpted POOFY wavy crown!
    const capBase = sh(new THREE.Mesh(new THREE.SphereGeometry(0.222, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat));
    capBase.scale.set(1.02, 1.06, 1.02);
    capBase.rotation.x = -0.62;
    head.add(capBase);

    const puffs = [
      [0, 0.255, 0.02, 0.095, 1.25, 0.85, 1.15, true],
      [-0.085, 0.235, 0.05, 0.082, 1.1, 0.88, 1.05, false],
      [0.085, 0.24, 0.04, 0.084, 1.1, 0.9, 1.05, true],
      [-0.045, 0.215, 0.13, 0.072, 1.25, 0.85, 0.95, true],
      [0.05, 0.21, 0.125, 0.074, 1.2, 0.85, 0.95, false],
      [-0.145, 0.185, 0.06, 0.068, 0.95, 1.05, 1.0, false],
      [0.145, 0.185, 0.06, 0.068, 0.95, 1.05, 1.0, true],
      [-0.185, 0.11, 0.0, 0.064, 0.85, 1.15, 1.05, false],
      [0.185, 0.11, 0.0, 0.064, 0.85, 1.15, 1.05, true],
      [0, 0.23, -0.09, 0.092, 1.2, 0.95, 1.05, false],
      [-0.11, 0.19, -0.12, 0.08, 1.0, 1.0, 1.0, true],
      [0.11, 0.19, -0.12, 0.08, 1.0, 1.0, 1.0, false],
      [0, 0.13, -0.18, 0.085, 1.2, 1.05, 0.9, false],
      [-0.11, 0.09, -0.17, 0.072, 1.0, 1.1, 0.95, false],
      [0.11, 0.09, -0.17, 0.072, 1.0, 1.1, 0.95, true]
    ];
    for (const [x, y, z, r, sx, sy, sz, hi] of puffs) {
      const pf = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hi ? hairHiMat : hairMat));
      pf.scale.set(sx, sy, sz);
      pf.position.set(x, y, z);
      head.add(pf);
    }
  } else if (p.style === 'kid') {
    // Tilted way back so front edge stays at y >= +0.13 (strictly above forehead, NEVER near eyes!)
    const capBase = sh(new THREE.Mesh(new THREE.SphereGeometry(0.222, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat));
    capBase.scale.set(1.02, 1.06, 1.02);
    capBase.rotation.x = -0.66;
    head.add(capBase);

    // Side-swept tousled boyish crest high on the forehead
    const sweep1 = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.09, 0.21, 0.08),
      new THREE.Vector3(0.01, 0.185, 0.165),
      new THREE.Vector3(0.13, 0.155, 0.13),
      new THREE.Vector3(0.19, 0.09, 0.03)
    ]), 12, 0.044, 7, false), hairHiMat));
    const sweep2 = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.05, 0.24, 0.02),
      new THREE.Vector3(0.06, 0.215, 0.11),
      new THREE.Vector3(0.15, 0.17, 0.07)
    ]), 10, 0.042, 7, false), hairMat));
    const cowlick1 = sh(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.13, 7), hairHiMat));
    cowlick1.position.set(-0.04, 0.26, -0.02);
    cowlick1.rotation.set(-0.35, 0, 0.45);
    const cowlick2 = sh(new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 7), hairMat));
    cowlick2.position.set(0.04, 0.255, -0.04);
    cowlick2.rotation.set(-0.4, 0, -0.35);
    head.add(sweep1, sweep2, cowlick1, cowlick2);
  } else if (p.style === 'side' || p.style === 'buzz') {
    const capBase = sh(new THREE.Mesh(new THREE.SphereGeometry(0.221, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.50), hairMat));
    capBase.scale.set(1.02, 1.06, 1.02);
    capBase.rotation.x = -0.62;
    head.add(capBase);
  } else if (p.style === 'bald') {
    const fringe = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.208, 0.08, 12, 1, false, Math.PI * 0.6, Math.PI * 0.8), hairMat));
    fringe.position.set(0, 0.01, -0.02);
    head.add(fringe);
  }

  if (p.beret) {
    const br = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.205, 0.085, 12), mat(THREE, p.beret)));
    br.position.set(-0.02, 0.21, -0.02);
    br.rotation.z = 0.18;
    head.add(br);
  }
  if (p.beard) {
    const brd = sh(new THREE.Mesh(new THREE.SphereGeometry(0.202, 12, 8, 0, Math.PI * 2, Math.PI * 0.54, Math.PI * 0.36), mat(THREE, p.beard)));
    brd.position.set(0, -0.045, 0.03);
    head.add(brd);
  }
  if (p.mustache) {
    const mst = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.04), mat(THREE, p.mustache));
    mst.position.set(0, -0.065, 0.205);
    head.add(mst);
  }
  bodyPivot.add(head);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 6, 12), mat(THREE, 0xf2c040, { metal: 0.5, rough: 0.25 }));
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 0.2;
  crown.visible = false;
  head.add(crown);

  // Articulated Arms + Shoulder Caps + Sculpted Hands
  const shoulderGeo = new THREE.SphereGeometry(0.064, 8, 6);
  const armGeo = new THREE.CylinderGeometry(0.054, 0.044, 0.32, 10);
  armGeo.translate(0, -0.15, 0);
  const handGeo = new THREE.SphereGeometry(0.046, 8, 6);
  handGeo.scale(0.9, 1.05, 1.15);
  handGeo.translate(0, -0.33, 0);

  const armLPivot = new THREE.Group();
  armLPivot.position.set(-0.24, 0.91, 0);
  armLPivot.add(sh(new THREE.Mesh(shoulderGeo, torsoMat)), sh(new THREE.Mesh(armGeo, torsoMat)), sh(new THREE.Mesh(handGeo, skinMat)));

  const armRPivot = new THREE.Group();
  armRPivot.position.set(0.24, 0.91, 0);
  armRPivot.add(sh(new THREE.Mesh(shoulderGeo, torsoMat)), sh(new THREE.Mesh(armGeo, torsoMat)), sh(new THREE.Mesh(handGeo, skinMat)));

  const weapon = buildWeapon(THREE, itemOverride || p.item);
  weapon.position.set(0, -0.33, 0.045);
  weapon.rotation.x = Math.PI / 2.3;
  armRPivot.add(weapon);

  const phone = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.145, 0.025),
    mat(THREE, 0xa6d4ff, { emissive: 0x6ab4ff, emissiveIntensity: 0.9 })
  );
  phone.position.set(0.14, 0.86, 0.25);
  phone.rotation.x = -0.45;
  phone.visible = false;
  bodyPivot.add(phone);

  bodyPivot.add(armLPivot, armRPivot);

  // Traps
  const trapGroup = new THREE.Group();
  root.add(trapGroup);
  const jelly = new THREE.Mesh(
    new THREE.SphereGeometry(0.76 * s, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x8be068, transparent: true, opacity: 0.44, roughness: 0.12 })
  );
  jelly.position.y = 0.8 * s;
  jelly.visible = false;
  const roots = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45 * s, 0.65 * s, 0.68 * s, 10),
    mat(THREE, 0x5e4228, { flat: true })
  );
  roots.position.y = 0.34 * s;
  roots.visible = false;
  trapGroup.add(jelly, roots);

  const revRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 20),
    new THREE.MeshBasicMaterial({ color: 0xff8fa0, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false })
  );
  revRing.rotation.x = -Math.PI / 2;
  revRing.position.y = 0.06;
  revRing.visible = false;
  root.add(revRing);

  let lastOutfit = -1;
  function applyOutfit(idx) {
    if (idx === lastOutfit) return;
    lastOutfit = idx;
    const of = OUTFITS[idx] || OUTFITS[0];
    torsoMat.map = idx === 0 ? stripeTex : null;
    torsoMat.color.set(of.top || p.top);
    torsoMat.needsUpdate = true;
    const capeCol = opts.plain && idx === 0 ? null : (of.cape || (idx === 0 ? p.cloak : null));
    capeGroup.visible = !!capeCol;
    if (capeCol) capeMat.color.set(capeCol);
    crown.visible = idx === 3 || idx === 4;
  }

  function update(h, isLead, outfitIdx, hopY = 0, t = 0) {
    applyOutfit(outfitIdx);
    const mv = h.mv || 0;
    const sw = Math.sin(h.w || 0) * mv * 0.72;
    if (h.seated) {
      legL.hip.rotation.x = -1.48;
      legR.hip.rotation.x = -1.48;
      legL.knee.rotation.x = 1.44;
      legR.knee.rotation.x = 1.44;
    } else {
      legL.hip.rotation.x = sw;
      legR.hip.rotation.x = -sw;
      legL.knee.rotation.x = mv > 0.05 ? Math.max(0, -sw) * 0.48 : 0;
      legR.knee.rotation.x = mv > 0.05 ? Math.max(0, sw) * 0.48 : 0;
    }
    armLPivot.rotation.x = -sw * 0.75;

    const ap = h.atk > 0 ? 1 - h.atk / (h.atkD || 0.22) : -1;
    if (h.phone > 0) {
      armRPivot.rotation.x = -0.9;
      weapon.visible = false;
      phone.visible = true;
    } else if (ap >= 0) {
      armRPivot.rotation.x = -2.2 + Math.sin(ap * Math.PI) * 2.5;
      weapon.visible = true;
      phone.visible = false;
    } else {
      armRPivot.rotation.x = sw * 0.6 - 0.22;
      weapon.visible = true;
      phone.visible = false;
    }

    if (weapon.userData.tip) weapon.userData.tip.rotation.y = t * 3.5;
    if (ponytailPivot) {
      ponytailPivot.rotation.x = -0.1 + mv * 0.26 + Math.sin(t * 3.2) * 0.05;
      ponytailPivot.rotation.z = sw * 0.14;
    }

    bodyPivot.position.y = hopY + Math.abs(Math.cos(h.w || 0)) * 0.055 * mv;
    if (h.dir) {
      const targetYaw = Math.atan2(h.dir[0], h.dir[1]);
      let df = targetYaw - bodyPivot.rotation.y;
      while (df > Math.PI) df -= Math.PI * 2;
      while (df < -Math.PI) df += Math.PI * 2;
      bodyPivot.rotation.y += df * 0.35;
    } else {
      bodyPivot.rotation.y = h.f >= 0 ? Math.PI * 0.25 : -Math.PI * 0.75;
    }

    cape.rotation.x = 0.08 + mv * 0.28 + Math.sin(t * 2.4) * 0.04;
    ring.visible = isLead;
    if (isLead) {
      const rp = 1 + Math.sin(t * 4) * 0.05;
      ring.scale.set(rp, rp, 1);
    }

    jelly.visible = h.trap === 'jelly' || h.trap === 'ice' || h.trap === 'mute';
    if (jelly.visible) {
      jelly.material.color.setHex(h.trap === 'ice' ? 0xb8e2ff : h.trap === 'mute' ? 0x9aa4b8 : 0x8be068);
    }
    roots.visible = h.trap === 'roots';
    revRing.visible = h.down > 0;
    if (h.down > 0) {
      bodyPivot.rotation.z = 0.45;
      revRing.scale.setScalar(0.75 + Math.min(1, h.revT || 0) * 0.45);
    } else {
      bodyPivot.rotation.z = 0;
    }
  }

  return { root, bodyPivot, update };
}

/**
 * Build Esperanza (Red Merle mini Australian Shepherd) — artistic, anatomically sculpted 3D Aussie!
 */
export function createDogRig(THREE) {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.48, 18),
    new THREE.MeshBasicMaterial({ color: 0x0b160e, transparent: true, opacity: 0.3, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const dogPivot = new THREE.Group();
  root.add(dogPivot);

  const merleMat = mat(THREE, 0xffffff, { map: createMerleCoatTexture(THREE), rough: 0.78 });
  const aussieHeadMat = mat(THREE, 0xffffff, { map: createAussieHeadTexture(THREE), rough: 0.74 });
  const creamMat = mat(THREE, 0xf6efe4, { rough: 0.8 });
  const russetMat = mat(THREE, 0xb56544, { rough: 0.8 });
  const darkMerleMat = mat(THREE, 0x6c3622, { rough: 0.8 });
  const innerEarMat = mat(THREE, 0xe8b4a8, { rough: 0.85 });
  const pinkMat = mat(THREE, 0xd8407e, { rough: 0.5 });
  const goldMat = mat(THREE, 0xf2c040, { metal: 0.55, rough: 0.25 });

  // Anatomically Sculpted Canine Body: Deep Broad Ribcage -> Tucked Loin/Waist -> Muscular Haunches
  const bodyPts = [
    new THREE.Vector2(0.001, -0.35),
    new THREE.Vector2(0.115, -0.31),
    new THREE.Vector2(0.165, -0.22), // Hindquarters
    new THREE.Vector2(0.132, -0.10), // Tucked slim waist
    new THREE.Vector2(0.145, -0.01),
    new THREE.Vector2(0.192, 0.11),  // Deep ribcage
    new THREE.Vector2(0.195, 0.20),
    new THREE.Vector2(0.142, 0.29),  // Tapered chest
    new THREE.Vector2(0.001, 0.33)
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 20);
  bodyGeo.rotateX(Math.PI / 2); // Lathe Y axis -> spine Z axis
  const bPos = bodyGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    let y = bPos.getY(i);
    const z = bPos.getZ(i);
    // Keep top spine gently level while carving athletic upward belly tuck at waist (z around -0.09)
    const tuck = Math.exp(-((z + 0.09) * (z + 0.09)) / 0.018);
    if (y < 0) y *= 1.0 - 0.34 * tuck;
    else y *= 0.92;
    const chestDeep = Math.exp(-((z - 0.14) * (z - 0.14)) / 0.022);
    if (y < 0) y -= 0.032 * chestDeep;
    bPos.setXYZ(i, x * 0.92, y + 0.45, z);
  }
  bodyGeo.computeVertexNormals();
  const bodyMesh = sh(new THREE.Mesh(bodyGeo, merleMat));
  dogPivot.add(bodyMesh);

  // Fluffy Layered White Aussie Chest Ruff / Mane + Feathered Haunch Tufts
  const ruffGeo = new THREE.ConeGeometry(0.078, 0.19, 8);
  ruffGeo.rotateX(Math.PI * 0.85);
  for (const [rx, ry, rz, ryRot, sc] of [
    [0, 0.35, 0.27, 0, 1.2],
    [-0.085, 0.38, 0.24, -0.4, 0.95],
    [0.085, 0.38, 0.24, 0.4, 0.95],
    [0, 0.44, 0.28, 0, 1.05],
    [-0.06, 0.48, 0.25, -0.28, 0.9],
    [0.06, 0.48, 0.25, 0.28, 0.9]
  ]) {
    const rf = sh(new THREE.Mesh(ruffGeo, creamMat));
    rf.scale.setScalar(sc);
    rf.position.set(rx, ry, rz);
    rf.rotation.y = ryRot;
    dogPivot.add(rf);
  }
  for (const sx of [-0.095, 0.095]) {
    const britch = sh(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), merleMat));
    britch.scale.set(0.62, 0.95, 0.85);
    britch.position.set(sx, 0.40, -0.265);
    dogPivot.add(britch);
  }

  // Graceful Arched Neck
  const neck = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.24, 14), creamMat));
  neck.position.set(0, 0.56, 0.25);
  neck.rotation.x = 0.44;
  dogPivot.add(neck);

  // Fitted Pink Harness + Girth Strap + Shining Gold Tag
  const girthStrap = sh(new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.022, 8, 20), pinkMat));
  girthStrap.scale.set(0.92, 1.08, 1.0);
  girthStrap.position.set(0, 0.44, 0.11);
  const chestStrap = sh(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 8, 18), pinkMat));
  chestStrap.rotation.x = 0.68;
  chestStrap.position.set(0, 0.45, 0.21);
  const topStrap = sh(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.18), pinkMat));
  topStrap.position.set(0, 0.625, 0.14);
  const collarTag = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 10), goldMat);
  collarTag.rotation.x = Math.PI / 2;
  collarTag.position.set(0, 0.35, 0.34);
  dogPivot.add(girthStrap, chestStrap, topStrap, collarTag);

  // Expressive Sculpted Aussie Head + Blaze + Tapered Muzzle + Folded Triangular Ears
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.35);

  const craniumGeo = new THREE.SphereGeometry(0.182, 24, 18);
  const cPos = craniumGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    let x = cPos.getX(i);
    let y = cPos.getY(i);
    let z = cPos.getZ(i);
    y *= 0.96;
    if (z > 0.04) x *= 0.94; // Gentle facial taper forward toward stop
    cPos.setXYZ(i, x, y, z);
  }
  craniumGeo.rotateY(-Math.PI / 2); // Align white facial blaze u=0.5 onto +Z
  craniumGeo.computeVertexNormals();
  const cranium = sh(new THREE.Mesh(craniumGeo, aussieHeadMat));

  // Tapered Sculpted Muzzle + Cheek Whisker Pads + Lower Jaw + Tongue
  const muzzle = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.088, 0.175, 14), creamMat));
  muzzle.scale.set(1.06, 0.86, 1.0);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.035, 0.175);

  const lowerJaw = sh(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.13), creamMat));
  lowerJaw.position.set(0, -0.082, 0.155);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.033, 10, 8), mat(THREE, 0x764236, { rough: 0.25 }));
  nose.scale.set(1.25, 0.85, 0.85);
  nose.position.set(0, -0.015, 0.262);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 6), mat(THREE, 0xe87b92, { rough: 0.4 }));
  tongue.scale.set(0.75, 0.35, 1.35);
  tongue.position.set(0, -0.088, 0.21);
  tongue.rotation.x = 0.45;

  // Soulful Icy-Blue Aussie Eyes with Dark Rims & Twin Catchlights
  const rimMat = mat(THREE, 0x3b2218, { rough: 0.3 });
  const irisMat = mat(THREE, 0x8ed4fa, { emissive: 0x3b8ac4, emissiveIntensity: 0.32, rough: 0.2 });
  const pupilMat = mat(THREE, 0x161014, { rough: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const sx of [-0.075, 0.075]) {
    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), rimMat);
    rim.position.set(sx, 0.035, 0.15);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), irisMat);
    iris.position.set(sx, 0.035, 0.156);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), pupilMat);
    pup.position.set(sx, 0.035, 0.178);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), glintMat);
    gl.position.set(sx + 0.009, 0.044, 0.19);
    head.add(rim, iris, pup, gl);
  }

  // Signature Semi-Folded Aussie Triangular Ears (Asymmetric Red & Dark Merle)
  function buildAussieEar(outerMat, side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.115, 0.125, -0.01);
    pivot.rotation.set(0.18, side * -0.14, side * 0.18);

    const earRoot = sh(new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), outerMat));
    earRoot.scale.set(1.1, 0.72, 0.78);
    earRoot.position.set(side * 0.018, 0.022, 0);

    const flapPivot = new THREE.Group();
    flapPivot.position.set(side * 0.036, 0.035, 0.012);
    flapPivot.rotation.set(0.55, 0, side * 0.24);

    const flapGeo = new THREE.ConeGeometry(0.065, 0.13, 4);
    flapGeo.scale(1.12, 1.0, 0.34);
    flapGeo.translate(0, -0.06, 0);
    const flap = sh(new THREE.Mesh(flapGeo, outerMat));
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.095, 4), innerEarMat);
    inner.scale.set(1.0, 1.0, 0.24);
    inner.position.set(0, -0.055, 0.012);
    flapPivot.add(flap, inner);

    pivot.add(earRoot, flapPivot);
    return pivot;
  }
  const earL = buildAussieEar(russetMat, -1);
  const earR = buildAussieEar(darkMerleMat, 1);

  head.add(cranium, muzzle, lowerJaw, nose, tongue, earL, earR);
  dogPivot.add(head);

  // Feathery Plumed Tail (Russet base -> Fluffy Cream Plume Tip)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.51, -0.31);
  const tailStem = sh(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.07, -0.1),
    new THREE.Vector3(0, 0.16, -0.18),
    new THREE.Vector3(0, 0.22, -0.24)
  ]), 12, 0.042, 7, false), russetMat));
  const tailPlume = sh(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), creamMat));
  tailPlume.scale.set(0.8, 0.9, 1.45);
  tailPlume.position.set(0, 0.18, -0.2);
  tailPlume.rotation.x = 0.55;
  tailPivot.add(tailStem, tailPlume);
  dogPivot.add(tailPivot);

  // Articulated Front Legs + Angled Canine Hind Legs (with true Hock Joint!)
  const fUpperGeo = new THREE.CylinderGeometry(0.048, 0.04, 0.15, 8);
  fUpperGeo.translate(0, -0.075, 0);
  const fLowerGeo = new THREE.CylinderGeometry(0.038, 0.032, 0.15, 8);
  fLowerGeo.translate(0, -0.075, 0);
  const pawGeo = new THREE.SphereGeometry(0.044, 10, 8);
  pawGeo.scale(0.9, 0.62, 1.32);
  pawGeo.translate(0, -0.015, 0.02);

  function buildFrontLeg(x) {
    const hip = new THREE.Group();
    hip.position.set(x, 0.34, 0.17);
    const upper = sh(new THREE.Mesh(fUpperGeo, creamMat));
    upper.rotation.x = 0.15;
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.135, -0.02);
    const lower = sh(new THREE.Mesh(fLowerGeo, creamMat));
    const paw = sh(new THREE.Mesh(pawGeo, creamMat));
    paw.position.set(0, -0.145, 0);
    elbow.add(lower, paw);
    hip.add(upper, elbow);
    dogPivot.add(hip);
    return hip;
  }

  const hThighGeo = new THREE.CylinderGeometry(0.068, 0.046, 0.16, 10);
  hThighGeo.translate(0, -0.075, 0);
  const hShinGeo = new THREE.CylinderGeometry(0.038, 0.03, 0.17, 8);
  hShinGeo.translate(0, -0.085, 0);

  function buildHindLeg(x) {
    const hip = new THREE.Group();
    hip.position.set(x, 0.38, -0.21);
    const thigh = sh(new THREE.Mesh(hThighGeo, merleMat));
    thigh.rotation.x = -0.38; // Thigh angles down-back to hock
    const hock = new THREE.Group();
    hock.position.set(0, -0.14, -0.055);
    const shin = sh(new THREE.Mesh(hShinGeo, creamMat));
    shin.rotation.x = 0.22; // Metatarsal shin angles cleanly forward-down
    const paw = sh(new THREE.Mesh(pawGeo, creamMat));
    paw.position.set(0, -0.165, 0.035);
    hock.add(shin, paw);
    hip.add(thigh, hock);
    dogPivot.add(hip);
    return hip;
  }

  const legs = [
    buildFrontLeg(-0.11),
    buildFrontLeg(0.11),
    buildHindLeg(-0.115),
    buildHindLeg(0.115)
  ];

  function update(w, moving, hop = 0, t = 0, yaw = 0, alpha = 1) {
    const g = moving ? w * 1.4 : 0;
    legs[0].rotation.x = moving ? Math.sin(g) * 0.65 : 0;
    legs[1].rotation.x = moving ? -Math.sin(g) * 0.65 : 0;
    legs[2].rotation.x = moving ? -Math.sin(g) * 0.65 : 0;
    legs[3].rotation.x = moving ? Math.sin(g) * 0.65 : 0;
    tailPivot.rotation.z = Math.sin(t * 14) * 0.48;
    tailPivot.rotation.x = 0.12 + Math.sin(t * 7) * 0.08;
    tongue.visible = moving || hop > 0;
    head.rotation.z = Math.sin(t * 2.5) * 0.05;
    earL.rotation.z = -0.32 + (moving ? Math.sin(g * 2) * 0.12 : 0);
    earR.rotation.z = 0.32 - (moving ? Math.sin(g * 2) * 0.12 : 0);
    dogPivot.position.y = hop * 0.04 + (moving ? Math.abs(Math.sin(g)) * 0.055 : 0);
    dogPivot.rotation.y = yaw;
    root.visible = alpha > 0.02;
  }

  return { root, update };
}

/**
 * Build higher-detail low-poly 3D creatures (toad/slime, boar/acorn, crow, beetle).
 */
export function createEnemyRig(THREE, e) {
  const root = new THREE.Group();
  const sc = e.sc || 1;

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.44 * sc, 14),
    new THREE.MeshBasicMaterial({ color: 0x0b160e, transparent: true, opacity: 0.3, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  if (e.elite) {
    const eliteRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62 * sc, 0.8 * sc, 20),
      new THREE.MeshBasicMaterial({ color: 0xe04840, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    eliteRing.rotation.x = -Math.PI / 2;
    eliteRing.position.y = 0.04;
    root.add(eliteRing);
  }

  const body = new THREE.Group();
  body.scale.setScalar(sc);
  root.add(body);

  const dk = !!e.dark;
  const flashMats = [];
  const track = m => {
    m.userData.baseColor = m.color.getHex();
    flashMats.push(m);
    return m;
  };

  if (e.ai === 'slime') {
    const col = dk ? 0x7c6aa0 : 0x769a4a;
    const spotCol = dk ? 0x524274 : 0x4f6d2e;
    const base = sh(new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), track(mat(THREE, col, { rough: 0.52 }))));
    base.scale.set(1.22, 0.78, 1.12);
    base.position.y = 0.32;
    const belly = sh(new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), mat(THREE, dk ? 0xa996ca : 0xc0d984, { rough: 0.6 })));
    belly.position.set(0, 0.24, 0.14);
    const footMat = track(mat(THREE, spotCol));
    for (const sx of [-0.36, 0.36]) {
      const ft = sh(new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), footMat));
      ft.scale.set(1.0, 0.55, 1.35);
      ft.position.set(sx, 0.08, 0.12);
      const sp = sh(new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), footMat));
      sp.position.set(sx * 0.65, 0.52, -0.22);
      body.add(ft, sp);
    }
    const eyeMat = mat(THREE, dk ? 0xf270a0 : 0xf4cc48, { emissive: dk ? 0x701030 : 0x604000, emissiveIntensity: 0.4 });
    const pupMat = mat(THREE, 0x111111);
    for (const sx of [-0.15, 0.15]) {
      const bump = sh(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), track(mat(THREE, col))));
      bump.position.set(sx, 0.6, 0.22);
      const ey = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), eyeMat);
      ey.position.set(sx, 0.62, 0.28);
      const pu = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.03), pupMat);
      pu.position.set(sx, 0.62, 0.33);
      body.add(bump, ey, pu);
    }
    body.add(base, belly);
  } else if (e.ai === 'crow') {
    const col = dk ? 0x4c3c6e : 0x303a52;
    const torso = sh(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), track(mat(THREE, col))));
    torso.scale.set(0.85, 0.8, 1.35);
    const head = sh(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), track(mat(THREE, col))));
    head.position.set(0, 0.14, 0.28);
    const beak = sh(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), mat(THREE, 0x626675)));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.12, 0.48);
    for (const sx of [-0.08, 0.08]) {
      const ey = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), mat(THREE, 0xf5cc48, { emissive: 0x8a5a10, emissiveIntensity: 0.45 }));
      ey.position.set(sx, 0.17, 0.39);
      body.add(ey);
    }
    const tail = sh(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 4), track(mat(THREE, col))));
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(1.25, 1, 0.22);
    tail.position.set(0, 0.04, -0.4);
    const buildWing = sd => {
      const wp = new THREE.Group();
      wp.position.set(sd * 0.18, 0.06, 0);
      const inW = sh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.24), track(mat(THREE, col))));
      inW.position.set(sd * 0.15, 0.02, 0);
      const tipW = sh(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), track(mat(THREE, col))));
      tipW.rotation.z = sd * -Math.PI / 2;
      tipW.scale.set(0.35, 1, 1);
      tipW.position.set(sd * 0.42, 0.01, -0.04);
      wp.add(inW, tipW);
      body.add(wp);
      return wp;
    };
    body.position.y = 1.05;
    body.add(torso, head, beak, tail);
    body.userData.wings = [buildWing(-1), buildWing(1)];
  } else if (e.ai === 'beetle') {
    const col = dk ? 0x4e3c70 : 0x543624;
    const shell = sh(new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), track(mat(THREE, col, { metal: 0.35, rough: 0.38 }))));
    shell.scale.set(1.02, 0.72, 1.35);
    shell.position.y = 0.32;
    const head = sh(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), track(mat(THREE, col))));
    head.position.set(0, 0.28, 0.5);
    const hornL = sh(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 6), mat(THREE, 0x825536)));
    hornL.rotation.x = Math.PI / 2.2; hornL.position.set(-0.12, 0.28, 0.68);
    const hornR = hornL.clone(); hornR.position.x = 0.12;
    const legs = [];
    const legGeo = new THREE.CylinderGeometry(0.032, 0.024, 0.26, 6);
    legGeo.translate(0, -0.12, 0);
    for (const lz of [-0.24, 0, 0.24]) {
      for (const sd of [-1, 1]) {
        const lg = sh(new THREE.Mesh(legGeo, track(mat(THREE, col))));
        lg.position.set(sd * 0.36, 0.2, lz);
        lg.rotation.z = sd * 0.55;
        body.add(lg);
        legs.push(lg);
      }
    }
    body.add(shell, head, hornL, hornR);
    body.userData.legs = legs;
  } else {
    // Bristled Wild Boar ('acorn')
    const col = dk ? 0x5e4e72 : 0x78543c;
    const torso = sh(new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), track(mat(THREE, col))));
    torso.scale.set(0.92, 0.88, 1.35);
    torso.position.y = 0.44;
    const ridge = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.64), mat(THREE, dk ? 0x3b2f4a : 0x452f20)));
    ridge.position.set(0, 0.76, 0);
    const snout = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8), mat(THREE, 0xa27d6e)));
    snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.4, 0.52);
    const tuskL = sh(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.19, 6), mat(THREE, 0xf5efe0)));
    tuskL.rotation.x = -0.35; tuskL.position.set(-0.1, 0.42, 0.54);
    const tuskR = tuskL.clone(); tuskR.position.x = 0.1;
    const earGeo = new THREE.ConeGeometry(0.075, 0.16, 4);
    const earL = sh(new THREE.Mesh(earGeo, track(mat(THREE, col))));
    earL.position.set(-0.22, 0.68, 0.26); earL.rotation.set(0.25, 0, 0.55);
    const earR = earL.clone(); earR.position.x = 0.22; earR.rotation.z = -0.55;
    for (const sx of [-0.14, 0.14]) {
      const ey = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), mat(THREE, 0xfff0c8));
      ey.position.set(sx, 0.54, 0.44);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), mat(THREE, 0x181014));
      pu.position.set(sx, 0.54, 0.47);
      body.add(ey, pu);
    }
    const legGeo = new THREE.CylinderGeometry(0.052, 0.042, 0.24, 7);
    legGeo.translate(0, -0.12, 0);
    const legs = [[-0.18, 0.26, 0.24], [0.18, 0.26, 0.24], [-0.18, 0.26, -0.24], [0.18, 0.26, -0.24]].map(([x, y, z]) => {
      const lg = sh(new THREE.Mesh(legGeo, track(mat(THREE, dk ? 0x3b2f4a : 0x3d281a))));
      lg.position.set(x, y, z);
      body.add(lg);
      return lg;
    });
    body.add(torso, ridge, snout, tuskL, tuskR, earL, earR);
    body.userData.legs = legs;
  }

  function update(dt, eState) {
    const fl = eState.flash > 0;
    const wind = eState.wind > 0;
    for (const m of flashMats) {
      if (fl) { m.color.setHex(0xffffff); m.emissive.setHex(0xffffff); m.emissiveIntensity = 0.75; }
      else if (wind) { m.color.setHex(m.userData.baseColor); m.emissive.setHex(0xff3828); m.emissiveIntensity = 0.45 + 0.3 * Math.sin(eState.t * 26); }
      else { m.color.setHex(m.userData.baseColor); m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
    }

    if (eState.ai === 'slime') {
      body.position.y = (eState.hop || 0) * 0.5;
      const sx = fl ? 1.25 : 1 + (eState.hop || 0) * 0.08;
      body.scale.set(sc * sx, sc * (fl ? 0.8 : 1), sc * sx);
    } else if (eState.ai === 'crow') {
      body.position.y = 1.05 + Math.sin(eState.t * 4) * 0.12;
      const [wL, wR] = body.userData.wings || [];
      if (wL && wR) {
        const flap = Math.sin(eState.t * 16) * 0.65;
        wL.rotation.z = flap; wR.rotation.z = -flap;
      }
    } else {
      body.position.y = Math.abs(Math.sin(eState.t * 10)) * 0.04;
      const lgs = body.userData.legs || [];
      lgs.forEach((lg, idx) => {
        lg.rotation.x = Math.sin(eState.t * 14 + idx * 1.5) * 0.45;
      });
    }

    if (eState.fdx != null || eState.cdx != null) {
      const dx = eState.cdx || eState.fdx || 0;
      const dy = eState.cdy || eState.fdy || 0;
      if (dx || dy) body.rotation.y = Math.atan2(dx, dy);
    } else {
      body.rotation.y = eState.face >= 0 ? Math.PI * 0.25 : -Math.PI * 0.75;
    }
  }

  return { root, update };
}

/**
 * Build Hero-Sculpted High-Detail 3D Bosses: King Blorpus (Lv 30) and Brambleroot (Lv 99).
 */
export function createBossRig(THREE, kind) {
  const root = new THREE.Group();
  const flashMats = [];
  const track = m => {
    m.userData.baseColor = m.color.getHex();
    flashMats.push(m);
    return m;
  };

  if (kind === 'king') {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(2.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x0b160e, transparent: true, opacity: 0.36, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    root.add(shadow);

    const body = new THREE.Group();
    root.add(body);
    const frogMat = track(mat(THREE, 0x627c40, { rough: 0.55 }));
    const darkFrogMat = track(mat(THREE, 0x455a2c, { rough: 0.65 }));
    const bellyMat = mat(THREE, 0xb8cf86, { rough: 0.65 });
    const capeMat = mat(THREE, 0xa82432, { rough: 0.75 });
    const goldMat = mat(THREE, 0xf2c040, { metal: 0.55, rough: 0.25, emissive: 0x6a4400, emissiveIntensity: 0.22 });

    // Plump Sculpted Toad Body + Pulsing Throat Sac + Cream Belly
    const torso = sh(new THREE.Mesh(new THREE.SphereGeometry(1.55, 22, 16), frogMat));
    torso.scale.set(1.22, 0.78, 1.15);
    torso.position.y = 1.15;

    const belly = sh(new THREE.Mesh(new THREE.SphereGeometry(1.18, 18, 14), bellyMat));
    belly.scale.set(1.12, 0.85, 0.9);
    belly.position.set(0, 0.92, 0.52);

    const throat = sh(new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 12), bellyMat));
    throat.position.set(0, 1.05, 1.08);

    // Sculpted Toad Warts along his back
    for (const [wx, wy, wz, wr] of [
      [-0.85, 1.85, -0.4, 0.16], [0.9, 1.82, -0.35, 0.18], [-0.45, 2.08, -0.75, 0.14],
      [0.5, 2.05, -0.8, 0.15], [0, 2.15, -0.45, 0.17], [-1.2, 1.55, 0.1, 0.13], [1.2, 1.5, 0.15, 0.14]
    ]) {
      const wart = sh(new THREE.Mesh(new THREE.SphereGeometry(wr, 8, 6), darkFrogMat));
      wart.position.set(wx, wy, wz);
      body.add(wart);
    }

    // Broad Toad Smile
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.055, 8, 16, Math.PI * 0.75),
      mat(THREE, 0x262818)
    );
    smile.rotation.x = Math.PI * 0.52;
    smile.rotation.z = -Math.PI * 0.87;
    smile.position.set(0, 1.32, 1.28);

    // Big Perched Toad Eyes (green eyelid + golden iris + dark toad pupil + catchlight)
    const eyeMat = mat(THREE, 0xf4c842, { emissive: 0x8a5a10, emissiveIntensity: 0.35, rough: 0.2 });
    const pupMat = mat(THREE, 0x111111, { rough: 0.1 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const sx of [-0.65, 0.65]) {
      const socket = sh(new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), frogMat));
      socket.position.set(sx, 2.18, 0.78);
      const ey = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), eyeMat);
      ey.position.set(sx, 2.18, 0.94);
      const pu = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), pupMat);
      pu.position.set(sx, 2.18, 1.19);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), glintMat);
      gl.position.set(sx + 0.08, 2.26, 1.2);
      body.add(socket, ey, pu, gl);
    }

    // 4 Articulated Toad Legs & Webbed Feet
    const hindLegs = [];
    for (const sd of [-1, 1]) {
      const hLeg = new THREE.Group();
      hLeg.position.set(sd * 1.4, 0.75, -0.35);
      const thigh = sh(new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8), frogMat));
      thigh.scale.set(0.85, 0.7, 1.35);
      const foot = sh(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 0.7), darkFrogMat));
      foot.position.set(sd * 0.15, -0.65, 0.35);
      hLeg.add(thigh, foot);
      body.add(hLeg);
      hindLegs.push(hLeg);

      const fLeg = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 10), frogMat));
      fLeg.position.set(sd * 1.15, 0.48, 0.85);
      fLeg.rotation.z = sd * 0.25;
      body.add(fLeg);
    }

    // Ornate 6-Point Jeweled Royal Crown
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 2.48, 0.05);
    const band = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.56, 0.34, 16), goldMat));
    crownGroup.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = sh(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), goldMat));
      sp.position.set(Math.cos(a) * 0.56, 0.34, Math.sin(a) * 0.56);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), goldMat);
      orb.position.set(Math.cos(a) * 0.56, 0.56, Math.sin(a) * 0.56);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mat(THREE, i % 2 ? 0xd9384a : 0x38b86a, { emissive: 0x401018, emissiveIntensity: 0.4 }));
      gem.position.set(Math.cos(a) * 0.65, 0.04, Math.sin(a) * 0.65);
      crownGroup.add(sp, orb, gem);
    }

    // Royal Crimson Velvet Cape
    const cape = sh(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.75, 1.75, 12, 1, true, Math.PI * 0.62, Math.PI * 0.76), capeMat));
    cape.material.side = THREE.DoubleSide;
    cape.position.set(0, 1.15, -0.35);

    body.add(torso, belly, throat, smile, crownGroup, cape);

    return {
      root,
      update(B, leadWx, leadWy) {
        const hop = B.hop || 0;
        const jumpY = Math.sin(Math.min(1, hop) * Math.PI) * 3.0;
        body.position.y = jumpY;
        const crouch = (B.wind || 0) > 0 && B.pend === 'jump';
        const sq = B.flash > 0 ? 1.12 : crouch ? 1.18 : 1 + Math.sin(B.t * 2.6) * 0.03;
        body.scale.set(sq, crouch ? 0.78 : 1 / sq, sq);
        throat.scale.setScalar(crouch ? 1.28 : 1 + Math.sin(B.t * 4.5) * 0.14);
        hindLegs.forEach(hl => { hl.rotation.x = hop > 0 ? 0.85 : crouch ? -0.28 : 0; });
        shadow.scale.setScalar(Math.max(0.45, 1 - jumpY * 0.12));
        body.rotation.y = Math.atan2(leadWx - B.x, leadWy - B.y);
        for (const m of flashMats) {
          m.color.setHex(B.flash > 0 ? 0xffffff : m.userData.baseColor);
          m.emissive.setHex(B.flash > 0 ? 0xffffff : crouch ? 0xff4a20 : 0x000000);
          m.emissiveIntensity = B.flash > 0 ? 0.65 : crouch ? 0.25 : 0;
        }
      }
    };
  }

  // Brambleroot (Lv 99) — Fluted Ancient Oak, 6 Curved Buttress Roots, Carved Bark Face, 12-Cluster Canopy
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(2.8, 24),
    new THREE.MeshBasicMaterial({ color: 0x0b160e, transparent: true, opacity: 0.42, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);
  const barkMat = track(mat(THREE, 0x523b26, { rough: 0.94, flat: true }));
  const mossMat = mat(THREE, 0x4b7034, { rough: 0.9, flat: true });
  const leafMat = mat(THREE, 0x5b6a34, { rough: 0.88, flat: true });

  const trunkGeo = new THREE.CylinderGeometry(1.18, 1.85, 4.8, 14, 6);
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i), y = tPos.getY(i), z = tPos.getZ(i);
    const a = Math.atan2(z, x);
    const flute = 1 + Math.sin(a * 7 + y * 0.6) * 0.09;
    tPos.setX(i, x * flute);
    tPos.setZ(i, z * flute);
  }
  trunkGeo.computeVertexNormals();
  const trunk = sh(new THREE.Mesh(trunkGeo, barkMat));
  trunk.position.y = 2.4;
  body.add(trunk);

  // 6 Curved Buttress Roots gripping the earth
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.1, 1.1, Math.sin(a) * 1.1),
      new THREE.Vector3(Math.cos(a) * 2.1, 0.45, Math.sin(a) * 2.1),
      new THREE.Vector3(Math.cos(a) * 2.85, 0.06, Math.sin(a) * 2.85)
    ]);
    body.add(sh(new THREE.Mesh(new THREE.TubeGeometry(rc, 10, 0.24, 7, false), barkMat)));
  }

  // Moss patches
  for (const [mx, my, mz, mr] of [[-1.3, 1.5, 0.6, 0.45], [1.1, 3.1, 0.5, 0.4], [0, 1.0, 1.4, 0.42]]) {
    const ms = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(mr, 1), mossMat));
    ms.position.set(mx, my, mz);
    body.add(ms);
  }

  // 12-Cluster Sculpted Canopy
  const canopyOffsets = [
    [-1.7, 5.1, 0, 1.2], [1.7, 5.1, 0, 1.2], [0, 5.9, 0.2, 1.55], [0, 5.3, -1.1, 1.25],
    [-1.1, 5.7, 0.9, 1.05], [1.1, 5.7, 0.9, 1.05], [-2.4, 4.7, 0.5, 0.9], [2.4, 4.7, 0.5, 0.9],
    [-1.2, 5.4, -1.0, 1.0], [1.2, 5.4, -1.0, 1.0], [0, 6.6, -0.2, 1.1], [0, 5.0, 1.3, 1.0]
  ];
  for (const [cx, cy, cz, r] of canopyOffsets) {
    const cr = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat));
    cr.position.set(cx, cy, cz);
    body.add(cr);
  }

  // Articulated Branch Arms
  const armL = new THREE.Group();
  armL.position.set(-1.35, 3.4, 0.2);
  armL.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 8), barkMat)).translateX(-0.8).rotateZ(Math.PI / 2));
  const armR = new THREE.Group();
  armR.position.set(1.35, 3.4, 0.2);
  armR.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 8), barkMat)).translateX(0.8).rotateZ(Math.PI / 2));
  body.add(armL, armR);

  // Carved Bark Face (deep shadowed sockets, wooden brows, glowing eyes, mouth hollow)
  const eyeMat = mat(THREE, 0xf0c048, { emissive: 0xff9a20, emissiveIntensity: 1.1 });
  const sockMat = mat(THREE, 0x1b1008);
  for (const sx of [-0.5, 0.5]) {
    const sock = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), sockMat);
    sock.scale.set(1.2, 0.8, 0.6);
    sock.position.set(sx, 3.05, 1.25);
    const brow = sh(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.26), barkMat));
    brow.position.set(sx, 3.26, 1.34);
    brow.rotation.z = sx < 0 ? -0.18 : 0.18;
    const ey = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), eyeMat);
    ey.position.set(sx, 3.04, 1.38);
    body.add(sock, brow, ey);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), sockMat);
  mouth.scale.set(1.4, 0.65, 0.5);
  mouth.position.set(0, 2.25, 1.36);
  body.add(mouth);

  return {
    root,
    update(B, leadWx, leadWy, fearScale = 1) {
      body.scale.setScalar(fearScale);
      shadow.scale.setScalar(fearScale);
      const calm = !!B.beaten;
      const wind = (B.wind || 0) > 0;
      leafMat.color.setHex(calm ? 0x4d843c : 0x5b6a34);
      eyeMat.emissiveIntensity = calm ? 0.05 : wind ? 1.9 : (B.phase === 3 ? 1.5 : 1.1);
      eyeMat.color.setHex(calm ? 0x2a1a10 : (wind || B.phase === 3 ? 0xff7a3a : 0xf0c048));
      armL.rotation.z = calm ? 0.65 : wind ? 1.25 + Math.sin(B.t * 16) * 0.12 : 0.35 + Math.sin(B.t * 2) * 0.25;
      armR.rotation.z = -armL.rotation.z;
      body.rotation.y = Math.atan2(leadWx - B.x, leadWy - B.y) * 0.35;
      for (const m of flashMats) {
        m.color.setHex(B.flash > 0 ? 0xffffff : m.userData.baseColor);
        m.emissive.setHex(B.flash > 0 ? 0xffffff : 0x000000);
        m.emissiveIntensity = B.flash > 0 ? 0.65 : 0;
      }
    }
  };
}
