// High-craft sculpted 3D characters, Red-Merle Esperanza, creatures, and multi-part hero bosses.

export const PEOPLE = {
  mom:   { id: 'mom',   name: 'Mom',   skin: '#f2cdb4', hair: '#9e4624', style: 'pony',     cap: '#249c98', glasses: 'sun',  top: '#ebe6dc', stripes: true, pants: '#354558', item: 'wand',    col: '#d9562a', cloak: '#2e6656' },
  dad:   { id: 'dad',   name: 'Dad',   skin: '#f2c6a6', hair: '#5a3a22', style: 'curlycap', cap: '#e6e6e2', glasses: 'sunW', top: '#24628e', hood: true,    pants: '#3e4252', item: 'staff',   col: '#2f78b0', cloak: '#3f455c' },
  kid:   { id: 'kid',   name: 'Soren', skin: '#f6d2bb', hair: '#8a6240', style: 'kid',      top: '#243668', collar: '#2f6b45', pants: '#344464', freckles: true, scale: 0.82, item: 'sword', col: '#c98a12', cloak: '#8e4834' },
  mark:  { id: 'mark',  name: 'Mark',  skin: '#f2c8a8', hair: '#a8865a', style: 'side',     glasses: 'round', top: '#2f4a3a', pants: '#b5a27a', item: 'scalpel', col: '#3fa37a' },
  scott: { id: 'scott', name: 'Scott', skin: '#f0c4a2', hair: '#4a3020', style: 'curly',    beard: '#4a3020', top: '#a9c49a', pants: '#6a7a8a', item: 'gavel',   scale: 1.08, col: '#6a8a5a' },
  sean:  { id: 'sean',  name: 'Sean',  skin: '#f2c8a8', hair: '#8a7058', style: 'bald',     glasses: 'round', mustache: '#8a6a4a', top: '#2f3033', pants: '#2a3a5a', item: 'knife', col: '#5a5a7a' },
  etan:  { id: 'etan',  name: 'Etan',  skin: '#eec09c', hair: '#3a2a22', style: 'buzz',     glasses: 'rect',  beard: '#3a2a22', beret: '#8a2a3a', apron: true, top: '#4a4a4c', pants: '#2a2a32', item: 'ladle', col: '#8a2a3a' }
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
  cv.width = 64; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = '#ebe6dc';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#536878';
  for (let y = 6; y < 64; y += 11) c.fillRect(0, y, 64, 4);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createMerleCoatTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#c49072';
  c.fillRect(0, 0, 128, 128);
  const patches = [
    ['#9c6044', 24, 30, 26, 18], ['#9c6044', 88, 70, 24, 20], ['#9c6044', 56, 102, 22, 16],
    ['#6c3c28', 42, 42, 14, 10], ['#6c3c28', 102, 42, 12, 14], ['#6c3c28', 22, 88, 15, 11],
    ['#efe5d8', 64, 24, 16, 10], ['#6c3c28', 78, 92, 11, 9]
  ];
  for (const [col, x, y, rx, ry] of patches) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
    c.fill();
  }
  return new THREE.CanvasTexture(cv);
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
    // Wire coat hanger + draped coral shirt for Nicole in Prologue!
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
    // Gnarled curved wooden wizard staff with leather grip, leaf, and glowing moon crystal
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

/**
 * Build a higher-craft expressive sculpted 3D person rig (Nicole/Mom, Matt/Dad, Soren, & Friends).
 */
