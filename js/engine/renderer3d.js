// Three.js Cozy Diorama PBR / Micro 3D Renderer:
// Golden Hour lighting, 2048px soft shadows, seamless analytical-normal terrain, domain-warped flowing GLSL water.
import { noise2D, fbm2D } from './prng.js';

export const SCALE = 1 / 36;
export const to3X = wx => wx * SCALE;
export const to3Z = wy => (wy - 2100) * SCALE;

function tileHash(ix, iy, seed) {
  const h = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

function tileNoise2D(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((iy % period) + period) % period;
  const y1 = (y0 + 1) % period;
  const a = tileHash(x0, y0, seed);
  const b = tileHash(x1, y0, seed);
  const c = tileHash(x0, y1, seed);
  const d = tileHash(x1, y1, seed);
  const lo = a + (b - a) * sx;
  const hi = c + (d - c) * sx;
  return lo + (hi - lo) * sy;
}

function createProceduralTextures(THREE) {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  const bImg = bCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const bData = bImg.data;
  const rData = rImg.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const nLow = tileNoise2D(u, v, 6, 101);
      const nMid = tileNoise2D(u, v, 14, 202);
      const nHigh = tileNoise2D(u, v, 28, 303);
      const val = nLow * 0.5 + nMid * 0.32 + nHigh * 0.18;
      const bByte = Math.max(0, Math.min(255, Math.floor(val * 255)));
      bData[idx] = bData[idx + 1] = bData[idx + 2] = bByte;
      bData[idx + 3] = 255;

      const rByte = Math.max(0, Math.min(255, Math.floor(176 + (1 - val) * 70)));
      rData[idx] = rData[idx + 1] = rData[idx + 2] = rByte;
      rData[idx + 3] = 255;
    }
  }
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  return { bumpMap, roughnessMap };
}

const MOODS = {
  golden: {
    sunDir: [-26, 23, -14],
    sunCol: 0xffad60,
    sunInt: 1.44,
    hemiSky: 0xf4c290,
    hemiGnd: 0x38324c,
    hemiInt: 0.56,
    fogCol: 0xcf9b78,
    fogDens: 0.0046,
    skyTop: 0x1e2c56,
    skyHorizon: 0xf09f60,
    sunGlow: 0xffd166,
    starInt: 0.14,
    waterDeep: 0x0e304c,
    waterShallow: 0x268d8c
  },
  amber_morning: {
    sunDir: [22, 29, 15],
    sunCol: 0xffe4b5,
    sunInt: 1.36,
    hemiSky: 0x9ac6ee,
    hemiGnd: 0x354638,
    hemiInt: 0.58,
    fogCol: 0xaec8dc,
    fogDens: 0.0042,
    skyTop: 0x2456a8,
    skyHorizon: 0xd9ecfa,
    sunGlow: 0xfff5d4,
    starInt: 0.0,
    waterDeep: 0x0e4668,
    waterShallow: 0x2fa2b8
  },
  storybook_dusk: {
    sunDir: [-24, 24, 13],
    sunCol: 0xffb978,
    sunInt: 1.4,
    hemiSky: 0xd0b0e2,
    hemiGnd: 0x302a46,
    hemiInt: 0.54,
    fogCol: 0xb08da8,
    fogDens: 0.005,
    skyTop: 0x1d254a,
    skyHorizon: 0xe89c84,
    sunGlow: 0xffc878,
    starInt: 0.25,
    waterDeep: 0x142848,
    waterShallow: 0x2a7d8a
  }
};

