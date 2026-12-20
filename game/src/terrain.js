// The crimson canyon itself: a winding river gorge cut through banded sandstone mesas.
// Height is a pure function of (x, z) so physics, rendering and the minimap all agree,
// and every screenshot stages the identical landscape.
import { clamp, smoothstep, COURSE } from './config.js';
import { fbm, latticeNoise } from './rng.js';

/** Centreline of the river gorge; the ring course follows its bends. */
export function canyonCentreX(z) {
  return 210 * Math.sin(z * 0.00135) + 90 * Math.sin(z * 0.00042 + 1.7);
}
/** Height of the ground at a world point: river floor, talus, strata walls, mesa plateau. */
export function terrainHeight(x, z) {
  const dist = Math.abs(x - canyonCentreX(z));
  const floor = 6 + 14 * fbm(x * 0.004, z * 0.004, 2, 11);
  const wall = smoothstep(240, 620, dist);
  const plateau = 300 + 150 * fbm(x * 0.0011 + 9, z * 0.0011, 3, 23);
  const buttress = 70 * Math.pow(fbm(x * 0.0035, z * 0.0035, 3, 37), 2) * wall * (1 - wall) * 4;
  let h = floor + (plateau - floor) * Math.pow(wall, 1.35) + buttress;
  // Terraced strata: quantise the wall band so the rock reads as layered sandstone.
  if (wall > 0.04 && wall < 0.96) h = h * 0.72 + Math.round(h / 34) * 34 * 0.28;
  // The home strip: a graded flat apron around the runway at the end of the course.
  const rx = Math.abs(x - canyonCentreX(COURSE.runwayZ));
  const rz = Math.abs(z - COURSE.runwayZ);
  const flat = (1 - smoothstep(90, 320, rx)) * (1 - smoothstep(COURSE.runwayHalfLength, COURSE.runwayHalfLength + 260, rz));
  return h * (1 - flat) + 18 * flat;
}
/** Surface classification for shading: river, wet bank, sand, scrub, strata bands, mesa cap. */
export function terrainSurface(x, z, h) {
  const dist = Math.abs(x - canyonCentreX(z));
  if (dist < 30 && h < 26) return 'river';
  if (dist < 52 && h < 30) return 'bank';
  const rx = Math.abs(x - canyonCentreX(COURSE.runwayZ));
  if (rx < COURSE.runwayHalfWidth && Math.abs(z - COURSE.runwayZ) < COURSE.runwayHalfLength) return 'runway';
  if (h > 330) return 'mesaCap';
  if (h > 120) return Math.floor(h / 42) % 2 ? 'strataLight' : 'strataDark';
  if (h > 55) return 'talus';
  return latticeNoise(x * 0.02, z * 0.02, 51) > 0.62 ? 'scrub' : 'sand';
}
/** Palette per surface for each sky (golden hour, dusk slalom, night approach). */
export const SURFACE_COLOURS = {
  golden: { river: '#2e8f86', bank: '#c98d54', sand: '#e0a35c', scrub: '#9a7a3c', talus: '#b96a3e',
    strataLight: '#d98a52', strataDark: '#a44a2e', mesaCap: '#c97a44', runway: '#5b4a3f' },
  dusk: { river: '#276a72', bank: '#a06a44', sand: '#bd7f47', scrub: '#77602f', talus: '#96522f',
    strataLight: '#b56a3e', strataDark: '#7e3722', mesaCap: '#a35c33', runway: '#4a3b33' },
  night: { river: '#14424e', bank: '#4c3a34', sand: '#5d4234', scrub: '#3c3428', talus: '#4e3128',
    strataLight: '#5f3a2c', strataDark: '#3d241e', mesaCap: '#54332a', runway: '#2c2626' },
};
/** Scattered set dressing placed once from the seed: cacti, boulders, dead trees, camp tents. */
export function scatterProps(count, seedRng) {
  const props = [];
  for (let i = 0; i < count; i++) {
    const z = seedRng() * 4700 - 200;
    const side = seedRng() < 0.5 ? -1 : 1;
    const x = canyonCentreX(z) + side * (70 + seedRng() * 520);
    const kind = seedRng();
    props.push({ x, z, y: terrainHeight(x, z), scale: 0.7 + seedRng() * 1.5,
      kind: kind < 0.45 ? 'cactus' : kind < 0.75 ? 'boulder' : kind < 0.92 ? 'tree' : 'tent' });
  }
  return props;
}
export const groundClearance = (x, y, z) => y - terrainHeight(x, z);
export const clampToWorld = (v) => clamp(v, -2600, 2600);
