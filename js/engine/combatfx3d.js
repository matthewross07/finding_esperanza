// Cleaner 3D Combat Aesthetic: GLSL ground telegraphs, 3D weapon arcs, polyhedral projectiles, worry charms, and pooled particles.
import { SCALE, to3X, to3Z } from './renderer3d.js';

export function createCombatFX3D(r3d) {
  const { THREE, fxGroup } = r3d;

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
          float rim = smoothstep(0.88, 0.96, r);
          float fill = step(r, uProgress) * 0.34;
          float base = 0.14;
          float alpha = clamp(base + fill + rim * 0.85, 0.0, 0.92);
          vec3 col = mix(uColor, vec3(1.0, 0.92, 0.85), rim * 0.45);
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
          float edge = smoothstep(0.4, 0.49, abs(vUv.y - 0.5));
          float fill = step(vUv.x, uProgress) * 0.34;
          float alpha = clamp(0.14 + fill + edge * 0.82, 0.0, 0.92);
          vec3 col = mix(uColor, vec3(1.0, 0.92, 0.85), edge * 0.4);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });

  const planeGeo = new THREE.PlaneGeometry(2, 2);
  planeGeo.rotateX(-Math.PI / 2);
  const lineGeo = new THREE.PlaneGeometry(1, 1);
  lineGeo.rotateX(-Math.PI / 2);
  lineGeo.translate(0.5, 0, 0);

  const starGeo = new THREE.OctahedronGeometry(0.24, 0);
  const orbGeo = new THREE.IcosahedronGeometry(0.24, 0);
  const acornGeo = new THREE.ConeGeometry(0.18, 0.32, 6);
  const waveGeo = new THREE.TorusGeometry(0.55, 0.08, 6, 14);
  waveGeo.rotateX(Math.PI / 2);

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

  // Dynamic object registries keyed by simulation objects
  const teleMap = new Map();
  const shotMap = new Map();
  const eShotMap = new Map();
  const slashMap = new Map();
  const pickupMap = new Map();
  const partMap = new Map();
  const partGeo = new THREE.OctahedronGeometry(0.11, 0);
  const ringPartGeo = new THREE.RingGeometry(0.82, 1.0, 20);
  ringPartGeo.rotateX(-Math.PI / 2);

  function syncSet(map, items, createFn, updateFn) {
    const alive = new Set(items);
    for (const [key, mesh] of map) {
      if (!alive.has(key)) {
        fxGroup.remove(mesh);
        if (mesh.material && mesh.material._fxOwned) mesh.material.dispose();
        map.delete(key);
      }
    }
    for (const it of items) {
      let mesh = map.get(it);
      if (!mesh) {
        mesh = createFn(it);
        fxGroup.add(mesh);
        map.set(it, mesh);
      }
      updateFn(it, mesh);
    }
  }

  function sync(W, S, state, t) {
    const hAt = (wx, wy) => W.sampleHeight(wx, wy).height;

    // 1. Telegraphs
    syncSet(
      teleMap,
      state.tele,
      tl => {
        if (tl.type === 'circle') {
          const m = circleTeleMat(0xff4a3a);
          m._fxOwned = true;
          const mesh = new THREE.Mesh(planeGeo, m);
          mesh.scale.setScalar(tl.r * SCALE);
          return mesh;
        }
        const m = lineTeleMat(0xff4a3a);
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

    // 2. Hero Projectiles
    syncSet(
      shotMap,
      state.shots,
      s => {
        const col = S.up.rainbow ? 0xff9ad8 : s.kind === 'homing' ? 0xffb8e8 : s.kind === 'wave' ? 0xffe9a8 : 0xffe27a;
        const m = new THREE.MeshBasicMaterial({ color: col });
        m._fxOwned = true;
        const geo = s.kind === 'wave' ? waveGeo : starGeo;
        return new THREE.Mesh(geo, m);
      },
      (s, mesh) => {
        mesh.position.set(to3X(s.x), hAt(s.x, s.y) + 0.72, to3Z(s.y));
        if (S.up.rainbow) mesh.material.color.setHSL((t * 1.8) % 1, 0.9, 0.68);
        if (s.kind === 'wave') {
          mesh.scale.setScalar((s.r / 22) * 1.4);
          mesh.rotation.y = -s.a;
        } else {
          mesh.rotation.y = t * 10;
          mesh.rotation.x = t * 6;
          mesh.scale.setScalar((s.r / 12) * (s.small ? 0.75 : 1));
        }
      }
    );

    // 3. Enemy Projectiles
    syncSet(
      eShotMap,
      state.eShots,
      s => {
        const col = s.col || (s.kind === 'goo' ? 0x7cc46a : 0xb5733a);
        const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, flatShading: true });
        m._fxOwned = true;
        return new THREE.Mesh(s.kind === 'acorn' ? acornGeo : orbGeo, m);
      },
      (s, mesh) => {
        mesh.position.set(to3X(s.x), hAt(s.x, s.y) + 0.65, to3Z(s.y));
        mesh.rotation.y = s.sp || t * 5;
        mesh.scale.setScalar((s.r || 12) / 12);
      }
    );

    // 4. 3D Melee Slashes
    syncSet(
      slashMap,
      state.slashes,
      s => {
        const arcGeo = new THREE.RingGeometry(s.r * SCALE * 0.55, s.r * SCALE, 18, 1, -s.arc, s.arc * 2);
        arcGeo.rotateX(-Math.PI / 2);
        const m = new THREE.MeshBasicMaterial({
          color: s.col || 0xffe9a8,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        m._fxOwned = true;
        const mesh = new THREE.Mesh(arcGeo, m);
        mesh.userData.geoOwned = true;
        return mesh;
      },
      (s, mesh) => {
        mesh.position.set(to3X(s.x), hAt(s.x, s.y) + 0.72, to3Z(s.y));
        const p = 1 - s.life / s.max;
        mesh.rotation.y = -s.a + (1 - p) * 0.35;
        mesh.material.opacity = Math.min(1, (s.life / s.max) * 1.6) * (s.small ? 0.5 : 0.85);
        if (S.up.rainbow) mesh.material.color.setHSL((t * 2) % 1, 0.9, 0.7);
      }
    );

    // 5. Heart Pickups
    syncSet(
      pickupMap,
      state.pickups,
      () => {
        const m = new THREE.MeshStandardMaterial({ color: 0xef4b5c, emissive: 0x901020, emissiveIntensity: 0.35, flatShading: true });
        m._fxOwned = true;
        return new THREE.Mesh(heartGeo, m);
      },
      (p, mesh) => {
        mesh.position.set(to3X(p.x), hAt(p.x, p.y) + 0.62 + Math.sin(t * 4 + p.x) * 0.12, to3Z(p.y));
        mesh.rotation.y = t * 2.4;
      }
    );

    // 6. 3D Particles (sparks, stars, rings)
    const activeParts = state.parts.filter(p => p.k !== 't' && p.k !== 'gh');
    syncSet(
      partMap,
      activeParts,
      p => {
        const m = new THREE.MeshBasicMaterial({
          color: p.col || 0xffffff,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        m._fxOwned = true;
        return new THREE.Mesh(p.k === 'r' ? ringPartGeo : partGeo, m);
      },
      (p, mesh) => {
        const k = Math.max(0, p.life / p.max);
        if (p.wx != null) {
          mesh.position.set(to3X(p.wx), (p.wy3 || hAt(p.wx, p.wy)) + (p.h || 0.4), to3Z(p.wy));
        }
        if (p.k === 'r') {
          const rad = (p.s || 60) * SCALE * (1.25 - k * 0.5);
          mesh.scale.setScalar(Math.max(0.1, rad));
          mesh.material.opacity = k * 0.85;
        } else {
          mesh.scale.setScalar(((p.s || 3) / 3) * (0.4 + 0.7 * k));
          mesh.rotation.y += 0.15;
          mesh.material.opacity = Math.min(1, k * 1.6);
        }
      }
    );
  }

  function clear() {
    for (const m of [teleMap, shotMap, eShotMap, slashMap, pickupMap, partMap]) {
      for (const [, mesh] of m) {
        fxGroup.remove(mesh);
        if (mesh.material && mesh.material._fxOwned) mesh.material.dispose();
        if (mesh.userData.geoOwned && mesh.geometry) mesh.geometry.dispose();
      }
      m.clear();
    }
  }

  return { createWorryCharm, sync, clear };
}