export function createPersonRig(THREE, p, itemOverride = null) {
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
  const torsoMat = mat(THREE, p.top, { map: stripeTex });
  const pantsMat = mat(THREE, p.pants);
  const bootMat = mat(THREE, 0x2c201b, { rough: 0.85 });
  const skinMat = mat(THREE, p.skin, { rough: 0.68 });
  const capeMat = mat(THREE, p.cloak || p.top);
  const hairMat = mat(THREE, p.hair);

  // Rounded Legs + Hiking Boots
  const legGeo = new THREE.CylinderGeometry(0.068, 0.062, 0.38, 8);
  legGeo.translate(0, -0.19, 0);
  const bootGeo = new THREE.BoxGeometry(0.13, 0.11, 0.19);
  bootGeo.translate(0, -0.4, 0.03);
  const legL = new THREE.Group();
  legL.position.set(-0.1, 0.48, 0);
  legL.add(sh(new THREE.Mesh(legGeo, pantsMat)), sh(new THREE.Mesh(bootGeo, bootMat)));
  const legR = new THREE.Group();
  legR.position.set(0.1, 0.48, 0);
  legR.add(sh(new THREE.Mesh(legGeo, pantsMat)), sh(new THREE.Mesh(bootGeo, bootMat)));
  bodyPivot.add(legL, legR);

  // Tapered Sculpted Torso + Belt/Hood/Collar/Apron
  const torso = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.52, 10), torsoMat));
  torso.scale.set(1.05, 1, 0.72);
  torso.position.y = 0.73;
  bodyPivot.add(torso);

  if (p.collar) {
    const colMesh = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.1, 10), mat(THREE, p.collar)));
    colMesh.position.y = 0.98;
    bodyPivot.add(colMesh);
  }
  if (p.hood) {
    const hood = sh(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(THREE, 0x1a486b)));
    hood.scale.set(1.2, 0.7, 0.9);
    hood.position.set(0, 0.96, -0.14);
    bodyPivot.add(hood);
  }
  if (p.apron) {
    const ap = sh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.06), mat(THREE, 0xefece4)));
    ap.position.set(0, 0.65, 0.14);
    bodyPivot.add(ap);
  }

  // Flowing Flared Cape
  const cape = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.58, 8, 1, false, Math.PI * 0.65, Math.PI * 0.7), capeMat));
  cape.position.set(0, 0.68, -0.05);
  cape.visible = !!p.cloak;
  bodyPivot.add(cape);

  // Expressive Sculpted Head
  const head = new THREE.Group();
  head.position.y = 1.18;
  const skull = sh(new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10), skinMat));
  head.add(skull);

  // Cute Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), skinMat);
  nose.position.set(0, -0.01, 0.22);
  head.add(nose);

  // Glossy Eyes + Catchlights (or Stylish Sunglasses)
  if (p.glasses === 'sun' || p.glasses === 'sunW') {
    const rimCol = p.glasses === 'sunW' ? 0xf0f0ec : 0x1a1c22;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.07), mat(THREE, rimCol, { rough: 0.35 }));
    frame.position.set(0, 0.03, 0.19);
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.065, 0.03), mat(THREE, 0x151820, { rough: 0.15, metal: 0.3 }));
    lensL.position.set(-0.08, 0.03, 0.215);
    const lensR = lensL.clone();
    lensR.position.x = 0.08;
    head.add(frame, lensL, lensR);
  } else {
    const eyeMat = mat(THREE, 0x1e1820, { rough: 0.15 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const sx of [-0.075, 0.075]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), eyeMat);
      eye.position.set(sx, 0.03, 0.2);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), glintMat);
      gl.position.set(sx + 0.01, 0.04, 0.222);
      head.add(eye, gl);
    }
    if (p.glasses) {
      const gMat = mat(THREE, 0x2a2026, { metal: 0.3 });
      const l = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 12), gMat);
      l.position.set(-0.075, 0.03, 0.205);
      const r = l.clone(); r.position.x = 0.075;
      head.add(l, r);
    }
  }

  // Layered Hair & Ponytail / Curls
  if (p.style === 'pony') {
    const hairCrown = sh(new THREE.Mesh(new THREE.SphereGeometry(0.225, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat));
    hairCrown.rotation.x = -0.25;
    const pony = sh(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 8), hairMat));
    pony.position.set(0, -0.02, -0.26);
    pony.rotation.x = -2.45;
    head.add(hairCrown, pony);
  } else if (p.style === 'kid' || p.style === 'side' || p.style === 'curly' || p.style === 'curlycap') {
    const hair = sh(new THREE.Mesh(new THREE.SphereGeometry(0.228, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat));
    hair.rotation.x = -0.35;
    head.add(hair);
    if (p.style === 'kid') {
      const bang = sh(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hairMat));
      bang.scale.set(1.4, 0.6, 0.9);
      bang.position.set(0.04, 0.14, 0.15);
      head.add(bang);
    }
  }
  if (p.cap) {
    const capDome = sh(new THREE.Mesh(new THREE.SphereGeometry(0.232, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(THREE, p.cap)));
    capDome.position.y = 0.04;
    const brim = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 10, 1, false, -0.9, 1.8), mat(THREE, p.cap)));
    brim.position.set(0, 0.05, 0.12);
    head.add(capDome, brim);
  }
  if (p.beret) {
    const br = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.21, 0.09, 10), mat(THREE, p.beret)));
    br.position.set(-0.02, 0.19, 0);
    br.rotation.z = 0.18;
    head.add(br);
  }
  if (p.beard) {
    const brd = sh(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.45), mat(THREE, p.beard)));
    brd.position.set(0, -0.04, 0.06);
    head.add(brd);
  }
  if (p.mustache) {
    const mst = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.05), mat(THREE, p.mustache));
    mst.position.set(0, -0.05, 0.2);
    head.add(mst);
  }
  bodyPivot.add(head);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 12), mat(THREE, 0xf2c040, { metal: 0.5, rough: 0.25 }));
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 0.17;
  crown.visible = false;
  head.add(crown);

  // Cylindrical Sleeves + Rounded Hands
  const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.34, 8);
  armGeo.translate(0, -0.15, 0);
  const handGeo = new THREE.SphereGeometry(0.055, 8, 6);
  handGeo.translate(0, -0.34, 0);

  const armLPivot = new THREE.Group();
  armLPivot.position.set(-0.27, 0.92, 0);
  armLPivot.add(sh(new THREE.Mesh(armGeo, torsoMat)), sh(new THREE.Mesh(handGeo, skinMat)));

  const armRPivot = new THREE.Group();
  armRPivot.position.set(0.27, 0.92, 0);
  armRPivot.add(sh(new THREE.Mesh(armGeo, torsoMat)), sh(new THREE.Mesh(handGeo, skinMat)));

  const weapon = buildWeapon(THREE, itemOverride || p.item);
  weapon.position.set(0, -0.34, 0.05);
  weapon.rotation.x = Math.PI / 2.3;
  armRPivot.add(weapon);

  const phone = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.145, 0.025),
    mat(THREE, 0xa6d4ff, { emissive: 0x6ab4ff, emissiveIntensity: 0.9 })
  );
  phone.position.set(0.14, 0.86, 0.26);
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
    const capeCol = of.cape || (idx === 0 ? p.cloak : null);
    cape.visible = !!capeCol;
    if (capeCol) capeMat.color.set(capeCol);
    crown.visible = idx === 3 || idx === 4;
  }

  function update(h, isLead, outfitIdx, hopY = 0, t = 0) {
    applyOutfit(outfitIdx);
    const mv = h.mv || 0;
    const sw = Math.sin(h.w || 0) * mv * 0.75;
    legL.rotation.x = sw;
    legR.rotation.x = -sw;
    armLPivot.rotation.x = -sw * 0.8;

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
      armRPivot.rotation.x = sw * 0.65 - 0.25;
      weapon.visible = true;
      phone.visible = false;
    }

    if (weapon.userData.tip) weapon.userData.tip.rotation.y = t * 3.5;

    bodyPivot.position.y = hopY + Math.abs(Math.cos(h.w || 0)) * 0.06 * mv;
    if (h.dir) {
      const targetYaw = Math.atan2(h.dir[0], h.dir[1]);
      let df = targetYaw - bodyPivot.rotation.y;
      while (df > Math.PI) df -= Math.PI * 2;
      while (df < -Math.PI) df += Math.PI * 2;
      bodyPivot.rotation.y += df * 0.35;
    } else {
      bodyPivot.rotation.y = h.f >= 0 ? Math.PI * 0.25 : -Math.PI * 0.75;
    }

    cape.rotation.x = 0.1 + mv * 0.3 + Math.sin(t * 2.4) * 0.04;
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
 * Build Esperanza (Red Merle mini Australian Shepherd) — high-craft sculpted 3D pup!
 */
