// High-craft 3D Diorama Cinematics: Warmly lit, richly textured Kitchen & Yard + Friend Summon overlay.
import { PEOPLE, createPersonRig, createDogRig } from './actors3d.js';

function createWoodPlankTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#9c6c3e';
  c.fillRect(0, 0, 256, 256);
  const tones = ['#96663a', '#a37345', '#8c5d33', '#ad7c4d'];
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = (row % 2) * 64;
    for (let col = -1; col < 3; col++) {
      c.fillStyle = tones[(row + col + 4) % tones.length];
      c.fillRect(col * 128 + offset + 1, y + 1, 126, 30);
      c.fillStyle = 'rgba(55,30,12,0.16)';
      c.fillRect(col * 128 + offset + 6, y + 10, 100, 1.5);
      c.fillRect(col * 128 + offset + 18, y + 21, 90, 1.2);
    }
    c.fillStyle = 'rgba(40,22,10,0.32)';
    c.fillRect(0, y, 256, 1.6);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createWainscotWallTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  // Upper warm cream plaster
  c.fillStyle = '#e8d7b9';
  c.fillRect(0, 0, 256, 168);
  // Chair rail trim
  c.fillStyle = '#d4c19e';
  c.fillRect(0, 164, 256, 10);
  // Lower sage wainscoting panels
  c.fillStyle = '#8aa38c';
  c.fillRect(0, 174, 256, 82);
  c.strokeStyle = 'rgba(52,68,54,0.28)';
  c.lineWidth = 2;
  for (let x = 8; x < 256; x += 42) {
    c.strokeRect(x, 184, 30, 56);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createWindowViewTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, '#6bb2e6');
  sky.addColorStop(1, '#d8f0fa');
  c.fillStyle = sky;
  c.fillRect(0, 0, 256, 256);
  // Soft morning cloud
  c.fillStyle = 'rgba(255,255,255,0.88)';
  for (const [cx, cy, r] of [[68, 66, 22], [90, 58, 28], [116, 66, 20], [186, 48, 18], [204, 46, 22]]) {
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  }
  // Distant sunny hill + tree
  c.fillStyle = '#73ab58';
  c.beginPath(); c.ellipse(128, 232, 165, 70, 0, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = '#4e843c';
  c.beginPath(); c.arc(192, 164, 32, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6c492c';
  c.fillRect(188, 184, 8, 24);
  return new THREE.CanvasTexture(cv);
}

function createRugTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#d9c6a3';
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#b45a44';
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      if (((x + y) / 16) % 2 === 0) c.fillRect(x, y, 16, 16);
    }
  }
  c.strokeStyle = '#f2e8d4';
  c.lineWidth = 6;
  c.strokeRect(4, 4, 120, 120);
  return new THREE.CanvasTexture(cv);
}

function createWickerTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#b98d4c';
  c.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    c.fillStyle = y % 16 === 0 ? 'rgba(90,56,22,0.28)' : 'rgba(240,210,150,0.18)';
    c.fillRect(0, y, 128, 4);
  }
  for (let x = 0; x < 128; x += 12) {
    c.fillStyle = 'rgba(70,40,14,0.22)';
    c.fillRect(x, 0, 3, 128);
  }
  return new THREE.CanvasTexture(cv);
}

function createLakePicTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 96;
  const c = cv.getContext('2d');
  c.fillStyle = '#8cc2eb'; c.fillRect(0, 0, 128, 56);
  c.fillStyle = '#3d7098'; c.fillRect(0, 56, 128, 40);
  c.fillStyle = '#538246';
  c.beginPath(); c.moveTo(0, 56); c.lineTo(36, 26); c.lineTo(74, 48); c.lineTo(106, 22); c.lineTo(128, 56); c.closePath(); c.fill();
  return new THREE.CanvasTexture(cv);
}

