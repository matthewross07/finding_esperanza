// Diorama renderer: isometric long-lens camera, faceted pastel terrain, soft violet shadows,
// flat turquoise water with shoreline foam, and a small post chain (bloom, tilt-shift, haze, vignette).
import { noise2D, fbm2D } from './prng.js';
import { SEE } from './seethrough.js';

export const SCALE = 1 / 36;
export const to3X = wx => wx * SCALE;
export const to3Z = wy => (wy - 2100) * SCALE;

// Three lighting moods. Keys are kept from the earlier build so saves and audio still match.
const MOODS = {
  golden: {
    sunDir: [-18, 26, 12], sunCol: 0xffe2b8, sunInt: 0.62,
    hemiSky: 0xfff0dc, hemiGnd: 0x8f7cc4, hemiInt: 0.54,
    fogCol: 0xf0cdb4, fogDens: 0.0062,
    skyTop: 0x6f8fd0, skyHorizon: 0xf6d2b0,
    waterDeep: 0x2f9fb4, waterShallow: 0x6fe0d2,
    vig: 0x3a2a5a, sat: 1.10
  },
  amber_morning: {
    sunDir: [16, 28, 14], sunCol: 0xfff6e2, sunInt: 0.6,
    hemiSky: 0xeaf6ff, hemiGnd: 0x7f90cc, hemiInt: 0.55,
    fogCol: 0xd2e6ee, fogDens: 0.0066,
    skyTop: 0x5f9fe0, skyHorizon: 0xe2f2f6,
    waterDeep: 0x2a98b8, waterShallow: 0x74e4dc,
    vig: 0x24365e, sat: 1.06
  },
  storybook_dusk: {
    sunDir: [-20, 22, -10], sunCol: 0xffc8a8, sunInt: 0.61,
    hemiSky: 0xdccdff, hemiGnd: 0x5d4c9e, hemiInt: 0.58,
    fogCol: 0xbba6dc, fogDens: 0.0070,
    skyTop: 0x3d3a8c, skyHorizon: 0xf0a8b4,
    waterDeep: 0x3a78b8, waterShallow: 0x7cd4e6,
    vig: 0x241848, sat: 1.2
  }
};

const BIOME_TINTS = {
  thicket: { fog: 0x4a4880, sunCol: 0xd4d4ff, sunInt: 0.86, hemiSky: 0xc8c0ee, hemiGnd: 0x4a4480, hemiInt: 1.08, fogDens: 0.0092, vig: 0x0c0a2a, bloom: 1.1 },
  meadow:  { sunInt: 1.0, hemiInt: 1.0 },
  creek:   { fog: 0xbfe2e2, sunInt: 0.96, hemiInt: 1.0, fogDens: 0.0074 },
  fern:    { fog: 0xa9d6b8, sunInt: 0.9, hemiInt: 0.98, fogDens: 0.0074 },
  autumn:  { fog: 0xf2c49a, sunInt: 1.02, hemiInt: 0.98 },
  path:    { fog: 0xdcd8c0, sunInt: 1.0, hemiInt: 1.0 },
  court:   { fog: 0xd8e6ee, sunInt: 1.02, hemiInt: 1.02 },
  // The Snowy Mountains: cold, bright, a little bluer the higher you climb.
  foot:    { fog: 0xc4d4ea, sunCol: 0xfff0dc, sunInt: 0.8, hemiSky: 0xdfeaf8, hemiGnd: 0x6a7cb0, hemiInt: 0.88, fogDens: 0.0072, vig: 0x2a3a5e, bloom: 0.7 },
  pass:    { fog: 0xaebdd6, sunCol: 0xe6eeff, sunInt: 0.7, hemiSky: 0xd4def0, hemiGnd: 0x5e6ea4, hemiInt: 0.9, fogDens: 0.0102, vig: 0x24345a, bloom: 0.7 },
  ridge:   { fog: 0xbecee6, sunCol: 0xffecd4, sunInt: 0.82, hemiSky: 0xe2ecf8, hemiGnd: 0x6a7ab0, hemiInt: 0.88, fogDens: 0.0074, vig: 0x2a3a5e, bloom: 0.7 },
  summit:  { fog: 0xa4b2cc, sunCol: 0xdce6ff, sunInt: 0.74, hemiSky: 0xd0dbee, hemiGnd: 0x56669c, hemiInt: 0.9, fogDens: 0.009, vig: 0x1e2a48, bloom: 0.7 },
  // The City at dusk: warm windows, cool streets.
  neon:    { fog: 0x6a5a86, sunCol: 0xffb48a, sunInt: 0.72, hemiSky: 0xc8b4ee, hemiGnd: 0x3e3460, hemiInt: 1.08, fogDens: 0.0076, vig: 0x1a1236, bloom: 1.25 },
  cross:   { fog: 0x5e6088, sunCol: 0xffbc94, sunInt: 0.7, hemiSky: 0xbcc0ee, hemiGnd: 0x3a3a62, hemiInt: 1.08, fogDens: 0.0078, vig: 0x18183a, bloom: 1.2 },
  glass:   { fog: 0x52587e, sunCol: 0xffa880, sunInt: 0.66, hemiSky: 0xb0b8e6, hemiGnd: 0x34385c, hemiInt: 1.1, fogDens: 0.0082, vig: 0x141634, bloom: 1.3 },
  plaza:   { fog: 0x9a6a7a, sunCol: 0xffb070, sunInt: 0.86, hemiSky: 0xf0c4c4, hemiGnd: 0x4a3a62, hemiInt: 1.04, fogDens: 0.0066, vig: 0x2a1838, bloom: 1.2 }
};