export function createDogRig(THREE) {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 16),
    new THREE.MeshBasicMaterial({ color: 0x0b160e, transparent: true, opacity: 0.3, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const dogPivot = new THREE.Group();
  root.add(dogPivot);

  const merleMat = mat(THREE, 0xffffff, { map: createMerleCoatTexture(THREE), rough: 0.8 });
  const creamMat = mat(THREE, 0xf2e8da, { rough: 0.8 });
  const russetMat = mat(THREE, 0x9c6044, { rough: 0.8 });
  const darkMerleMat = mat(THREE, 0x6e3e2c, { rough: 0.8 });
  const pinkMat = mat(THREE, 0xd8407e, { rough: 0.55 });
  const goldMat = mat(THREE, 0xf2c040, { metal: 0.5, rough: 0.3 });

  // Smooth Rounded Torso + Fluffy White Chest Ruff
  const torso = sh(new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), merleMat));
  torso.scale.set(0.92, 0.86, 1.48);
  torso.position.set(0, 0.38, 0);

  const chestRuff = sh(new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), creamMat));
  chestRuff.scale.set(0.92, 0.95, 0.85);
  chestRuff.position.set(0, 0.4, 0.24);

  // Pink Harness Straps + Gold Tag
  const harness = sh(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.03, 8, 16), pinkMat));
  harness.scale.set(0.95, 0.95, 1.0);
  harness.position.set(0, 0.39, 0.16);
  const collarTag = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 8), goldMat);
  collarTag.rotation.x = Math.PI / 2;
  collarTag.position.set(0, 0.25, 0.38);
  dogPivot.add(torso, chestRuff, harness, collarTag);

  // Sculpted Head + Tapered Snout + Nose + Tongue + Icy-Blue Eyes + Droopy Ears
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.36);

  const cranium = sh(new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), merleMat));
  const snout = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.115, 0.2, 10), creamMat));
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 0.18);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), mat(THREE, 0x7c4a3c, { rough: 0.35 }));
  nose.scale.set(1.2, 0.85, 0.9);
  nose.position.set(0, -0.015, 0.28);

  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.08), mat(THREE, 0xe87b92));
  tongue.position.set(0, -0.09, 0.22);
  tongue.rotation.x = 0.55;

  const earGeo = new THREE.ConeGeometry(0.09, 0.2, 8);
  earGeo.translate(0, -0.08, 0);
  const earL = sh(new THREE.Mesh(earGeo, russetMat));
  earL.position.set(-0.17, 0.11, -0.02);
  earL.rotation.set(0.15, 0, -0.45);
  const earR = sh(new THREE.Mesh(earGeo, darkMerleMat));
  earR.position.set(0.17, 0.11, -0.02);
  earR.rotation.set(0.15, 0, 0.45);

  const irisMat = mat(THREE, 0x8fd4f8, { emissive: 0x3b8ac4, emissiveIntensity: 0.35, rough: 0.2 });
  const pupilMat = mat(THREE, 0x161014, { rough: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const sx of [-0.085, 0.085]) {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), irisMat);
    iris.position.set(sx, 0.045, 0.17);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), pupilMat);
    pup.position.set(sx, 0.045, 0.195);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), glintMat);
    gl.position.set(sx + 0.01, 0.055, 0.21);
    head.add(iris, pup, gl);
  }
  head.add(cranium, snout, nose, tongue, earL, earR);
  dogPivot.add(head);

  // Fluffy Curved Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.44, -0.32);
  const tail = sh(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 8), creamMat));
  tail.position.set(0, 0.1, -0.12);
  tail.rotation.x = -0.9;
  tailPivot.add(tail);
  dogPivot.add(tailPivot);

  // 4 Tapered Legs + White Paws
  const legGeo = new THREE.CylinderGeometry(0.055, 0.042, 0.24, 8);
  legGeo.translate(0, -0.12, 0);
  const pawGeo = new THREE.SphereGeometry(0.052, 8, 6);
  pawGeo.scale(1, 0.65, 1.25);
  pawGeo.translate(0, -0.24, 0.02);

  const legs = [
    [-0.12, 0.28, 0.2], [0.12, 0.28, 0.2],
    [-0.12, 0.28, -0.22], [0.12, 0.28, -0.22]
  ].map(([x, y, z]) => {
    const lg = new THREE.Group();
    lg.position.set(x, y, z);
    lg.add(sh(new THREE.Mesh(legGeo, creamMat)), sh(new THREE.Mesh(pawGeo, creamMat)));
    dogPivot.add(lg);
    return lg;
  });

  function update(w, moving, hop = 0, t = 0, yaw = 0, alpha = 1) {
    const g = moving ? w * 1.4 : 0;
    legs[0].rotation.x = moving ? Math.sin(g) * 0.65 : 0;
    legs[1].rotation.x = moving ? -Math.sin(g) * 0.65 : 0;
    legs[2].rotation.x = moving ? -Math.sin(g) * 0.65 : 0;
    legs[3].rotation.x = moving ? Math.sin(g) * 0.65 : 0;
    tailPivot.rotation.z = Math.sin(t * 14) * 0.45;
    tongue.visible = moving || hop > 0;
    earL.rotation.z = -0.45 + (moving ? Math.sin(g * 2) * 0.12 : 0);
    earR.rotation.z = 0.45 - (moving ? Math.sin(g * 2) * 0.12 : 0);
    dogPivot.position.y = hop * 0.04 + (moving ? Math.abs(Math.sin(g)) * 0.06 : 0);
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
    const col = dk ? 0x5a5068 : 0x627e42;
    const base = sh(new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), track(mat(THREE, col))));
    base.scale.set(1.22, 0.78, 1.12);
    base.position.y = 0.32;
    const belly = sh(new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), mat(THREE, 0xa8be7a)));
    belly.position.set(0, 0.24, 0.14);
    const eyeMat = mat(THREE, dk ? 0xe04a7a : 0xf2c848, { emissive: dk ? 0x701030 : 0x604000, emissiveIntensity: 0.4 });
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
    const col = dk ? 0x2a2236 : 0x202430;
    const torso = sh(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), track(mat(THREE, col))));
    torso.scale.set(0.85, 0.8, 1.35);
    const head = sh(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), track(mat(THREE, col))));
    head.position.set(0, 0.14, 0.28);
    const beak = sh(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), mat(THREE, 0x4a4a55)));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.12, 0.48);
    const tail = sh(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 4), track(mat(THREE, col))));
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(1.2, 1, 0.25);
    tail.position.set(0, 0.04, -0.4);
    const wGeo = new THREE.BoxGeometry(0.54, 0.04, 0.26);
    const wL = sh(new THREE.Mesh(wGeo, track(mat(THREE, col)))); wL.position.set(-0.36, 0.06, 0);
    const wR = sh(new THREE.Mesh(wGeo, track(mat(THREE, col)))); wR.position.set(0.36, 0.06, 0);
    body.position.y = 1.05;
    body.add(torso, head, beak, tail, wL, wR);
    body.userData.wings = [wL, wR];
  } else if (e.ai === 'beetle') {
    const col = dk ? 0x2e2440 : 0x3b261a;
    const shell = sh(new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), track(mat(THREE, col, { metal: 0.25, rough: 0.45 }))));
    shell.scale.set(1.02, 0.72, 1.35);
    shell.position.y = 0.3;
    const head = sh(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), track(mat(THREE, col))));
    head.position.set(0, 0.26, 0.5);
    const hornL = sh(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.3, 6), mat(THREE, 0x6b4228)));
    hornL.rotation.x = Math.PI / 2.2; hornL.position.set(-0.12, 0.26, 0.68);
    const hornR = hornL.clone(); hornR.position.x = 0.12;
    body.add(shell, head, hornL, hornR);
  } else {
    // Bristled Wild Boar ('acorn')
    const col = dk ? 0x3e3448 : 0x5c4230;
    const torso = sh(new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), track(mat(THREE, col))));
    torso.scale.set(0.92, 0.88, 1.35);
    torso.position.y = 0.4;
    const ridge = sh(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.64), mat(THREE, 0x3a281c)));
    ridge.position.set(0, 0.72, 0);
    const snout = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8), mat(THREE, 0x8a6a5c)));
    snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.36, 0.52);
    const tuskL = sh(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 6), mat(THREE, 0xf2ebd8)));
    tuskL.rotation.x = -0.35; tuskL.position.set(-0.1, 0.38, 0.52);
    const tuskR = tuskL.clone(); tuskR.position.x = 0.1;
    body.add(torso, ridge, snout, tuskL, tuskR);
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
      body.position.y = Math.abs(Math.sin(eState.t * 10)) * 0.05;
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
        const sq = B.flash > 0 ? 1.12 : 1 + Math.sin(B.t * 2.6) * 0.03;
        body.scale.set(sq, 1 / sq, sq);
        throat.scale.setScalar(1 + Math.sin(B.t * 4.5) * 0.14);
        hindLegs.forEach(hl => { hl.rotation.x = hop > 0 ? 0.85 : 0; });
        shadow.scale.setScalar(Math.max(0.45, 1 - jumpY * 0.12));
        body.rotation.y = Math.atan2(leadWx - B.x, leadWy - B.y);
        for (const m of flashMats) {
          m.color.setHex(B.flash > 0 ? 0xffffff : m.userData.baseColor);
          m.emissive.setHex(B.flash > 0 ? 0xffffff : 0x000000);
          m.emissiveIntensity = B.flash > 0 ? 0.65 : 0;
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
      leafMat.color.setHex(calm ? 0x4d843c : 0x5b6a34);
      eyeMat.emissiveIntensity = calm ? 0.05 : (B.phase === 3 ? 1.5 : 1.1);
      eyeMat.color.setHex(calm ? 0x2a1a10 : (B.phase === 3 ? 0xff7a3a : 0xf0c048));
      armL.rotation.z = calm ? 0.65 : 0.35 + Math.sin(B.t * 2) * 0.25;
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
