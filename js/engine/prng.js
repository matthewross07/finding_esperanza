// Deterministic PRNG (Mulberry32), isolated named streams, seed codes, and seeded 2D fBM noise.

/**
 * 32-bit FNV-1a string hash.
 * @param {string} str
 * @returns {number}
 */
export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Mulberry32 PRNG returning floats in [0, 1).
 * @param {number} seed
 * @returns {() => number}
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a fresh readable run seed code such as "ESPER-4F9A".
 * @returns {string}
 */
export function generateSeedCode() {
  let val = 0;
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      val = buf[0] & 0xffff;
    } else {
      val = ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) & 0xffff;
    }
  } catch (_) {
    val = ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0) & 0xffff;
  }
  return 'ESPER-' + val.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Parse any user-entered seed string (or blank for fresh) into { seed, code }.
 * @param {string|number|null|undefined} input
 * @returns {{ seed: number, code: string }}
 */
export function parseSeedInput(input) {
  const raw = String(input ?? '').trim();
  if (!raw) {
    const code = generateSeedCode();
    return { seed: fnv1a(code), code };
  }
  const clean = raw.toUpperCase().slice(0, 20);
  if (/^\d+$/.test(clean)) {
    const num = (parseInt(clean, 10) >>> 0) || 1;
    return { seed: num, code: clean };
  }
  return { seed: fnv1a(clean) || 1, code: clean };
}

class RNGStream {
  constructor(seed) {
    this._rng = mulberry32(seed);
  }
  next() {
    return this._rng();
  }
  range(a, b) {
    return a + (b - a) * this._rng();
  }
  int(a, b) {
    return Math.floor(a + (b - a + 1) * this._rng());
  }
  chance(p) {
    return this._rng() < p;
  }
  pick(arr) {
    if (!arr || !arr.length) return undefined;
    return arr[Math.floor(this._rng() * arr.length)];
  }
  /**
   * Weighted pick from array of [value, weight] or { item, w } / { weight }.
   */
  weighted(items) {
    let total = 0;
    for (const it of items) total += Array.isArray(it) ? it[1] : (it.w ?? it.weight ?? 1);
    let q = this._rng() * (total || 1);
    for (const it of items) {
      const w = Array.isArray(it) ? it[1] : (it.w ?? it.weight ?? 1);
      q -= w;
      if (q <= 0) return Array.isArray(it) ? it[0] : (it.item ?? it);
    }
    const first = items[0];
    return Array.isArray(first) ? first[0] : (first.item ?? first);
  }
  shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this._rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
  /**
   * Shuffle-bag that yields every element once before reshuffling and never repeats across boundaries.
   */
  bag(arr) {
    const source = arr.slice();
    let pool = [];
    let last = null;
    const refill = () => {
      pool = this.shuffle(source);
      if (pool.length > 1 && pool[pool.length - 1] === last) {
        const swapIdx = Math.floor(this._rng() * (pool.length - 1));
        const tmp = pool[pool.length - 1];
        pool[pool.length - 1] = pool[swapIdx];
        pool[swapIdx] = tmp;
      }
    };
    return () => {
      if (!pool.length) refill();
      const item = pool.pop();
      last = item;
      return item;
    };
  }
}

/**
 * Create a master run RNG with deterministic, isolated named sub-streams.
 * @param {string|number|null|undefined} seedInput
 */
export function createRunRNG(seedInput) {
  const { seed, code } = parseSeedInput(seedInput);
  const cache = new Map();
  return {
    seed,
    code,
    stream(name) {
      let s = cache.get(name);
      if (!s) {
        const streamSeed = (seed ^ fnv1a(String(name))) >>> 0;
        s = new RNGStream(streamSeed || 1);
        cache.set(name, s);
      }
      return s;
    }
  };
}

/**
 * Fast hash-based 2D value in [0, 1), optionally offset by a run seed.
 */
export function hash2D(ix, iz, seed = 0) {
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/**
 * Smooth 2D value noise in [0, 1) with quintic interpolation.
 */
export function noise2D(x, z, seed = 0) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/**
 * Multi-octave fractional Brownian motion in [-1, 1].
 */
export function fbm2D(x, z, octaves = 4, seed = 0) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * (noise2D(x * freq, z * freq, seed + i * 97) * 2 - 1);
    norm += amp;
    freq *= 2.04;
    amp *= 0.48;
  }
  return val / (norm || 1);
}