const FS_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export function createRenderer3D(canvas) {
  const THREE = window.THREE;
  if (!THREE) throw new Error('Three.js failed to load');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xf0cdb4, 0.01);
  scene.background = new THREE.Color(0xf0cdb4);

  // Long lens far away: nearly isometric, like looking down into a model.
  const camera = new THREE.PerspectiveCamera(20, window.innerWidth / window.innerHeight, 2, 400);

  const sunLight = new THREE.DirectionalLight(0xffe2b8, 0.78);
  sunLight.position.set(-18, 26, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 90;
  const sd = 21;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0xfff0dc, 0x8f7cc4, 0.66);
  scene.add(hemiLight);

  const pointPool = [];
  for (let i = 0; i < 4; i++) {
    const pl = new THREE.PointLight(0xffb060, 0, 15, 1.6);
    pl.position.set(0, -100, 0);
    scene.add(pl);
    pointPool.push(pl);
  }

  // Plain gradient dome. Only the prologue's level camera ever sees it.
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x6f8fd0) },
    uHorizonColor: { value: new THREE.Color(0xf6d2b0) }
  };
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(330, 24, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform vec3 uTopColor; uniform vec3 uHorizonColor; varying vec3 vDir;
        void main() {
          float t = pow(1.0 - clamp(vDir.y, 0.0, 1.0), 2.4);
          gl_FragColor = vec4(mix(uTopColor, uHorizonColor, t), 1.0);
        }
      `
    })
  );
  scene.add(skyMesh);

  const worldGroup = new THREE.Group();
  const actorsGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  const prologueGroup = new THREE.Group();
  prologueGroup.visible = false;
  scene.add(worldGroup, actorsGroup, fxGroup, prologueGroup);

  const state = {
    quality: 'pbr', // 'pbr' = shadows + glow, 'micro' = fast
    mood: 'golden',
    moodOverride: 'auto',
    outdoorLights: true,
    chunks: [],
    terrainMats: [],
    waterUniforms: null,
    fireflies: null,
    petals: null,
    motes: null,
    activeWorld: null,
    camYawOffset: 0,
    camDist: 36,
    camPitch: 0.72,
    camTarget: new THREE.Vector3(0, 0.5, 0),
    camPos: new THREE.Vector3(0, 24, 27),
    shake: 0,
    punch: 0,
    curBiome: 'meadow',
    // Summon cinematics: dim darkens the world (0..1) toward dimCol; cine aims the camera.
    dim: 0, dimS: 0, dimCol: new THREE.Color(0x0a0a1e),
    cine: null, cineYaw: 0
  };

  const atm = {
    fogCol: new THREE.Color(0xf0cdb4), fogDens: 0.01,
    skyTop: new THREE.Color(0x6f8fd0), skyHorizon: new THREE.Color(0xf6d2b0),
    sunCol: new THREE.Color(0xffe2b8), sunInt: 0.78,
    hemiSky: new THREE.Color(0xfff0dc), hemiGnd: new THREE.Color(0x8f7cc4), hemiInt: 0.66,
    vig: new THREE.Color(0x3a2a5a), sat: 1.1, bloom: 1
  };

  // ---------- Post chain ----------
  const isGL2 = renderer.capabilities.isWebGL2;
  const post = { ok: true, scene: null, half: null, halfB: null, quarter: null, quarterB: null };
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsScene = new THREE.Scene();
  const fsMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
  fsMesh.frustumCulled = false;
  fsScene.add(fsMesh);

  const rtOpts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, stencilBuffer: false };
  function buildTargets() {
    for (const k of ['scene', 'half', 'halfB', 'quarter', 'quarterB']) if (post[k]) post[k].dispose();
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(4, sz.x), h = Math.max(4, sz.y);
    try {
      if (isGL2 && THREE.WebGLMultisampleRenderTarget) {
        post.scene = new THREE.WebGLMultisampleRenderTarget(w, h, { ...rtOpts, depthBuffer: true, stencilBuffer: true });
        post.scene.samples = 4;
      } else {
        post.scene = new THREE.WebGLRenderTarget(w, h, { ...rtOpts, depthBuffer: true });
      }
      const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1);
      const qw = Math.max(2, w >> 2), qh = Math.max(2, h >> 2);
      post.half = new THREE.WebGLRenderTarget(hw, hh, { ...rtOpts, depthBuffer: false });
      post.halfB = new THREE.WebGLRenderTarget(hw, hh, { ...rtOpts, depthBuffer: false });
      post.quarter = new THREE.WebGLRenderTarget(qw, qh, { ...rtOpts, depthBuffer: false });
      post.quarterB = new THREE.WebGLRenderTarget(qw, qh, { ...rtOpts, depthBuffer: false });
      post.ok = true;
    } catch (_) {
      post.ok = false;
    }
  }

  const copyMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tMap: { value: null }, uTexel: { value: new THREE.Vector2() } },
    vertexShader: FS_VERT,
    fragmentShader: `
      uniform sampler2D tMap; uniform vec2 uTexel; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tMap, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, -0.5)).rgb
               + texture2D(tMap, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tMap, vUv + uTexel * vec2(0.5, 0.5)).rgb;
        gl_FragColor = vec4(c * 0.25, 1.0);
      }
    `
  });
  const blurMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() } },
    vertexShader: FS_VERT,
    fragmentShader: `
      uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tMap, vUv).rgb * 0.227027;
        c += (texture2D(tMap, vUv + uDir * 1.3846).rgb + texture2D(tMap, vUv - uDir * 1.3846).rgb) * 0.316216;
        c += (texture2D(tMap, vUv + uDir * 3.2308).rgb + texture2D(tMap, vUv - uDir * 3.2308).rgb) * 0.070270;
        gl_FragColor = vec4(c, 1.0);
      }
    `
  });
  const brightMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tMap: { value: null }, uThreshold: { value: 0.87 } },
    vertexShader: FS_VERT,
    fragmentShader: `
      uniform sampler2D tMap; uniform float uThreshold; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tMap, vUv).rgb;
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        float k = smoothstep(uThreshold, 1.0, l);
        gl_FragColor = vec4(c * k, 1.0);
      }
    `
  });
  const finalMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      tScene: { value: null }, tSoft: { value: null }, tBloom: { value: null },
      uBloom: { value: 0.6 }, uTilt: { value: 1 }, uHaze: { value: 1 },
      uFogColor: { value: new THREE.Color(0xf0cdb4) }, uVig: { value: new THREE.Color(0x3a2a5a) },
      uSat: { value: 1.1 }, uFlash: { value: 0 }, uTime: { value: 0 }
    },
    vertexShader: FS_VERT,
    fragmentShader: `
      uniform sampler2D tScene; uniform sampler2D tSoft; uniform sampler2D tBloom;
      uniform float uBloom; uniform float uTilt; uniform float uHaze; uniform float uSat; uniform float uFlash; uniform float uTime;
      uniform vec3 uFogColor; uniform vec3 uVig;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 sharp = texture2D(tScene, vUv).rgb;
        vec3 soft = texture2D(tSoft, vUv).rgb;
        // Tilt-shift: the middle band is in focus, top and bottom melt away.
        float ts = smoothstep(0.24, 0.52, abs(vUv.y - 0.47)) * uTilt;
        vec3 col = mix(sharp, soft, ts);
        col += texture2D(tBloom, vUv).rgb * uBloom;
        // Far haze gathers at the top of the frame.
        float haze = smoothstep(0.62, 1.02, vUv.y) * uHaze;
        col = mix(col, uFogColor, haze * 0.34);
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(l), col, uSat);
        col = clamp(col, 0.0, 1.0);
        col = col * col * (3.0 - 2.0 * col) * 0.35 + col * 0.65;
        vec2 q = (vUv - 0.5) * vec2(1.0, 1.12);
        float v = smoothstep(0.92, 0.28, length(q));
        col = mix(col * uVig * 1.25, col, 0.42 + 0.58 * v);
        col += uFlash;
        col += (hash(vUv * 811.0 + uTime) - 0.5) / 255.0;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  function pass(mat, target) {
    fsMesh.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(fsScene, fsCam);
  }

  buildTargets();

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
    state.fireflies = null;
    state.petals = null;
    state.motes = null;
    state.activeWorld = null;
  }

  function setOutdoorLightsEnabled(enabled) {
    state.outdoorLights = !!enabled;
    sunLight.visible = state.outdoorLights;
    hemiLight.visible = state.outdoorLights;
    skyMesh.visible = state.outdoorLights;
    for (const pl of pointPool) if (!state.outdoorLights) pl.intensity = 0;
  }

  function buildWorldVisuals(W, runRNG) {
    disposeWorld();
    state.activeWorld = W;
    state.waterUniforms = null;
    state.fireflies = null;
    const Ratm = runRNG.stream('atmosphere');
    const picked = Ratm.weighted([['golden', 34], ['amber_morning', 30], ['storybook_dusk', 36]]);
    state.mood = W.MOOD || picked;
    const ST = W.STYLE || {};
    state.petalMode = ST.petals || 'leaf';

    const shadows = state.quality === 'pbr';
    renderer.shadowMap.enabled = shadows;
    sunLight.castShadow = shadows;

    // ---- 1. Faceted terrain: one flat colour per triangle ----
    const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    state.terrainMats.push(terrainMat);

    const wyVis0 = -500, wyVis1 = 4700;
    const zSpan = (wyVis1 - wyVis0) * SCALE;
    const cz3 = ((wyVis0 + wyVis1) * 0.5 - 2100) * SCALE;
    const chunkStarts = [], chunkEnds = [];
    for (let x = W.WX0 - 600; x < W.WX1 + 600; x += 1500) { chunkStarts.push(x); chunkEnds.push(Math.min(x + 1500, W.WX1 + 600)); }
    const CELL = 0.72;
    const segZ = Math.round(zSpan / CELL);

    const cBedDeep = new THREE.Color(0x3f9aa6);
    const cSand = new THREE.Color(0xeadbb0);
    const cPath = new THREE.Color(ST.path || 0xecd2a2);
    const cPathEdge = new THREE.Color(ST.edge || 0xd9bd8c);
    const cCobble = new THREE.Color(0xd8d2e6);
    const cCliff = new THREE.Color(ST.cliff || 0xb4a6cc);
    const cCliffDk = new THREE.Color(ST.cliffDk || 0x8f82b4);
    const cIce = new THREE.Color(0xbfe4f6), cIceHi = new THREE.Color(0xe8f8ff);
    const cLine = new THREE.Color(0xe8c860), cZebra = new THREE.Color(0xf2f0ea), cKerb = new THREE.Color(0xa8a49c);
    const cPlazaA = new THREE.Color(0xb4aab0), cPlazaB = new THREE.Color(0xa2989e);
    const cobbleX = ST.cobbleX ?? 1e9, road = !!ST.road, hr = W.halfRoad || 112;
    const cliffH = road ? 99 : W.CH === 2 ? 6.4 : 3.2;
    const cA = new THREE.Color(), cB = new THREE.Color(), cF = new THREE.Color();
    const regCols = W.REG.map(r => [new THREE.Color(r.g[0]), new THREE.Color(r.g[1])]);
    const seed = runRNG.seed | 0;

    for (let ci = 0; ci < chunkStarts.length; ci++) {
      const wxA = chunkStarts[ci], wxB = chunkEnds[ci];
      const wSpan = (wxB - wxA) * SCALE;
      const segX = Math.max(8, Math.round(wSpan / CELL));
      const nx = segX + 1, nz = segZ + 1;
      const hgt = new Float32Array(nx * nz);
      const pd = new Float32Array(nx * nz);
      const cd = new Float32Array(nx * nz);
      const ri = new Uint8Array(nx * nz);
      for (let iz = 0; iz < nz; iz++) {
        const wy = wyVis0 + (iz / segZ) * (wyVis1 - wyVis0);
        for (let ix = 0; ix < nx; ix++) {
          const wx = wxA + (ix / segX) * (wxB - wxA);
          const s = W.sampleHeight(wx, wy);
          const i = iz * nx + ix;
          hgt[i] = s.height; pd[i] = s.pathDist; cd[i] = s.creekDist; ri[i] = s.ri;
        }
      }
      const tris = segX * segZ * 2;
      const posArr = new Float32Array(tris * 9);
      const colArr = new Float32Array(tris * 9);
      let o = 0;
      const vx = ix => (ix / segX - 0.5) * wSpan;
      const vz = iz => (iz / segZ - 0.5) * zSpan;
      const put = (ia, ib, ic, xa, za, xb, zb, xc, zc) => {
        posArr[o] = xa; posArr[o + 1] = hgt[ia]; posArr[o + 2] = za;
        posArr[o + 3] = xb; posArr[o + 4] = hgt[ib]; posArr[o + 5] = zb;
        posArr[o + 6] = xc; posArr[o + 7] = hgt[ic]; posArr[o + 8] = zc;
        for (let k = 0; k < 3; k++) {
          colArr[o + k * 3] = cF.r; colArr[o + k * 3 + 1] = cF.g; colArr[o + k * 3 + 2] = cF.b;
        }
        o += 9;
      };
      // One colour per grid square, so every edge is a clean stair-step of tiles.
      const tileColor = (a, b, c, d, lx, lz, cell) => {
        const h = (hgt[a] + hgt[b] + hgt[c] + hgt[d]) * 0.25;
        const pDist = (pd[a] + pd[b] + pd[c] + pd[d]) * 0.25;
        const cDist = (cd[a] + cd[b] + cd[c] + cd[d]) * 0.25;
        const r = ri[a];
        const wx = (lx + (wxA + wxB) * 0.5 * SCALE) / SCALE;
        const wy = (lz + cz3) / SCALE + 2100;
        const sx = (hgt[b] + hgt[d] - hgt[a] - hgt[c]) * 0.5 / cell;
        const sz = (hgt[c] + hgt[d] - hgt[a] - hgt[b]) * 0.5 / cell;
        const up = 1 / Math.hypot(sx, 1, sz);

        const big = fbm2D(wx * 0.0026, wy * 0.0026, 2, seed + 55);
        const band = big > 0.12 ? 0 : big > -0.18 ? 0.5 : 1;
        cA.copy(regCols[r][0]).lerp(regCols[r][1], band);
        const reg = W.REG[r];
        const eL = wx - reg.x0, eR = reg.x1 - wx;
        const wob = noise2D(wx * 0.004, wy * 0.004, seed + 9) * 160;
        if (r > 0 && eL + wob < 0) cA.copy(regCols[r - 1][0]).lerp(regCols[r - 1][1], band);
        else if (r < W.REG.length - 1 && eR - wob < 0) cA.copy(regCols[r + 1][0]).lerp(regCols[r + 1][1], band);
        cF.copy(cA);

        const A = W.ARENA;
        if (road) {
          // Asphalt, a dashed centre line, zebra crossings, kerbs, then pavement.
          const inPlaza = wx > A.x0 - 260 && wy > A.y0 - 140 && wy < A.y1 + 140;
          if (inPlaza) cF.copy(((Math.floor(wx / 60) + Math.floor(wy / 60)) & 1) ? cPlazaA : cPlazaB);
          else if (pDist < hr) {
            cF.copy(cPath);
            if (pDist < 11 && (wx / 150 - Math.floor(wx / 150)) < 0.5) cF.copy(cLine);
            for (const l of W.LANES) if (Math.abs(wx - l.x) < 46 && (Math.floor(wy / 30) & 1)) cF.copy(cZebra);
          } else if (pDist < hr + 20) cF.copy(cKerb);
          else if (pDist < hr + 150) cF.copy(cPathEdge).lerp(cA, 0.2);
        } else {
          const pw = 50 + noise2D(wx * 0.011, wy * 0.011, seed + 3) * 12;
          if (cDist > 110) {
            if (pDist < pw) {
              cF.copy(wx >= cobbleX ? cCobble : cPath);
              if (noise2D(wx * 0.05, wy * 0.05, seed + 21) > 0.35) cF.lerp(cPathEdge, 0.4);
            } else if (pDist < pw + 22) cF.copy(wx >= cobbleX ? cCobble : cPathEdge).lerp(cA, 0.45);
          }
        }
        if (W.ICE && W.ICE.length && W.iceAt(wx, wy)) cF.copy(noise2D(wx * 0.03, wy * 0.03, seed + 5) > 0.6 ? cIceHi : cIce);
        if (h < W.WATER_LEVEL + 0.02) cF.copy(cBedDeep).lerp(cSand, Math.max(0, Math.min(1, (h - W.WATER_LEVEL + 0.5) / 0.52)) * 0.55);
        else if (h < W.WATER_LEVEL + 0.34 && cDist < 230) cF.copy(cSand);
        if (!road && up < 0.84 && h > W.WATER_LEVEL + 0.4) cF.copy(up < 0.72 ? cCliffDk : cCliff);
        else if (h > cliffH) cF.lerp(cCliff, Math.min(1, (h - cliffH) / 2.2) * 0.7);

        const jit = 0.97 + (noise2D(wx * 0.09, wy * 0.09, 777) * 0.5 + 0.5) * 0.06;
        cF.r = Math.min(1, cF.r * jit); cF.g = Math.min(1, cF.g * jit); cF.b = Math.min(1, cF.b * jit);
      };
      const cellX = wSpan / segX;
      for (let iz = 0; iz < segZ; iz++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = iz * nx + ix, b = a + 1, c = a + nx, d = c + 1;
          const x0 = vx(ix), x1 = vx(ix + 1), z0 = vz(iz), z1 = vz(iz + 1);
          tileColor(a, b, c, d, (x0 + x1) * 0.5, (z0 + z1) * 0.5, cellX);
          if ((ix + iz) & 1) {
            put(a, c, b, x0, z0, x0, z1, x1, z0);
            put(b, c, d, x1, z0, x0, z1, x1, z1);
          } else {
            put(a, c, d, x0, z0, x0, z1, x1, z1);
            put(a, d, b, x0, z0, x1, z1, x1, z0);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, terrainMat);
      mesh.position.set(((wxA + wxB) * 0.5) * SCALE, 0, cz3);
      mesh.receiveShadow = shadows;
      mesh.userData.castShadow = false;
      worldGroup.add(mesh);
      state.chunks.push({ mesh, x0: wxA, x1: wxB });
    }

    // ---- 2. Creek: flat turquoise, foam where the bank really is ----
    if (W.creekX) {
    const wSegY = 220, wSegX = 22;
    const wWidth = 420 * SCALE;
    const wLen = (wyVis1 - wyVis0) * SCALE;
    const wGeo = new THREE.PlaneGeometry(wWidth, wLen, wSegX, wSegY);
    wGeo.rotateX(-Math.PI / 2);
    const wPos = wGeo.attributes.position;
    const depth = new Float32Array(wPos.count);
    for (let i = 0; i < wPos.count; i++) {
      const z = wPos.getZ(i) + cz3;
      const wy = z / SCALE + 2100;
      const x = wPos.getX(i) + W.creekX(wy) * SCALE;
      wPos.setZ(i, z);
      wPos.setX(i, x);
      depth[i] = W.WATER_LEVEL - W.sampleHeight(x / SCALE, wy).height;
    }
    wGeo.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1));
    const mCfg = MOODS[state.mood];
    state.waterUniforms = {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(mCfg.waterDeep) },
      uShallowColor: { value: new THREE.Color(mCfg.waterShallow) },
      uFogColor: { value: new THREE.Color(mCfg.fogCol) },
      uFogDensity: { value: mCfg.fogDens }
    };
    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: state.waterUniforms,
      vertexShader: `
        attribute float aDepth;
        varying vec3 vWorldPos; varying float vDepth;
        void main() {
          vDepth = aDepth;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime; uniform vec3 uDeepColor; uniform vec3 uShallowColor; uniform vec3 uFogColor; uniform float uFogDensity;
        varying vec3 vWorldPos; varying float vDepth;
        void main() {
          if (vDepth < -0.02) discard;
          vec2 p = vWorldPos.xz;
          float wob = sin(p.x * 3.1 + p.y * 2.3 + uTime * 1.5) * 0.028 + sin(p.y * 5.0 - uTime * 2.1) * 0.014;
          float foam = 1.0 - smoothstep(0.035, 0.085, vDepth + wob);
          float ring = (1.0 - smoothstep(0.0, 0.03, abs(vDepth - 0.24 - 0.05 * sin(uTime * 0.9 + p.y * 1.4)))) * 0.55;
          // Slow glints sliding downstream.
          float g = sin(p.y * 3.4 - uTime * 2.4 + sin(p.x * 4.0) * 1.6);
          float glint = step(0.965, g) * step(0.3, vDepth) * step(0.5, fract(p.x * 1.7 + floor(p.y * 0.54)));
          vec3 col = mix(uShallowColor, uDeepColor, smoothstep(0.0, 0.62, vDepth));
          col = mix(col, vec3(1.0), clamp(foam + ring + glint * 0.7, 0.0, 1.0) * 0.92);
          float camDist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
          gl_FragColor = vec4(col, 0.94);
        }
      `
    });
    const waterMesh = new THREE.Mesh(wGeo, waterMat);
    waterMesh.position.y = W.WATER_LEVEL;
    waterMesh.userData.castShadow = false;
    waterMesh.userData.receiveShadow = false;
    worldGroup.add(waterMesh);
    }

    // ---- 3. Fireflies ----
    const ffCount = W.ffl.length;
    if (ffCount > 0) {
      const fPos = new Float32Array(ffCount * 3);
      const fBase = new Float32Array(ffCount * 3);
      const fCol = new Float32Array(ffCount * 3);
      const fPhase = new Float32Array(ffCount);
      const tc = new THREE.Color();
      for (let i = 0; i < ffCount; i++) {
        const f = W.ffl[i];
        const y = Math.max(W.WATER_LEVEL + 0.8, W.sampleHeight(f.x, f.y).height + 0.9) + (i % 5) * 0.3;
        fPos[i * 3] = fBase[i * 3] = to3X(f.x);
        fPos[i * 3 + 1] = fBase[i * 3 + 1] = y;
        fPos[i * 3 + 2] = fBase[i * 3 + 2] = to3Z(f.y);
        fPhase[i] = f.p;
        tc.set(f.c);
        fCol[i * 3] = tc.r; fCol[i * 3 + 1] = tc.g; fCol[i * 3 + 2] = tc.b;
      }
      const ffGeo = new THREE.BufferGeometry();
      ffGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
      ffGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
      const ffPts = new THREE.Points(ffGeo, new THREE.PointsMaterial({
        size: 0.5, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      ffPts.frustumCulled = false;
      ffPts.userData = { base: fBase, phase: fPhase };
      worldGroup.add(ffPts);
      state.fireflies = ffPts;
    }

    // ---- 4. Drifting leaves ----
    {
      const n = state.petalMode === 'snow' ? 170 : state.petalMode === 'paper' ? 18 : 36;
      const pPos = new Float32Array(n * 3), pCol = new Float32Array(n * 3), vel = [];
      for (let i = 0; i < n; i++) {
        pPos[i * 3] = Ratm.range(-20, 20);
        pPos[i * 3 + 1] = Ratm.range(1, 9);
        pPos[i * 3 + 2] = Ratm.range(-16, 16);
        vel.push({ vx: Ratm.range(-0.8, -0.2), vy: Ratm.range(-1.1, -0.5), vz: Ratm.range(-0.3, 0.3), ph: Ratm.range(0, 6.28) });
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: state.petalMode === 'snow' ? 0.22 : 0.34, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
      pts.frustumCulled = false;
      pts.userData = { vel };
      worldGroup.add(pts);
      state.petals = pts;
    }

    // ---- 5. Slow motes of light hanging in the air around the party ----
    {
      const n = 70;
      const mPos = new Float32Array(n * 3), base = [];
      for (let i = 0; i < n; i++) {
        const b = { x: Ratm.range(-17, 17), y: Ratm.range(0.4, 6), z: Ratm.range(-13, 13), ph: Ratm.range(0, 6.28), sp: Ratm.range(0.15, 0.5) };
        base.push(b);
        mPos[i * 3] = b.x; mPos[i * 3 + 1] = b.y; mPos[i * 3 + 2] = b.z;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({
        size: 0.2, color: 0xfff4d8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      pts.frustumCulled = false;
      pts.userData = { base };
      worldGroup.add(pts);
      state.motes = pts;
    }
  }

  function setQuality(q) {
    if (q !== 'micro' && q !== 'pbr') return;
    if (state.quality === q) return;
    state.quality = q;
    const on = q === 'pbr';
    renderer.shadowMap.enabled = on;
    sunLight.castShadow = on;
    for (const m of state.terrainMats) m.needsUpdate = true;
    [worldGroup, actorsGroup].forEach(grp => {
      grp.traverse(obj => {
        if (obj.isMesh) {
          if (obj.userData.castShadow !== false) obj.castShadow = on;
          if (obj.userData.receiveShadow !== false) obj.receiveShadow = on;
          if (obj.material && obj.material.needsUpdate !== undefined) obj.material.needsUpdate = true;
        }
      });
    });
  }

  function setMoodOverride(m) { state.moodOverride = m || 'auto'; }
  function getActiveMoodKey() {
    return state.moodOverride !== 'auto' && MOODS[state.moodOverride] ? state.moodOverride : state.mood;
  }

  const tmpCol = new THREE.Color();
  const tmpLeaf = new THREE.Color();
  const cDark = new THREE.Color(0x120a28);
  const fogOut = new THREE.Color();
  const vigOut = new THREE.Color();

  function updateAtmosphere(dt, elapsed, camWx, biomeId, fearFactor = 1, activeLights = []) {
    const m = MOODS[getActiveMoodKey()] || MOODS.golden;
    const bt = BIOME_TINTS[biomeId] || BIOME_TINTS.meadow;
    state.curBiome = biomeId;
    const k = 1 - Math.exp(-dt * 2.0);
    const darkAmt = Math.max(0, Math.min(1, (fearFactor - 1) / 0.42));

    tmpCol.setHex(bt.fog ?? m.fogCol);
    if (darkAmt > 0.01) tmpCol.lerp(cDark, darkAmt * 0.4);
    atm.fogCol.lerp(tmpCol, k);
    state.dimS += ((state.dim || 0) - state.dimS) * (1 - Math.exp(-dt * 5));
    const dimS = state.dimS < 0.004 ? 0 : state.dimS;
    fogOut.copy(atm.fogCol).lerp(state.dimCol, dimS * 0.92);
    scene.fog.color.copy(fogOut);
    scene.background.copy(fogOut);
    atm.fogDens += (((bt.fogDens ?? m.fogDens) + darkAmt * 0.003) - atm.fogDens) * k;
    scene.fog.density = atm.fogDens;

    atm.skyTop.lerp(tmpCol.setHex(m.skyTop), k);
    atm.skyHorizon.copy(fogOut);
    atm.sunCol.lerp(tmpCol.setHex(bt.sunCol ?? m.sunCol), k);
    sunLight.color.copy(atm.sunCol);
    atm.sunInt += (m.sunInt * (bt.sunInt ?? 1) * (1 - darkAmt * 0.2) - atm.sunInt) * k;
    sunLight.intensity = atm.sunInt * (1 - dimS * 0.9);

    atm.hemiSky.lerp(tmpCol.setHex(bt.hemiSky ?? m.hemiSky), k);
    atm.hemiGnd.lerp(tmpCol.setHex(bt.hemiGnd ?? m.hemiGnd), k);
    hemiLight.color.copy(atm.hemiSky);
    hemiLight.groundColor.copy(atm.hemiGnd);
    atm.hemiInt += (m.hemiInt * (bt.hemiInt ?? 1) * (1 - darkAmt * 0.1) - atm.hemiInt) * k;
    hemiLight.intensity = atm.hemiInt * (1 - dimS * 0.8);

    atm.vig.lerp(tmpCol.setHex(bt.vig ?? m.vig), k);
    atm.sat += (m.sat - atm.sat) * k;
    atm.bloom += ((bt.bloom ?? 1) + darkAmt * 0.5 - atm.bloom) * k;

    const [sx, sy, sz] = m.sunDir;
    sunLight.position.set(state.camTarget.x + sx, sy, state.camTarget.z + sz);
    sunLight.target.position.copy(state.camTarget);
    sunLight.target.updateMatrixWorld();

    skyMesh.position.copy(camera.position);
    skyUniforms.uTopColor.value.copy(atm.skyTop);
    skyUniforms.uHorizonColor.value.copy(atm.skyHorizon);

    if (state.waterUniforms) {
      state.waterUniforms.uTime.value = elapsed;
      state.waterUniforms.uDeepColor.value.setHex(m.waterDeep);
      state.waterUniforms.uShallowColor.value.setHex(m.waterShallow);
      state.waterUniforms.uFogColor.value.copy(fogOut);
      state.waterUniforms.uFogDensity.value = atm.fogDens;
    }

    for (const ch of state.chunks) ch.mesh.visible = ch.x1 > camWx - 2600 && ch.x0 < camWx + 2600;

    if (state.fireflies) {
      const pos = state.fireflies.geometry.attributes.position;
      const { base, phase } = state.fireflies.userData;
      for (let i = 0; i < phase.length; i++) {
        const p = phase[i];
        pos.setXYZ(i,
          base[i * 3] + Math.sin(elapsed * 0.7 + p) * 0.6,
          base[i * 3 + 1] + Math.sin(elapsed * 1.1 + p * 1.6) * 0.35,
          base[i * 3 + 2] + Math.cos(elapsed * 0.6 + p) * 0.6);
      }
      pos.needsUpdate = true;
      state.fireflies.material.opacity = 0.7 + 0.3 * Math.sin(elapsed * 1.7);
    }

    if (state.petals && state.activeWorld) {
      const reg = state.activeWorld.REG[state.activeWorld.regIdx(camWx)];
      tmpLeaf.set(reg ? reg.leaf : '#b8dc72');
      const pos = state.petals.geometry.attributes.position;
      const col = state.petals.geometry.attributes.color;
      const vel = state.petals.userData.vel;
      state.petals.position.set(state.camTarget.x, state.camTarget.y - 0.5, state.camTarget.z);
      for (let i = 0; i < vel.length; i++) {
        const v = vel[i];
        const snow = state.petalMode === 'snow';
        let x = pos.getX(i) + (snow ? v.vx * 0.35 + Math.sin(elapsed * 0.9 + v.ph) * 0.25 : v.vx + Math.sin(elapsed * 1.3 + v.ph) * 0.4) * dt;
        let y = pos.getY(i) + v.vy * (snow ? 0.55 : 1) * dt;
        // Gusts blow downhill (+z), the same way they push the family.
        let z = pos.getZ(i) + (v.vz + Math.cos(elapsed * 1.1 + v.ph) * 0.3 + (snow ? (state.gust || 0) * 9 : 0)) * dt;
        if (z > 18) z -= 34;
        if (y < 0.1 || x < -22) { x = snow ? ((i * 23) % 40) - 18 : 20; y = 8 + (i % 5) * 0.5; z = ((i * 19) % 32) - 16; }
        pos.setXYZ(i, x, y, z);
        col.setXYZ(i, tmpLeaf.r, tmpLeaf.g, tmpLeaf.b);
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

    // Wind streaks: you can see a mountain gust coming before it shoves you.
    {
      const want = state.petalMode === 'snow' && worldGroup.visible ? Math.max(0, Math.min(0.7, ((state.gust || 0) - 0.2) * 0.9)) : 0;
      if (want > 0 && !state.windLines) {
        const n = 40, geo = new THREE.BoxGeometry(0.07, 0.035, 1);
        const wl = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }), n);
        wl.frustumCulled = false;
        wl.userData.p = Array.from({ length: n }, (_, i) => ({ x: ((i * 37) % 44) - 22, y: 0.3 + (i % 7) * 0.4, z: ((i * 53) % 40) - 20, sp: 16 + (i % 5) * 5, len: 1.4 + (i % 3) * 1.1 }));
        wl.userData.m = new THREE.Matrix4();
        state.windLines = wl;
        scene.add(wl);
      }
      if (state.windLines) {
        const wl = state.windLines, o = wl.material;
        o.opacity += (want - o.opacity) * Math.min(1, dt * 6);
        wl.visible = o.opacity > 0.01;
        if (wl.visible) {
          wl.position.set(state.camTarget.x, state.camTarget.y, state.camTarget.z);
          const sp = 0.4 + (state.gust || 0), m = wl.userData.m;
          wl.userData.p.forEach((p, i) => {
            p.z += p.sp * sp * dt;
            if (p.z > 20) p.z -= 40;
            m.makeScale(1, 1, p.len * (0.5 + sp));
            m.setPosition(p.x, p.y, p.z);
            wl.setMatrixAt(i, m);
          });
          wl.instanceMatrix.needsUpdate = true;
        }
      }
    }

    if (state.motes) {
      const pos = state.motes.geometry.attributes.position;
      const base = state.motes.userData.base;
      state.motes.position.set(state.camTarget.x, state.camTarget.y - 0.6, state.camTarget.z);
      for (let i = 0; i < base.length; i++) {
        const b = base[i];
        pos.setXYZ(i,
          b.x + Math.sin(elapsed * b.sp + b.ph) * 1.2,
          b.y + Math.sin(elapsed * b.sp * 1.7 + b.ph * 2.0) * 0.5,
          b.z + Math.cos(elapsed * b.sp * 0.8 + b.ph) * 1.2);
      }
      pos.needsUpdate = true;
      state.motes.material.color.copy(atm.hemiSky);
    }

    for (let i = 0; i < pointPool.length; i++) {
      const pl = pointPool[i];
      const src = state.outdoorLights ? activeLights[i] : null;
      if (src) {
        pl.position.set(src.x, src.y, src.z);
        pl.color.setHex(src.color ?? 0xffb060);
        pl.intensity = src.intensity * 0.32 * (1 - dimS * 0.7);
        pl.distance = src.distance ?? 15;
      } else {
        pl.intensity = 0;
      }
    }

    finalMat.uniforms.uTime.value = elapsed;
    finalMat.uniforms.uFogColor.value.copy(fogOut);
    finalMat.uniforms.uVig.value.copy(vigOut.copy(atm.vig).lerp(state.dimCol, dimS * 0.8));
    finalMat.uniforms.uSat.value = atm.sat;
    finalMat.uniforms.uBloom.value = 0.85 * atm.bloom;
  }

  const BASE_YAW = -Math.PI / 4;
  function updateCamera(dt, targetWx, targetWy, targetY, dirX, dirY, bossActive, bossWx, bossWy, snap = false) {
    if (camera.fov !== 20) { camera.fov = 20; camera.updateProjectionMatrix(); }
    let tx = to3X(targetWx) + dirX * 0.9;
    let tz = to3Z(targetWy) + dirY * 0.9;
    let ty = targetY + 0.7;
    let dist = 36;
    const cine = state.cine;
    if (cine) {
      tx = cine.x; tz = cine.z; ty = cine.y; dist = cine.dist;
    } else if (bossActive) {
      // Keep both the hero and the boss in frame: lean toward the boss, and pull back as they drift apart.
      const bx = to3X(bossWx), bz = to3Z(bossWy), sep = Math.hypot(bx - tx, bz - tz);
      tx += (bx - tx) * 0.42;
      tz += (bz - tz) * 0.42;
      ty += Math.min(1.2, sep * 0.06);
      dist = Math.max(46, Math.min(66, 38 + sep * 1.6));
    }
    const k = snap ? 1 : 1 - Math.exp(-dt * 5.2);
    state.camTarget.x += (tx - state.camTarget.x) * k;
    state.camTarget.y += (ty - state.camTarget.y) * k;
    state.camTarget.z += (tz - state.camTarget.z) * k;
    state.punch = Math.max(0, state.punch - dt * 5);
    state.camDist += (dist - state.camDist) * (snap ? 1 : 1 - Math.exp(-dt * 3.2));

    state.shake = Math.max(0, state.shake - dt * 30);
    const shk = state.shake * (state.shakeScale ?? 1);
    const sx = (Math.random() - 0.5) * shk * 0.05;
    const sy = (Math.random() - 0.5) * shk * 0.05;

    state.cineYaw += ((cine ? cine.yaw || 0 : 0) - state.cineYaw) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    const yaw = BASE_YAW + state.camYawOffset + state.cineYaw;
    const d = state.camDist * (1 - state.punch * 0.035 * (state.shakeScale ?? 1));
    const horiz = Math.cos(state.camPitch) * d;
    const vert = Math.sin(state.camPitch) * d;
    state.camPos.set(
      state.camTarget.x + Math.sin(yaw) * horiz + sx,
      state.camTarget.y + vert + sy,
      state.camTarget.z + Math.cos(yaw) * horiz
    );
    camera.position.copy(state.camPos);
    camera.lookAt(state.camTarget);
    // Trees and buildings between the camera and the hero thin out so the hero is always visible.
    if (!SEE.uSee.value) { SEE.uSee.value = new THREE.Vector3(); SEE.uCam.value = new THREE.Vector3(); }
    SEE.uSee.value.set(to3X(targetWx), targetY + 0.9, to3Z(targetWy));
    SEE.uCam.value.copy(camera.position);
    SEE.uSeeOn.value = cine ? 0 : 1;
  }

  function screenToWorldDir(ix, iy) {
    const yaw = BASE_YAW + state.camYawOffset;
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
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
    buildTargets();
  }

  function setFlash(v) { finalMat.uniforms.uFlash.value = v; }

  // Characters hidden behind a tree or a wall show through as a pale paper
  // silhouette, so a fight under the canopy never goes out of sight.
  const SIL_LAYER = 1;
  const silMaskMat = new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp
  });
  const silMat = new THREE.MeshBasicMaterial({
    color: 0xfff2d6, transparent: true, opacity: 0.36, depthWrite: false, depthFunc: THREE.GreaterDepth,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp
  });
  function silhouettePass() {
    if (prologueGroup.visible || !actorsGroup.visible) return;
    actorsGroup.traverse(o => {
      if (o.userData._sil !== undefined) return;
      const mt = o.material;
      const ok = o.isMesh && mt && mt.isMeshStandardMaterial && !mt.transparent;
      o.userData._sil = !!ok;
      if (ok) o.layers.enable(SIL_LAYER);
    });
    const mask = camera.layers.mask, auto = renderer.autoClear, bg = scene.background;
    camera.layers.set(SIL_LAYER);
    renderer.autoClear = false;
    scene.background = null;
    scene.overrideMaterial = silMaskMat;
    renderer.render(scene, camera);
    scene.overrideMaterial = silMat;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    scene.background = bg;
    renderer.autoClear = auto;
    camera.layers.mask = mask;
  }

  function render() {
    if (state.quality !== 'pbr' || !post.ok) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      silhouettePass();
      return;
    }
    // Tilt-shift and far haze belong to the open world, not the prologue rooms.
    const outdoors = !prologueGroup.visible;
    finalMat.uniforms.uTilt.value = outdoors ? 1 : 0.25;
    finalMat.uniforms.uHaze.value = outdoors ? 1 : 0;

    renderer.setRenderTarget(post.scene);
    renderer.render(scene, camera);
    silhouettePass();

    copyMat.uniforms.tMap.value = post.scene.texture;
    copyMat.uniforms.uTexel.value.set(1 / post.scene.width, 1 / post.scene.height);
    pass(copyMat, post.half);
    blurMat.uniforms.tMap.value = post.half.texture;
    blurMat.uniforms.uDir.value.set(1 / post.half.width, 0);
    pass(blurMat, post.halfB);
    blurMat.uniforms.tMap.value = post.halfB.texture;
    blurMat.uniforms.uDir.value.set(0, 1 / post.half.height);
    pass(blurMat, post.half);

    brightMat.uniforms.tMap.value = post.half.texture;
    pass(brightMat, post.quarter);
    blurMat.uniforms.tMap.value = post.quarter.texture;
    blurMat.uniforms.uDir.value.set(1.6 / post.quarter.width, 0);
    pass(blurMat, post.quarterB);
    blurMat.uniforms.tMap.value = post.quarterB.texture;
    blurMat.uniforms.uDir.value.set(0, 1.6 / post.quarter.height);
    pass(blurMat, post.quarter);

    finalMat.uniforms.tScene.value = post.scene.texture;
    finalMat.uniforms.tSoft.value = post.half.texture;
    finalMat.uniforms.tBloom.value = post.quarter.texture;
    pass(finalMat, null);
  }

  return {
    THREE, renderer, scene, camera,
    worldGroup, actorsGroup, fxGroup, prologueGroup,
    state,
    buildWorldVisuals, disposeWorld, disposeGroup,
    setQuality, setMoodOverride, getActiveMoodKey, setOutdoorLightsEnabled,
    updateAtmosphere, updateCamera, screenToWorldDir, projectToScreen,
    resize, render, setFlash
  };
}
