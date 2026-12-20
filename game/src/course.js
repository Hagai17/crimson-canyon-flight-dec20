// Mission course: sequential gold rings threaded down the canyon, then a landing on the
// home strip. Each leg re-lays its gates at a different height and offset so the three
// flights feel like a golden-hour run, a low mesa slalom and a night instrument approach.
import { COURSE, LEGS } from './config.js';
import { canyonCentreX, terrainHeight } from './terrain.js';

/** Lay out one leg's rings along the gorge, alternating banks and climbing over saddles. */
export function buildCourse(legIndex) {
  const leg = LEGS[legIndex];
  const rings = [];
  for (let i = 0; i < leg.rings; i++) {
    const t = leg.rings === 1 ? 0.5 : i / (leg.rings - 1);
    const z = 520 + t * 3150;
    const sway = Math.sin(i * 2.35 + legIndex * 1.3);
    const x = canyonCentreX(z) + sway * (legIndex === 1 ? 175 : 120);
    const ground = terrainHeight(x, z);
    const lift = legIndex === 1 ? 95 + 55 * Math.abs(Math.sin(i * 1.7))
      : legIndex === 2 ? 165 + 40 * Math.sin(i * 2.1)
      : 150 + 85 * Math.sin(i * 1.45 + 0.6);
    rings.push({ x, y: Math.max(ground + 70, lift + 60), z, radius: COURSE.ringRadius,
      taken: false, centre: false, index: i });
  }
  return { leg, rings, next: 0, startedAt: 0, finished: false,
    runway: { x: canyonCentreX(COURSE.runwayZ), y: 18, z: COURSE.runwayZ } };
}
/** Distance from the aircraft to the active gate, for the HUD readout and guidance arrow. */
export function distanceToRing(plane, ring) {
  if (!ring) return Infinity;
  return Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
}
/**
 * Gate check as the plane crosses a ring's plane: dead-centre earns the bonus, a clip
 * inside the rim still counts, and a near miss is called out so the pilot can circle back.
 */
export function checkRingCrossing(prev, plane, ring) {
  if (!ring || ring.taken) return null;
  if ((prev.z - ring.z) * (plane.z - ring.z) > 0) return null;
  const t = (ring.z - prev.z) / ((plane.z - prev.z) || 1e-6);
  const cx = prev.x + (plane.x - prev.x) * t;
  const cy = prev.y + (plane.y - prev.y) * t;
  const offset = Math.hypot(cx - ring.x, cy - ring.y);
  if (offset <= ring.radius * 0.42) return { result: 'centre', offset };
  if (offset <= ring.radius) return { result: 'through', offset };
  if (offset <= ring.radius * 1.7) return { result: 'near', offset };
  return { result: 'missed', offset };
}
/** Touchdown judgement: gentle sink, sane speed, on the strip and roughly aligned. */
export function judgeTouchdown(plane) {
  const onStrip = Math.abs(plane.x - canyonCentreX(COURSE.runwayZ)) < COURSE.runwayHalfWidth + 14
    && Math.abs(plane.z - COURSE.runwayZ) < COURSE.runwayHalfLength;
  if (!onStrip) return { landed: false, grade: 'off-strip' };
  if (plane.vy < -COURSE.touchdownMaxSink || plane.speed > COURSE.touchdownMaxSpeed) {
    return { landed: false, grade: 'hard' };
  }
  const smoothness = 1 - Math.min(1, Math.abs(plane.vy) / COURSE.touchdownMaxSink);
  return { landed: true, grade: smoothness > 0.72 ? 'greased' : smoothness > 0.4 ? 'firm' : 'bumpy',
    bonus: Math.round(300 + 500 * smoothness) };
}
export const legScoreSummary = (score, seconds, leg) =>
  score + Math.max(0, Math.round((leg.par - seconds) * COURSE.legTimeBonusPerSecond));