export function createCinematics3D(r3d) {
  const { THREE, prologueGroup, worldGroup, actorsGroup, fxGroup, camera, scene } = r3d;

  let curScene = null;
  let refs = null;

  function clearPrologue() {
    r3d.disposeGroup(prologueGroup);
    curScene = null;
    refs = null;
  }

  function setWorldVisible(vis) {
    worldGroup.visible = vis;
    actorsGroup.visible = vis;
    fxGroup.visible = vis;
    prologueGroup.visible = !vis;
    r3d.setOutdoorLightsEnabled(vis);
  }

  function buildKitchen() {
    clearPrologue();
    const g = new THREE.Group();
    const mat = (col, o = {}) =>
      new THREE.MeshStandardMaterial({
        color: col,
        roughness: o.r ?? 0.82,
        metalness: o.m ?? 0.04,
        map: o.map ?? null,
        emissive: o.em ?? 0x000000,
        emissiveIntensity: o.emI ?? 0
      });
    const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };

    // 1. Textured Hardwood Floor, Wainscoted Back & Side Walls, Cozy Rug (no black edge wedges!)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.3, 14), mat(0xffffff, { map: createWoodPlankTexture(THREE), r: 0.75 }));
    floor.position.y = -0.15;
    floor.receiveShadow = true;

    const wallTex = createWainscotWallTexture(THREE);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(28, 7.2, 0.3), mat(0xffffff, { map: wallTex, r: 0.9 }));
    wall.position.set(0, 3.6, -4.6);
    wall.receiveShadow = true;

    const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 7.2, 16), mat(0xffffff, { map: wallTex, r: 0.9 }));
    sideWallL.position.set(-8.6, 3.6, 1.5);
    sideWallL.receiveShadow = true;
    const sideWallR = sideWallL.clone();
    sideWallR.position.x = 8.6;

    const rug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.03, 3.0), mat(0xffffff, { map: createRugTexture(THREE), r: 0.95 }));
    rug.position.set(0.2, 0.02, -1.1);
    rug.receiveShadow = true;
    g.add(floor, wall, sideWallL, sideWallR, rug);

    // 2. Framed Window with Real Morning Sky/Hill View + Mullions + Sill + Lake Picture
    const winGroup = new THREE.Group();
    winGroup.position.set(-0.2, 2.95, -4.42);
    const wFrame = sh(new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.4, 0.16), mat(0xf6eedb)));
    const wView = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.0), new THREE.MeshBasicMaterial({ map: createWindowViewTexture(THREE) }));
    wView.position.z = 0.09;
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.05), mat(0xf6eedb));
    mullV.position.z = 0.11;
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 0.05), mat(0xf6eedb));
    mullH.position.z = 0.11;
    const sill = sh(new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.14, 0.3), mat(0xf6eedb)));
    sill.position.set(0, -1.25, 0.08);
    winGroup.add(wFrame, wView, mullV, mullH, sill);

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 6.8, 4),
      new THREE.MeshBasicMaterial({ color: 0xffe4a0, transparent: true, opacity: 0.08, depthWrite: false })
    );
    beam.position.set(0.1, 1.9, -1.8);
    beam.rotation.x = 0.68;
    g.add(winGroup, beam);

    // Framed Lake Picture on wall (Easter egg for Mom's memory!)
    const picFrame = sh(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.1), mat(0x7a5032)));
    picFrame.position.set(2.8, 2.9, -4.42);
    const picArt = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.7), new THREE.MeshBasicMaterial({ map: createLakePicTexture(THREE) }));
    picArt.position.set(2.8, 2.9, -4.36);
    g.add(picFrame, picArt);

    // 3. Back Door (left-back, clearly visible swinging open on 'door' cue)
    const doorFrame = sh(new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.4, 0.25), mat(0x6e4a2e)));
    doorFrame.position.set(-4.8, 1.7, -4.42);
    const outsideYard = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 3.15), new THREE.MeshBasicMaterial({ map: createWindowViewTexture(THREE) }));
    outsideYard.position.set(-4.8, 1.65, -4.35);
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-5.5, 0, -4.32);
    const doorPanel = sh(new THREE.Mesh(new THREE.BoxGeometry(1.42, 3.15, 0.14), mat(0x845a38)));
    doorPanel.position.set(0.71, 1.58, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xd8b25a, { m: 0.6, r: 0.3 }));
    knob.position.set(1.24, 1.45, 0.1);
    doorPivot.add(doorPanel, knob);
    g.add(doorFrame, outsideYard, doorPivot);

    // 4. Nicole's Laundry Station (Left-Center: 4-legged table + stacked colorful clothes + overflowing wicker basket)
    const lTable = new THREE.Group();
    lTable.position.set(-2.6, 0, -2.5);
    const ltTop = sh(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 1.25), mat(0x9c6e44)));
    ltTop.position.y = 0.88;
    lTable.add(ltTop);
    for (const [lx, lz] of [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]]) {
      const leg = sh(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.11), mat(0x7c5432)));
      leg.position.set(lx, 0.44, lz);
      lTable.add(leg);
    }
    // Folded laundry stacks on table
    for (const [fx, fy, fz, fc] of [
      [-0.48, 1.01, -0.08, 0x6fa0c4], [-0.48, 1.15, -0.06, 0xf0e4cf], [-0.48, 1.29, -0.1, 0xd46a5a], [-0.48, 1.43, -0.08, 0x8bb474],
      [0.42, 1.01, 0.05, 0xd89eb0], [0.42, 1.15, 0.04, 0x5c7294], [0.42, 1.29, 0.06, 0xe8c864]
    ]) {
      const shirt = sh(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 0.56), mat(fc, { r: 0.9 })));
      shirt.position.set(fx, fy, fz);
      shirt.rotation.y = (fy * 0.4) % 0.2 - 0.1;
      lTable.add(shirt);
    }
    // Overflowing Woven Wicker Laundry Basket beside Nicole
    const basket = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.78, 12), mat(0xffffff, { map: createWickerTexture(THREE), r: 0.85 })));
    basket.position.set(-3.45, 0.39, -0.75);
    g.add(lTable, basket);
    for (const [bx, by, bz, bc] of [
      [-3.55, 0.82, -0.78, 0xe8dcc8], [-3.3, 0.86, -0.7, 0x6fa0c4], [-3.5, 0.94, -0.62, 0xe28a74], [-3.38, 1.0, -0.82, 0xedd068]
    ]) {
      const puff = sh(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat(bc, { r: 0.9 })));
      puff.scale.set(1.2, 0.65, 1.0);
      puff.position.set(bx, by, bz);
      g.add(puff);
    }

    // 5. Oak Dining Table (4 legs + 2 chairs + Ceramic Platter + 3 Foil & Tortilla Breakfast Burritos!)
    const dTable = new THREE.Group();
    dTable.position.set(0.25, 0, -1.25);
    const dtTop = sh(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.5), mat(0x8e5f36)));
    dtTop.position.y = 0.92;
    dTable.add(dtTop);
    for (const [lx, lz] of [[-1.12, -0.6], [1.12, -0.6], [-1.12, 0.6], [1.12, 0.6]]) {
      const leg = sh(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), mat(0x704826)));
      leg.position.set(lx, 0.46, lz);
      dTable.add(leg);
    }
    const platter = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.06, 16), mat(0xf6f2e8, { r: 0.4 })));
    platter.position.set(0, 1.0, 0);
    dTable.add(platter);
    for (const [bx, by, bz, ry] of [[-0.2, 1.11, 0.05, 0.15], [0.2, 1.11, -0.05, -0.12], [0.0, 1.24, 0.0, 0.04]]) {
      const bGrp = new THREE.Group();
      bGrp.position.set(bx, by, bz); bGrp.rotation.y = ry;
      const foil = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 10), mat(0xd8dde2, { m: 0.45, r: 0.35 })));
      foil.rotation.z = Math.PI / 2; foil.position.x = -0.08;
      const tort = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.22, 10), mat(0xe6c382)));
      tort.rotation.z = Math.PI / 2; tort.position.x = 0.14;
      bGrp.add(foil, tort);
      dTable.add(bGrp);
    }
    g.add(dTable);

    // 6. Plush Blue Couch (Right-Center, fully visible in frame!)
    const couch = new THREE.Group();
    couch.position.set(3.25, 0, -1.55);
    couch.rotation.y = -0.22;
    const sofaMat = mat(0x4f788c, { r: 0.88 });
    const sofaDark = mat(0x3c5f72, { r: 0.9 });
    const base = sh(new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.52, 1.3), sofaDark));
    base.position.y = 0.26;
    const back = sh(new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 0.36), sofaDark));
    back.position.set(0, 0.92, -0.48);
    const armL = sh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.82, 1.32), sofaDark));
    armL.position.set(-1.32, 0.52, 0);
    const armR = armL.clone(); armR.position.x = 1.32;
    const cush1 = sh(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.24, 1.1), sofaMat));
    cush1.position.set(-0.6, 0.6, 0.08);
    const cush2 = cush1.clone(); cush2.position.x = 0.6;
    couch.add(base, back, armL, armR, cush1, cush2);
    g.add(couch);

    // 7. Family & Esperanza Staged Clearly Across the Kitchen (home clothes, zero cloaks)
    const mom = createPersonRig(THREE, PEOPLE.mom, 'hanger', { plain: true });
    mom.root.position.set(-2.1, 0, -0.65);

    // Sitting on the cushion, not standing on it: hips at cushion height.
    const dad = createPersonRig(THREE, PEOPLE.dad, 'none', { plain: true });
    dad.root.position.set(3.12, 0.22, -1.42);
    dad.root.rotation.y = -0.22;

    const kid = createPersonRig(THREE, PEOPLE.kid, 'toysword', { plain: true });
    kid.root.position.set(-0.45, 0, 1.35);

    const dog = createDogRig(THREE);
    dog.root.position.set(0.95, 0, 1.4);

    g.add(mom.root, dad.root, kid.root, dog.root);

    // Leaves that blow in when the back door swings open.
    const leafM = new THREE.MeshBasicMaterial({ color: 0xd88a3a, side: THREE.DoubleSide });
    const leafM2 = new THREE.MeshBasicMaterial({ color: 0x9ac45a, side: THREE.DoubleSide });
    const leaves = [];
    for (let i = 0; i < 12; i++) {
      const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), i % 3 ? leafM : leafM2);
      lf.visible = false;
      g.add(lf);
      leaves.push({ m: lf, a: i * 0.53, sp: 0.7 + (i % 5) * 0.14, side: ((i * 7) % 11) / 11 - 0.5 });
    }
    // Dad's phone, tucked into the laundry basket under the towels, for the homecoming.
    const tablePhone = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.3), mat(0x1a1c22, { r: 0.3 }));
    tablePhone.position.set(-3.3, 1.02, -0.6);
    tablePhone.rotation.set(0.5, 0.4, 0.2);
    tablePhone.visible = false;
    g.add(tablePhone);

    // Calibrated Warm Interior Morning Lighting (NO whiteout!)
    const hemi = new THREE.HemisphereLight(0xffe8cc, 0x4d3526, 0.48);
    const winKey = new THREE.DirectionalLight(0xffe0a8, 1.15);
    winKey.position.set(2.2, 7.5, 4.5);
    winKey.castShadow = true;
    winKey.shadow.mapSize.width = 1024;
    winKey.shadow.mapSize.height = 1024;
    winKey.shadow.camera.left = -8; winKey.shadow.camera.right = 8;
    winKey.shadow.camera.top = 8; winKey.shadow.camera.bottom = -8;
    winKey.shadow.bias = -0.001;
    g.add(hemi, winKey);

    prologueGroup.add(g);
    refs = { mom, dad, kid, dog, doorPivot, leaves, tablePhone };
    curScene = 'kitchen';
  }

  function createYardGrassTexture() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    c.fillStyle = '#3f783d';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 2 ? 'rgba(85,150,70,0.22)' : 'rgba(38,76,36,0.2)';
      c.beginPath(); c.arc((i * 37) % 128, (i * 73) % 128, 8 + (i % 6), 0, Math.PI * 2); c.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 3);
    return tex;
  }

  function buildYard() {
    clearPrologue();
    const g = new THREE.Group();
    const mat = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: o.r ?? 0.88, flatShading: !o.smooth, map: o.map ?? null });
    const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };

    const lawn = new THREE.Mesh(new THREE.BoxGeometry(28, 0.4, 18), mat(0xffffff, { map: createYardGrassTexture(), smooth: true }));
    lawn.position.y = -0.2;
    lawn.receiveShadow = true;
    g.add(lawn);

    for (let i = -11; i <= 11; i++) {
      const p = sh(new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.85, 0.14), mat(0xc9a877)));
      p.position.set(i * 0.9, 0.9, -4.6);
      g.add(p);
    }

    // House exterior + slanted roof + back door
    const house = sh(new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.6, 6.2), mat(0xe8d7b9, { smooth: true })));
    house.position.set(-7.6, 2.3, -1.5);
    const roof = sh(new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.1, 4), mat(0x7c4836)));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-7.6, 5.65, -1.5);
    const backDoor = sh(new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.5, 1.3), mat(0x7d502e)));
    backDoor.position.set(-4.98, 1.25, -0.8);

    // Multi-cluster sunlit storybook backyard tree
    const trunk = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.2, 8), mat(0x5a3b22)));
    trunk.position.set(-3.2, 1.1, -2.6);
    g.add(house, roof, backDoor, trunk);
    for (const [cx, cy, cz, cr, col] of [
      [-3.2, 2.8, -2.6, 1.05, 0x386e37], [-3.8, 2.6, -2.3, 0.82, 0x2a562b], [-2.5, 2.7, -2.8, 0.82, 0x4b8744],
      [-3.0, 3.4, -2.4, 0.78, 0x56964e], [-3.4, 3.3, -3.0, 0.74, 0x4b8744]
    ]) {
      const puff = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), mat(col)));
      puff.position.set(cx, cy, cz);
      g.add(puff);
    }

    // Back-fence hedge with bright wildflowers and shimmering magic portal gap
    for (let i = 0; i < 8; i++) {
      if (i === 4) continue;
      for (const [ox, oy, oz, r, col] of [[0, 0.9, 0, 1.05, i % 2 ? 0x2c5c26 : 0x3a7033], [0.45, 0.65, 0.25, 0.72, 0x467e3d]]) {
        const bush = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(col)));
        bush.position.set(0.5 + i * 1.15 + ox, oy, -2.8 + oz);
        g.add(bush);
      }
    }
    for (const [fx, fz, fc] of [[-1.6, 0.8, 0xf29cb8], [-0.4, 1.8, 0xf7d85c], [2.2, 0.2, 0xfaf5eb], [3.5, 1.4, 0xb89ee6]]) {
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 0.12, 5), mat(fc));
      fl.position.set(fx, 0.14, fz);
      g.add(fl);
    }
    const gapGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.16, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xc9a0ff })
    );
    gapGlow.position.set(5.1, 1.0, -2.8);
    const gapCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.76, 20),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    gapCore.position.set(5.1, 1.0, -2.75);
    g.add(gapGlow, gapCore);

    const mom = createPersonRig(THREE, PEOPLE.mom, 'hanger', { plain: true });
    const dad = createPersonRig(THREE, PEOPLE.dad, 'none', { plain: true });
    const dadBroom = createPersonRig(THREE, PEOPLE.dad, 'broom', { plain: true });
    dadBroom.root.visible = false;
    const kid = createPersonRig(THREE, PEOPLE.kid, 'toysword', { plain: true });
    const dog = createDogRig(THREE);
    g.add(mom.root, dad.root, dadBroom.root, kid.root, dog.root);

    prologueGroup.add(g);
    refs = { mom, dad, dadBroom, kid, dog, gapGlow, gapCore };
    curScene = 'yard';
  }

  function buildWarp() {
    clearPrologue();
    const g = new THREE.Group();
    const rings = [];
    for (let i = 0; i < 14; i++) {
      const col = new THREE.Color().setHSL((i * 0.08) % 1, 0.85, 0.62);
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(2.4 + i * 0.4, 0.09, 8, 24),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72 })
      );
      r.position.z = -i * 2.2;
      g.add(r);
      rings.push(r);
    }
    const mom = createPersonRig(THREE, PEOPLE.mom, 'none', { plain: true });
    const dad = createPersonRig(THREE, PEOPLE.dad, 'none', { plain: true });
    const kid = createPersonRig(THREE, PEOPLE.kid, 'none', { plain: true });
    g.add(mom.root, dad.root, kid.root);
    g.add(new THREE.AmbientLight(0xffffff, 1.1));
    prologueGroup.add(g);
    refs = { rings, mom, dad, kid };
    curScene = 'warp';
  }

  function updatePrologue(P, S, dt) {
    worldGroup.visible = false;
    actorsGroup.visible = false;
    fxGroup.visible = false;
    prologueGroup.visible = true;
    P.t += dt;
    const t = P.t;
    const cue = n => (S.cue[n] != null ? S.t - S.cue[n] : -1);

    if (P.scene === 'kitchen') {
      r3d.setOutdoorLightsEnabled(false);
      if (curScene !== 'kitchen') buildKitchen();
      scene.fog.density = 0;
      camera.fov = 42;
      camera.updateProjectionMatrix();
      const dT = cue('door');
      const sT = cue('shake');
      // A slow push-in, a little breathing sway, and a turn toward the door when it opens.
      const push = Math.min(1, t / 40);
      const look = dT >= 0 ? Math.min(1, dT / 1.2) : 0;
      camera.position.set(Math.sin(t * 0.25) * 0.25 - look * 1.2, 4.3 - push * 0.35, 10.6 - push * 1.4);
      camera.lookAt(-look * 2.6, 1.2, -1.0 - look * 1.4);
      refs.doorPivot.rotation.y = dT >= 0 ? -Math.min(1.45, dT * 4) : 0;
      refs.tablePhone.visible = !!P.epi;

      if (P.epi) {
        // Home again: everyone on and around the couch, the phone peeking out of the laundry basket.
        refs.mom.root.position.set(1.6, 0, -0.55);
        refs.kid.root.position.set(2.35, 0, -0.2);
        refs.mom.update({ mv: 0, w: 0, atk: 0, dir: [0.6, -0.8] }, false, 0, 0, t);
        refs.kid.update({ mv: 0, w: 0, atk: 0, dir: [0.4, -0.9], pose: Math.sin(t * 1.3) > 0.6 ? 'raise' : null }, false, 0, 0, t);
        refs.dad.update({ mv: 0, w: 0, atk: 0, seated: true, phone: 0, dir: [-0.6, 0.8] }, false, 0, 0, t);
        refs.dog.root.visible = true;
        refs.dog.root.position.set(2.0, 0, 0.45);
        refs.dog.update(t * 6, false, Math.abs(Math.sin(t * 4)) * 1.5, t, -2.6, 1);
        for (const lf of refs.leaves) lf.m.visible = false;
        return false;
      }

      const gT = cue('glance'), mT = cue('momturn'), bT = cue('back'), rT = cue('rawr');
      const momFace = mT >= 0 && (bT < 0 || bT < mT);
      refs.mom.update({ mv: 0, w: 0, atk: 0, dir: momFace ? [0.6, 0.8] : [-0.25, -0.97], pose: momFace ? null : 'stir' }, false, 0, 0, t);
      const glancing = gT >= 0 && gT < 1.6;
      refs.dad.update({ mv: 0, w: 0, atk: 0, seated: true, phone: glancing ? 0 : 1, dir: glancing ? [-0.75, 0.66] : [-0.28, 0.96] }, false, 0, 0, t);
      const kidPose = rT >= 0 && rT < 2.5 ? 'raise' : sT >= 0 && sT < 2.2 ? 'point' : null;
      refs.kid.update({ mv: 0, w: 0, atk: 0, dir: kidPose === 'point' ? [0.9, 0.2] : [0.45, 0.89], pose: kidPose }, false, 0, 0, t);
      for (const lf of refs.leaves) {
        lf.m.visible = dT >= 0;
        if (!lf.m.visible) continue;
        const k = ((dT * lf.sp + lf.a) % 2.2) / 2.2;
        lf.m.position.set(-4.8 + k * 6 + Math.sin(k * 9 + lf.a) * 0.3, 2.4 - k * 2.2 + Math.sin(k * 14) * 0.2, -4.2 + k * 4.5 + lf.side * 2);
        lf.m.rotation.set(k * 9 + lf.a, k * 7, lf.a);
      }

      if (dT < 0) {
        const shakeX = sT >= 0 && sT < 1.1 ? Math.sin(sT * 46) * 0.08 : 0;
        const hop = sT >= 0 && sT < 1.1 ? Math.abs(Math.sin(sT * 9)) * 4 : 0;
        refs.dog.root.position.set(0.95 + shakeX, 0, 1.4);
        refs.dog.update(t * 8, false, hop, t, -0.65, 1);
      } else if (dT < 1.1) {
        const k = Math.min(1, dT / 1.1);
        refs.dog.root.position.set(0.95 + (-4.8 - 0.95) * k, Math.sin(k * Math.PI) * 0.4, 1.4 + (-4.3 - 1.4) * k);
        refs.dog.update(t * 14, true, 0, t, -2.35, 1 - k * k);
      } else {
        refs.dog.root.visible = false;
      }
      return false;
    }

    if (P.scene === 'yard') {
      r3d.setOutdoorLightsEnabled(true);
      if (curScene !== 'yard') buildYard();
      scene.fog.density = 0;
      camera.fov = 40;
      camera.updateProjectionMatrix();
      camera.position.set(0.5, 4.8, 9.8);
      camera.lookAt(0.5, 1.1, -1.2);

      const jT = cue('jump');
      const hasBroom = cue('broom') >= 0;
      const pr = Math.min(1, t / 5.2);
      const e = 1 - (1 - pr) * (1 - pr);
      const mv = pr < 1 ? 1 : 0;

      refs.mom.root.position.set(-4.5 + 5.2 * e, 0, 0.6);
      refs.mom.update({ mv, w: t * 10, atk: 0, dir: [0.8, -0.5] }, false, 0, 0, t);

      refs.dad.root.visible = !hasBroom;
      refs.dadBroom.root.visible = hasBroom;
      const activeDad = hasBroom ? refs.dadBroom : refs.dad;
      activeDad.root.position.set(-5.6 + 5.1 * e, 0, 1.4);
      activeDad.update({ mv, w: t * 10 + 1, atk: 0, dir: [0.8, -0.5] }, false, 0, 0, t);

      refs.kid.root.position.set(-3.6 + 5.4 * e, 0, 1.8);
      refs.kid.update({ mv, w: t * 11, atk: 0, dir: [0.8, -0.5] }, false, 0, 0, t);

      const pulse = 1 + Math.sin(t * 3) * 0.1;
      refs.gapGlow.scale.setScalar(pulse);
      refs.gapCore.scale.setScalar(pulse);

      if (jT < 0) {
        refs.dog.root.position.set(4.5, 0, -1.6);
        refs.dog.update(t * 8, false, 0, t, 0.4, 1);
      } else if (jT < 0.65) {
        const k = jT / 0.65;
        refs.dog.root.position.set(4.5 + 0.6 * k, Math.sin(k * Math.PI) * 1.2, -1.6 + (-2.8 + 1.6) * k);
        refs.dog.update(t * 16, true, 0, t, 2.8, 1 - k);
      } else {
        refs.dog.root.visible = false;
      }
      return false;
    }

    r3d.setOutdoorLightsEnabled(false);
    if (curScene !== 'warp') buildWarp();
    scene.fog.density = 0;
    camera.fov = 42;
    camera.updateProjectionMatrix();
    camera.position.set(0, 0.4, 5.5);
    camera.lookAt(0, 0, -8);

    refs.rings.forEach((r, i) => {
      r.position.z = ((r.position.z + dt * 16 + 30) % 30) - 24;
      r.rotation.z = t * 1.4 + i * 0.3;
    });
    [
      [refs.mom, -1],
      [refs.dad, 0],
      [refs.kid, 1]
    ].forEach(([rig, idx]) => {
      const a = t * 2.4 + idx * 2.1;
      rig.root.position.set(Math.cos(a) * 1.6, Math.sin(a) * 1.1 - 0.3, -1.5);
      rig.root.rotation.z = t * 2.2 + idx;
      rig.update({ mv: 0, w: 0, atk: 0, dir: [0, 1] }, false, 0, 0, t);
    });

    return t > 2.5;
  }

  function exitPrologue() {
    clearPrologue();
    camera.fov = 38;
    camera.updateProjectionMatrix();
    setWorldVisible(true);
  }

  return { updatePrologue, exitPrologue, setWorldVisible };
}

