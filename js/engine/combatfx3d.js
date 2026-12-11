// High-craft 3D Combat Aesthetic: radiant multi-layer sparkles, GLSL slash trails, glowing sprites, & clean telegraphs.
import { SCALE, to3X, to3Z } from './renderer3d.js';

function createGlowTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.24, 'rgba(255,255,255,0.78)');
  g.addColorStop(0.58, 'rgba(255,255,255,0.22)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

function createStarSparkTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);

  // Crisp 4-point starburst rays
  c.fillStyle = '#ffffff';
  const drawRay = (rx, ry, rot) => {
    c.save();
    c.translate(32, 32);
    c.rotate(rot);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };
  drawRay(28, 2.4, 0);
  drawRay(2.4, 28, 0);
  drawRay(14, 1.4, Math.PI / 4);
  drawRay(1.4, 14, Math.PI / 4);

  return new THREE.CanvasTexture(cv);
}

export function createCombatFX3D(r3d) {
  const { THREE, fxGroup } = r3d;
  const glowTex = createGlowTexture(THREE);
  const starSparkTex = createStarSparkTexture(THREE);

  const circleTeleMat = (colorHex = 0xff453a) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uProgress: { value: 0 },
        uColor: { value: new THREE.Color(colorHex) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          float rim = smoothstep(0.89, 0.97, r);
          float sweepRing = smoothstep(0.055, 0.0, abs(r - uProgress)) * step(0.02, uProgress);
          float fill = step(r, uProgress) * 0.28;
          // Diagonal stripes: danger reads by pattern as well as colour.
          float hatch = step(0.5, fract((vUv.x + vUv.y) * 4.0)) * 0.16;
          float base = 0.1 + hatch;
          float alpha = clamp(base + fill + rim * 0.85 + sweepRing * 0.55, 0.0, 0.92);
          vec3 col = mix(uColor, vec3(1.0, 0.94, 0.85), clamp(rim * 0.45 + sweepRing * 0.65, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

  const lineTeleMat = (colorHex = 0xff453a) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: {
        uProgress: { value: 0 },
        uColor: { value: new THREE.Color(colorHex) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.41, 0.49, abs(vUv.y - 0.5));
          float front = smoothstep(0.05, 0.0, abs(vUv.x - uProgress)) * step(0.02, uProgress);
          float fill = step(vUv.x, uProgress) * 0.30;
          float hatch = step(0.5, fract(vUv.x * 9.0 + vUv.y * 1.5)) * 0.16;
          float alpha = clamp(0.1 + hatch + fill + edge * 0.82 + front * 0.45, 0.0, 0.92);
          vec3 col = mix(uColor, vec3(1.0, 0.94, 0.85), clamp(edge * 0.42 + front * 0.55, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

  const createSlashMat = (colorHex, arc, innerR, outerR) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: 0.9 },
        uArc: { value: arc },
        uInnerR: { value: innerR },
        uOuterR: { value: outerR }
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uArc;
        uniform float uInnerR;
        uniform float uOuterR;
        varying vec3 vPos;
        void main() {
          float r = length(vPos.xz);
          float rn = clamp((r - uInnerR) / max(uOuterR - uInnerR, 0.001), 0.0, 1.0);
          float radial = smoothstep(0.0, 0.55, rn) * (1.0 - smoothstep(0.9, 1.0, rn));
          float ang = atan(-vPos.z, vPos.x);
          float sweep = uArc >= 3.0 ? 1.0 : clamp((ang + uArc) / max(2.0 * uArc, 0.001), 0.0, 1.0);
          float trail = uArc >= 3.0 ? 1.0 : pow(sweep, 0.55);
          float hotEdge = pow(rn, 2.2) * 0.45;
          vec3 col = mix(uColor, vec3(1.0), hotEdge);
          float alpha = clamp(radial * trail * uOpacity, 0.0, 1.0);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

  const planeGeo = new THREE.PlaneGeometry(2, 2);
  planeGeo.rotateX(-Math.PI / 2);
  const lineGeo = new THREE.PlaneGeometry(1, 1);
  lineGeo.rotateX(-Math.PI / 2);
  lineGeo.translate(0.5, 0, 0);

  // Sculpted 5-point Star Core for Mom's Sparkles
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.2 : 0.082;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starCoreGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1
  });
  starCoreGeo.center();
  starCoreGeo.rotateX(-Math.PI / 2);

  // Curved Crescent Energy Wave for Soren's Sword Wave
  const crescentShape = new THREE.Shape();
  crescentShape.moveTo(0, -0.58);
  crescentShape.quadraticCurveTo(0.45, 0, 0, 0.58);
  crescentShape.quadraticCurveTo(0.18, 0, 0, -0.58);
  const waveGeo = new THREE.ExtrudeGeometry(crescentShape, { depth: 0.06, bevelEnabled: false });
  waveGeo.center();
  waveGeo.rotateX(-Math.PI / 2);

  const moteGeo = new THREE.OctahedronGeometry(0.06, 0);
  const orbGeo = new THREE.IcosahedronGeometry(0.24, 1);
  const orbCoreGeo = new THREE.IcosahedronGeometry(0.13, 0);
  const acornNutGeo = new THREE.ConeGeometry(0.15, 0.26, 8);
  acornNutGeo.rotateX(Math.PI);
  acornNutGeo.translate(0, -0.04, 0);
  const acornCapGeo = new THREE.SphereGeometry(0.165, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
  acornCapGeo.translate(0, 0.06, 0);

  // Reusable Worry charm builder positioned neatly above enemies
  function createWorryCharm(worryType) {
    const g = new THREE.Group();
    if (worryType === 'buzz') {
      const phone = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.24, 0.04),
        new THREE.MeshBasicMaterial({ color: 0xa6d4ff })
      );
      const badge = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xff4a4a })
      );
      badge.position.set(0.08, 0.12, 0.02);
      g.add(phone, badge);
    } else if (worryType === 'weight') {
      const note = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.26, 0.03),
        new THREE.MeshBasicMaterial({ color: 0xf6ebd2 })
      );
      g.add(note);
    } else {
      const eyeM = new THREE.MeshBasicMaterial({ color: 0xd8b8ff });
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeM);
      e1.position.x = -0.09;
      const e2 = e1.clone();
      e2.position.x = 0.09;
      g.add(e1, e2);
    }
    return g;
  }

  // Heart pickup mesh builder
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.14);
  heartShape.bezierCurveTo(0, 0.28, -0.22, 0.28, -0.22, 0.1);
  heartShape.bezierCurveTo(-0.22, -0.06, 0, -0.18, 0, -0.26);
  heartShape.bezierCurveTo(0, -0.18, 0.22, -0.06, 0.22, 0.1);
  heartShape.bezierCurveTo(0.22, 0.28, 0, 0.28, 0, 0.14);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.08, bevelEnabled: false });
  heartGeo.center();

  const ringPartGeo = new THREE.RingGeometry(0.84, 1.0, 24);
  const shardGeo = new THREE.OctahedronGeometry(1, 0);
  ringPartGeo.rotateX(-Math.PI / 2);

  // Soft target marker: four gold brackets turning slowly under whatever the leader will hit next.
  const reticle = new THREE.Group();
  {
    const rm = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 10, 1, i * Math.PI / 2 + 0.3, Math.PI / 2 - 0.6), rm);
      seg.rotation.x = -Math.PI / 2;
      reticle.add(seg);
    }
    reticle.visible = false;
    fxGroup.add(reticle);
  }

  const teleMap = new Map();
  const shotMap = new Map();
  const eShotMap = new Map();
  const slashMap = new Map();
  const pickupMap = new Map();
  const partMap = new Map();

  function disposeFxObj(obj) {
    fxGroup.remove(obj);
    obj.traverse(c => {
      if (c.userData?.geoOwned && c.geometry) c.geometry.dispose();
      if (c.material && c.material._fxOwned) c.material.dispose();
    });
  }

  function syncSet(map, items, createFn, updateFn) {
    const alive = new Set(items);
    for (const [key, obj] of map) {
      if (!alive.has(key)) {
        disposeFxObj(obj);
        map.delete(key);
      }
    }
    for (const it of items) {
      let obj = map.get(it);
      if (!obj) {
        obj = createFn(it);
        fxGroup.add(obj);
        map.set(it, obj);
      }
      updateFn(it, obj);
    }
  }

  const tmpRainbow = new THREE.Color();

  function sync(W, S, state, t) {
    const hAt = (wx, wy) => W.sampleHeight(wx, wy).height;

    const tg = state.target;
    reticle.visible = !!tg && !tg.dead;
    if (reticle.visible) {
      const r = ((tg.r || 18) + 16) * SCALE * (1 + Math.sin(t * 5) * 0.05);
      reticle.position.set(to3X(tg.x), hAt(tg.x, tg.y) + 0.07, to3Z(tg.y));
      reticle.scale.set(r, 1, r);
      reticle.rotation.y = t * 0.9;
    }

    // 1. Telegraphs
    syncSet(
      teleMap,
      state.tele.filter(tl => !tl.done),
      tl => {
        if (tl.type === 'circle') {
          const m = circleTeleMat(tl.col ?? 0xff5a6a);
          m._fxOwned = true;
          const mesh = new THREE.Mesh(planeGeo, m);
          mesh.scale.setScalar(tl.r * SCALE);
          return mesh;
        }
        const m = lineTeleMat(tl.col ?? 0xff5a6a);
        m._fxOwned = true;
        const mesh = new THREE.Mesh(lineGeo, m);
        mesh.scale.set(tl.len * SCALE, 1, tl.w * SCALE);
        return mesh;
      },
      (tl, mesh) => {
        mesh.position.set(to3X(tl.x), hAt(tl.x, tl.y) + 0.09, to3Z(tl.y));
        if (tl.type === 'line') mesh.rotation.y = -tl.a;
        mesh.material.uniforms.uProgress.value = Math.min(1, tl.t / (tl.max || 1));
      }
    );

    // 2. Hero Projectiles (Radiant Multi-Layer Mom Sparkles & Crescent Sword Waves)
    syncSet(
      shotMap,
      state.shots,
      s => {
        const g = new THREE.Group();
        const isHoming = s.kind === 'homing';
        const isWave = s.kind === 'wave';
        const tint = S.up.rainbow ? 0xff9ad8 : isHoming ? 0xff82d8 : isWave ? 0xffe896 : 0xffd75e;

        if (isWave) {
          const wMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
          wMat._fxOwned = true;
          const waveMesh = new THREE.Mesh(waveGeo, wMat);
          const haloMat = new THREE.SpriteMaterial({ map: glowTex, color: tint, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
          haloMat._fxOwned = true;
          const halo = new THREE.Sprite(haloMat);
          halo.scale.set(1.5, 1.5, 1);
          g.add(waveMesh, halo);
          g.userData = { isWave: true, waveMesh, halo, wMat, haloMat };
          return g;
        }

        const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffef4 });
        coreMat._fxOwned = true;
        const core = new THREE.Mesh(starCoreGeo, coreMat);

        const haloMat = new THREE.SpriteMaterial({ map: glowTex, color: tint, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
        haloMat._fxOwned = true;
        const halo = new THREE.Sprite(haloMat);
        halo.scale.set(1.42, 1.42, 1);

        const flairMat = new THREE.SpriteMaterial({ map: starSparkTex, color: tint, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
        flairMat._fxOwned = true;
        const flair = new THREE.Sprite(flairMat);
        flair.scale.set(1.05, 1.05, 1);

        const mMat = new THREE.MeshBasicMaterial({ color: tint });
        mMat._fxOwned = true;
        const m1 = new THREE.Mesh(moteGeo, mMat);
        const m2 = new THREE.Mesh(moteGeo, mMat);

        g.add(core, halo, flair, m1, m2);
        g.userData = { core, halo, flair, m1, m2, haloMat, flairMat, mMat };
        return g;
      },
      (s, g) => {
        const ud = g.userData;
        g.position.set(to3X(s.x), hAt(s.x, s.y) + 0.76, to3Z(s.y));

        if (S.up.rainbow) {
          tmpRainbow.setHSL((t * 1.9 + (s.x + s.y) * 0.002) % 1, 0.92, 0.66);
        }

        if (ud.isWave) {
          g.scale.setScalar((s.r / 22) * 1.35);
          ud.waveMesh.rotation.y = -s.a;
          if (S.up.rainbow) {
            ud.wMat.color.copy(tmpRainbow);
            ud.haloMat.color.copy(tmpRainbow);
          }
          return;
        }

        const sc = (s.r / 12) * (s.small ? 0.78 : 1.08);
        g.scale.setScalar(sc);
        ud.core.rotation.y = t * 8.5;
        const pulse = 1 + Math.sin(t * 18 + s.x) * 0.16;
        ud.halo.scale.set(1.38 * pulse, 1.38 * pulse, 1);
        ud.flair.scale.set(1.02 * pulse, 1.02 * pulse, 1);
        ud.flairMat.rotation = -t * 4.5;

        const oa = t * 9.5 + (s.side || 0);
        ud.m1.position.set(Math.cos(oa) * 0.34, Math.sin(oa * 1.3) * 0.12, Math.sin(oa) * 0.34);
        ud.m2.position.set(Math.cos(oa + Math.PI) * 0.34, Math.cos(oa * 1.3) * 0.12, Math.sin(oa + Math.PI) * 0.34);
        ud.m1.rotation.y = ud.m2.rotation.y = -oa;

        if (S.up.rainbow) {
          ud.haloMat.color.copy(tmpRainbow);
          ud.flairMat.color.copy(tmpRainbow);
          ud.mMat.color.copy(tmpRainbow);
        }
      }
    );

    // 3. Enemy Projectiles (Glossy Goo Blobs & Sculpted Spinning Acorns)
    syncSet(
      eShotMap,
      state.eShots,
      s => {
        const g = new THREE.Group();
        if (s.kind === 'acorn') {
          const nutMat = new THREE.MeshStandardMaterial({ color: 0xa66b38, roughness: 0.45, metalness: 0.08 });
          nutMat._fxOwned = true;
          const capMat = new THREE.MeshStandardMaterial({ color: 0x5c381e, roughness: 0.88, flatShading: true });
          capMat._fxOwned = true;
          g.add(new THREE.Mesh(acornNutGeo, nutMat), new THREE.Mesh(acornCapGeo, capMat));
        } else if (s.kind === 'ping') {
          // A red notification badge.
          const mat = new THREE.MeshBasicMaterial({ color: 0xff4a4a });
          mat._fxOwned = true;
          const dot = new THREE.MeshBasicMaterial({ color: 0xffffff });
          dot._fxOwned = true;
          const b = new THREE.Mesh(orbGeo, mat);
          b.scale.set(1, 1, 0.45);
          const d = new THREE.Mesh(orbCoreGeo, dot);
          d.scale.set(0.35, 0.9, 0.35);
          d.position.z = 0.09;
          g.add(b, d);
          g.userData.face = true;
        } else {
          const col = s.col || 0x76cc5e;
          const outerMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.18, transparent: true, opacity: 0.85 });
          outerMat._fxOwned = true;
          const innerMat = new THREE.MeshBasicMaterial({ color: 0xe6ffb8 });
          innerMat._fxOwned = true;
          g.add(new THREE.Mesh(orbGeo, outerMat), new THREE.Mesh(orbCoreGeo, innerMat));
        }
        return g;
      },
      (s, g) => {
        let lift = 0.65;
        if (s.kind === 'lob') { const k = Math.min(1, s.age / s.T); lift = 0.9 + Math.sin(k * Math.PI) * (s.arc || 2.8); }
        g.position.set(to3X(s.x), hAt(s.x, s.y) + lift, to3Z(s.y));
        g.rotation.y = g.userData.face ? 0.8 : s.sp || t * 6;
        if (s.kind === 'acorn') g.rotation.z = t * 5;
        g.scale.setScalar((s.r || 12) / 12);
      }
    );

    // 4. 3D Melee Slashes (Custom GLSL Swept Crescent Trail)
    syncSet(
      slashMap,
      state.slashes,
      s => {
        const innerR = s.r * SCALE * (s.fin ? 0.58 : 0.5);
        const outerR = s.r * SCALE * 1.05;
        const arcGeo = new THREE.RingGeometry(innerR, outerR, 22, 1, -s.arc, s.arc * 2);
        arcGeo.rotateX(-Math.PI / 2);
        const m = createSlashMat(s.col || 0xffe9a8, s.arc, innerR, outerR);
        m._fxOwned = true;
        const mesh = new THREE.Mesh(arcGeo, m);
        mesh.userData.geoOwned = true;
        return mesh;
      },
      (s, mesh) => {
        mesh.position.set(to3X(s.x), hAt(s.x, s.y) + 0.74, to3Z(s.y));
        const p = 1 - s.life / s.max;
        mesh.rotation.y = -s.a + (1 - p) * 0.35 * (s.dir || 1);
        mesh.scale.z = s.dir || 1;
        mesh.scale.y = 1;
        mesh.material.uniforms.uOpacity.value = Math.min(1, (s.life / s.max) * 1.7) * (s.small ? 0.5 : s.fin ? 0.7 : 0.85);
        if (S.up.rainbow) {
          mesh.material.uniforms.uColor.value.setHSL((t * 2.2) % 1, 0.9, 0.68);
        }
      }
    );

    // 5. Heart Pickups
    syncSet(
      pickupMap,
      state.pickups,
      () => {
        const m = new THREE.MeshStandardMaterial({ color: 0xef4b5c, emissive: 0xb0182a, emissiveIntensity: 0.45, roughness: 0.35 });
        m._fxOwned = true;
        return new THREE.Mesh(heartGeo, m);
      },
      (p, mesh) => {
        mesh.position.set(to3X(p.x), hAt(p.x, p.y) + 0.64 + Math.sin(t * 4 + p.x) * 0.12, to3Z(p.y));
        mesh.rotation.y = t * 2.4;
      }
    );

    // 6. 3D Particles (Glowing Starburst Sprites, Soft Glow Motes, Hearts & Impact Rings)
    const activeParts = state.parts.filter(p => p.k !== 't' && p.k !== 'gh');
    syncSet(
      partMap,
      activeParts,
      p => {
        if (p.k === 's') {
          // Flat paper shards rather than glow blobs, so a busy fight never whites out.
          const m = new THREE.MeshBasicMaterial({ color: p.col || 0xffffff, transparent: true, opacity: 0.95, depthWrite: false });
          m._fxOwned = true;
          const sh = new THREE.Mesh(shardGeo, m);
          sh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, 0);
          return sh;
        }
        if (p.k === 'st') {
          const m = new THREE.SpriteMaterial({
            map: starSparkTex,
            color: p.col || 0xffffff,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          });
          m._fxOwned = true;
          return new THREE.Sprite(m);
        }
        if (p.k === 'h') {
          const m = new THREE.MeshBasicMaterial({ color: p.col || 0xff6b8a, transparent: true, opacity: 0.95 });
          m._fxOwned = true;
          const hm = new THREE.Mesh(heartGeo, m);
          hm.scale.setScalar(0.55);
          return hm;
        }
        const m = new THREE.MeshBasicMaterial({
          color: p.col || 0xffffff,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        m._fxOwned = true;
        return new THREE.Mesh(ringPartGeo, m);
      },
      (p, obj) => {
        const k = Math.max(0, p.life / p.max);
        if (p.wx != null) {
          obj.position.set(to3X(p.wx), (p.wy3 || hAt(p.wx, p.wy)) + (p.h || 0.4), to3Z(p.wy));
        }
        if (p.k === 'r') {
          const rad = (p.s || 60) * SCALE * (1.28 - k * 0.55);
          obj.scale.setScalar(Math.max(0.1, rad));
          obj.material.opacity = k * 0.6;
        } else if (p.k === 's') {
          const sz = ((p.s || 3) / 3) * 0.11 * (0.4 + 0.8 * Math.sin(k * Math.PI));
          obj.scale.setScalar(sz);
          obj.rotation.x += 0.2;
          obj.rotation.y += 0.13;
          obj.material.opacity = Math.min(1, k * 2.2);
        } else if (p.k === 'st') {
          const sz = ((p.s || 3) / 3) * 0.44 * (0.35 + 0.85 * Math.sin(k * Math.PI));
          obj.scale.set(sz, sz, 1);
          obj.material.rotation = t * 4 + (p.vx || 0);
          obj.material.opacity = Math.min(0.8, k * 1.4);
        } else {
          obj.scale.setScalar(0.45 * (0.5 + 0.6 * k));
          obj.rotation.y = t * 3;
          obj.material.opacity = Math.min(1, k * 1.6);
        }
      }
    );
  }

  function clear() {
    for (const m of [teleMap, shotMap, eShotMap, slashMap, pickupMap, partMap]) {
      for (const [, obj] of m) disposeFxObj(obj);
      m.clear();
    }
    reticle.visible = false;
  }

  return { createWorryCharm, sync, clear };
}