const BIOME_TINTS = {
  thicket: { fog: 0x38365e, skyTop: 0x161f44, skyHorizon: 0x4d4a7c, sunCol: 0xc2ccf5, sunInt: 0.9, hemiSky: 0x9aa8e8, hemiGnd: 0x343858, hemiInt: 0.84, star: 0.9, fogDens: 0.0066 },
  meadow:  { fog: null, skyTop: null, skyHorizon: null, sunInt: 1.0, hemiInt: 1.0, star: 0, fogDens: 0.0045 },
  creek:   { fog: 0x98bcc2, skyTop: 0x225178, skyHorizon: 0xbedbe0, sunInt: 0.94, hemiInt: 0.98, star: 0, fogDens: 0.0054 },
  fern:    { fog: 0x7da482, skyTop: 0x1e4a3d, skyHorizon: 0xa0c2a4, sunInt: 0.88, hemiInt: 0.92, star: 0, fogDens: 0.0052 },
  autumn:  { fog: 0xd0925a, skyTop: 0x263864, skyHorizon: 0xf0ab68, sunInt: 1.04, hemiInt: 0.95, star: 0.08, fogDens: 0.005 },
  path:    { fog: 0xb8be8e, skyTop: 0x244c78, skyHorizon: 0xd8deb4, sunInt: 1.0, hemiInt: 0.98, star: 0, fogDens: 0.0046 },
  court:   { fog: 0xc0d2cc, skyTop: 0x265ca0, skyHorizon: 0xdcece2, sunInt: 1.02, hemiInt: 1.0, star: 0, fogDens: 0.0042 }
};