/**
 * Captions for a friend summon, drawn over the 3D set piece: a soft vignette,
 * letterbox bars, the name card, the poem, the spoken lines and the result.
 * scr is the target's position on screen.
 */
const SUMMON_ACCENT = { scott: '#ffd24a', etan: '#9cff6a', mark: '#bfe6ff', sean: '#f2f4fa' };
export function drawSummonOverlay(ctx, view, summon, isTouch, scr) {
  const { W, H } = view;
  const d = summon.def;
  const t = summon.t;
  const id = summon.f.id;
  const acc = SUMMON_ACCENT[id];
  const narrow = W < 640;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ease = x => (x < 0 ? 0 : x > 1 ? 1 : 1 - (1 - x) * (1 - x) * (1 - x));
  const a = Math.min(clamp(t / 0.65, 0, 1), clamp((d.D - t) / 0.65, 0, 1));
  const tx = scr && scr.visible ? scr.x : W / 2, ty = scr && scr.visible ? scr.y : H / 2;

  // Vignette: the 3D scene does its own darkening, this only closes the edges in.
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
  vg.addColorStop(0, `rgba(${d.bg},0)`);
  vg.addColorStop(1, `rgba(${d.bg},${0.78 * a})`);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  const txt = (s, x, y, size, col, align = 'center', w = 700, out = 6) => {
    ctx.font = `${w} ${size}px Fredoka, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if (out) {
      ctx.lineWidth = out;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(12,16,24,.85)';
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = col;
    ctx.fillText(s, x, y);
  };

  // Sean: eyes in the dark, until the lights come back.
  if (id === 'sean' && t > 1 && t < 5.3) {
    const n = Math.floor(t * 1.3);
    const blink = (t * 1.3) % 1;
    if (blink > 0.12 && blink < 0.9) {
      const ex = W * (0.2 + 0.6 * ((n * 0.37) % 1)), ey = H * (0.26 + 0.4 * ((n * 0.61) % 1));
      ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`;
      for (const o of [-13, 13]) {
        ctx.beginPath();
        ctx.ellipse(ex + o, ey, 7, 2.4, o < 0 ? 0.12 : -0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Name card: a banner that slides in from the left.
  if (t > 0.35 && t < 3.2) {
    const ca = Math.min(clamp((t - 0.35) / 0.35, 0, 1), clamp((3.2 - t) / 0.35, 0, 1)) * a;
    const slide = (1 - ease((t - 0.35) / 0.5)) * -60;
    const cy = H * 0.1 + (narrow ? 46 : 58);
    const nameSize = Math.min(52, W / 8), bw = Math.min(W - 24, 560), bh = nameSize + 44;
    ctx.save();
    ctx.globalAlpha = ca;
    ctx.translate(slide, 0);
    const bg = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0);
    bg.addColorStop(0, 'rgba(8,8,16,0)');
    bg.addColorStop(0.18, 'rgba(8,8,16,.72)');
    bg.addColorStop(0.82, 'rgba(8,8,16,.72)');
    bg.addColorStop(1, 'rgba(8,8,16,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(W / 2 - bw / 2, cy - bh / 2, bw, bh);
    ctx.fillStyle = acc;
    ctx.fillRect(W / 2 - bw * 0.3, cy - bh / 2, bw * 0.6 * ease((t - 0.4) / 0.6), 2);
    ctx.fillRect(W / 2 + bw * 0.3 - bw * 0.6 * ease((t - 0.4) / 0.6), cy + bh / 2 - 2, bw * 0.6 * ease((t - 0.4) / 0.6), 2);
    txt(d.card[0].split('').join(' '), W / 2, cy - 12, nameSize, '#fff8e7', 'center', 700, 0);
    const sub = d.card[1].split(' · ');
    txt(sub[sub.length - 1].toUpperCase(), W / 2, cy + nameSize * 0.5 + 4, Math.min(15, W / 30), acc, 'center', 600, 0);
    if (sub.length > 1) txt(sub.slice(0, -1).join(' · '), W / 2, cy - bh / 2 - 14, Math.min(14, W / 32), 'rgba(255,248,231,.85)', 'center', 500, 4);
    ctx.restore();
  }

  // The poem. Mark's lines write themselves, then fly at the patient.
  if (d.poem) {
    const px = narrow ? W / 2 : W * 0.7, py = narrow ? H * 0.1 + 124 : H * 0.24;
    const size = Math.min(28, W / 20);
    d.poem.forEach((ln, i) => {
      const st = (id === 'etan' ? 1.6 : 2.3) + i * (id === 'etan' ? 0.8 : 0.75);
      const end = id === 'etan' ? 5.5 : 5.85;
      if (t <= st || t >= end) return;
      let x = px, y = py + i * (size + 12), al = clamp((t - st) / 0.4, 0, 1) * a, text = ln;
      if (id === 'mark') {
        text = ln.slice(0, Math.floor(clamp((t - st) / 0.6, 0, 1) * ln.length));
        const fly = ease((t - 5.2 - i * 0.13) / 0.35);
        x += (tx - x) * fly;
        y += (ty - y) * fly;
        al *= 1 - fly * 0.85;
      } else {
        al *= clamp((end - t) / 0.3, 0, 1);
        y -= (1 - ease((t - st) / 0.5)) * -14;
      }
      ctx.save();
      ctx.globalAlpha = al;
      ctx.shadowColor = acc;
      ctx.shadowBlur = 16;
      txt(text, x, y, size, id === 'etan' ? '#ffe4b8' : '#fff4c8', 'center', 600, 5);
      ctx.restore();
    });
  }

  if (id === 'scott' && t > 5.2 && t < 8.2) {
    const p = ease((t - 5.2) / 0.4);
    ctx.save();
    ctx.globalAlpha = clamp((8.2 - t) / 0.4, 0, 1);
    ctx.translate(W / 2, H * 0.27);
    ctx.rotate(-0.04);
    ctx.scale(p * (1 + Math.max(0, 0.25 - (t - 5.2)) * 1.6), p);
    txt(summon.special === 'log' ? 'ORDER IN THE FOREST!!' : d.big, 0, 0, Math.min(60, W / 10), '#fff1a8', 'center', 700, 9);
    ctx.restore();
  }

  // Spoken lines sit in a caption plate above the lower bar.
  for (const [st, en, text] of d.lines) {
    if (t > st && t < en) {
      let line = text;
      if (summon.special === 'log') {
        line = st < 2 ? 'Your Honor... this LOG is in CONTEMPT.' : st < 4 ? '...of trail.' : 'Case closed.';
      }
      const size = Math.min(24, W / 27);
      ctx.save();
      ctx.globalAlpha = Math.min(clamp((t - st) / 0.2, 0, 1), clamp((en - t) / 0.2, 0, 1));
      ctx.font = `600 ${size}px Fredoka, sans-serif`;
      const tw = Math.min(W - 28, ctx.measureText(line).width + 44), cy = H * 0.9 - size * 1.9;
      ctx.fillStyle = 'rgba(8,8,16,.7)';
      ctx.beginPath();
      const x0 = W / 2 - tw / 2, hh = size * 2, r = hh / 2;
      ctx.moveTo(x0 + r, cy - r); ctx.arcTo(x0 + tw, cy - r, x0 + tw, cy + r, r); ctx.arcTo(x0 + tw, cy + r, x0, cy + r, r);
      ctx.arcTo(x0, cy + r, x0, cy - r, r); ctx.arcTo(x0, cy - r, x0 + tw, cy - r, r);
      ctx.fill();
      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.arc(x0 + r * 0.75, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      txt(line, W / 2 + 6, cy + 1, size, '#fff8e7', 'center', 600, 0);
      ctx.restore();
    }
  }

  if (t > d.hit + 0.5 && t < d.D - 0.35 && summon.special !== 'log') {
    const ra = clamp((t - d.hit - 0.5) / 0.4, 0, 1) * a, rise = (1 - ease((t - d.hit - 0.5) / 0.6)) * 18;
    ctx.save();
    ctx.globalAlpha = ra;
    if (summon.tgtBoss) txt(summon.bossPct > 0 ? '-' + summon.bossPct + '% BOSS HP' : 'IT WON\'T BUDGE... YET', tx, clamp(ty - 150, H * 0.2, H * 0.6) + rise, Math.min(44, W / 12), '#ffe27a', 'center', 700, 8);
    txt('+2 HEARTS', W / 2, H * 0.9 - (narrow ? 96 : 112) + rise, Math.min(26, W / 18), '#ff9aaa');
    ctx.restore();
  }

  const bh = H * 0.1 * a;
  ctx.fillStyle = '#07070c';
  ctx.fillRect(0, 0, W, bh);
  ctx.fillRect(0, H - bh, W, bh);

  if (summon.seen && t < d.D - 0.8) {
    txt(isTouch ? 'Tap to skip' : 'Space to skip', W - 20, H - bh / 2, 14, 'rgba(255,255,255,.78)', 'right', 500, 0);
  }
}
