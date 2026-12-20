// Deterministic seeded randomness: the same seed always carves the same canyon, places the
// same cacti and dust, and stages the same screenshot scenes. No wall clock anywhere.
export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}
/** Stable 2D value noise from integer lattice points, smoothstep-interpolated. */
export function latticeNoise(x, z, seed = 7) {
  const hash = (ix, iz) => {
    let h = (ix * 374761393 + iz * 668265263 + seed * 974634211) >>> 0;
    h = (h ^ (h >> 13)) >>> 0; h = Math.imul(h, 1274126177) >>> 0;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  };
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
/** Fractal ridged noise for mesa tops and canyon-wall buttresses. */
export function fbm(x, z, octaves = 3, seed = 7) {
  let sum = 0, amp = 0.55, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * latticeNoise(x * freq, z * freq, seed + i * 31);
    norm += amp; amp *= 0.5; freq *= 2.13;
  }
  return sum / norm;
}