export function createRenderer3D(canvas) {
  const THREE = window.THREE;
  if (!THREE) throw new Error('Three.js failed to load');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xcf9b78, 0.0046);

  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.4, 300);

  // Outdoor key directional sun + hemisphere light (disabled during indoor cinematics)
  const sunLight = new THREE.DirectionalLight(0xffad60, 1.44);
  sunLight.position.set(-26, 23, -14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 115;
  const sd = 26;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0xf4c290, 0x38324c, 0.56);
  scene.add(hemiLight);

  // Pooled 4 dynamic warm PointLights for nearest campfires & lit lanterns
  const pointPool = [];
  for (let i = 0; i < 4; i++) {
    const pl = new THREE.PointLight(0xff9b3d, 0, 15, 1.6);
    pl.position.set(0, -100, 0);
    scene.add(pl);
    pointPool.push(pl);
  }

  // GLSL Sky Dome
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x1e2c56) },
    uHorizonColor: { value: new THREE.Color(0xf09f60) },
    uSunGlowColor: { value: new THREE.Color(0xffd166) },
    uSunDir: { value: new THREE.Vector3(-26, 23, -14).normalize() },
    uStarIntensity: { value: 0.14 },
    uTime: { value: 0 }
  };
  const skyGeo = new THREE.SphereGeometry(230, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      uniform vec3 uSunDir;
      uniform float uStarIntensity;
      uniform float uTime;
      varying vec3 vLocalDir;
      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 dir = normalize(vLocalDir);
        float horizonMix = pow(1.0 - clamp(dir.y, 0.0, 1.0), 2.3);
        vec3 col = mix(uTopColor, uHorizonColor, horizonMix);
        if (dir.y < 0.0) {
          col = mix(uHorizonColor, uTopColor * 0.35, clamp(-dir.y * 2.2, 0.0, 1.0));
        }
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunGlowColor * pow(sunDot, 12.0) * 0.38;
        col += uSunGlowColor * smoothstep(0.996, 0.9992, sunDot) * 1.25;
        if (uStarIntensity > 0.01 && dir.y > 0.02) {
          vec3 grid = floor(dir * 165.0);
          float s = hash3(grid);
          if (s > 0.993) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + s * 200.0);
            float fade = smoothstep(0.02, 0.25, dir.y);
            col += vec3(0.9, 0.95, 1.0) * uStarIntensity * twinkle * fade * 0.9;
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  const worldGroup = new THREE.Group();
  const actorsGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  const prologueGroup = new THREE.Group();
  prologueGroup.visible = false;
  scene.add(worldGroup);
  scene.add(actorsGroup);
  scene.add(fxGroup);
  scene.add(prologueGroup);

  const procTex = createProceduralTextures(THREE);
  const state = {
    quality: 'pbr', // Default Cozy Diorama PBR matching benchmark beauty
    mood: 'golden',
    moodOverride: 'auto',
    outdoorLights: true,
    chunks: [],
    terrainMats: [],
    waterUniforms: null,
    clouds: null,
    fireflies: null,
    petals: null,
    activeWorld: null,
    camYawOffset: 0,
    camDist: 19.5,
    camPitch: 0.57, // ~32.5 deg cinematic diorama tilt
    camTarget: new THREE.Vector3(0, 0.5, 0),
    camPos: new THREE.Vector3(0, 12, 16),
    shake: 0,
    curBiome: 'meadow'
  };

  const atm = {
    fogCol: new THREE.Color(0xcf9b78),
    fogDens: 0.0046,
    skyTop: new THREE.Color(0x1e2c56),
    skyHorizon: new THREE.Color(0xf09f60),
    sunCol: new THREE.Color(0xffad60),
    sunInt: 1.44,
    hemiSky: new THREE.Color(0xf4c290),
    hemiGnd: new THREE.Color(0x38324c),
    hemiInt: 0.56,
    starInt: 0.14
  };

  function disposeGroup(group) {
    while (group.children.length > 0) {
      const obj = group.children[0];
      group.remove(obj);
      obj.traverse(c => {
        if (c.geometry) c.geometry.dispose();
        if (c.material) {
          if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
          else c.material.dispose();
        }
      });
    }
  }

  function disposeWorld() {
    disposeGroup(worldGroup);
    state.chunks = [];
    state.terrainMats = [];
    state.waterUniforms = null;
    state.clouds = null;
    state.fireflies = null;
    state.petals = null;
    state.activeWorld = null;
  }

  function setOutdoorLightsEnabled(enabled) {
    state.outdoorLights = !!enabled;
    sunLight.visible = state.outdoorLights;
    hemiLight.visible = state.outdoorLights;
    skyMesh.visible = state.outdoorLights;
    for (const pl of pointPool) {
      if (!state.outdoorLights) pl.intensity = 0;
    }
  }

  function buildWorldVisuals(W, runRNG) {
    disposeWorld();
    state.activeWorld = W;
    const Ratm = runRNG.stream('atmosphere');
    // Default weighted strongly toward Golden Hour (matching benchmark beauty)
    state.mood = Ratm.weighted([['golden', 55], ['amber_morning', 25], ['storybook_dusk', 20]]);

    const isPBR = state.quality === 'pbr';
    renderer.shadowMap.enabled = isPBR;
    sunLight.castShadow = isPBR;

    // 1. Seamless Chunked Sculpted Terrain (extended skirt beyond WY0..WY1 & WX0..WX1 so void is never seen)
    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: isPBR ? 0.9 : 0.94,
      metalness: 0.03,
      flatShading: !isPBR,
      bumpMap: isPBR ? procTex.bumpMap : null,
      bumpScale: isPBR ? 0.055 : 0,
      roughnessMap: isPBR ? procTex.roughnessMap : null
    });
    state.terrainMats.push(terrainMat);

    const wyVis0 = -500;
    const wyVis1 = 4700;
    const zSpan = (wyVis1 - wyVis0) * SCALE;
    const cz3 = ((wyVis0 + wyVis1) * 0.5 - 2100) * SCALE;

    const chunkStarts = [-3300, -1200, 300, 1800, 3300, 4800, 6300, 7500];
    const chunkEnds   = [-1200,  300, 1800, 3300, 4800, 6300, 7500, 9300];
    const segZ = isPBR ? 64 : 42;

    const cRiverbed = new THREE.Color(0x3a3b36);
    const cSand = new THREE.Color(0x7d7258);
    const cPath = new THREE.Color(0x9c7848);
    const cCobble = new THREE.Color(0xb6ae9c);
    const cRock = new THREE.Color(0x525862);
    const cTmpA = new THREE.Color();
    const cTmpB = new THREE.Color();
    const cFin = new THREE.Color();

    const regCols = W.REG.map(r => [new THREE.Color(r.g[0]), new THREE.Color(r.g[1])]);

    for (let ci = 0; ci < chunkStarts.length; ci++) {
      const wxA = chunkStarts[ci];
      const wxB = chunkEnds[ci];
      const wSpan = (wxB - wxA) * SCALE;
      const segX = Math.max(26, Math.round(((wxB - wxA) / 1500) * (isPBR ? 38 : 26)));

      const geo = new THREE.PlaneGeometry(wSpan, zSpan, segX, segZ);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      const normals = geo.attributes.normal;
      const colors = new Float32Array(pos.count * 3);
      const cx3 = ((wxA + wxB) * 0.5) * SCALE;
      const eps = 18;

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i);
        const wx = lx / SCALE + (wxA + wxB) * 0.5;
        const wy = lz / SCALE + 2100;
        const s = W.sampleHeight(wx, wy);
        pos.setY(i, s.height);

        // World-space proportional UVs so bump grain is completely uniform across chunks
        uv.setXY(i, wx * SCALE * 0.14, wy * SCALE * 0.14);

        // Analytical continuous central-difference normals (eliminates chunk boundary seams!)
        const hL = W.sampleHeight(wx - eps, wy).height;
        const hR = W.sampleHeight(wx + eps, wy).height;
        const hD = W.sampleHeight(wx, wy - eps).height;
        const hU = W.sampleHeight(wx, wy + eps).height;
        const dx = (hR - hL) / (2 * eps * SCALE);
        const dz = (hU - hD) / (2 * eps * SCALE);
        const invLen = 1 / Math.hypot(-dx, 1, -dz);
        normals.setXYZ(i, -dx * invLen, 1 * invLen, -dz * invLen);
        const slope = Math.hypot(dx, dz);

        const r = W.REG[s.ri];
        const edgeL = wx - r.x0;
        const edgeR = r.x1 - wx;
        const nCol = Math.max(0, Math.min(1, fbm2D(wx * 0.0022, wy * 0.0022, 2, runRNG.seed + 55) * 0.5 + 0.5));
        cTmpA.copy(regCols[s.ri][0]).lerp(regCols[s.ri][1], nCol);

        if (s.ri > 0 && edgeL < 280) {
          cTmpB.copy(regCols[s.ri - 1][0]).lerp(regCols[s.ri - 1][1], nCol);
          cTmpA.lerp(cTmpB, 0.5 - edgeL / 560);
        }
        if (s.ri < W.REG.length - 1 && edgeR < 280) {
          cTmpB.copy(regCols[s.ri + 1][0]).lerp(regCols[s.ri + 1][1], nCol);
          cTmpA.lerp(cTmpB, 0.5 - edgeR / 560);
        }
        cFin.copy(cTmpA);

        if (s.pathDist < 76 && s.creekDist > 95) {
          const pMix = Math.max(0, Math.min(1, 1 - (s.pathDist - 36) / 40));
          cFin.lerp(wx >= 7100 ? cCobble : cPath, pMix * 0.94);
        }

        if (s.height < W.WATER_LEVEL + 0.05) {
          cFin.copy(cRiverbed);
        } else if (s.height < W.WATER_LEVEL + 0.45 && s.creekDist < 220) {
          const t = (s.height - (W.WATER_LEVEL + 0.05)) / 0.4;
          cFin.copy(cRiverbed).lerp(cSand, t);
        }

        if (slope > 0.48 && s.height > 1.0) {
          const rm = Math.min(1, (slope - 0.48) * 1.45);
          cFin.lerp(cRock, rm);
        }

        const grain = 0.93 + noise2D(wx * 0.015, wy * 0.015, 777) * 0.14;
        colors[i * 3] = Math.min(1, cFin.r * grain);
        colors[i * 3 + 1] = Math.min(1, cFin.g * grain);
        colors[i * 3 + 2] = Math.min(1, cFin.b * grain);
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      uv.needsUpdate = true;
      normals.needsUpdate = true;
      if (!isPBR) geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, terrainMat);
      mesh.position.set(cx3, 0, cz3);
      mesh.receiveShadow = isPBR;
      worldGroup.add(mesh);
      state.chunks.push({ mesh, x0: wxA, x1: wxB });
    }

    // 2. Domain-Warped Flowing GLSL Creek Water Ribbon (spanning full wyVis0..wyVis1)
    const wSegY = 128;
    const wSegX = 16;
    const wWidth = 360 * SCALE;
    const wLen = (wyVis1 - wyVis0) * SCALE;
    const wGeo = new THREE.PlaneGeometry(wWidth, wLen, wSegX, wSegY);
    wGeo.rotateX(-Math.PI / 2);
    const wPos = wGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const z = wPos.getZ(i) + cz3;
      wPos.setZ(i, z);
      const wy = z / SCALE + 2100;
      const cx = W.creekX(wy) * SCALE;
      wPos.setX(i, wPos.getX(i) + cx);
    }
    wGeo.computeVertexNormals();

    const mCfg = MOODS[state.mood];
    state.waterUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(...mCfg.sunDir).normalize() },
      uSunColor: { value: new THREE.Color(mCfg.sunCol) },
      uDeepColor: { value: new THREE.Color(mCfg.waterDeep) },
      uShallowColor: { value: new THREE.Color(mCfg.waterShallow) },
      uFogColor: { value: new THREE.Color(mCfg.fogCol) },
      uFogDensity: { value: mCfg.fogDens }
    };

    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: state.waterUniforms,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float flow = sin(p.z * 0.9 - uTime * 2.2 + p.x * 1.4) * 0.025 + cos(p.z * 1.7 - uTime * 1.5) * 0.015;
          p.y += flow;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          // Domain-warped flowing current along the creek
          vec2 p = vWorldPos.xz;
          vec2 flowUv1 = vec2(p.x * 1.6, p.y * 0.65 - uTime * 1.25);
          vec2 flowUv2 = vec2(p.x * 2.4 + 3.1, p.y * 0.95 - uTime * 1.75);
          float n1 = vnoise(flowUv1 + vec2(vnoise(flowUv2) * 0.8, 0.0));
          float n2 = vnoise(flowUv2 * 1.6);
          float current = n1 * 0.65 + n2 * 0.35;

          // Subtle directional normal perturbation for sun glints
          float nx = (vnoise(flowUv1 + vec2(0.1, 0.0)) - n1) * 2.5;
          float nz = (vnoise(flowUv1 + vec2(0.0, 0.1)) - n1) * 1.8;
          vec3 N = normalize(vec3(nx, 1.0, nz));
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);
          vec3 H = normalize(L + V);

          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
          float spec = pow(max(dot(N, H), 0.0), 64.0);

          // Bank-hugging shoreline foam & mid-stream shimmer streaks
          float bankDist = abs(vUv.x - 0.5) * 2.0; // 0 = center, 1 = edge
          float bankFoam = smoothstep(0.54, 0.85, bankDist + (n1 - 0.5) * 0.18) * 0.42;
          float streakFoam = smoothstep(0.76, 0.92, current) * 0.22;

          vec3 col = mix(uDeepColor, uShallowColor, 0.28 + current * 0.32 + fresnel * 0.4);
          col += uSunColor * spec * 1.15;
          col = mix(col, vec3(0.90, 0.96, 0.98), clamp(bankFoam + streakFoam, 0.0, 0.62));

          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(col, 0.88);
        }
      `
    });
    const waterMesh = new THREE.Mesh(wGeo, waterMat);
    waterMesh.position.y = W.WATER_LEVEL;
    worldGroup.add(waterMesh);

    // 3. Stylized Low-Poly Drifting Clouds
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      flatShading: true,
      transparent: true,
      opacity: 0.84
    });
    const puffGeo = new THREE.DodecahedronGeometry(1, 0);
    for (let i = 0; i < 24; i++) {
      const cl = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        const s = 1.3 + Ratm.range(0, 1.1);
        m.position.set((p - puffs * 0.5) * 1.6, Ratm.range(-0.3, 0.4), Ratm.range(-0.8, 0.8));
        m.scale.set(s * 1.3, s * 0.62, s);
        cl.add(m);
      }
      cl.position.set(
        Ratm.range(W.WX0 * SCALE, W.WX1 * SCALE),
        Ratm.range(18, 25),
        Ratm.range(-52, 52)
      );
      cl.userData = { speed: Ratm.range(0.35, 0.75) };
      cloudGroup.add(cl);
    }
    worldGroup.add(cloudGroup);
    state.clouds = cloudGroup;

    // 4. World Fireflies
    const ffCount = W.ffl.length;
    if (ffCount > 0) {
      const fPos = new Float32Array(ffCount * 3);
      const fBase = new Float32Array(ffCount * 3);
      const fCol = new Float32Array(ffCount * 3);
      const fPhase = new Float32Array(ffCount);
      const tc = new THREE.Color();
      for (let i = 0; i < ffCount; i++) {
        const f = W.ffl[i];
        const x = to3X(f.x);
        const z = to3Z(f.y);
        const y = Math.max(W.WATER_LEVEL + 0.8, W.sampleHeight(f.x, f.y).height + 1.0) + (i % 5) * 0.35;
        fPos[i * 3] = fBase[i * 3] = x;
        fPos[i * 3 + 1] = fBase[i * 3 + 1] = y;
        fPos[i * 3 + 2] = fBase[i * 3 + 2] = z;
        fPhase[i] = f.p;
        tc.set(f.c);
        fCol[i * 3] = tc.r;
        fCol[i * 3 + 1] = tc.g;
        fCol[i * 3 + 2] = tc.b;
      }
      const ffGeo = new THREE.BufferGeometry();
      ffGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
      ffGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
      const ffMat = new THREE.PointsMaterial({
        size: 0.32,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ffPts = new THREE.Points(ffGeo, ffMat);
      ffPts.frustumCulled = false;
      ffPts.userData = { base: fBase, phase: fPhase };
      worldGroup.add(ffPts);
      state.fireflies = ffPts;
    }

    // 5. Drifting Atmospheric Petals / Leaves
    const pCount = 44;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const pVel = [];
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = Ratm.range(-26, 26);
      pPos[i * 3 + 1] = Ratm.range(1.5, 11);
      pPos[i * 3 + 2] = Ratm.range(-20, 20);
      pCol[i * 3] = 0.8; pCol[i * 3 + 1] = 0.9; pCol[i * 3 + 2] = 0.55;
      pVel.push({ vx: Ratm.range(-0.9, -0.2), vy: Ratm.range(-1.4, -0.7), vz: Ratm.range(-0.4, 0.4), ph: Ratm.range(0, 6.28) });
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    const pPts = new THREE.Points(pGeo, pMat);
    pPts.frustumCulled = false;
    pPts.userData = { vel: pVel };
    worldGroup.add(pPts);
    state.petals = pPts;
  }

  function setQuality(q) {
    if (q !== 'micro' && q !== 'pbr') return;
    if (state.quality === q) return;
    state.quality = q;
    const isPBR = q === 'pbr';
    renderer.shadowMap.enabled = isPBR;
    sunLight.castShadow = isPBR;
    for (const m of state.terrainMats) {
      m.flatShading = !isPBR;
      m.roughness = isPBR ? 0.9 : 0.94;
      m.bumpMap = isPBR ? procTex.bumpMap : null;
      m.bumpScale = isPBR ? 0.055 : 0;
      m.roughnessMap = isPBR ? procTex.roughnessMap : null;
      m.needsUpdate = true;
    }
    [worldGroup, actorsGroup].forEach(grp => {
      grp.traverse(obj => {
        if (obj.isMesh && obj !== skyMesh) {
          if (obj.userData.castShadow !== false) obj.castShadow = isPBR;
          if (obj.userData.receiveShadow !== false) obj.receiveShadow = isPBR;
        }
      });
    });
  }

  function setMoodOverride(m) {
    state.moodOverride = m || 'auto';
  }

  function getActiveMoodKey() {
    return state.moodOverride !== 'auto' && MOODS[state.moodOverride] ? state.moodOverride : state.mood;
  }

  const tmpCol = new THREE.Color();
  const tmpLeaf = new THREE.Color();

  function updateAtmosphere(dt, elapsed, camWx, biomeId, fearFactor = 1, activeLights = []) {
    const moodKey = getActiveMoodKey();
    const m = MOODS[moodKey] || MOODS.golden;
    const bt = BIOME_TINTS[biomeId] || BIOME_TINTS.meadow;
    state.curBiome = biomeId;

    const darkAmt = Math.max(0, Math.min(1, (fearFactor - 1) / 0.42));

    const tFog = tmpCol.setHex(bt.fog ?? m.fogCol);
    if (darkAmt > 0.01) tFog.lerp(new THREE.Color(0x140d24), darkAmt * 0.72);
    atm.fogCol.lerp(tFog, 1 - Math.exp(-dt * 2.2));
    scene.fog.color.copy(atm.fogCol);

    const targetDens = (bt.fogDens ?? m.fogDens) + darkAmt * 0.0055;
    atm.fogDens += (targetDens - atm.fogDens) * (1 - Math.exp(-dt * 2.2));
    scene.fog.density = atm.fogDens;

    tmpCol.setHex(bt.skyTop ?? m.skyTop);
    if (darkAmt > 0.01) tmpCol.lerp(new THREE.Color(0x070412), darkAmt * 0.72);
    atm.skyTop.lerp(tmpCol, 1 - Math.exp(-dt * 2.2));

    tmpCol.setHex(bt.skyHorizon ?? m.skyHorizon);
    if (darkAmt > 0.01) tmpCol.lerp(new THREE.Color(0x261640), darkAmt * 0.68);
    atm.skyHorizon.lerp(tmpCol, 1 - Math.exp(-dt * 2.2));

    atm.sunCol.lerp(tmpCol.setHex(bt.sunCol ?? m.sunCol), 1 - Math.exp(-dt * 2.2));
    sunLight.color.copy(atm.sunCol);
    const targetSunInt = m.sunInt * (bt.sunInt ?? 1) * (1 - darkAmt * 0.28);
    atm.sunInt += (targetSunInt - atm.sunInt) * (1 - Math.exp(-dt * 2.2));
    sunLight.intensity = atm.sunInt;

    atm.hemiSky.lerp(tmpCol.setHex(bt.hemiSky ?? m.hemiSky), 1 - Math.exp(-dt * 2.2));
    atm.hemiGnd.lerp(tmpCol.setHex(bt.hemiGnd ?? m.hemiGnd), 1 - Math.exp(-dt * 2.2));
    hemiLight.color.copy(atm.hemiSky);
    hemiLight.groundColor.copy(atm.hemiGnd);
    const targetHemiInt = m.hemiInt * (bt.hemiInt ?? 1) * (1 - darkAmt * 0.20);
    atm.hemiInt += (targetHemiInt - atm.hemiInt) * (1 - Math.exp(-dt * 2.2));
    hemiLight.intensity = atm.hemiInt;

    const targetStar = Math.max(m.starInt, bt.star || 0, darkAmt * 0.75);
    atm.starInt += (targetStar - atm.starInt) * (1 - Math.exp(-dt * 2.2));

    const [sx, sy, sz] = m.sunDir;
    sunLight.position.set(state.camTarget.x + sx, sy, state.camTarget.z + sz);
    sunLight.target.position.copy(state.camTarget);
    sunLight.target.updateMatrixWorld();

    skyMesh.position.set(state.camPos.x, 0, state.camPos.z);
    skyUniforms.uTopColor.value.copy(atm.skyTop);
    skyUniforms.uHorizonColor.value.copy(atm.skyHorizon);
    skyUniforms.uSunGlowColor.value.setHex(m.sunGlow);
    skyUniforms.uSunDir.value.set(sx, sy, sz).normalize();
    skyUniforms.uStarIntensity.value = atm.starInt;
    skyUniforms.uTime.value = elapsed;

    if (state.waterUniforms) {
      state.waterUniforms.uTime.value = elapsed;
      state.waterUniforms.uSunDir.value.set(sx, sy, sz).normalize();
      state.waterUniforms.uSunColor.value.copy(atm.sunCol);
      state.waterUniforms.uDeepColor.value.setHex(m.waterDeep);
      state.waterUniforms.uShallowColor.value.setHex(m.waterShallow);
      state.waterUniforms.uFogColor.value.copy(atm.fogCol);
      state.waterUniforms.uFogDensity.value = atm.fogDens;
    }

    for (const ch of state.chunks) {
      ch.mesh.visible = ch.x1 > camWx - 4200 && ch.x0 < camWx + 4200;
    }

    if (state.clouds && state.activeWorld) {
      const minX = state.activeWorld.WX0 * SCALE - 20;
      const maxX = state.activeWorld.WX1 * SCALE + 20;
      for (const cl of state.clouds.children) {
        cl.position.x += cl.userData.speed * dt;
        if (cl.position.x > maxX) cl.position.x = minX;
      }
    }

    if (state.fireflies) {
      const pos = state.fireflies.geometry.attributes.position;
      const base = state.fireflies.userData.base;
      const phase = state.fireflies.userData.phase;
      for (let i = 0; i < phase.length; i++) {
        const p = phase[i];
        pos.setXYZ(
          i,
          base[i * 3] + Math.sin(elapsed * 0.9 + p) * 0.55,
          base[i * 3 + 1] + Math.sin(elapsed * 1.4 + p * 1.6) * 0.35,
          base[i * 3 + 2] + Math.cos(elapsed * 0.8 + p) * 0.55
        );
      }
      pos.needsUpdate = true;
    }

    if (state.petals && state.activeWorld) {
      const reg = state.activeWorld.REG[state.activeWorld.regIdx(camWx)];
      tmpLeaf.set(reg ? reg.leaf : '#b8dc72');
      const pos = state.petals.geometry.attributes.position;
      const col = state.petals.geometry.attributes.color;
      const vel = state.petals.userData.vel;
      state.petals.position.set(state.camTarget.x, 0, state.camTarget.z);
      for (let i = 0; i < vel.length; i++) {
        const v = vel[i];
        let x = pos.getX(i) + (v.vx + Math.sin(elapsed * 1.3 + v.ph) * 0.4) * dt;
        let y = pos.getY(i) + v.vy * dt;
        let z = pos.getZ(i) + (v.vz + Math.cos(elapsed * 1.1 + v.ph) * 0.3) * dt;
        if (y < 0.1 || x < -28) {
          x = 24; y = 9.5 + (i % 5) * 0.6; z = ((i * 19) % 40) - 20;
        }
        pos.setXYZ(i, x, y, z);
        col.setXYZ(i, tmpLeaf.r, tmpLeaf.g, tmpLeaf.b);
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

    for (let i = 0; i < pointPool.length; i++) {
      const pl = pointPool[i];
      const src = state.outdoorLights ? activeLights[i] : null;
      if (src) {
        pl.position.set(src.x, src.y, src.z);
        pl.color.setHex(src.color ?? 0xff9b3d);
        pl.intensity = src.intensity;
        pl.distance = src.distance ?? 15;
      } else {
        pl.intensity = 0;
      }
    }
  }

  function updateCamera(dt, targetWx, targetWy, targetY, dirX, dirY, bossActive, bossWx, bossWy, snap = false) {
    let tx = to3X(targetWx) + dirX * 1.25;
    let tz = to3Z(targetWy) + dirY * 1.05;
    let ty = targetY + 0.85;
    let dist = 19.5;

    if (bossActive) {
      tx = tx + (to3X(bossWx) - tx) * 0.34;
      tz = tz + (to3Z(bossWy) - tz) * 0.34;
      dist = 25.5;
    }

    const k = snap ? 1 : 1 - Math.exp(-dt * 6.5);
    state.camTarget.x += (tx - state.camTarget.x) * k;
    state.camTarget.y += (ty - state.camTarget.y) * k;
    state.camTarget.z += (tz - state.camTarget.z) * k;
    state.camDist += (dist - state.camDist) * (snap ? 1 : 1 - Math.exp(-dt * 4));

    state.shake = Math.max(0, state.shake - dt * 28);
    const sx = (Math.random() - 0.5) * state.shake * 0.045;
    const sy = (Math.random() - 0.5) * state.shake * 0.045;

    const yaw = -0.68 + state.camYawOffset;
    const horiz = Math.cos(state.camPitch) * state.camDist;
    const vert = Math.sin(state.camPitch) * state.camDist;
    state.camPos.set(
      state.camTarget.x + Math.sin(yaw) * horiz + sx,
      state.camTarget.y + vert + sy,
      state.camTarget.z + Math.cos(yaw) * horiz
    );
    camera.position.copy(state.camPos);
    camera.lookAt(state.camTarget);
  }

  function screenToWorldDir(ix, iy) {
    const yaw = -0.68 + state.camYawOffset;
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    return [ix * rx - iy * fx, ix * rz - iy * fz];
  }

  const projVec = new THREE.Vector3();
  function projectToScreen(wx, wy, heightOffset = 0) {
    const y = (state.activeWorld ? state.activeWorld.sampleHeight(wx, wy).height : 0) + heightOffset;
    projVec.set(to3X(wx), y, to3Z(wy));
    projVec.project(camera);
    return {
      x: (projVec.x * 0.5 + 0.5) * window.innerWidth,
      y: (-projVec.y * 0.5 + 0.5) * window.innerHeight,
      visible: projVec.z >= -1 && projVec.z <= 1
    };
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function render() {
    renderer.render(scene, camera);
  }

  return {
    THREE,
    renderer,
    scene,
    camera,
    worldGroup,
    actorsGroup,
    fxGroup,
    prologueGroup,
    state,
    buildWorldVisuals,
    disposeWorld,
    disposeGroup,
    setQuality,
    setMoodOverride,
    getActiveMoodKey,
    setOutdoorLightsEnabled,
    updateAtmosphere,
    updateCamera,
    screenToWorldDir,
    projectToScreen,
    resize,
    render
  };
}
